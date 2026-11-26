import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../components/Header.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { errorText } from '../api/axios.js';

export default function Register() {
  const [params] = useSearchParams();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: params.get('role') === 'seller' ? 'seller' : 'customer' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await register(form);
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
        <h1 className="title">Create your account</h1>
        <div className="tabs">
          <button type="button" className={form.role === 'customer' ? 'tab on' : 'tab'} onClick={() => setForm({ ...form, role: 'customer' })}>I want to shop</button>
          <button type="button" className={form.role === 'seller' ? 'tab on' : 'tab'} onClick={() => setForm({ ...form, role: 'seller' })}>I want to sell</button>
        </div>
        <form className="card form" onSubmit={submit}>
          {form.role === 'seller' && <p className="note">Opening a shop needs Aadhaar verification of the owner. You will do this after creating your account.</p>}
          <label>Full name<input required value={form.name} onChange={set('name')} /></label>
          <label>Email<input type="email" required value={form.email} onChange={set('email')} /></label>
          <label>Phone (optional)<input value={form.phone} onChange={set('phone')} /></label>
          <label>Password<input type="password" required minLength={6} value={form.password} onChange={set('password')} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
          <Link to={`/login?role=${form.role}`} className="link">Already have an account? Sign in</Link>
        </form>
      </main>
    </>
  );
}
