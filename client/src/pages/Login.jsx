import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../components/Header.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { errorText } from '../api/axios.js';

const ROLES = [
  { id: 'customer', label: 'Customer', hint: 'Shop and track orders' },
  { id: 'seller', label: 'Seller', hint: 'Run your shop (women owners only)' },
  { id: 'admin', label: 'Admin', hint: 'Manage the marketplace' },
];

export default function Login() {
  const [params] = useSearchParams();
  const [role, setRole] = useState(ROLES.some((r) => r.id === params.get('role')) ? params.get('role') : 'customer');
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const current = ROLES.find((r) => r.id === role);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(role, form.email, form.password);
      navigate(`/${user.role}`);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Header />
      <main className="page narrow">
        <h1 className="title">Sign in to SakhiMart</h1>
        <p className="muted">Three separate logins, each opening its own dashboard.</p>
        {params.get('expired') && <p className="note" role="status">Your session ended. Please sign in again.</p>}
        <div className="tabs" role="tablist">
          {ROLES.map((r) => (
            <button key={r.id} role="tab" aria-selected={role === r.id} className={role === r.id ? 'tab on' : 'tab'} onClick={() => { setRole(r.id); setError(''); }}>
              {r.label}
            </button>
          ))}
        </div>
        <form className="card form" onSubmit={submit}>
          <h2>{current.hint}</h2>
          <label>Email<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></label>
          <label>Password<input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password" /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy}>{busy ? 'Signing in…' : `Sign in as ${role}`}</button>
          {role !== 'admin' && <Link to={`/register?role=${role}`} className="link">Create a {role} account</Link>}
        </form>
      </main>
    </>
  );
}
