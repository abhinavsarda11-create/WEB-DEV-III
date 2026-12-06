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
      <section className="auth-art">
        <div className="brand"><span className="logo">&#8377;</span>Paisa</div>
        <h1>Know where your money goes.</h1>
        <p>Log income and spending, set a limit for each category, and save towards things you actually want.</p>
        <ul>
          <li>Warnings before you overspend</li>
          <li>Savings goals with a monthly target</li>
          <li>Export everything to CSV</li>
        </ul>
      </section>
      <form className="auth-form" onSubmit={submit}>
        <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
        {mode === 'register' && <label>Name<input value={f.name} onChange={set('name')} autoComplete="name" /></label>}
        <label>Email<input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
        <label>Password<input type="password" value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
        {err && <p className="error">{err}</p>}
        <button disabled={busy}>{mode === 'login' ? 'Log in' : 'Create account'}</button>
        <button type="button" className="ghost" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>
          {mode === 'login' ? 'New here? Create an account' : 'Have an account? Log in'}
        </button>
      </form>
    </div>
  );
}
