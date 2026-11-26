import { useEffect, useState } from 'react';
import api, { errorText, imgUrl } from '../../api/axios.js';
import { CATEGORIES } from '../../constants.js';

const EMPTY = { name: '', description: '', category: CATEGORIES[0], price: '', mrp: '', stock: '', lowStockLimit: 3, images: [] };

function StockPill({ p }) {
  if (p.stock === 0) return <span className="pill bad">Out of stock</span>;
  if (p.stock <= p.lowStockLimit) return <span className="pill warn">Low · {p.stock} left</span>;
  return <span className="pill ok">In stock · {p.stock}</span>;
}

export default function ProductManager() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(null); // null = form hidden
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/products/mine').then((r) => setItems(r.data.products)).catch((e) => setError(errorText(e)));
  useEffect(() => { load(); }, []);

  const open = (p) => {
    setError('');
    if (p) {
      setEditingId(p._id);
      setForm({ name: p.name, description: p.description || '', category: p.category || CATEGORIES[0], price: p.price, mrp: p.mrp ?? '', stock: p.stock, lowStockLimit: p.lowStockLimit, images: p.images || [] });
    } else {
      setEditingId(null);
      setForm({ ...EMPTY });
    }
  };
  const close = () => { setForm(null); setEditingId(null); setError(''); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const upload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setError('');
    const fd = new FormData();
    fd.append('image', file);
    try {
      const r = await api.post('/uploads', fd);
      setForm((f) => ({ ...f, images: [...f.images, r.data.url].slice(0, 4) }));
    } catch (err) {
      setError(errorText(err));
    }
    e.target.value = '';
  };

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const payload = { ...form, price: Number(form.price), mrp: form.mrp === '' ? undefined : Number(form.mrp), stock: Number(form.stock), lowStockLimit: Number(form.lowStockLimit) };
    try {
      if (editingId) await api.patch(`/products/${editingId}`, payload);
      else await api.post('/products', payload);
      close();
      load();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (p) => { await api.patch(`/products/${p._id}`, { isActive: !p.isActive }).catch((e) => setError(errorText(e))); load(); };
  const remove = async (p) => {
    if (!window.confirm(`Delete “${p.name}”?`)) return;
    await api.delete(`/products/${p._id}`).catch((e) => setError(errorText(e)));
    load();
  };

  return (
    <section className="stack">
      <div className="toolbar">
        <h2 className="sub">Your products</h2>
        {!form && <button className="btn primary" onClick={() => open(null)}>Add product</button>}
      </div>

      {form && (
        <form className="card form" onSubmit={save}>
          <h2>{editingId ? 'Edit product' : 'Add a product'}</h2>
          <label>Product name<input required minLength={2} value={form.name} onChange={set('name')} /></label>
          <div className="grid2">
            <label>Category<select value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label>Stock (units)<input type="number" min="0" step="1" required value={form.stock} onChange={set('stock')} /></label>
            <label>Selling price (₹)<input type="number" min="0" required value={form.price} onChange={set('price')} /></label>
            <label>MRP (₹, optional)<input type="number" min="0" value={form.mrp} onChange={set('mrp')} /></label>
            <label>Low-stock alert at<input type="number" min="0" step="1" value={form.lowStockLimit} onChange={set('lowStockLimit')} /></label>
          </div>
          <label>Description<textarea rows={3} maxLength={1000} value={form.description} onChange={set('description')} /></label>
          <div>
            <label>Photos (up to 4, PNG/JPG/WEBP, max 2 MB each)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} disabled={form.images.length >= 4} /></label>
            <div className="thumbs">
              {form.images.map((u) => (
                <div key={u} className="thumbwrap">
                  <img src={imgUrl(u)} alt="Product" className="thumb" />
                  <button type="button" className="x" aria-label="Remove photo" onClick={() => setForm({ ...form, images: form.images.filter((i) => i !== u) })}>×</button>
                </div>
              ))}
            </div>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="row">
            <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
            <button type="button" className="btn ghost" onClick={close}>Cancel</button>
          </div>
        </form>
      )}

      {!form && error && <p className="error" role="alert">{error}</p>}

      <div className="card tablewrap">
        <table className="table">
          <thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {items.length === 0 && <tr><td colSpan="5" className="muted">No products yet. Add your first product.</td></tr>}
            {items.map((p) => (
              <tr key={p._id}>
                <td>
                  <div className="prod">
                    {p.images?.[0] ? <img src={imgUrl(p.images[0])} alt="" className="thumb sm" /> : <span className="thumb sm blank" />}
                    <div><b>{p.name}</b><div className="muted">{p.category}</div></div>
                  </div>
                </td>
                <td>₹{p.price}{p.mrp > p.price && <s className="muted"> ₹{p.mrp}</s>}</td>
                <td><StockPill p={p} /></td>
                <td>{p.isActive ? <span className="pill ok">Visible</span> : <span className="pill warn">Hidden</span>}</td>
                <td className="actions">
                  <button className="btn small ghost" onClick={() => open(p)}>Edit</button>
                  <button className="btn small ghost" onClick={() => toggle(p)}>{p.isActive ? 'Hide' : 'Show'}</button>
                  <button className="btn small danger" onClick={() => remove(p)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
