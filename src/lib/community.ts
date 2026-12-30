import { mentionsCrisis } from './crisis.js';

export const TOPICS = ['Anxiety', 'Low mood', 'Loneliness', 'Work and study', 'Relationships', 'Small wins'];

// Replies are fixed phrases, so nobody can receive a cruel or unsafe answer.
export const SUPPORTS = [
  { id: 'not-alone', label: "You're not alone" },
  { id: 'me-too', label: "I've felt this too" },
  { id: 'strength', label: 'Sending strength' },
  { id: 'proud', label: 'Proud of you' },
];

export const REPORT_REASONS = ["I'm worried about this person", 'It could hurt someone', 'It shares personal details', 'Spam or selling'];

export const DECISIONS = ['approve', 'remove', 'ban'] as const;

export const MAX_LENGTH = 400;

export interface Post {
  id: string;
  topic: string;
  text: string;
  createdAt: string;
  support: Record<string, number>;
  given: string | null;
  mine: boolean;
  /** Hidden from everyone else until a moderator has looked. */
  held: boolean;
}

/** Shown when people can only see their own posts. Always labelled as examples. */
export const EXAMPLES = [
  { id: 'exams', topic: 'Work and study', text: "Three exams in one week and I can't focus on any of them. I did one page today. I'm calling that a start." },
  { id: 'city', topic: 'Loneliness', text: 'Moved to a new city two months ago. Evenings are the hardest part. Today I said hello to a neighbour.' },
  { id: 'walk', topic: 'Small wins', text: 'Went outside before noon for the first time this week.' },
];

export interface QueuedPost {
  id: string;
  topic: string;
  text: string;
  createdAt: string;
  reasons: string[] | null;
  removedBefore: number;
}

export interface Member {
  id: string;
  moderator: boolean;
  banned: boolean;
}

/** Returns why a post cannot go up, or null if it can. */
export function screenPost(text: string): { reason: string; crisis: boolean } | null {
  if (!text.trim()) return { reason: 'Write something first.', crisis: false };
  if (text.length > MAX_LENGTH) return { reason: `Keep it under ${MAX_LENGTH} characters.`, crisis: false };
  if (mentionsCrisis(text)) {
    return {
      reason: 'This sounds really heavy, and a wall of strangers is not enough for it. Please talk to a person now.',
      crisis: true,
    };
  }
  if (/https?:\/\/|www\.|\b[\w-]+\.(com|in|org|net|io|me)\b|\S+@\S+/i.test(text) || /(\d[\s().-]?){8,}/.test(text)) {
    return { reason: 'To keep everyone safe, leave out links, handles, emails and phone numbers.', crisis: false };
  }
  if (/\b(kill yourself|kys|bitch|slut|whore|faggot|retard(ed)?|nigg\w+|chutiya|madarchod|bhenchod|randi)\b/i.test(text)) {
    return { reason: 'This has words that could hurt someone. Please rephrase it.', crisis: false };
  }
  return null;
}
