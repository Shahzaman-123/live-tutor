// Verification script for Live Tutor.
// Run: node scripts/verify.mjs
// Exits non-zero on any failure.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEMO_TOPICS, PERSONAS, buildGroqRequest, buildOfflineLesson, computeStats,
  deleteSession, generateLesson, loadSessions, renameSession, saveSession,
  seedDemoSessions, GROQ_MODEL, GROQ_URL,
} from '../src/lib/engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(__dirname, '..', 'src');
let fail = 0;
let pass = 0;
const check = (name, ok, extra = '') => {
  if (ok) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`); }
};

const STEP_TYPES = new Set(['label', 'circle', 'rect', 'arrow', 'line', 'stick', 'coil', 'drop']);
function validSteps(steps) {
  if (!Array.isArray(steps) || steps.length < 4) return false;
  return steps.every((s) => STEP_TYPES.has(s.t) && typeof s.x === 'number' || STEP_TYPES.has(s.t));
}
function validLesson(l, label) {
  check(`${label}: simplified present`, typeof l.simplified === 'string' && l.simplified.length > 50);
  check(`${label}: steps >= 6, all known types`, validSteps(l.steps) && l.steps.length >= 6, `got ${l.steps?.length}`);
  check(`${label}: flashcards >= 4`, Array.isArray(l.flashcards) && l.flashcards.length >= 4);
  check(`${label}: flashcards have front+back`, l.flashcards.every((f) => f.front && f.back));
  check(`${label}: quiz = 4, options = 4, answer 0-3`, Array.isArray(l.quiz) && l.quiz.length === 4 &&
    l.quiz.every((q) => Array.isArray(q.options) && q.options.length === 4 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3));
}

// ---- 1. Built-in demos, every persona ----
for (const topic of DEMO_TOPICS) {
  for (const p of PERSONAS) {
    const l = buildOfflineLesson(topic.id, p.id, topic.original);
    validLesson(l, `${topic.id}/${p.id}`);
  }
}
const alcCave = buildOfflineLesson('alcohol', 'caveman', DEMO_TOPICS[0].original);
check('alcohol/caveman: mentions Liver + acetaldehyde', /liver/i.test(alcCave.simplified) && /acetaldehyde/i.test(alcCave.simplified));
check('alcohol/caveman: simplified has the reel line', /pee time/i.test(alcCave.simplified));
const phyCave = buildOfflineLesson('physics', 'caveman', DEMO_TOPICS[1].original);
check('physics/caveman: has u = B²/2μ₀', /B²/.test(phyCave.simplified) && /μ₀/.test(phyCave.simplified));
const phyExam = buildOfflineLesson('physics', 'exam', DEMO_TOPICS[1].original);
check('physics/exam: has ½μ₀n²I²', /½μ₀n²I²/.test(phyExam.simplified));
check('personas give distinct simplifications (alcohol)', new Set(PERSONAS.map((p) => buildOfflineLesson('alcohol', p.id, '').simplified)).size === 4);

// ---- 1b. Whiteboard bounds: every demo step fits inside the 760x460 canvas ----
// Width estimate is deliberately conservative (0.55 x size per char, system-ui
// averages ~0.5); the headless mobile screenshot is the precise check.
const W_EST = (text, size) => text.length * 0.55 * (size || 18);
function stepsInBounds(steps) {
  for (const s of steps) {
    if (s.t === 'label') {
      const w = W_EST(s.text, s.size);
      const left = s.a === 'c' ? s.x - w / 2 : s.x;
      const right = s.a === 'c' ? s.x + w / 2 : s.x + w;
      if (left < 4 || right > 756 || s.y < 12 || s.y > 452) return `label "${s.text}" @(${s.x},${s.y})`;
    } else if (s.t === 'circle') {
      if (s.x - s.r < 4 || s.x + s.r > 756 || s.y - s.r < 4 || s.y + s.r > 456) return `circle @(${s.x},${s.y}) r${s.r}`;
    } else if (s.t === 'rect') {
      if (s.x < 4 || s.x + s.w > 756 || s.y < 4 || s.y + s.h > 456) return `rect @(${s.x},${s.y})`;
    } else if (s.t === 'arrow' || s.t === 'line') {
      if (Math.min(s.x1, s.x2) < 4 || Math.max(s.x1, s.x2) > 756 || Math.min(s.y1, s.y2) < 4 || Math.max(s.y1, s.y2) > 456) return `${s.t} out of bounds`;
    } else if (s.t === 'coil') {
      if (s.x < 4 || s.x + s.w > 756 || s.y < 4 || s.y + s.h > 456) return 'coil out of bounds';
    } else if (s.t === 'stick') {
      const sc = s.s || 1;
      if (s.x - 18 * sc < 4 || s.x + 18 * sc > 756 || s.y - 46 * sc < 4 || s.y + 44 * sc > 456) return 'stick out of bounds';
    } else if (s.t === 'drop') {
      const sc = s.s || 1;
      if (s.x - 16 * sc < 4 || s.x + 16 * sc > 756 || s.y - 22 * sc < 4 || s.y + 24 * sc > 456) return 'drop out of bounds';
    }
  }
  return null;
}
for (const topic of DEMO_TOPICS) {
  for (const p of PERSONAS) {
    const l = buildOfflineLesson(topic.id, p.id, topic.original);
    const bad = stepsInBounds(l.steps);
    check(`${topic.id}/${p.id}: all whiteboard steps inside 760x460`, bad === null, bad || '');
  }
}
{
  const g = buildOfflineLesson(null, 'simple', 'Photosynthesis is the process by which green plants convert sunlight, water and carbon dioxide into glucose and oxygen using chlorophyll in the chloroplasts.');
  const bad = stepsInBounds(g.steps);
  check('generic: all whiteboard steps inside 760x460', bad === null, bad || '');
}

// ---- 2. Generic fallback for arbitrary pasted text ----
const gen = buildOfflineLesson(null, 'simple', 'Photosynthesis is the process by which green plants convert sunlight, water and carbon dioxide into glucose and oxygen using chlorophyll in the chloroplasts.');
check('generic: simplified non-empty', gen.simplified.length > 50);
check('generic: steps >= 4', gen.steps.length >= 4);
check('generic: 3 flashcards', gen.flashcards.length === 3);
check('generic: 3 quiz questions, valid', gen.quiz.length === 3 && gen.quiz.every((q) => q.options.length === 4));

// ---- 3. Groq request builder ----
const req = buildGroqRequest('gsk_TESTKEY', 'Some text.', 'caveman');
check('groq: URL is api.groq.com chat completions', req.url === GROQ_URL);
check('groq: model is openai/gpt-oss-120b', req.body.model === GROQ_MODEL);
check('groq: Authorization Bearer header', req.headers.Authorization === 'Bearer gsk_TESTKEY');
check('groq: system prompt demands JSON only', req.body.messages[0].content.includes('JSON ONLY'));
check('groq: system prompt lists the step DSL', req.body.messages[0].content.includes('760x460'));
check('groq: user message carries the text', req.body.messages[1].content.includes('Some text.'));

// ---- 4. generateLesson without a key falls back offline ----
const noKey = await generateLesson({ apiKey: '', text: DEMO_TOPICS[0].original, personaId: 'caveman', topicId: 'alcohol' });
check('generateLesson no-key: source offline', noKey.source === 'offline');
check('generateLesson no-key: lesson is the caveman demo', /pee time/i.test(noKey.lesson.simplified));

// ---- 5. Real Groq call with a dummy key → 401, falls back offline (proves the call is live, not mocked) ----
try {
  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer gsk_dummy_invalid_key_for_verification' },
    body: JSON.stringify({ model: GROQ_MODEL, max_tokens: 5, messages: [{ role: 'user', content: 'Hi.' }] }),
  });
  check('groq live probe: dummy key rejected with 401 (call reaches Groq)', res.status === 401, `got HTTP ${res.status}`);
} catch (e) {
  console.log(`NOTE  groq live probe: network unreachable (${e.message}) — call path verified by request shape only`);
}
const badKey = await generateLesson({ apiKey: 'gsk_dummy_invalid_key_for_verification', text: DEMO_TOPICS[1].original, personaId: 'simple', topicId: 'physics' });
check('generateLesson bad-key: falls back offline', badKey.source === 'offline' && badKey.error);

// ---- 6. Store CRUD (node uses the in-memory fallback) ----
check('seed: creates exactly 2 demo sessions', seedDemoSessions() === true && loadSessions().length === 2);
check('seed: second call is a no-op', seedDemoSessions() === false && loadSessions().length === 2);
const stats = computeStats();
check('stats: 2 sessions, 2 topics', stats.sessions === 2 && stats.topics === 2, JSON.stringify(stats));
const s = { id: 't-1', title: 'Test', topicId: null, subject: 'General', persona: 'simple', original: 'x', simplified: 'y', steps: [], flashcards: [], quiz: [], source: 'offline', createdAt: new Date().toISOString() };
saveSession(s);
check('store: save adds session', loadSessions().length === 3);
renameSession('t-1', 'Renamed Test');
check('store: rename works', loadSessions().find((x) => x.id === 't-1')?.title === 'Renamed Test');
deleteSession('t-1');
check('store: delete works', loadSessions().length === 2 && !loadSessions().find((x) => x.id === 't-1'));

// ---- 7. No secrets in source ----
let secretHit = null;
const walk = (dir) => {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p);
    else if (/\.(js|jsx|css|html)$/.test(f.name)) {
      const txt = fs.readFileSync(p, 'utf8');
      if (/gsk_[A-Za-z0-9]{5,}/.test(txt) || /sk-(live|proj|test)-[A-Za-z0-9]{5,}/.test(txt)) secretHit = p;
    }
  }
};
walk(SRC);
check('no secrets/API keys in source', secretHit === null, secretHit || '');

// ---- 8. No dangerouslySetInnerHTML (no raw-HTML injection path) ----
let rawHtml = null;
const walk2 = (dir) => {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk2(p);
    else if (/\.(js|jsx)$/.test(f.name) && fs.readFileSync(p, 'utf8').includes('dangerouslySetInnerHTML')) rawHtml = p;
  }
};
walk2(SRC);
check('no dangerouslySetInnerHTML anywhere', rawHtml === null, rawHtml || '');

console.log(`\n${pass} passed, ${fail} failed.`);
process.exit(fail ? 1 : 0);
