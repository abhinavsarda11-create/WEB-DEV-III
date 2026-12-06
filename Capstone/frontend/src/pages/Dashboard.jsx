import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, money, thisMonth } from '../api.js';

const COLORS = ['#2F4BDB', '#12805C', '#C23A3A', '#D9A21B', '#7B5CD6', '#1C8DB8', '#8A6B4F', '#E06C9F', '#6B7A8F'];

export default function Dashboard() {
  const [month, setMonth] = useState(thisMonth());
  const [s, setS] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    setErr('');
    api('/transactions/summary?month=' + month).then(setS).catch((e) => setErr(e.message));
    api('/budgets?month=' + month).then((b) => setAlerts(b.filter((x) => x.status !== 'ok'))).catch(() => {});
  }, [month]);

  return (
    <>
      <div className="row between">
        <h2>Overview</h2>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </div>
      {err && <p className="error">{err}</p>}
      {alerts.map((a) => (
        <div key={a._id} className={'alert ' + a.status}>
          {a.status === 'exceeded' ? 'Over budget' : 'Nearing limit'}: {a.category} is at {a.percent}% ({money(a.spent)} of {money(a.limit)}).{' '}
          <Link to="/budgets">Review budgets</Link>
        </div>
      ))}
      {s && (
        <>
          <div className="grid3">
            <div className="card"><span className="muted">Income</span><b className="big inc">{money(s.income)}</b></div>
            <div className="card"><span className="muted">Expenses</span><b className="big exp">{money(s.expense)}</b></div>
            <div className="card"><span className="muted">Balance</span><b className="big">{money(s.balance)}</b></div>
          </div>
          <div className="grid2">
            <div className="card">
              <h3>Spending by category</h3>
              {s.byCategory.length === 0 ? <p className="muted">No expenses this month. Add one under Transactions.</p> : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={s.byCategory} dataKey="total" nameKey="category" outerRadius={90}>
                      {s.byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={money} /><Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="card">
              <h3>Last 6 months</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={s.trend}>
                  <XAxis dataKey="month" /><YAxis width={55} /><Tooltip formatter={money} /><Legend />
                  <Bar dataKey="income" fill="#12805C" /><Bar dataKey="expense" fill="#C23A3A" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </>
  );
}
