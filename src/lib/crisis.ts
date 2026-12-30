// A deliberately cautious on-device check. A false alarm only shows helplines,
// so phrases like "I don't want to kill myself" are allowed to match too.
const PATTERNS: RegExp[] = [
  /\b(kill(ing)?|hurt(ing)?|harm(ing)?|cut(ting)?) (myself|my self)\b/,
  /\bsuicid(e|al)\b/,
  /\bself[- ]?harm/,
  /\b(end(ing)?|take|taking) (my|my own) life\b/,
  /\bend(ing)? it all\b/,
  /\b(want|wanna|wanted|going|ready|rather|wish i could|better off) (to )?(die|be dead|dead)\b/,
  /\bwish i (was|were) (dead|never born)\b/,
  /\bbetter off without me\b/,
  /\b(no|not any) reason to (live|be alive|go on)\b/,
  /\b(do not|dont|not) (want to|wanna) (live|be alive|exist|wake up|be here any ?more)\b/,
  /\b(cannot|cant) go on( living)?( any ?more)?\s*($|[.,!?])/,
  // Hinglish
  /\b(mar jana|mar jaana|marna) (chaht[aie]|hai)/,
  /\bmar ja(u|oo|un|oon|unga|ungi)\b/,
  /\b(khudkushi|khudkhushi|aatmahatya|atmahatya)\b/,
  /\bjeena nahi+n? (chaht|hai)/,
  /\bjaan de (du|doo|dun|doon|dunga|dungi)/,
  // Hindi
  /आत्महत्या|ख़?ुदकुशी|मर जाना|मरना (चाहत|है)|जीना नहीं/,
];

export function mentionsCrisis(text: string): boolean {
  const normalised = text.toLowerCase().replace(/['’]/g, '').replace(/\s+/g, ' ').trim();
  return PATTERNS.some((pattern) => pattern.test(normalised));
}

export interface Helpline {
  place: string;
  name: string;
  detail: string;
  links: { label: string; href: string }[];
}

export const HELPLINES: Helpline[] = [
  {
    place: 'India',
    name: 'Tele-MANAS',
    detail: 'Free, 24/7, in 20 languages',
    links: [
      { label: 'Call 14416', href: 'tel:14416' },
      { label: 'Call 1-800-891-4416', href: 'tel:18008914416' },
    ],
  },
  {
    place: 'United States',
    name: '988 Suicide & Crisis Lifeline',
    detail: 'Free, 24/7, call or text',
    links: [
      { label: 'Call 988', href: 'tel:988' },
      { label: 'Text 988', href: 'sms:988' },
    ],
  },
  {
    place: 'Anywhere else',
    name: 'Find A Helpline',
    detail: 'Helplines listed by country',
    links: [{ label: 'findahelpline.com', href: 'https://findahelpline.com' }],
  },
];
