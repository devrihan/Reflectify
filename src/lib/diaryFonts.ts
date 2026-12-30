export const DIARY_FONTS = [
  { id: 'clean', name: 'Clean', family: '"Bricolage Grotesque Variable", "Noto Sans Devanagari", sans-serif', size: '1.125rem' },
  { id: 'book', name: 'Book', family: 'Lora, "Noto Sans Devanagari", serif', size: '1.125rem' },
  { id: 'typewriter', name: 'Typewriter', family: '"Courier Prime", "Noto Sans Devanagari", monospace', size: '1.125rem' },
  { id: 'notebook', name: 'Notebook', family: 'Kalam, cursive', size: '1.2rem' },
  { id: 'casual', name: 'Casual', family: 'Caveat, Kalam, cursive', size: '1.5rem' },
  { id: 'script', name: 'Script', family: '"Dancing Script", Kalam, cursive', size: '1.4rem' },
];

const KEY = 'reflectify-diary-font';

export const savedFont = () => DIARY_FONTS.find((font) => font.id === localStorage.getItem(KEY)) ?? DIARY_FONTS[0];
export const saveFont = (id: string) => localStorage.setItem(KEY, id);
