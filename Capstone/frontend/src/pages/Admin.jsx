import { useEffect, useState } from 'react';
import { api, fmtDate } from '../api.js';

export default function Admin() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/admin/stats').then(setS).catch((e) => setErr(e.message)); }, []);
  if (err) return <p className="error">{err}</p>;
  if (!s) return <p className="muted">Loading...</p>;
  return (
    <>
      <div className="head"><div><h1>Admin</h1><p className="muted">Visible to admin accounts only</p></div></div>
      <div className="grid4">
        <div className="card stat"><span className="muted">Users</span><b>{s.users}</b></div>
        <div className="card stat"><span className="muted">Transactions</span><b>{s.transactions}</b></div>
      </div>
      <div className="card scroll">
        <h3>Newest users</h3>
        <table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
          <tbody>{s.recent.map((u) => <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{fmtDate(u.createdAt)}</td></tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
