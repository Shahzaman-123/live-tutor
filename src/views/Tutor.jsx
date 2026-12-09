import { useEffect, useRef, useState } from 'react';
import { DEMO_TOPICS, PERSONAS, addHistory, generateLesson, loadSettings, saveSession } from '../lib/engine.js';
import { Whiteboard } from '../components/Whiteboard.jsx';
import { Card, Empty, Pill } from '../components/ui.jsx';

function speak(text, rate, onEnd) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = rate || 1;
  u.onend = onEnd;
  window.speechSynthesis.speak(u);
  return true;
}

export default function Tutor({ settings, current, initialTopic, prefillText, onLessonReady, openSession }) {
  const startTopic = current?.topicId || initialTopic || 'alcohol';
  const startText = prefillText || current?.original
    || DEMO_TOPICS.find((d) => d.id === startTopic)?.original || DEMO_TOPICS[0].original;
  const [topicId, setTopicId] = useState(prefillText ? 'custom' : startTopic);
  const [text, setText] = useState(startText);
  const [persona, setPersona] = useState(settings.defaultPersona || 'simple');
  const [lesson, setLesson] = useState(current || null);
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const [saving, setSaving] = useState(false);
  const savedRef = useRef(current?.id || null);

  useEffect(() => {
    if (current) {
      setLesson(current);
      setTopicId(current.topicId || 'custom');
      setText(current.original || '');
      setPersona(current.persona || 'simple');
      savedRef.current = current.id;
    }
  }, [current]);

  const pickTopic = (id) => {
    const t = DEMO_TOPICS.find((d) => d.id === id);
    setTopicId(id);
    if (t) setText(t.original);
    setLesson(null);
    savedRef.current = null;
  };

  const generate = async () => {
    const clean = text.trim();
    if (clean.length < 20) { setNotice({ tone: 'red', text: 'Paste at least a sentence or two of textbook text first.' }); return; }
    if (clean.length > 8000) { setNotice({ tone: 'red', text: 'Text is too long — keep it under 8,000 characters.' }); return; }
    if (generating) return; // double-submit protection
    setGenerating(true);
    setNotice(null);
    const s = loadSettings();
    const result = await generateLesson({ apiKey: s.groqKey, text: clean, personaId: persona, topicId: topicId === 'custom' ? null : topicId });
    const topic = DEMO_TOPICS.find((d) => d.id === topicId);
    const session = {
      id: savedRef.current || `s-${Date.now()}`,
      title: topic ? `${topic.title} — ${PERSONAS.find((p) => p.id === persona)?.name}` : (clean.slice(0, 48) + (clean.length > 48 ? '…' : '')),
      topicId: topicId === 'custom' ? null : topicId,
      subject: topic?.subject || 'General',
      persona,
      original: clean,
      ...result.lesson,
      source: result.source,
      demo: !!topic,
      createdAt: new Date().toISOString(),
    };
    saveSession(session);
    savedRef.current = session.id;
    addHistory(clean, session.topicId);
    setLesson(session);
    setGenerating(false);
    setNotice(result.error
      ? { tone: 'amber', text: result.error }
      : { tone: 'green', text: result.source === 'groq' ? 'Live AI lesson — Groq explained and drew this.' : 'Offline demo lesson ready. Add your Groq key in Settings for live AI lessons on any topic.' });
    if (onLessonReady) onLessonReady(session);
  };

  const toggleVoice = () => {
    if (speaking) {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (!lesson) return;
    const ok = speak(lesson.simplified, settings.voiceRate || 1, () => setSpeaking(false));
    if (ok) setSpeaking(true);
    else setNotice({ tone: 'amber', text: 'Voice readout is not available in this browser.' });
  };

  const saveNow = () => {
    if (!lesson || saving) return;
    setSaving(true);
    saveSession({ ...lesson, createdAt: lesson.createdAt || new Date().toISOString() });
    setTimeout(() => setSaving(false), 600);
    setNotice({ tone: 'green', text: 'Session saved to My Sessions.' });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Live Tutor</h1>
        <p className="text-slate-500">Paste hard textbook text. Pick a persona. The tutor explains it simply — and draws it live on the whiteboard.</p>
      </div>

      <Card title="1 · Your textbook text">
        <div className="flex flex-wrap gap-2 mb-3">
          {DEMO_TOPICS.map((t) => (
            <button key={t.id} onClick={() => pickTopic(t.id)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium border ${topicId === t.id ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-slate-700 border-slate-300'}`}>
              {t.title} <span className="opacity-70">({t.subject})</span>
            </button>
          ))}
          <button onClick={() => { setTopicId('custom'); setLesson(null); savedRef.current = null; }}
            className={`rounded-full px-3 py-1.5 text-sm font-medium border ${topicId === 'custom' ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-slate-700 border-slate-300'}`}>
            Paste my own text
          </button>
        </div>
        <textarea value={text} onChange={(e) => { setText(e.target.value); if (topicId !== 'custom') setTopicId('custom'); }}
          rows={5} maxLength={8000} placeholder="Paste the dense textbook paragraph here…"
          className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
        <div className="mt-1 text-xs text-slate-400">{text.length} / 8,000 characters</div>
      </Card>

      <Card title="2 · Pick a persona">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PERSONAS.map((p) => (
            <button key={p.id} onClick={() => setPersona(p.id)}
              className={`text-left rounded-xl border p-3 ${persona === p.id ? 'border-amber-500 bg-amber-50 ring-1 ring-amber-500' : 'border-slate-200 bg-white'}`}>
              <div className="font-semibold text-slate-800">{p.name}</div>
              <div className="text-sm text-slate-500 mt-1">{p.tagline}</div>
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button onClick={generate} disabled={generating} className="btn-primary disabled:opacity-50">
            {generating ? 'Tutor is thinking…' : 'Explain + draw it'}
          </button>
          {lesson && <button onClick={saveNow} disabled={saving} className="btn-secondary">Save session</button>}
          {lesson && <button onClick={toggleVoice} className="btn-secondary">{speaking ? 'Stop voice' : 'Read it aloud'}</button>}
          <span className="text-xs text-slate-400">Voice uses your browser speech (free, on-device). Groq key: {settings.groqKey ? 'set ✓' : 'not set — offline demo engine'}</span>
        </div>
        {notice && <p className={`mt-3 text-sm rounded-lg px-3 py-2 ${notice.tone === 'red' ? 'bg-red-50 text-red-700' : notice.tone === 'green' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{notice.text}</p>}
      </Card>

      {!lesson && <Empty text="No lesson yet — pick a demo topic or paste text, choose a persona, and press “Explain + draw it”." />}

      {lesson && (
        <>
          <Card title="3 · Before / after" action={<Pill tone={lesson.source === 'groq' ? 'green' : 'amber'}>{lesson.source === 'groq' ? 'Live AI (Groq)' : 'Offline demo'}</Pill>}>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">Original (complex)</div>
                <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 whitespace-pre-wrap">{lesson.original}</p>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">Simplified — {PERSONAS.find((p) => p.id === lesson.persona)?.name}</div>
                <p className="text-sm text-slate-800 bg-amber-50 border border-amber-200 rounded-lg p-3 whitespace-pre-wrap">{lesson.simplified}</p>
              </div>
            </div>
          </Card>

          <Card title="4 · Live whiteboard">
            <Whiteboard steps={lesson.steps} />
            <p className="text-xs text-slate-400 mt-2">The tutor draws each step in order — press Replay to watch it again, or Next step to go at your own pace.</p>
          </Card>

          <div className="grid md:grid-cols-2 gap-5">
            <Card title={`Flashcards · ${lesson.flashcards.length} cards`} action={<button className="text-sm font-medium text-amber-600" onClick={() => openSession && openSession(lesson, 'flashcards')}>Open deck →</button>}>
              <ul className="space-y-2">
                {lesson.flashcards.slice(0, 3).map((f, i) => (
                  <li key={i} className="text-sm border border-slate-200 rounded-lg p-3"><span className="font-medium text-slate-800">{f.front}</span><span className="text-slate-500"> — {f.back}</span></li>
                ))}
              </ul>
            </Card>
            <Card title={`Quick quiz · ${lesson.quiz.length} questions`} action={<button className="text-sm font-medium text-amber-600" onClick={() => openSession && openSession(lesson, 'quiz')}>Take the quiz →</button>}>
              <p className="text-sm text-slate-600">First question: <span className="font-medium text-slate-800">{lesson.quiz[0]?.q}</span></p>
              <p className="text-sm text-slate-500 mt-2">Instant right/wrong feedback, score saved to your Progress.</p>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
