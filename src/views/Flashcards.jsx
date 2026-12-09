import { useMemo, useState } from 'react';
import { Card, Empty } from '../components/ui.jsx';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function Flashcards({ lesson, go }) {
  const [order, setOrder] = useState(() => lesson ? lesson.flashcards.map((_, i) => i) : []);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState({});

  const cards = useMemo(() => {
    if (!lesson) return [];
    return order.map((i) => lesson.flashcards[i]);
  }, [lesson, order]);

  if (!lesson) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold text-slate-800">Flashcards</h1>
        <Empty text="No lesson loaded. Generate a lesson in the Tutor, or open a saved session, to see its flashcards here." />
        <button className="btn-primary" onClick={() => go('tutor')}>Open the Tutor →</button>
      </div>
    );
  }

  const card = cards[idx];
  const knownCount = Object.values(known).filter(Boolean).length;

  const mark = (v) => {
    setKnown((k) => ({ ...k, [order[idx]]: v }));
    setFlipped(false);
    setIdx((i) => Math.min(i + 1, cards.length - 1));
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Flashcards</h1>
        <p className="text-slate-500">{lesson.title} — {cards.length} cards · {knownCount} marked known</p>
      </div>
      <Card title={`Card ${idx + 1} of ${cards.length}`}>
        <button onClick={() => setFlipped(!flipped)} className="w-full text-left rounded-xl border-2 border-amber-300 bg-amber-50 p-8 min-h-44">
          <div className="text-xs uppercase tracking-wide text-amber-600 mb-2">{flipped ? 'Answer — tap to flip back' : 'Question — tap to reveal'}</div>
          <div className="text-xl font-semibold text-slate-800">{flipped ? card.back : card.front}</div>
        </button>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={() => { setIdx((i) => Math.max(i - 1, 0)); setFlipped(false); }} disabled={idx === 0}>← Previous</button>
          <button className="btn-secondary" onClick={() => { setIdx((i) => Math.min(i + 1, cards.length - 1)); setFlipped(false); }} disabled={idx === cards.length - 1}>Next →</button>
          <button className="btn-secondary" onClick={() => { setOrder(shuffle(order)); setIdx(0); setFlipped(false); }}>Shuffle deck</button>
          <div className="flex-1" />
          <button className="btn-primary" onClick={() => mark(true)}>I knew it ✓</button>
          <button className="btn-secondary" onClick={() => mark(false)}>Still learning</button>
        </div>
        <div className="mt-3 h-2 bg-slate-200 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${((idx + 1) / cards.length) * 100}%` }} />
        </div>
      </Card>
      <Card title="All cards in this deck">
        <ul className="space-y-2">
          {lesson.flashcards.map((f, i) => (
            <li key={i} className="text-sm border border-slate-200 rounded-lg p-3 flex gap-2">
              <span className="font-medium text-slate-800">{f.front}</span>
              <span className="text-slate-400">→</span>
              <span className="text-slate-600">{f.back}</span>
              {known[i] === true && <span className="ml-auto text-emerald-600 text-xs font-semibold">KNOWN</span>}
              {known[i] === false && <span className="ml-auto text-amber-600 text-xs font-semibold">LEARNING</span>}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
