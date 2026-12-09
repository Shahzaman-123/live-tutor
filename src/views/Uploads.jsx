import { useState } from 'react';
import { deleteHistory, loadHistory } from '../lib/engine.js';
import { Card, Empty } from '../components/ui.jsx';

export default function Uploads({ go, loadIntoTutor }) {
  const [history, setHistory] = useState(() => loadHistory());

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Uploads — paste history</h1>
        <p className="text-slate-500">Every text you pasted into the Tutor, newest first. Reuse one with a tap, or delete it.</p>
      </div>
      <Card title={`${history.length} pasted texts`}>
        {history.length === 0 ? <Empty text="Nothing pasted yet — your pasted texts will collect here." /> : (
          <ul className="divide-y divide-slate-100">
            {history.map((h) => (
              <li key={h.id} className="py-3">
                <p className="text-sm text-slate-700 line-clamp-3">{h.text}</p>
                <div className="mt-2 flex items-center gap-3 text-xs text-slate-400">
                  <span>{new Date(h.at).toLocaleString()}</span>
                  <span>{h.text.length} characters</span>
                  <button className="text-amber-600 font-medium text-sm" onClick={() => loadIntoTutor(h.text)}>Use this text →</button>
                  <button className="text-red-500 font-medium text-sm" onClick={() => { deleteHistory(h.id); setHistory(loadHistory()); }}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
