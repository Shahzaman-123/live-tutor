import { useState } from 'react';
import { deleteSession, escapeHtml, loadSessions, renameSession } from '../lib/engine.js';
import { Card, Empty, Pill } from '../components/ui.jsx';

function exportSessionHtml(s) {
  const rows = (items, cols) => items.map((x) => `<tr>${cols.map((c) => `<td>${escapeHtml(x[c])}</td>`).join('')}</tr>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(s.title)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:800px;margin:32px auto;padding:0 16px;color:#1f2937}h1{font-size:24px}h2{font-size:18px;margin-top:28px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:14px}th{background:#f1f5f9}.orig{background:#f8fafc;padding:12px;border:1px solid #e2e8f0}.simp{background:#fffbeb;padding:12px;border:1px solid #fde68a;white-space:pre-wrap}.meta{color:#64748b;font-size:13px}</style></head>
<body><h1>${escapeHtml(s.title)}</h1><p class="meta">${escapeHtml(s.subject || '')} · ${escapeHtml(s.persona || '')} · ${escapeHtml(new Date(s.createdAt).toLocaleString())} · ${s.source === 'groq' ? 'Live AI (Groq)' : 'Offline demo'}</p>
<h2>Original text</h2><div class="orig">${escapeHtml(s.original)}</div>
<h2>Simplified explanation</h2><div class="simp">${escapeHtml(s.simplified)}</div>
<h2>Flashcards</h2><table><tr><th>Question</th><th>Answer</th></tr>${rows(s.flashcards || [], ['front', 'back'])}</table>
<h2>Quiz</h2><table><tr><th>Question</th><th>Correct answer</th></tr>${(s.quiz || []).map((q) => `<tr><td>${escapeHtml(q.q)}</td><td>${escapeHtml(q.options[q.answer])}</td></tr>`).join('')}</table>
<p class="meta">Made with Live Tutor — Studley-style AI tutor.</p></body></html>`;
}

export default function Sessions({ openSession, refreshKey }) {
  const [sessions, setSessions] = useState(() => loadSessions());
  const [editing, setEditing] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  const reload = () => setSessions(loadSessions());

  const doExport = (s) => {
    const blob = new Blob([exportSessionHtml(s)], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${s.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 60) || 'session'}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const doPrint = (s) => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(exportSessionHtml(s));
    w.document.close();
    w.focus();
    w.print();
  };

  return (
    <div className="space-y-5" key={refreshKey}>
      <div>
        <h1 className="text-2xl font-bold text-slate-800">My Sessions</h1>
        <p className="text-slate-500">Every lesson you generated — open it, rename it, export it, or delete it. Stored only in this browser.</p>
      </div>
      {sessions.length === 0 ? <Empty text="No sessions yet. Generate your first lesson in the Tutor." /> : (
        <div className="grid gap-4">
          {sessions.map((s) => (
            <Card key={s.id} title={editing === s.id ? 'Rename session' : s.title}>
              {editing === s.id ? (
                <div className="flex gap-2">
                  <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} maxLength={120}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  <button className="btn-primary" onClick={() => { if (editTitle.trim()) { renameSession(s.id, editTitle.trim()); setEditing(null); reload(); } }}>Save</button>
                  <button className="btn-secondary" onClick={() => setEditing(null)}>Cancel</button>
                </div>
              ) : (
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                    <span>{s.subject}</span>·<span>{s.persona}</span>·<span>{new Date(s.createdAt).toLocaleString()}</span>
                    {s.demo && <Pill tone="slate">Demo</Pill>}
                    <Pill tone={s.source === 'groq' ? 'green' : 'amber'}>{s.source === 'groq' ? 'Live AI' : 'Offline'}</Pill>
                    <span>· {s.flashcards?.length || 0} flashcards · {s.quiz?.length || 0} quiz questions</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-2 line-clamp-2">{s.simplified}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button className="btn-primary" onClick={() => openSession(s, 'tutor')}>Open lesson</button>
                    <button className="btn-secondary" onClick={() => openSession(s, 'flashcards')}>Flashcards</button>
                    <button className="btn-secondary" onClick={() => openSession(s, 'quiz')}>Quiz</button>
                    <button className="btn-secondary" onClick={() => doExport(s)}>Export HTML</button>
                    <button className="btn-secondary" onClick={() => doPrint(s)}>Print</button>
                    <button className="btn-secondary" onClick={() => { setEditing(s.id); setEditTitle(s.title); }}>Rename</button>
                    {confirmDelete === s.id ? (
                      <>
                        <button className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white" onClick={() => { deleteSession(s.id); setConfirmDelete(null); reload(); }}>Delete for real</button>
                        <button className="btn-secondary" onClick={() => setConfirmDelete(null)}>Keep it</button>
                      </>
                    ) : (
                      <button className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-600" onClick={() => setConfirmDelete(s.id)}>Delete</button>
                    )}
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
