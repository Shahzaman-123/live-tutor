# Live Tutor — Studley-style AI tutor (local build)

**Built:** 9 Dec 2026, 06:00 PKT run of the daily SaaS build routine.
**Order:** Shahzaman, 8 Dec 2026 21:39 PKT, via brother Shahzaib's forwarded reel (@simstudyhacks, Studley AI "Live Tutor", 23.6k likes / 8,529 shares in 16h).
**Replaces:** today's slot — PROMPT 15 "Rickshaw Fleet Theka Ledger" is deferred to 10 Dec 2026.

## What it is

A student tool that turns dense textbook text into a simple, persona-styled
spoken explanation WITH a live whiteboard drawing — the Studley "Live Tutor"
idea from the reel, rebuilt as a full system (big-app standard, 10+ modules).

## Modules

1. **Dashboard** — sessions, topics covered, quizzes taken, average score; demo-topic shortcuts.
2. **Live Tutor** — paste text or pick a built-in demo; persona picker (Caveman / Explain Like I'm 5 / Simple English / Exam Cram); real Groq call (model `openai/gpt-oss-120b`, key from Settings, never in code) returning simplified text + whiteboard drawing script; offline demo engine fallback.
3. **Animated whiteboard** — canvas draws the steps live, hand-drawn style; Play / Pause / Next step / Replay + progress bar.
4. **Voice readout** — browser SpeechSynthesis, play/stop, speed control in Settings.
5. **Before/after panel** — original complex sentence vs simplified version, side by side.
6. **Flashcards** — auto-generated per lesson; flip, shuffle, mark known/learning.
7. **Quick quiz** — 4 MCQs per lesson, instant right/wrong, score saved.
8. **My Sessions** — saved lessons, full CRUD (rename, delete, reopen), export as clean printable HTML, print.
9. **Progress/Stats** — topics covered, quizzes taken, average score, quiz history, sessions by subject.
10. **Settings** — Groq API key field (localStorage only), voice speed, default persona, Test Groq connection.
11. **Uploads** — paste history (reuse / delete).

## Built-in demos

- **Alcohol/ethanol** — the reel's example ("Liver say: ah, poison. Liver smash alcohol. Make safe. Then, pee time.").
- **Physics** — solenoid energy density u = B²/2μ₀ (his 8 Dec study topic).

## Data & security

- Storage: localStorage only, no server DB in v1.
- No API key in code — verified by `scripts/verify.mjs` (secrets scan).
- No `dangerouslySetInnerHTML` — user text is rendered as React text; exports escape HTML.
- Groq key lives in the browser's localStorage, entered by the user in Settings.

## Verify

```
node scripts/verify.mjs   # engine + store + Groq request shape + secrets scan
npm run build             # vite production build
```

## Deploy

- GitHub: https://github.com/Shahzaman-123/live-tutor (repo to be created)
- Cloudflare Workers (static assets): `python3 deploy-cloudflare.py`
  — workers.dev toggle must be on (dashboard); caterer-command's toggle is already on, this worker reuses the same account.
