import { useEffect, useState } from 'react';
import { loadSettings, seedDemoSessions } from './lib/engine.js';
import Dashboard from './views/Dashboard.jsx';
import Tutor from './views/Tutor.jsx';
import Flashcards from './views/Flashcards.jsx';
import Quiz from './views/Quiz.jsx';
import Sessions from './views/Sessions.jsx';
import Stats from './views/Stats.jsx';
import Settings from './views/Settings.jsx';
import Uploads from './views/Uploads.jsx';

const NAV = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'tutor', label: 'Live Tutor' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'sessions', label: 'My Sessions' },
  { id: 'stats', label: 'Progress' },
  { id: 'uploads', label: 'Uploads' },
  { id: 'settings', label: 'Settings' },
];

function viewFromHash() {
  const h = (window.location.hash || '#dashboard').replace('#', '');
  return NAV.some((n) => n.id === h) ? h : 'dashboard';
}

export default function App() {
  const [view, setView] = useState(viewFromHash);
  const [settings, setSettings] = useState(() => loadSettings());
  const [current, setCurrent] = useState(null);
  const [tutorTopic, setTutorTopic] = useState(null);
  const [prefillText, setPrefillText] = useState(null);
  const [tutorNonce, setTutorNonce] = useState(0);
  const [sessionsNonce, setSessionsNonce] = useState(0);

  useEffect(() => {
    seedDemoSessions();
    const onHash = () => setView(viewFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (v, topicId) => {
    if (v === 'tutor' && topicId) {
      setTutorTopic(topicId);
      setPrefillText(null);
      setTutorNonce((n) => n + 1);
    }
    window.location.hash = v;
    setView(v);
    window.scrollTo(0, 0);
  };

  const openSession = (session, v) => {
    setCurrent(session);
    if (v === 'tutor') { setTutorTopic(session.topicId || null); setPrefillText(null); setTutorNonce((n) => n + 1); }
    if (v === 'sessions') setSessionsNonce((n) => n + 1);
    go(v || 'tutor');
  };

  const loadIntoTutor = (text) => {
    setPrefillText(text);
    setTutorTopic(null);
    setCurrent(null);
    setTutorNonce((n) => n + 1);
    go('tutor');
  };

  return (
    <div className="min-h-screen bg-[#faf8f2] text-slate-800">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 no-print">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold text-lg">LT</div>
          <div>
            <div className="font-bold leading-tight">Live Tutor</div>
            <div className="text-xs text-slate-400 leading-tight">Studley-style AI tutor — explain it simple, draw it live</div>
          </div>
          <div className="flex-1" />
          <span className="hidden sm:inline text-xs text-slate-400">English UI · localStorage only · Groq optional</span>
        </div>
        <nav className="max-w-6xl mx-auto px-4 pb-2 flex gap-1.5 overflow-x-auto">
          {NAV.map((n) => (
            <button key={n.id} onClick={() => go(n.id)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ${view === n.id ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              {n.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {view === 'dashboard' && <Dashboard go={go} openSession={openSession} />}
        {view === 'tutor' && (
          <Tutor key={tutorNonce} settings={settings} current={current}
            initialTopic={tutorTopic} prefillText={prefillText}
            onLessonReady={(s) => { setCurrent(s); setSessionsNonce((n) => n + 1); }}
            openSession={openSession} />
        )}
        {view === 'flashcards' && <Flashcards lesson={current} go={go} />}
        {view === 'quiz' && <Quiz lesson={current} go={go} />}
        {view === 'sessions' && <Sessions openSession={openSession} refreshKey={sessionsNonce} />}
        {view === 'stats' && <Stats openSession={openSession} />}
        {view === 'uploads' && <Uploads go={go} loadIntoTutor={loadIntoTutor} />}
        {view === 'settings' && <Settings settings={settings} onSettings={setSettings} />}
      </main>

      <footer className="max-w-6xl mx-auto px-4 pb-8 text-center text-xs text-slate-400">
        Live Tutor — paste hard text, get it simple, drawn live. Your sessions stay in this browser.
      </footer>
    </div>
  );
}
