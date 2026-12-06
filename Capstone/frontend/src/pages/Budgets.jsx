import { useCallback, useEffect, useState } from 'react';
import { api, CATEGORIES, money, monthName, thisMonth } from '../api.js';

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
  const totalLimit = list.reduce((a, b) => a + b.limit, 0);
  const totalSpent = list.reduce((a, b) => a + b.spent, 0);

  return (
    <>
      <div className="head">
        <div><h1>Budgets</h1><p className="muted">{monthName(month)}{list.length > 0 && ` \u00B7 ${money(totalSpent)} of ${money(totalLimit)} used`}</p></div>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </div>
      <form className="card form" onSubmit={save}>
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">{CATEGORIES.expense.map((c) => <option key={c}>{c}</option>)}</select>
        <input type="number" placeholder="Limit for the month" value={limit} onChange={(e) => setLimit(e.target.value)} aria-label="Limit" />
        <button>Set budget</button>
      </form>
      {err && <p className="error">{err}</p>}
      {list.length === 0 && <p className="muted">No budgets for this month. Set one above and Paisa will warn you at 80%.</p>}
      <div className="grid2">
        {list.map((b) => (
          <div key={b._id} className="card">
            <div className="head tight"><b>{b.category}</b><button className="link danger" onClick={() => remove(b._id)}>Remove</button></div>
            <div className="amt"><b>{money(b.spent)}</b><span className="muted"> of {money(b.limit)}</span></div>
            <div className="bar"><div className={'fill ' + b.status} style={{ width: Math.min(b.percent, 100) + '%' }} /></div>
            <small className={b.status === 'ok' ? 'muted' : 'exp'}>
              {b.status === 'exceeded' ? `Over by ${money(b.spent - b.limit)}` : b.status === 'warning' ? `${b.percent}% used, close to the limit` : `${money(b.limit - b.spent)} left (${b.percent}% used)`}
            </small>
          </div>
        ))}
      </div>
    </>
  );
}
