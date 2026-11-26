# Real-time Speech to Text (Hindi + English)

A web app that transcribes speech **live** while you talk, including mixed Hindi and English (Hinglish).
Transcriptions are stored in MySQL and managed from a dashboard (create, read, update, delete).

**Live demo:** _coming soon_

## Features
- Click the mic and speak: text appears in real time (grey = still being spoken, white = finalised)
- Multilingual with automatic language detection (Hindi, English and mixed speech)
- Transcript saved to MySQL when you stop
- Dashboard: history, search, edit, delete, copy, "load more" pagination
- Auto-stops before Gemini's 10 minute live-session limit; friendly errors on quota or disconnect

## How it works

```
Browser (React)                  Node.js backend                   Gemini Live API
┌────────────────┐  PCM16 audio  ┌──────────────────┐   audio    ┌──────────────────┐
│ Mic + Worklet  │ ────────────► │ WebSocket relay  │ ─────────► │ gemini-3.5-      │
│ (16 kHz PCM)   │ ◄──────────── │ /ws/transcribe   │ ◄───────── │ transcribe-live  │
│ Live text UI   │ partial/final └────────┬─────────┘    text    └──────────────────┘
└───────┬────────┘                        │ on stop: INSERT
        │ REST (CRUD)                     ▼
        └────────────────────────►     MySQL
```

1. An `AudioWorklet` captures the mic, downsamples to 16 kHz and converts to 16-bit PCM in 100 ms chunks.
2. Chunks stream over a WebSocket to the Node server, which relays them to Gemini Live.
   The relay keeps the API key off the browser.
3. Gemini streams back partial and final text, which the server forwards to the UI.
4. On stop, the server saves the final transcript to MySQL. The dashboard uses a normal REST API.

## Tech stack
- **Frontend:** React (Vite), Tailwind CSS
- **Backend:** Node.js, Express 5, `ws`
- **Database:** MySQL (`mysql2`)
- **Speech to text:** Gemini Live API (`gemini-3.5-transcribe-live`)

## Run locally

Requirements: Node 20+, a MySQL server, and a free [Gemini API key](https://aistudio.google.com/apikey).

```bash
git clone <this-repo> && cd <this-repo>

# backend
cd backend
cp .env.example .env        # then fill in DB_PASSWORD and GEMINI_API_KEY
npm install
npm run db:init             # creates the database and table
npm run dev                 # http://localhost:5000

# frontend (second terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173 (proxies /api and /ws to the backend)
```

### Environment variables (`backend/.env`)
| Name | Purpose |
|---|---|
| `PORT` | Server port (default 5000) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection |
| `DB_SSL` | `true` for cloud MySQL that requires SSL |
| `GEMINI_API_KEY` | Gemini API key (server side only) |
| `GEMINI_MODEL` | Optional model override |

## API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/transcriptions` | Create `{ text, language?, duration? }` |
| GET | `/api/transcriptions?search=&limit=&offset=` | List, newest first |
| GET | `/api/transcriptions/:id` | Get one |
| PUT | `/api/transcriptions/:id` | Update `{ text }` |
| DELETE | `/api/transcriptions/:id` | Delete |

### WebSocket `/ws/transcribe`
- client sends `{type:'start'}`, then binary PCM16 chunks, then `{type:'stop'}`
- server sends `ready`, `partial`, `final`, `stopped` (with the saved row) or `error`

## Deploy
The backend serves the built frontend, so one service hosts everything.
Build command: `npm run build`. Start command: `npm start`.
Set the environment variables above, and run `npm run db:init` once against the cloud database.
The browser microphone requires HTTPS, which hosting platforms provide.

## Project structure
```
backend/   Express API, WebSocket relay, MySQL access, SQL schema
frontend/  React app, mic hook, AudioWorklet
```

## Notes and limitations
- Gemini live sessions last up to 10 minutes, so recordings auto-stop at 9.5 minutes.
- English words inside Hindi sentences may be transcribed in Devanagari script.
- Free-tier Gemini quotas apply.
