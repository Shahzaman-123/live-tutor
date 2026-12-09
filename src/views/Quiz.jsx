import { useState } from 'react';
import { recordQuizAttempt } from '../lib/engine.js';
import { Card, Empty } from '../components/ui.jsx';

export default function Quiz({ lesson, go }) {
  const [answers, setAnswers] = useState({});
  const [finished, setFinished] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!lesson) {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold text-slate-800">Quick quiz</h1>
        <Empty text="No lesson loaded. Generate a lesson in the Tutor, or open a saved session, to take its quiz here." />
        <button className="btn-primary" onClick={() => go('tutor')}>Open the Tutor →</button>
      </div>
    );
  }

  const total = lesson.quiz.length;
  const score = lesson.quiz.reduce((a, q, i) => a + (answers[i] === q.answer ? 1 : 0), 0);
  const answered = Object.keys(answers).length;

  const finish = () => {
    setFinished(true);
    if (!saved) {
      recordQuizAttempt(lesson.id, score, total);
      setSaved(true);
    }
  };

  const retry = () => { setAnswers({}); setFinished(false); setSaved(false); };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Quick quiz</h1>
        <p className="text-slate-500">{lesson.title} — {total} questions · answered {answered}/{total}</p>
      </div>

      {finished && (
        <Card title={`Your score: ${score} / ${total}`}>
          <p className="text-slate-600">
            {score === total ? 'Perfect — you have got this topic down.' : score >= Math.ceil(total * 0.7) ? 'Strong work — re-read the one you missed and it will stick.' : 'Good start — flip through the flashcards, then retry the quiz.'}
          </p>
          <p className="text-sm text-slate-400 mt-1">Score saved to your Progress.</p>
          <div className="mt-3 flex gap-2">
            <button className="btn-primary" onClick={retry}>Retry quiz</button>
            <button className="btn-secondary" onClick={() => go('flashcards')}>Review flashcards</button>
          </div>
        </Card>
      )}

      {lesson.quiz.map((q, i) => {
        const picked = answers[i];
        const showResult = picked !== undefined;
        return (
          <Card key={i} title={`Question ${i + 1}`}>
            <p className="font-medium text-slate-800">{q.q}</p>
            <div className="mt-3 grid gap-2">
              {q.options.map((opt, oi) => {
                const isCorrect = oi === q.answer;
                const isPicked = picked === oi;
                let cls = 'border-slate-200 bg-white hover:border-amber-400';
                if (showResult && isCorrect) cls = 'border-emerald-500 bg-emerald-50';
                else if (showResult && isPicked) cls = 'border-red-400 bg-red-50';
                return (
                  <button key={oi} disabled={showResult} onClick={() => setAnswers((a) => ({ ...a, [i]: oi }))}
                    className={`text-left rounded-lg border px-3 py-2.5 text-sm ${cls}`}>
                    <span className="font-semibold mr-2">{String.fromCharCode(65 + oi)}.</span>{opt}
                    {showResult && isCorrect && <span className="ml-2 text-emerald-700 font-semibold">✓ Correct</span>}
                    {showResult && isPicked && !isCorrect && <span className="ml-2 text-red-600 font-semibold">✗ Not this one</span>}
                  </button>
                );
              })}
            </div>
            {showResult && picked !== q.answer && (
              <p className="text-sm text-slate-500 mt-2">Correct answer: <b className="text-slate-800">{q.options[q.answer]}</b></p>
            )}
          </Card>
        );
      })}

      {!finished && (
        <button className="btn-primary" onClick={finish} disabled={answered < total}>
          {answered < total ? `Answer all ${total} questions to finish (${answered}/${total})` : 'Finish quiz — see my score'}
        </button>
      )}
    </div>
  );
}
