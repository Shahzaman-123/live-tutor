import { useEffect, useState } from 'react';
import { computeStats, loadQuizAttempts, loadSessions } from '../lib/engine.js';
import { Card, Empty, Stat } from '../components/ui.jsx';

export default function Stats({ openSession }) {
  const [stats, setStats] = useState(() => computeStats());
  const [attempts, setAttempts] = useState(() => loadQuizAttempts());
  const [sessions, setSessions] = useState(() => loadSessions());

  useEffect(() => {
    setStats(computeStats());
    setAttempts(loadQuizAttempts());
    setSessions(loadSessions());
  }, []);

  const byTopic = {};
  for (const s of sessions) byTopic[s.subject || 'General'] = (byTopic[s.subject || 'General'] || 0) + 1;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Progress</h1>
        <p className="text-slate-500">What you have covered, and how the quizzes are going.</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Sessions" value={stats.sessions} sub="lessons saved" />
        <Stat label="Topics covered" value={stats.topics} sub="different topics" />
        <Stat label="Quizzes taken" value={stats.quizzesTaken} sub="attempts recorded" />
        <Stat label="Average score" value={`${stats.avgScorePct}%`} sub={stats.quizzesTaken ? 'across all attempts' : 'no quiz yet'} />
      </div>

      <Card title="Sessions by subject">
        {Object.keys(byTopic).length === 0 ? <Empty text="No sessions yet." /> : (
          <ul className="space-y-2">
            {Object.entries(byTopic).map(([subject, n]) => (
              <li key={subject} className="flex items-center gap-3 text-sm">
                <span className="w-32 font-medium text-slate-700">{subject}</span>
                <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-amber-500" style={{ width: `${(n / Math.max(...Object.values(byTopic))) * 100}%` }} /></div>
                <span className="text-slate-500 w-8 text-right">{n}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Quiz history">
        {attempts.length === 0 ? <Empty text="No quiz attempts yet — take a quiz from any lesson." /> : (
          <ul className="divide-y divide-slate-100">
            {attempts.slice(0, 20).map((a, i) => {
              const s = sessions.find((x) => x.id === a.sessionId);
              return (
                <li key={i} className="py-2.5 flex items-center gap-3 text-sm">
                  <span className="font-medium text-slate-800 flex-1 truncate">{s ? s.title : 'Lesson'}</span>
                  <span className={`font-bold ${a.score / a.total >= 0.7 ? 'text-emerald-600' : 'text-amber-600'}`}>{a.score}/{a.total}</span>
                  <span className="text-slate-400">{new Date(a.at).toLocaleString()}</span>
                  {s && <button className="text-amber-600 font-medium" onClick={() => openSession(s, 'quiz')}>Retake →</button>}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
