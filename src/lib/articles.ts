import type { DoodleName } from './exercises';

export interface Article {
  slug: string;
  topic: string;
  title: string;
  summary: string;
  doodle: DoodleName;
  sections: { heading: string; text: string[] }[];
  sources: { name: string; href: string }[];
  next: { label: string; href: string };
}

// Written for Reflectify. Have a mental health professional review these before a public launch.
export const ARTICLES: Article[] = [
  {
    slug: 'what-anxiety-does',
    topic: 'Anxiety',
    title: 'What anxiety is doing in your body',
    summary: 'A racing heart feels like proof that something is wrong. Usually it is an alarm doing its job too well.',
    doodle: 'burst',
    sections: [
      {
        heading: 'An alarm, not a verdict',
        text: [
          'When your brain senses a threat, it gets your body ready to act. Your heart speeds up, your breathing gets shallow, your muscles tighten. That is useful if you need to jump out of the way of a bus. It is less useful before an exam.',
          'The feelings are real, even when the danger is not. Knowing that will not switch them off, but it can stop you from being frightened of the fear itself.',
        ],
      },
      {
        heading: 'What tends to help in the moment',
        text: [
          'Slow your breath out. Count if it helps. Then look around and name what is actually in the room with you.',
          'Try not to fight the feeling. Waves of anxiety rise, peak and pass, and struggling with them often keeps them going.',
        ],
      },
      {
        heading: 'When to get help',
        text: [
          'If worry is there most days, is hard to control, or is stopping you from doing things you need or want to do, talk to a doctor or therapist. Anxiety is common and there are good treatments for it. New chest pain or trouble breathing should always be checked by a doctor.',
        ],
      },
    ],
    sources: [
      { name: 'NHS: Generalised anxiety disorder', href: 'https://www.nhs.uk/mental-health/conditions/generalised-anxiety-disorder-gad/' },
      { name: 'NHS Every Mind Matters: Anxiety', href: 'https://www.nhs.uk/every-mind-matters/mental-health-issues/anxiety/' },
    ],
    next: { label: 'Try an anxiety exercise', href: '#exercises/anxiety' },
  },
  {
    slug: 'when-sleep-wont-come',
    topic: 'Sleep',
    title: "When sleep won't come",
    summary: 'Trying harder to sleep is one of the surest ways to stay awake. Here is what to do instead.',
    doodle: 'moon',
    sections: [
      {
        heading: 'Stop chasing it',
        text: [
          'If you have been lying awake for a while, get up. Do something quiet in low light, and go back when you feel sleepy. You are teaching your brain that bed is for sleeping, not for worrying.',
          'Turn the clock away. Working out how many hours are left rarely helps anyone nod off.',
        ],
      },
      {
        heading: 'Set up tomorrow night today',
        text: [
          'Get up at around the same time each day, even after a bad night. A steady wake-up time does more than an early bedtime.',
          'Keep caffeine to earlier in the day, and give yourself an hour to wind down. If your mind gets loud at night, write the worries down before bed and close the page on them.',
        ],
      },
      {
        heading: 'When to get help',
        text: [
          'If poor sleep has gone on for months, or is making daily life hard, see a doctor. Talking treatment designed for insomnia works well for many people.',
        ],
      },
    ],
    sources: [
      { name: 'NHS: Insomnia', href: 'https://www.nhs.uk/conditions/insomnia/' },
      { name: 'NHS Every Mind Matters: Sleep', href: 'https://www.nhs.uk/every-mind-matters/mental-health-issues/sleep/' },
    ],
    next: { label: 'Play a sleep sound', href: '#exercises/sleep' },
  },
  {
    slug: 'burnout-is-not-laziness',
    topic: 'Work and study',
    title: 'Burnout is not laziness',
    summary: 'You cannot out-discipline exhaustion. It helps to recognise it for what it is.',
    doodle: 'pebble',
    sections: [
      {
        heading: 'What it looks like',
        text: [
          'The World Health Organization describes burnout as the result of long-term workplace stress that has not been managed. It has three parts: feeling drained, feeling distant or cynical about your work, and feeling less effective at it.',
          'People often answer it by pushing harder, which is a bit like fixing an empty tank by driving faster.',
        ],
      },
      {
        heading: 'What can shift',
        text: [
          'Rest matters, but if you go back to exactly the same load, the relief will not last. Ask what could be dropped, shared or delayed, and who you could ask.',
          'Then protect one small thing that has nothing to do with being productive. A walk, a meal without a screen, a phone call.',
        ],
      },
      {
        heading: 'When to get help',
        text: [
          'Burnout and depression can look alike. If you feel hopeless, or nothing brings any pleasure even away from work, talk to a professional about it.',
        ],
      },
    ],
    sources: [
      { name: 'WHO: Burn-out an occupational phenomenon', href: 'https://www.who.int/news/item/28-05-2019-burn-out-an-occupational-phenomenon-international-classification-of-diseases' },
      { name: 'NIMH: I’m so stressed out', href: 'https://www.nimh.nih.gov/health/publications/so-stressed-out-fact-sheet' },
    ],
    next: { label: 'Get a little energy back', href: '#exercises/energy' },
  },
  {
    slug: 'first-therapy-session',
    topic: 'Getting help',
    title: 'What happens in a first therapy session',
    summary: 'No couch, no mind reading. Mostly a conversation to see whether you are a good fit.',
    doodle: 'link',
    sections: [
      {
        heading: 'What they will ask',
        text: [
          'Usually what brought you in, how long it has been going on, and what you hope will change. You may be asked about sleep, health, family and safety. You can say "I would rather not talk about that yet".',
        ],
      },
      {
        heading: 'What you can ask',
        text: [
          'What are your qualifications, and are you registered? Have you worked with people dealing with this? How do you usually work? What does it cost? What stays confidential, and what are the exceptions?',
          'A good therapist will not mind these questions.',
        ],
      },
      {
        heading: 'If it does not click',
        text: [
          'Feeling understood is a big part of what makes therapy work. If after a few sessions you do not, it is fine to say so or to try someone else. That is not failing at therapy.',
        ],
      },
    ],
    sources: [{ name: 'NIMH: Psychotherapies', href: 'https://www.nimh.nih.gov/health/topics/psychotherapies' }],
    next: { label: 'Find a therapist', href: '#therapists' },
  },
  {
    slug: 'helping-a-friend',
    topic: 'Relationships',
    title: "How to help a friend who's struggling",
    summary: 'You do not need the perfect words. Asking, listening and staying in touch go a long way.',
    doodle: 'star',
    sections: [
      {
        heading: 'Ask, then listen',
        text: [
          'Try "You have seemed low lately. How are you really?" Then leave a gap. You do not have to fix it or find a bright side.',
        ],
      },
      {
        heading: 'If you are worried about suicide, ask directly',
        text: [
          'Say it plainly: "Are you thinking about killing yourself?" Research summarised by the US National Institute of Mental Health suggests that asking does not put the idea in someone’s head or make it more likely.',
          'If the answer is yes, stay with them or stay on the line, help keep them away from anything they could use to hurt themselves, and contact a helpline or emergency services together.',
        ],
      },
      {
        heading: 'Keep going, and look after yourself',
        text: [
          'Follow up the next day and the next week. You can care about someone without being their only support, so bring in others.',
        ],
      },
    ],
    sources: [
      { name: 'NIMH: 5 action steps to help someone having thoughts of suicide', href: 'https://www.nimh.nih.gov/health/publications/5-action-steps-to-help-someone-having-thoughts-of-suicide' },
    ],
    next: { label: 'See helplines', href: '#help' },
  },
  {
    slug: 'lonely-around-people',
    topic: 'Loneliness',
    title: 'Feeling lonely around people',
    summary: 'Loneliness is not about how many people you know. It is about how known you feel.',
    doodle: 'sun',
    sections: [
      {
        heading: 'It says nothing about your worth',
        text: [
          'Most people feel lonely at some point. You can feel it in a full house or a busy office. It is a signal, like hunger, that you need more connection or a different kind of it.',
        ],
      },
      {
        heading: 'Go small and regular',
        text: [
          'Closeness tends to grow from seeing the same people often. A weekly class, the same tea stall, a group chat you actually answer. Low effort and repeated beats one big evening.',
          'When it feels safe, share slightly more than you normally would. "It has been a rough week" is an invitation.',
        ],
      },
      {
        heading: 'When to get help',
        text: [
          'If loneliness comes with feeling low for weeks, or with thinking that nobody would miss you, please talk to someone now. A helpline counts.',
        ],
      },
    ],
    sources: [{ name: 'NHS Every Mind Matters: Loneliness', href: 'https://www.nhs.uk/every-mind-matters/lifes-challenges/loneliness/' }],
    next: { label: 'Visit the community', href: '#community' },
  },
];

export function readingMinutes(article: Article): number {
  const words = article.sections.flatMap((section) => section.text).join(' ').split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}
