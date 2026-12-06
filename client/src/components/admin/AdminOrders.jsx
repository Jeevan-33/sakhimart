import { useEffect, useState } from 'react';
import api, { errorText } from '../../api/axios.js';
import { rupee } from '../../constants.js';

const STATUSES = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
const PILL = { Placed: 'info', Confirmed: 'info', Packed: 'warn', Shipped: 'warn', Delivered: 'ok', Cancelled: 'bad' };

export default function AdminOrders() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { setPage(1); }, [status, q]);
  useEffect(() => {
    let stale = false;
    const t = setTimeout(() => {
      api.get('/admin/orders', { params: { status: status || undefined, q: q.trim() || undefined, page } })
        .then((r) => { if (!stale) { setData(r.data); setError(''); } })
        .catch((e) => { if (!stale) setError(errorText(e)); });
    }, 250);
    return () => { stale = true; clearTimeout(t); };
  }, [status, q, page]);

  return (
    <div className="stack">
      <div className="searchbar">
        <input type="search" aria-label="Search by order number" placeholder="Order number, e.g. SM-1001" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!data && !error && <p className="center-note">Loading orders…</p>}
      {data && (
        <div className="card tablewrap">
          <table className="table">
            <thead><tr><th>Order</th><th>Customer</th><th>Sellers</th><th>Total</th></tr></thead>
            <tbody>
              {data.orders.length === 0 && <tr><td colSpan="4" className="muted">No orders match.</td></tr>}
              {data.orders.map((o) => (
                <tr key={o._id}>
                  <td><b>{o.orderNumber}</b><div className="muted">{new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div></td>
                  <td>{o.customer?.name}<div className="muted">{o.customer?.email}</div></td>
                  <td>{o.subOrders.map((s) => <div key={s._id}>{s.shopName} <span className={`pill ${PILL[s.status]}`}>{s.status}</span></div>)}</td>
                  <td>{rupee(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.pages > 1 && (
        <div className="actions">
          <button className="btn small ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="muted">Page {data.page} of {data.pages}</span>
          <button className="btn small ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
