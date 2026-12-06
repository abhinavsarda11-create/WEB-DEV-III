import { useState } from 'react';
import { api } from '../api.js';

export default function Login({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErr('');
    if (mode === 'register' && f.name.trim().length < 2) return setErr('Enter your name');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Enter a valid email');
    if (f.password.length < 6) return setErr('Password must be at least 6 characters');
    setBusy(true);
    try { onAuth(await api('/auth/' + mode, { method: 'POST', body: f })); }
    catch (x) { setErr(x.message); }
    setBusy(false);
  }

  return (
    <div className="auth">
      <form className="card" onSubmit={submit}>
        <h1>Paisa</h1>
        <p className="muted">Know where your money goes.</p>
        {mode === 'register' && <label>Name<input value={f.name} onChange={set('name')} /></label>}
        <label>Email<input type="email" value={f.email} onChange={set('email')} /></label>
        <label>Password<input type="password" value={f.password} onChange={set('password')} /></label>
        {err && <p className="error">{err}</p>}
        <button disabled={busy}>{mode === 'login' ? 'Log in' : 'Create account'}</button>
        <button type="button" className="ghost" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>
          {mode === 'login' ? 'New here? Create an account' : 'Have an account? Log in'}
        </button>
      </form>
    </div>
  );
}
