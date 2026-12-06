import { useCallback, useEffect, useState } from 'react';
import { api, fmtDate, money } from '../api.js';

const blank = { name: '', target: '', deadline: '' };

function monthsLeft(deadline) {
  const ms = new Date(deadline) - new Date();
  return Math.max(1, Math.ceil(ms / (30 * 24 * 3600 * 1000)));
}

export default function Goals() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(blank);
  const [amounts, setAmounts] = useState({});
  const [err, setErr] = useState('');

  const load = useCallback(() => api('/goals').then(setList).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function create(e) {
    e.preventDefault();
    setErr('');
    if (!form.name.trim()) return setErr('Give the goal a name');
    if (!(Number(form.target) > 0)) return setErr('Target must be greater than 0');
    try { await api('/goals', { method: 'POST', body: form }); setForm(blank); load(); } catch (x) { setErr(x.message); }
  }
  async function move(id, sign) {
    const n = Number(amounts[id]);
    if (!(n > 0)) return setErr('Enter an amount first');
    setErr('');
    try { await api(`/goals/${id}/add`, { method: 'POST', body: { amount: n * sign } }); setAmounts({ ...amounts, [id]: '' }); load(); }
    catch (x) { setErr(x.message); }
  }
  async function remove(id) {
    if (!window.confirm('Delete this goal?')) return;
    try { await api('/goals/' + id, { method: 'DELETE' }); load(); } catch (x) { setErr(x.message); }
  }

  return (
    <>
      <div className="head"><div><h1>Savings goals</h1><p className="muted">Save towards something specific</p></div></div>
      <form className="card form" onSubmit={create}>
        <input placeholder="Goal (for example, new phone)" value={form.name} onChange={set('name')} aria-label="Goal name" />
        <input type="number" placeholder="Target amount" value={form.target} onChange={set('target')} aria-label="Target" />
        <input type="date" value={form.deadline} onChange={set('deadline')} aria-label="Deadline" />
        <button>Create goal</button>
      </form>
      {err && <p className="error">{err}</p>}
      {list.length === 0 && <p className="muted">No goals yet. Create one above.</p>}
      <div className="grid2">
        {list.map((g) => {
          const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
          const done = g.saved >= g.target;
          const perMonth = g.deadline && !done ? Math.ceil((g.target - g.saved) / monthsLeft(g.deadline)) : null;
          return (
            <div key={g._id} className="card">
              <div className="head tight"><b>{g.name}</b><button className="link danger" onClick={() => remove(g._id)}>Delete</button></div>
              <div className="amt"><b>{money(g.saved)}</b><span className="muted"> of {money(g.target)}</span></div>
              <div className="bar"><div className={'fill ' + (done ? 'ok' : 'brand')} style={{ width: pct + '%' }} /></div>
              <small className="muted">
                {done ? 'Goal reached' : `${pct}% saved`}
                {g.deadline && ` \u00B7 by ${fmtDate(g.deadline)}`}
                {perMonth && ` \u00B7 save ${money(perMonth)} a month to make it`}
              </small>
              <div className="row top">
                <input type="number" placeholder="Amount" value={amounts[g._id] || ''} onChange={(e) => setAmounts({ ...amounts, [g._id]: e.target.value })} aria-label="Amount" />
                <button className="sm" onClick={() => move(g._id, 1)}>Add</button>
                <button className="sm ghost" onClick={() => move(g._id, -1)}>Take out</button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
