import { useCallback, useEffect, useState } from 'react';
import { api, CATEGORIES, money, thisMonth } from '../api.js';

export default function Budgets() {
  const [month, setMonth] = useState(thisMonth());
  const [list, setList] = useState([]);
  const [category, setCategory] = useState(CATEGORIES.expense[0]);
  const [limit, setLimit] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(() => api('/budgets?month=' + month).then(setList).catch((e) => setErr(e.message)), [month]);
  useEffect(() => { load(); }, [load]);

  async function save(e) {
    e.preventDefault();
    setErr('');
    if (!(Number(limit) > 0)) return setErr('Limit must be greater than 0');
    try { await api('/budgets', { method: 'POST', body: { month, category, limit } }); setLimit(''); load(); }
    catch (x) { setErr(x.message); }
  }
  async function remove(id) {
    try { await api('/budgets/' + id, { method: 'DELETE' }); load(); } catch (x) { setErr(x.message); }
  }

  return (
    <>
      <div className="row between">
        <h2>Monthly budgets</h2>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </div>
      <form className="card form" onSubmit={save}>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>{CATEGORIES.expense.map((c) => <option key={c}>{c}</option>)}</select>
        <input type="number" placeholder="Limit for the month" value={limit} onChange={(e) => setLimit(e.target.value)} />
        <button>Set budget</button>
      </form>
      {err && <p className="error">{err}</p>}
      {list.length === 0 && <p className="muted">No budgets for this month. Set one above and Paisa will warn you at 80%.</p>}
      {list.map((b) => (
        <div key={b._id} className="card">
          <div className="row between">
            <b>{b.category}</b>
            <span>{money(b.spent)} of {money(b.limit)} <button className="link danger" onClick={() => remove(b._id)}>Remove</button></span>
          </div>
          <div className="bar"><div className={'fill ' + b.status} style={{ width: Math.min(b.percent, 100) + '%' }} /></div>
          <small className={b.status !== 'ok' ? 'exp' : 'muted'}>
            {b.status === 'exceeded' ? `Over by ${money(b.spent - b.limit)}` : b.status === 'warning' ? `${b.percent}% used, close to the limit` : `${b.percent}% used`}
          </small>
        </div>
      ))}
    </>
  );
}
