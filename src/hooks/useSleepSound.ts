import { useCallback, useEffect, useRef, useState } from 'react';

type Sound = 'brown' | 'rain' | 'waves';

function noise(context: AudioContext, brown: boolean): AudioBufferSourceNode {
  const length = context.sampleRate * 8;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = brown ? last * 3.5 : white;
  }
  // Blend the end into the start so the loop has no click.
  const fade = Math.floor(context.sampleRate / 4);
  for (let i = 0; i < fade; i++) {
    const mix = i / fade;
    data[length - fade + i] = data[length - fade + i] * (1 - mix) + data[0] * mix;
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  return source;
}

/** Sounds are generated on the device, so nothing is downloaded or streamed. */
export function useSleepSound(sound: Sound) {
  const context = useRef<AudioContext | null>(null);
  const [playing, setPlaying] = useState(false);

  const stop = useCallback(() => {
    void context.current?.close();
    context.current = null;
    setPlaying(false);
  }, []);

  const play = useCallback(() => {
    if (context.current) return;
    const audio = new AudioContext();
    context.current = audio;
    const source = noise(audio, sound !== 'rain');
    const filter = audio.createBiquadFilter();
    filter.type = sound === 'rain' ? 'bandpass' : 'lowpass';
    filter.frequency.value = sound === 'rain' ? 1400 : sound === 'waves' ? 700 : 260;
    filter.Q.value = 0.4;
    const swell = audio.createGain();
    const volume = audio.createGain();
    volume.gain.setValueAtTime(0, audio.currentTime);
    volume.gain.linearRampToValueAtTime(sound === 'rain' ? 0.12 : 0.5, audio.currentTime + 2);
    source.connect(filter).connect(swell).connect(volume).connect(audio.destination);
    if (sound === 'waves') {
      swell.gain.value = 0.55;
      const tide = audio.createOscillator();
      const depth = audio.createGain();
      tide.frequency.value = 0.1;
      depth.gain.value = 0.4;
      tide.connect(depth).connect(swell.gain);
      tide.start();
    }
    source.start();
    setPlaying(true);
  }, [sound]);

  useEffect(() => stop, [stop, sound]);

  return { playing, play, stop };
}
