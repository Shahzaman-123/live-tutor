import { useState } from 'react';
import { PERSONAS, loadSettings, saveSettings, testGroqConnection } from '../lib/engine.js';
import { Card } from '../components/ui.jsx';

export default function Settings({ settings, onSettings }) {
  const [form, setForm] = useState(settings);
  const [savedMsg, setSavedMsg] = useState(null);
  const [testMsg, setTestMsg] = useState(null);
  const [testing, setTesting] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const save = () => {
    const clean = { ...form, groqKey: form.groqKey.trim() };
    saveSettings(clean);
    onSettings(clean);
    setSavedMsg('Settings saved — stored only in this browser, never in code.');
  };

  const test = async () => {
    if (testing) return;
    setTesting(true);
    setTestMsg(null);
    const r = await testGroqConnection(form.groqKey.trim());
    setTestMsg(r);
    setTesting(false);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
        <p className="text-slate-500">Your Groq key, voice speed and default persona. Everything here stays in this browser only.</p>
      </div>

      <Card title="Groq API key (live AI lessons)">
        <p className="text-sm text-slate-600">
          Without a key, the tutor uses the offline demo engine (built-in topics work fully). With a key, it calls Groq live
          (model <code className="bg-slate-100 px-1 rounded">openai/gpt-oss-120b</code>) for ANY pasted text.
          Get a key free at <span className="font-medium text-slate-800">console.groq.com</span> — paste it here, never share it.
        </p>
        <div className="mt-3 flex gap-2">
          <input type={showKey ? 'text' : 'password'} value={form.groqKey} autoComplete="off" spellCheck={false}
            onChange={(e) => setForm({ ...form, groqKey: e.target.value })}
            placeholder="gsk_…" className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
          <button className="btn-secondary" onClick={() => setShowKey(!showKey)}>{showKey ? 'Hide' : 'Show'}</button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn-primary" onClick={save}>Save settings</button>
          <button className="btn-secondary" onClick={test} disabled={testing}>{testing ? 'Testing…' : 'Test Groq connection'}</button>
          {form.groqKey && <button className="btn-secondary" onClick={() => { setForm({ ...form, groqKey: '' }); }} >Remove key</button>}
        </div>
        {testMsg && <p className={`mt-3 text-sm rounded-lg px-3 py-2 ${testMsg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{testMsg.message}</p>}
        {savedMsg && <p className="mt-3 text-sm rounded-lg px-3 py-2 bg-emerald-50 text-emerald-700">{savedMsg}</p>}
      </Card>

      <Card title="Voice readout">
        <label className="text-sm text-slate-600 block">Reading speed: <b className="text-slate-800">{form.voiceRate.toFixed(2)}×</b></label>
        <input type="range" min="0.5" max="2" step="0.1" value={form.voiceRate}
          onChange={(e) => setForm({ ...form, voiceRate: Number(e.target.value) })} className="w-full mt-2 accent-amber-500" />
        <p className="text-xs text-slate-400 mt-1">Voice uses your browser&apos;s built-in speech — free, on-device, no key needed.</p>
      </Card>

      <Card title="Default persona">
        <div className="grid sm:grid-cols-2 gap-2">
          {PERSONAS.map((p) => (
            <button key={p.id} onClick={() => setForm({ ...form, defaultPersona: p.id })}
              className={`text-left rounded-lg border px-3 py-2 text-sm ${form.defaultPersona === p.id ? 'border-amber-500 bg-amber-50 font-medium' : 'border-slate-200'}`}>
              {p.name} <span className="text-slate-500 font-normal">— {p.tagline}</span>
            </button>
          ))}
        </div>
        <button className="btn-primary mt-4" onClick={save}>Save settings</button>
      </Card>

      <Card title="Your data">
        <p className="text-sm text-slate-600">Sessions, paste history and quiz scores live in this browser&apos;s localStorage. Nothing is sent to any server except Groq — and only when you add a key and press “Explain + draw it”.</p>
      </Card>
    </div>
  );
}
