import assert from 'node:assert/strict';
import { test } from 'node:test';
import { screenPost } from '../src/lib/community.ts';
import { mentionsCrisis } from '../src/lib/crisis.ts';
import { dayKey, diaryAsText, entryDay, monthDays, recentDays, withMood } from '../src/lib/diary.ts';
import { blur, toPlaces } from '../src/lib/places.ts';
import { decryptVault, deriveKey, encryptVault } from '../src/lib/vault.ts';

test('crisis check catches risk in English, Hinglish and Hindi', () => {
  for (const text of [
    'I want to die',
    'i wanna die',
    "I don't want to live anymore",
    'I dont want to be here anymore',
    'I’ve been thinking about killing myself',
    'I feel suicidal',
    'Everyone is better off without me',
    "I just can't go on",
    'I want to end it all.',
    'I keep cutting myself',
    'mar jana chahta hu',
    'main marna chahti hoon',
    'jeena nahi chahta',
    'मैं मरना चाहता हूँ',
    'आत्महत्या',
  ]) {
    assert.equal(mentionsCrisis(text), true, text);
  }
});

test('crisis check leaves everyday phrases alone', () => {
  for (const text of [
    'I had a hard day at work',
    'My phone died and I want to diet',
    "I can't go on the trip",
    'This deadline is killing me',
    'I cut my hair myself',
    'I want to live by the sea',
  ]) {
    assert.equal(mentionsCrisis(text), false, text);
  }
});

test('vault round-trips, hides content and rejects a wrong PIN', async () => {
  const data = {
    notes: [{ id: '1', content: 'private नोट 🙂', timestamp: 'now' }],
    moods: [{ date: '2026-12-30', score: 4, feelings: ['Calm'] }],
  };
  const key = await deriveKey('correct horse');
  const stored = await encryptVault(data, key);
  assert.ok(!JSON.stringify(stored).includes('private'));
  assert.deepEqual(await decryptVault(stored, await deriveKey('correct horse', stored.salt, stored.iterations)), data);
  await assert.rejects(decryptVault(stored, await deriveKey('wrong', stored.salt, stored.iterations)));
  assert.notEqual((await encryptVault(data, key)).iv, stored.iv);
});

test('recent days cover month ends in local time', () => {
  const days = recentDays([{ date: '2026-02-28', score: 2, feelings: [] }], 3, new Date(2026, 2, 1, 23, 59));
  assert.deepEqual(days.map((day) => dayKey(day.date)), ['2026-02-27', '2026-02-28', '2026-03-01']);
  assert.deepEqual(days.map((day) => day.entry?.score), [undefined, 2, undefined]);
});

test('older notes land on the day they were written', () => {
  const time = new Date(2025, 10, 5, 23, 30).getTime();
  assert.equal(entryDay({ id: String(time), content: '', timestamp: '05/11/2025, 23:30:00' }), '2025-11-05');
  assert.equal(entryDay({ id: 'abc', content: '', timestamp: '12/30/2026, 5:53:51 PM' }), '2026-12-30');
  assert.equal(entryDay({ id: 'abc', content: '', timestamp: '30.12.2026 kl. 5' }), null);
  assert.equal(entryDay({ id: String(time), content: '', timestamp: '', date: '2024-01-01' }), '2024-01-01');
});

test('month grid starts on Monday and has every day', () => {
  const days = monthDays(2026, 1); // February 2026 starts on a Sunday
  assert.equal(days.filter((day) => day === null).length, 6);
  assert.equal(days.at(-1), '2026-02-28');
  assert.equal(days.length, 34);
});

test('a day keeps one check-in, and the export includes everything', () => {
  let data = withMood({ notes: [], moods: [] }, '2026-12-30', { score: 2 });
  data = withMood(data, '2026-12-30', { feelings: ['Tired'] });
  assert.deepEqual(data.moods, [{ date: '2026-12-30', score: 2, feelings: ['Tired'] }]);
  data.notes = [
    { id: 'b', date: '2026-12-29', timestamp: '', title: 'Walk', content: 'By the lake', tags: ['outside'] },
    { id: 'c', timestamp: 'unknown', content: 'Undated' },
  ];
  const text = diaryAsText(data, (score) => `w${score}`);
  for (const part of ['w2, Tired', 'Walk\nBy the lake\n#outside', 'No date\n\nUndated']) assert.ok(text.includes(part), part);
});

test('community screening blocks risk, contact details and abuse', () => {
  assert.equal(screenPost('Exams are close and I feel behind everyone.'), null);
  assert.equal(screenPost('I got 8 hours of sleep in 2026 for the first time!'), null);
  assert.equal(screenPost('I want to die')?.crisis, true);
  for (const text of ['', 'x'.repeat(401), 'call me 98765 43210', 'see www.example', 'mail a@b.co', 'you should kys']) {
    assert.equal(screenPost(text)?.crisis, false, text);
  }
});

test('map results are sorted, need a name, and never carry unsafe links', () => {
  const places = toPlaces(
    [
      { type: 'node', id: 1, lat: 13.1, lon: 77.6, tags: { name: 'Far', healthcare: 'psychotherapist', website: 'javascript:alert(1)' } },
      { type: 'way', id: 2, center: { lat: 12.98, lon: 77.6 }, tags: { name: 'Near', 'healthcare:speciality': 'psychiatry', website: 'near.example', phone: '+91 1; +91 2' } },
      { type: 'node', id: 3, lat: 12.97, lon: 77.6, tags: { healthcare: 'psychologist' } },
    ],
    { lat: 12.97, lon: 77.6 }
  );
  assert.deepEqual(places.map((place) => place.name), ['Near', 'Far']);
  assert.equal(places[0].website, 'https://near.example/');
  assert.equal(places[0].phone, '+91 1');
  assert.equal(places[1].website, null);
  assert.deepEqual(blur({ lat: 12.97163, lon: 77.59456 }), { lat: 12.97, lon: 77.59 });
});
