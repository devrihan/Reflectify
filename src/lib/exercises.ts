export interface BreathStep {
  label: string;
  seconds: number;
  scale: number;
}

export type Exercise = { id: string; title: string; about: string } & (
  | { kind: 'breath'; steps: BreathStep[] }
  | { kind: 'steps'; steps: string[] }
  | { kind: 'sound'; sound: 'brown' | 'rain' | 'waves' }
);

export type DoodleName = 'sun' | 'moon' | 'burst' | 'pebble' | 'star' | 'link';

export interface Collection {
  id: string;
  title: string;
  background: string;
  ink: string;
  doodle: DoodleName;
  exercises: Exercise[];
}

export const COLLECTIONS: Collection[] = [
  {
    id: 'anxiety',
    title: 'Manage anxiety',
    background: '#d5cbf9',
    ink: '#4a2f9e',
    doodle: 'burst',
    exercises: [
      {
        id: 'box-breathing',
        title: 'Box breathing',
        about: 'Even counts that give your mind something steady to follow.',
        kind: 'breath',
        steps: [
          { label: 'Breathe in', seconds: 4, scale: 1 },
          { label: 'Hold', seconds: 4, scale: 1 },
          { label: 'Breathe out', seconds: 4, scale: 0.55 },
          { label: 'Hold', seconds: 4, scale: 0.55 },
        ],
      },
      {
        id: 'five-senses',
        title: 'Five senses',
        about: 'Brings your attention back to the room you are in.',
        kind: 'steps',
        steps: [
          'Name five things you can see.',
          'Notice four things you can touch.',
          'Listen for three things you can hear.',
          'Find two things you can smell.',
          'Notice one thing you can taste.',
          'Take one slow breath. How do you feel now?',
        ],
      },
      {
        id: 'untangle-a-thought',
        title: 'Untangle a thought',
        about: 'Look at a harsh thought from the outside.',
        kind: 'steps',
        steps: [
          'Say the thought in one sentence. "I am having the thought that…"',
          'What makes it feel true? Stick to facts you could show someone.',
          'What does not fit with it? Include small things.',
          'What would you say to a friend who had this thought?',
          'Put it another way: something fairer that you can still believe.',
        ],
      },
    ],
  },
  {
    id: 'sleep',
    title: 'Sleep better',
    background: '#fbd5f4',
    ink: '#8f2a86',
    doodle: 'moon',
    exercises: [
      { id: 'soft-rain', title: 'Soft rain', about: 'A steady hush to cover small noises.', kind: 'sound', sound: 'rain' },
      { id: 'slow-waves', title: 'Slow waves', about: 'Rises and falls, about as slow as a resting breath.', kind: 'sound', sound: 'waves' },
      { id: 'deep-hum', title: 'Deep hum', about: 'Low and even, for busy minds.', kind: 'sound', sound: 'brown' },
      {
        id: '4-7-8',
        title: '4-7-8 breathing',
        about: 'Long breaths out. Skip the hold if it is uncomfortable.',
        kind: 'breath',
        steps: [
          { label: 'Breathe in', seconds: 4, scale: 1 },
          { label: 'Hold', seconds: 7, scale: 1 },
          { label: 'Breathe out', seconds: 8, scale: 0.55 },
        ],
      },
    ],
  },
  {
    id: 'anger',
    title: 'Manage anger',
    background: '#ffdfbd',
    ink: '#9c4100',
    doodle: 'pebble',
    exercises: [
      {
        id: 'cool-down',
        title: 'Cool down first',
        about: 'For the first few minutes, before you reply.',
        kind: 'steps',
        steps: [
          'Step away if you can. You can say: "I need ten minutes."',
          'Drop your shoulders. Unclench your jaw and your hands.',
          'Breathe out for longer than you breathe in. Do that five times.',
          'What is under the anger? Hurt, fear, tiredness, feeling ignored?',
          'What do you need right now? Decide what to do once your body has settled.',
        ],
      },
      {
        id: 'say-it-clearly',
        title: 'Say it clearly',
        about: 'Turn the anger into something the other person can hear.',
        kind: 'steps',
        steps: [
          '"When…" Describe what happened, without guessing why.',
          '"I felt…" Name the feeling, not what they are.',
          '"Because…" Say what matters to you here.',
          '"Next time, could we…" Ask for one specific thing.',
        ],
      },
    ],
  },
  {
    id: 'energy',
    title: 'Get energy',
    background: '#c9efec',
    ink: '#0d5f67',
    doodle: 'sun',
    exercises: [
      {
        id: 'two-minute-start',
        title: 'Two-minute start',
        about: 'For when everything feels like too much effort.',
        kind: 'steps',
        steps: [
          'Pick one small thing. Smaller than that.',
          'Do only the first two minutes of it.',
          'Stop if you want to. Starting was the hard part.',
          'Notice that you did it, and tell yourself so.',
        ],
      },
      {
        id: 'wake-up-your-body',
        title: 'Wake up your body',
        about: 'Gentle movement. Skip anything that hurts.',
        kind: 'steps',
        steps: [
          'Stand or sit tall. Roll your shoulders back five times.',
          'Reach both arms up, then let them fall. Three times.',
          'Turn your head slowly to each side.',
          'Walk to a window or outside, and look at something far away.',
          'Drink a glass of water.',
        ],
      },
    ],
  },
  {
    id: 'inspire',
    title: 'Inspire yourself',
    background: '#ddf6cc',
    ink: '#38651a',
    doodle: 'star',
    exercises: [
      {
        id: 'three-good-things',
        title: 'Three good things',
        about: 'Small ones count.',
        kind: 'steps',
        steps: [
          'Think of one thing that went okay today.',
          'And another. It can be as small as a good cup of tea.',
          'And one more.',
          'What part did you play in any of them?',
        ],
      },
      {
        id: 'your-best-friend-voice',
        title: 'Your kinder voice',
        about: 'Speak to yourself the way you would to someone you love.',
        kind: 'steps',
        steps: [
          'What are you being hard on yourself about?',
          'Imagine someone you love telling you the same thing about themselves.',
          'What would you say to them, and in what tone?',
          'Say it to yourself, using your own name.',
        ],
      },
    ],
  },
  {
    id: 'lonely',
    title: 'Feel less alone',
    background: '#fbf7c6',
    ink: '#665c00',
    doodle: 'link',
    exercises: [
      {
        id: 'one-small-hello',
        title: 'One small hello',
        about: 'Reaching out without the pressure.',
        kind: 'steps',
        steps: [
          'Think of someone you have not spoken to in a while.',
          'You do not need a reason. Try: "You came to mind today. How are you?"',
          'Send it, or save it for tomorrow.',
          'Whatever they reply, reaching out took courage.',
        ],
      },
      {
        id: 'asking-for-support',
        title: 'Ask for support',
        about: 'Find the words when things are hard.',
        kind: 'steps',
        steps: [
          'Who is one person you feel safe with?',
          'Tell them what you want: "Can I talk? I do not need advice, just someone to listen."',
          'Or make it practical: "Could you come with me?" or "Can we eat together?"',
          'If they cannot, that is not a verdict on you. Try a second person, or a helpline.',
        ],
      },
    ],
  },
];

export const findCollection = (id: string) => COLLECTIONS.find((collection) => collection.id === id);
