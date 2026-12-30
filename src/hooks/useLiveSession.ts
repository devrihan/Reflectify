import { useCallback, useEffect, useRef, useState } from 'react';
import { mentionsCrisis } from '../lib/crisis';
import { fromBase64, toBase64 } from '../lib/vault';

const SOCKET_URL =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained';

export interface Message {
  id: number;
  role: 'user' | 'model';
  text: string;
}

export type LiveStatus = 'idle' | 'connecting' | 'live';

interface ServerMessage {
  setupComplete?: object;
  goAway?: object;
  toolCall?: { functionCalls?: { id: string; name: string }[] };
  serverContent?: {
    modelTurn?: { parts?: { inlineData?: { data: string } }[] };
    inputTranscription?: { text?: string };
    outputTranscription?: { text?: string };
    interrupted?: boolean;
    turnComplete?: boolean;
  };
}

/** Peaks out of 32768. A muted microphone sends pure or almost pure silence. */
const SPEECH_PEAK = 1500;
const SILENT_AFTER_MS = 6000;

const openMicrophone = (deviceId?: string) =>
  navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
    },
  });

interface Session {
  closed: boolean;
  socket?: WebSocket;
  stream?: MediaStream;
  micContext?: AudioContext;
  micSource?: MediaStreamAudioSourceNode;
  micNode?: AudioWorkletNode;
  /** When we started waiting to hear something, and when we last did. */
  waitingSince: number;
  heardAt: number;
  speaker: AudioContext;
  playing: Set<AudioBufferSourceNode>;
  playAt: number;
  userMessage: number | null;
  modelMessage: number | null;
  wasInterrupted: boolean;
}

function microphoneError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError') {
    return 'Microphone access was blocked. Allow it in your browser, or type instead.';
  }
  if (name === 'NotFoundError') return 'No microphone was found. You can type instead.';
  return 'The microphone could not be started. You can type instead.';
}

export function useLiveSession(onCrisis: () => void) {
  const [status, setStatus] = useState<LiveStatus>('idle');
  const [messages, setMessages] = useState<Message[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [usingMic, setUsingMic] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [silent, setSilent] = useState(false);
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [microphone, setMicrophone] = useState('');
  const session = useRef<Session | null>(null);
  const mutedRef = useRef(false);
  const nextId = useRef(1);
  const texts = useRef(new Map<number, string>());
  const crisisHandler = useRef(onCrisis);
  useEffect(() => {
    crisisHandler.current = onCrisis;
  }, [onCrisis]);

  const setMuted = useCallback((value: boolean) => {
    mutedRef.current = value;
    setMutedState(value);
  }, []);

  const close = useCallback((target: Session | null, message: string | null = null) => {
    if (!target || target.closed) return;
    target.closed = true;
    target.stream?.getTracks().forEach((track) => track.stop());
    if (target.socket && target.socket.readyState <= WebSocket.OPEN) target.socket.close(1000);
    void target.micContext?.close();
    void target.speaker.close();
    if (session.current === target) {
      session.current = null;
      setStatus('idle');
      setSpeaking(false);
      setUsingMic(false);
      setHearing(false);
      setSilent(false);
      setNotice(message);
    }
  }, []);

  useEffect(() => () => close(session.current), [close]);

  const append = useCallback((live: Session, role: Message['role'], text: string) => {
    const slot = role === 'user' ? 'userMessage' : 'modelMessage';
    const existing = live[slot];
    const id = existing ?? nextId.current++;
    live[slot] = id;
    const full = (texts.current.get(id) ?? '') + text;
    texts.current.set(id, full);
    // The transcript of your speech can arrive after the reply has started.
    const before = role === 'user' ? live.modelMessage : null;
    setMessages((current) => {
      if (current.some((message) => message.id === id)) {
        return current.map((message) => (message.id === id ? { ...message, text: full } : message));
      }
      const index = before === null ? -1 : current.findIndex((message) => message.id === before);
      const added = { id, role, text: full };
      return index === -1 ? [...current, added] : [...current.slice(0, index), added, ...current.slice(index)];
    });
    if (role === 'user' && mentionsCrisis(full)) crisisHandler.current();
  }, []);

  const play = useCallback((live: Session, data: string) => {
    const bytes = fromBase64(data);
    const samples = new Int16Array(bytes.buffer, 0, Math.floor(bytes.length / 2));
    if (!samples.length) return;
    const buffer = live.speaker.createBuffer(1, samples.length, 24000);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) channel[i] = samples[i] / 0x8000;
    const source = live.speaker.createBufferSource();
    source.buffer = buffer;
    source.connect(live.speaker.destination);
    live.playAt = Math.max(live.playAt, live.speaker.currentTime + 0.03);
    source.start(live.playAt);
    live.playAt += buffer.duration;
    live.playing.add(source);
    setSpeaking(true);
    source.onended = () => {
      live.playing.delete(source);
      if (!live.closed && live.playing.size === 0) setSpeaking(false);
    };
  }, []);

  const stopPlayback = useCallback((live: Session) => {
    live.playing.forEach((source) => source.stop());
    live.playing.clear();
    live.playAt = 0;
    setSpeaking(false);
  }, []);

  const handle = useCallback(
    (live: Session, message: ServerMessage) => {
      const calls = message.toolCall?.functionCalls;
      if (calls?.length) {
        if (calls.some((call) => call.name === 'show_crisis_support')) crisisHandler.current();
        live.socket?.send(
          JSON.stringify({
            toolResponse: {
              functionResponses: calls.map(({ id, name }) => ({
                id,
                name,
                response: { result: 'Helplines are now visible on screen.' },
              })),
            },
          })
        );
      }
      if (message.goAway) setNotice('This session is about to end. You can start a new one afterwards.');

      const content = message.serverContent;
      if (!content) return;
      if (content.interrupted) {
        stopPlayback(live);
        live.userMessage = null;
        live.modelMessage = null;
        live.wasInterrupted = true;
      }
      if (content.inputTranscription?.text) append(live, 'user', content.inputTranscription.text);
      if (content.outputTranscription?.text) append(live, 'model', content.outputTranscription.text);
      content.modelTurn?.parts?.forEach((part) => part.inlineData && play(live, part.inlineData.data));
      if (content.turnComplete) {
        live.modelMessage = null;
        // After an interruption the person is already mid-sentence in a new message.
        if (!live.wasInterrupted) live.userMessage = null;
        live.wasInterrupted = false;
      }
    },
    [append, play, stopPlayback]
  );

  const listenTo = useCallback((live: Session, stream: MediaStream) => {
    if (!live.micContext || !live.micNode) return;
    live.micSource?.disconnect();
    if (live.stream !== stream) live.stream?.getTracks().forEach((track) => track.stop());
    live.stream = stream;
    live.micSource = live.micContext.createMediaStreamSource(stream);
    live.micSource.connect(live.micNode);
    live.heardAt = 0;
    live.waitingSince = Date.now();
    setSilent(false);
    setMicrophone(stream.getAudioTracks()[0]?.getSettings().deviceId ?? '');
    void navigator.mediaDevices
      .enumerateDevices()
      .then((devices) => setMicrophones(devices.filter((device) => device.kind === 'audioinput')));
  }, []);

  const chooseMicrophone = useCallback(
    async (deviceId: string) => {
      const live = session.current;
      if (!live) return;
      try {
        const stream = await openMicrophone(deviceId);
        if (live.closed) return stream.getTracks().forEach((track) => track.stop());
        listenTo(live, stream);
        setNotice(null);
      } catch {
        setNotice('That microphone could not be started. Try another one, or type instead.');
      }
    },
    [listenTo]
  );

  const start = useCallback(
    async (withMic: boolean) => {
      if (session.current) return;
      const live: Session = {
        closed: false,
        speaker: new AudioContext({ sampleRate: 24000 }),
        playing: new Set(),
        playAt: 0,
        userMessage: null,
        modelMessage: null,
        wasInterrupted: false,
        waitingSince: 0,
        heardAt: 0,
      };
      session.current = live;
      texts.current.clear();
      setMessages([]);
      setNotice(null);
      setMuted(false);
      setUsingMic(withMic);
      setStatus('connecting');

      let mic: AudioWorkletNode | undefined;
      if (withMic) {
        try {
          const stream = await openMicrophone();
          live.stream = stream;
          if (live.closed) return stream.getTracks().forEach((track) => track.stop());
          const context = new AudioContext();
          live.micContext = context;
          await context.audioWorklet.addModule('/mic-worklet.js');
          if (live.closed) return;
          mic = new AudioWorkletNode(context, 'mic-processor');
          live.micNode = mic;
          listenTo(live, stream);
        } catch (error) {
          return close(live, microphoneError(error));
        }
      }

      try {
        const response = await fetch('/api/token', { method: 'POST' });
        const body = (await response.json().catch(() => ({}))) as { token?: string; error?: string };
        if (live.closed) return;
        if (!response.ok || !body.token) {
          return close(live, body.error ?? 'The assistant is unavailable right now.');
        }

        const socket = new WebSocket(`${SOCKET_URL}?access_token=${encodeURIComponent(body.token)}`);
        live.socket = socket;
        let ready = false;
        // The token carries the real settings; the server ignores what is sent here.
        socket.onopen = () => socket.send(JSON.stringify({ setup: { model: 'models/gemini-live-1' } }));
        let incoming = Promise.resolve();
        socket.onmessage = (event: MessageEvent<string | Blob>) => {
          // Reading a Blob is async, so keep messages in order.
          incoming = incoming.then(async () => {
            const raw = typeof event.data === 'string' ? event.data : await event.data.text();
            if (live.closed) return;
            const message = JSON.parse(raw) as ServerMessage;
            if (message.setupComplete) {
              ready = true;
              live.waitingSince = Date.now();
              setStatus('live');
            }
            handle(live, message);
          }).catch((error) => console.error('Could not read a message from the assistant', error));
        };
        socket.onclose = (event) => {
          void incoming.then(() => {
            let message = 'The session ended. You can start a new one.';
            if (/inactivity/i.test(event.reason)) message = 'The session ended because it was quiet for a while.';
            else if (/quota|exhausted|rate/i.test(event.reason)) message = 'The usage limit has been reached. Please try again later.';
            else if (!ready) message = 'Could not connect to the assistant. Please try again.';
            close(live, message);
          });
        };
        if (mic) {
          mic.port.onmessage = (event: MessageEvent<ArrayBuffer>) => {
            if (!ready || socket.readyState !== WebSocket.OPEN) return;
            const chunk = new Uint8Array(event.data);
            const samples = new Int16Array(event.data);
            const loud = !mutedRef.current && samples.some((sample) => Math.abs(sample) > SPEECH_PEAK);
            const now = Date.now();
            if (loud) live.heardAt = now;
            if (mutedRef.current) live.waitingSince = now;
            setHearing(now - live.heardAt < 500);
            setSilent(!live.heardAt && now - live.waitingSince > SILENT_AFTER_MS);
            // While muted, silence keeps the session from timing out.
            if (mutedRef.current) chunk.fill(0);
            socket.send(
              JSON.stringify({ realtimeInput: { audio: { data: toBase64(chunk), mimeType: 'audio/pcm;rate=16000' } } })
            );
          };
        }
      } catch {
        close(live, 'Could not reach the assistant. Check your connection and try again.');
      }
    },
    [close, handle, listenTo, setMuted]
  );

  const sendText = useCallback(
    (text: string) => {
      const live = session.current;
      if (!live?.socket || live.socket.readyState !== WebSocket.OPEN) return;
      stopPlayback(live);
      live.userMessage = null;
      live.modelMessage = null;
      append(live, 'user', text);
      live.userMessage = null;
      live.socket.send(JSON.stringify({ realtimeInput: { text } }));
    },
    [append, stopPlayback]
  );

  const stop = useCallback(() => close(session.current), [close]);

  return { status, messages, notice, speaking, usingMic, muted, setMuted, hearing, silent, microphones, microphone, chooseMicrophone, start, stop, sendText };
}
