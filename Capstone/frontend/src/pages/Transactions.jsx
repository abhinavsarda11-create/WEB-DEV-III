import { useCallback, useEffect, useState } from 'react';
import { api, CATEGORIES, money } from '../api.js';

const today = () => new Date().toISOString().slice(0, 10);
const blank = { type: 'expense', amount: '', category: 'Food', note: '', date: today() };

export default function Transactions() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState({ type: '', category: '', from: '', to: '', q: '' });
  const [err, setErr] = useState('');

  const query = new URLSearchParams(Object.entries(filter).filter(([, v]) => v)).toString();
  const load = useCallback(() => api('/transactions?' + query).then(setList).catch((e) => setErr(e.message)), [query]);
  useEffect(() => { load(); }, [load]);

  const set = (k) => (e) => {
    const v = e.target.value;
    setForm((p) => ({ ...p, [k]: v, ...(k === 'type' && { category: CATEGORIES[v][0] }) }));
  };

  async function save(e) {
    e.preventDefault();
    setErr('');
    if (!(Number(form.amount) > 0)) return setErr('Amount must be greater than 0');
    if (!form.date) return setErr('Pick a date');
    try {
      await api(editing ? '/transactions/' + editing : '/transactions', { method: editing ? 'PUT' : 'POST', body: form });
      setForm(blank); setEditing(null); load();
    } catch (x) { setErr(x.message); }
  }

  const edit = (t) => {
    setEditing(t._id);
    setForm({ type: t.type, amount: t.amount, category: t.category, note: t.note, date: t.date.slice(0, 10) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  async function remove(id) {
    if (!window.confirm('Delete this transaction?')) return;
    try { await api('/transactions/' + id, { method: 'DELETE' }); load(); } catch (x) { setErr(x.message); }
  }
  async function exportCsv() {
    const res = await api('/transactions/export?' + query, { raw: true });
    if (!res.ok) return setErr('Export failed');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await res.blob());
    a.download = 'transactions.csv';
    a.click();
  }

  const fset = (k) => (e) => setFilter({ ...filter, [k]: e.target.value });
  const allCats = [...new Set([...CATEGORIES.expense, ...CATEGORIES.income])];

  return (
    <>
      <h2>{editing ? 'Edit transaction' : 'Add transaction'}</h2>
      <form className="card form" onSubmit={save}>
        <select value={form.type} onChange={set('type')}><option value="expense">Expense</option><option value="income">Income</option></select>
        <input type="number" step="0.01" placeholder="Amount" value={form.amount} onChange={set('amount')} />
        <select value={form.category} onChange={set('category')}>{CATEGORIES[form.type].map((c) => <option key={c}>{c}</option>)}</select>
        <input type="date" value={form.date} onChange={set('date')} />
        <input placeholder="Note (optional)" value={form.note} onChange={set('note')} />
        <button>{editing ? 'Save changes' : 'Add transaction'}</button>
        {editing && <button type="button" className="ghost" onClick={() => { setEditing(null); setForm(blank); }}>Cancel</button>}
      </form>
      {err && <p className="error">{err}</p>}

      <div className="row between"><h2>History</h2><button className="ghost" onClick={exportCsv}>Export CSV</button></div>
      <div className="card form">
        <select value={filter.type} onChange={fset('type')}><option value="">All types</option><option value="income">Income</option><option value="expense">Expense</option></select>
        <select value={filter.category} onChange={fset('category')}><option value="">All categories</option>{allCats.map((c) => <option key={c}>{c}</option>)}</select>
        <input type="date" value={filter.from} onChange={fset('from')} title="From" />
        <input type="date" value={filter.to} onChange={fset('to')} title="To" />
        <input placeholder="Search notes" value={filter.q} onChange={fset('q')} />
      </div>
      <div className="card scroll">
        {list.length === 0 ? <p className="muted">Nothing here yet. Add your first transaction above.</p> : (
          <table>
            <thead><tr><th>Date</th><th>Category</th><th>Note</th><th className="r">Amount</th><th></th></tr></thead>
            <tbody>
              {list.map((t) => (
                <tr key={t._id}>
                  <td>{t.date.slice(0, 10)}</td><td>{t.category}</td><td>{t.note}</td>
                  <td className={'r ' + (t.type === 'income' ? 'inc' : 'exp')}>{t.type === 'income' ? '+' : '-'}{money(t.amount)}</td>
                  <td className="r"><button className="link" onClick={() => edit(t)}>Edit</button><button className="link danger" onClick={() => remove(t._id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
