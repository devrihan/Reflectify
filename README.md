# Reflectify

A mental wellness companion for the web: talk with a voice AI, keep a private diary, follow calming exercises and find a therapist nearby.

**Live site: [reflectify-beta.vercel.app](https://reflectify-beta.vercel.app)**

[![A 14 second tour: checking in, talking to the AI, writing in the diary, a breathing exercise and finding a therapist](docs/preview.gif)](https://reflectify-beta.vercel.app)

| Talk | Diary |
| --- | --- |
| ![Talk](docs/talk.png) | ![Diary](docs/diary.png) |
| **Exercises** | **Therapists** |
| ![Exercises](docs/exercises.png) | ![Therapists](docs/therapists.png) |

## Features
- **Voice and text companion** with a live transcript
- **Crisis support:** helplines appear when someone may be at risk, and are always one click away
- **Mood check-in** with a 14 or 30 day chart
- **Diary** with six fonts, a calendar coloured by mood, search, tags, prompts, export and an optional PIN
- **Conversation summaries** saved to the diary when you ask for one
- **15 exercises:** breathing, grounding, guided steps and sleep sounds
- **Articles** on anxiety, sleep, burnout, therapy, loneliness and helping a friend
- **Therapists** near you, and online services
- **Community** without an email or name, with a moderation queue

Reflectify is not medical care, and is for adults aged 18 and over.

## How it works
- **Built with** React, TypeScript, Vite and Tailwind, with small serverless functions in `api/`.
- **Voice:** the browser streams microphone audio straight to Gemini Live over a WebSocket. The server only issues a single-use token with the prompt, voice and tools locked inside it, so the API key never reaches the browser.
- **Diary:** entries stay in the browser. With a PIN they are encrypted with AES-GCM, using a key derived with PBKDF2.
- **Crisis check:** a phrase list in the browser and a tool the model can call. It can miss things, so helplines are on every page.
- **Therapist search:** OpenStreetMap data. Your location is rounded to about 1 km before it is sent.
- **Community:** Postgres. Members have a recovery code, stored only as a hash. The site's database login can't make moderators or edit posts.

## Run it
1. `npm install`
2. Copy `.env.example` to `.env.local` and add a key from [Google AI Studio](https://aistudio.google.com/apikey)
3. `npm run dev`

The community uses a small Postgres in `.data` while developing. Checks: `npm test`, `npm run typecheck`, `npm run lint`.

## Deploy
The site needs a host that runs the functions in `api/`, such as Vercel. Set:
- `GEMINI_API_KEY`. On the free tier Google may review conversations, and the site tells people so before they start. Set `VITE_GEMINI_PAID_TIER` to `true` only for a paid key.
- `DATABASE_URL`, any Postgres, and `DATABASE_CA` if it uses its own certificate, as Supabase does. Create the tables with `npm run db:setup`. To share a database with another app, give the site a restricted login (`db/app-login.sql`) and pass the owner's address to the setup script as `SETUP_DATABASE_URL`, with the certificate's path in `DATABASE_CA_FILE`.

By default people see only their own community posts, which are deleted after a day. `COMMUNITY_SHARED=true` lets everyone read them, and then someone has to check reports daily: join on the site, copy your member ID from "Your membership", run `npm run db:setup -- --moderator <id>` and open `#moderate`.
