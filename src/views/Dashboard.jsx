import { useEffect, useState } from 'react';
import { DEMO_TOPICS, computeStats, loadSessions } from '../lib/engine.js';
import { Card, Empty, Pill, Stat } from '../components/ui.jsx';

export default function Dashboard({ go, openSession }) {
  const [stats, setStats] = useState(() => computeStats());
  const [sessions, setSessions] = useState(() => loadSessions());

  useEffect(() => { setStats(computeStats()); setSessions(loadSessions()); }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Live Tutor — learn it like a story</h1>
        <p className="text-slate-500">Paste dense textbook text. Get a simple explanation, a live whiteboard drawing, flashcards and a quiz — in the voice you pick.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Sessions" value={stats.sessions} sub="explanations saved" />
        <Stat label="Topics covered" value={stats.topics} sub="different topics" />
        <Stat label="Quizzes taken" value={stats.quizzesTaken} sub="with scores saved" />
        <Stat label="Average quiz score" value={`${stats.avgScorePct}%`} sub={stats.quizzesTaken ? 'across all quizzes' : 'take a quiz to start'} />
      </div>

      <Card title="Start a lesson" action={<button className="btn-primary" onClick={() => go('tutor')}>Open the Tutor →</button>}>
        <div className="grid sm:grid-cols-2 gap-3">
          {DEMO_TOPICS.map((t) => (
            <button key={t.id} onClick={() => go('tutor', t.id)} className="text-left rounded-xl border border-slate-200 p-4 hover:border-amber-400 bg-white">
              <div className="flex items-center gap-2"><span className="font-semibold text-slate-800">{t.title}</span><Pill tone="blue">{t.subject}</Pill></div>
              <p className="text-sm text-slate-500 mt-2 line-clamp-3">{t.original}</p>
              <p className="text-xs text-slate-400 mt-2">{t.sourceNote}</p>
            </button>
          ))}
        </div>
      </Card>

      <Card title="Recent sessions" action={<button className="text-sm font-medium text-amber-600" onClick={() => go('sessions')}>All sessions →</button>}>
        {sessions.length === 0 ? <Empty text="No sessions yet — your first lesson will appear here." /> : (
          <ul className="divide-y divide-slate-100">
            {sessions.slice(0, 5).map((s) => (
              <li key={s.id} className="py-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-slate-800 truncate">{s.title}</div>
                  <div className="text-xs text-slate-400">{new Date(s.createdAt).toLocaleString()} · {s.flashcards?.length || 0} flashcards · {s.quiz?.length || 0} quiz questions</div>
                </div>
                {s.demo && <Pill tone="slate">Demo</Pill>}
                <Pill tone={s.source === 'groq' ? 'green' : 'amber'}>{s.source === 'groq' ? 'Live AI' : 'Offline'}</Pill>
                <button className="text-sm font-medium text-amber-600" onClick={() => openSession(s, 'tutor')}>Open →</button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="How it works">
        <ol className="list-decimal list-inside space-y-1 text-sm text-slate-600">
          <li><b className="text-slate-800">Paste</b> the hard paragraph, or pick a built-in demo.</li>
          <li><b className="text-slate-800">Pick a persona</b> — Caveman, Explain Like I&apos;m 5, Simple English, or Exam Cram.</li>
          <li><b className="text-slate-800">Watch</b> the whiteboard draw the idea step by step, and listen to the voice readout.</li>
          <li><b className="text-slate-800">Lock it in</b> with flashcards and a quick quiz — your score lands in Progress.</li>
          <li><b className="text-slate-800">Add your Groq key</b> in Settings and the tutor explains ANY topic live (model openai/gpt-oss-120b).</li>
        </ol>
      </Card>
    </div>
  );
}
