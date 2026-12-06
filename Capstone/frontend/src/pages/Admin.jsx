import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Admin() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/admin/stats').then(setS).catch((e) => setErr(e.message)); }, []);
  if (err) return <p className="error">{err}</p>;
  if (!s) return <p className="muted">Loading...</p>;
  return (
    <>
      <h2>Admin</h2>
      <div className="grid3">
        <div className="card"><span className="muted">Users</span><b className="big">{s.users}</b></div>
        <div className="card"><span className="muted">Transactions</span><b className="big">{s.transactions}</b></div>
      </div>
      <div className="card scroll">
        <h3>Newest users</h3>
        <table><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
          <tbody>{s.recent.map((u) => <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td></tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
