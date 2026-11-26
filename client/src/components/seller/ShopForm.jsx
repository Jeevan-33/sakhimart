import { useState } from 'react';
import api, { errorText } from '../../api/axios.js';
import { CATEGORIES } from '../../constants.js';

export default function ShopForm({ onDone }) {
  const [form, setForm] = useState({ shopName: '', category: CATEGORIES[0], description: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.post('/shops', form);
      onDone();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card form" onSubmit={submit}>
      <span className="pill ok">Aadhaar verified</span>
      <h2>Create your shop</h2>
      <p className="muted">After you save, the admin will review your shop. You can add products once it is approved.</p>
      <label>Shop name<input required minLength={2} value={form.shopName} onChange={set('shopName')} placeholder="e.g. Asha Crafts" /></label>
      <label>Category
        <select value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
      </label>
      <label>About your shop<textarea rows={3} maxLength={500} value={form.description} onChange={set('description')} placeholder="What do you make or sell?" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save shop'}</button>
    </form>
  );
}
