import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, catColor, fmtDate, money, monthName, thisMonth } from '../api.js';

const tip = { background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 8, color: 'var(--ink)' };

export default function Dashboard() {
  const [month, setMonth] = useState(thisMonth());
  const [s, setS] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [recent, setRecent] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setErr('');
    api('/transactions/summary?month=' + month).then(setS).catch((e) => setErr(e.message));
    api('/budgets?month=' + month).then((b) => setAlerts(b.filter((x) => x.status !== 'ok'))).catch(() => {});
    api('/transactions').then((t) => setRecent(t.slice(0, 6))).catch(() => {});
  }, [month]);
  useEffect(() => { load(); }, [load]);

  async function seed(method) {
    if (method === 'DELETE' && !window.confirm('Remove all sample data? Your own entries stay.')) return;
    setBusy(true); setErr('');
    try { await api('/seed', { method }); load(); } catch (e) { setErr(e.message); }
    setBusy(false);
  }

  if (!s) return <p className="muted">{err || 'Loading...'}</p>;
  const empty = s.income === 0 && s.expense === 0 && recent.length === 0;
  const used = s.income > 0 ? Math.min(100, Math.round((s.expense / s.income) * 100)) : s.expense > 0 ? 100 : 0;
  const { insights: i } = s;
  const vs = i.prevExpense > 0 ? Math.round(((s.expense - i.prevExpense) / i.prevExpense) * 100) : null;

  return (
    <>
      <div className="head">
        <div><h1>Dashboard</h1><p className="muted">{monthName(month)}</p></div>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </div>
      {err && <p className="error">{err}</p>}

      {empty ? (
        <div className="card empty">
          <h2>Nothing tracked yet</h2>
          <p className="muted">Add your first transaction, or load three months of sample data to see the charts, budget alerts and goals working.</p>
          <div className="row">
            <button disabled={busy} onClick={() => seed('POST')}>Load sample data</button>
            <Link className="btn ghost" to="/transactions">Add a transaction</Link>
          </div>
        </div>
      ) : (
        <>
          {alerts.map((a) => (
            <div key={a._id} className={'alert ' + a.status}>
              <b>{a.status === 'exceeded' ? 'Over budget' : 'Close to the limit'}</b> {a.category} is at {a.percent}% ({money(a.spent)} of {money(a.limit)}). <Link to="/budgets">Review budgets</Link>
            </div>
          ))}

          <section className="hero">
            <div>
              <span>Balance this month</span>
              <b className="hero-num">{money(s.balance)}</b>
            </div>
            <div className="hero-side">
              <div><span>Income</span><b>{money(s.income)}</b></div>
              <div><span>Spent</span><b>{money(s.expense)}</b></div>
            </div>
            <div className="hero-bar" title={used + '% of income spent'}><i style={{ width: used + '%' }} /></div>
            <small>{used}% of this month's income is spent</small>
          </section>

          <div className="grid4">
            <div className="card stat"><span className="muted">Savings rate</span><b className={i.savingsRate >= 20 ? 'inc' : i.savingsRate < 0 ? 'exp' : ''}>{i.savingsRate}%</b></div>
            <div className="card stat"><span className="muted">Versus last month</span><b className={vs > 0 ? 'exp' : 'inc'}>{vs === null ? 'No data' : `${Math.abs(vs)}% ${vs > 0 ? 'more' : 'less'}`}</b></div>
            <div className="card stat"><span className="muted">Top category</span><b>{i.topCategory || 'None yet'}</b></div>
            <div className="card stat"><span className="muted">Daily average</span><b>{money(i.dailyAvg)}</b></div>
          </div>

          <div className="grid2">
            <div className="card">
              <h3>Spending by category</h3>
              {s.byCategory.length === 0 ? <p className="muted">No expenses in this month.</p> : (
                <div className="pie-wrap">
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={s.byCategory} dataKey="total" nameKey="category" innerRadius={55} outerRadius={90} stroke="var(--panel)">
                        {s.byCategory.map((c) => <Cell key={c.category} fill={catColor(c.category)} />)}
                      </Pie>
                      <Tooltip formatter={money} contentStyle={tip} />
                    </PieChart>
                  </ResponsiveContainer>
                  <ul className="legend">
                    {s.byCategory.map((c) => <li key={c.category}><i style={{ background: catColor(c.category) }} />{c.category}<b>{money(c.total)}</b></li>)}
                  </ul>
                </div>
              )}
            </div>
            <div className="card chart">
              <h3>Last 6 months</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={s.trend.map((t) => ({ ...t, label: t.month.slice(5) + '/' + t.month.slice(2, 4) }))}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="label" tick={{ fill: 'currentColor', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis width={50} tick={{ fill: 'currentColor', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={money} contentStyle={tip} cursor={{ fill: 'var(--line)', opacity: .4 }} />
                  <Bar dataKey="income" fill="var(--inc)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" fill="var(--exp)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="head tight"><h3>Recent activity</h3><Link to="/transactions">See all</Link></div>
            <ul className="feed">
              {recent.map((t) => (
                <li key={t._id}>
                  <i className="dot" style={{ background: catColor(t.category) }} />
                  <span className="grow"><b>{t.category}</b><small className="muted">{t.note || (t.type === 'income' ? 'Income' : 'Expense')}</small></span>
                  <small className="muted">{fmtDate(t.date)}</small>
                  <b className={t.type === 'income' ? 'inc' : 'exp'}>{t.type === 'income' ? '+' : '-'}{money(t.amount)}</b>
                </li>
              ))}
            </ul>
          </div>

          {s.hasSample && <p className="muted foot">Showing sample data. <button className="link danger" disabled={busy} onClick={() => seed('DELETE')}>Remove sample data</button></p>}
        </>
      )}
    </>
  );
}
