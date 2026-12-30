export interface Mood {
  score: number;
  name: string;
  /** One violet scale, darkest for the hardest days. Used in the diary calendar. */
  color: string;
  ink: string;
}

export const MOODS: Mood[] = [
  { score: 1, name: 'Very low', color: '#1b0c8f', ink: '#ffffff' },
  { score: 2, name: 'Low', color: '#5140c9', ink: '#ffffff' },
  { score: 3, name: 'Okay', color: '#a192ff', ink: '#140a5c' },
  { score: 4, name: 'Good', color: '#cbc2ff', ink: '#140a5c' },
  { score: 5, name: 'Great', color: '#e9e5ff', ink: '#140a5c' },
];

export const moodFor = (score: number | undefined) => MOODS.find((mood) => mood.score === score);

export const FEELINGS = ['Anxious', 'Lonely', 'Stressed', 'Tired', 'Sad', 'Angry', 'Calm', 'Hopeful', 'Grateful'];
