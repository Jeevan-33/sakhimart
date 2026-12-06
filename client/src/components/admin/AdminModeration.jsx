import { useCallback, useEffect, useState } from 'react';
import api, { errorText } from '../../api/axios.js';

const PILL = { open: 'warn', dismissed: 'info', actioned: 'bad' };

export default function AdminModeration() {
  const [status, setStatus] = useState('open');
  const [reports, setReports] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/admin/moderation', { params: { status } }).then((r) => { setReports(r.data.reports); setError(''); }).catch((e) => setError(errorText(e)));
  }, [status]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn) => {
    setError('');
    try { await fn(); load(); } catch (e) { setError(errorText(e)); }
  };

  return (
    <div className="stack">
      <div className="toolbar">
        <h2 className="sub">Reported items</h2>
        <select aria-label="Filter reports" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="open">Open</option><option value="dismissed">Dismissed</option><option value="actioned">Hidden</option><option value="all">All</option>
        </select>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!reports && !error && <p className="center-note">Loading reports…</p>}
      {reports?.length === 0 && <div className="card"><b>Nothing to review</b><span>Reports from customers show up here.</span></div>}
      {reports?.map((r) => (
        <section key={r._id} className="card stack">
          <div className="toolbar">
            <div><b>{r.product?.name || 'Deleted product'}</b><div className="muted">Sold by {r.shop?.shopName} · reported by {r.reporter?.name} ({r.reporter?.email})</div></div>
            <span className={`pill ${PILL[r.status]}`}>{r.status === 'actioned' ? 'hidden' : r.status}</span>
          </div>
          <div><b>{r.reason}</b>{r.details && <p>{r.details}</p>}</div>
          <div className="actions">
            {r.status === 'open' && <>
              <button className="btn small primary" onClick={() => act(() => api.patch(`/admin/moderation/${r._id}`, { action: 'dismiss' }))}>Dismiss</button>
              <button className="btn small danger" onClick={() => act(() => api.patch(`/admin/moderation/${r._id}`, { action: 'hide_product' }))}>Hide product</button>
            </>}
            {r.product?.moderationHidden && <button className="btn small ghost" onClick={() => act(() => api.patch(`/admin/moderation/products/${r.product._id}/restore`))}>Restore product</button>}
          </div>
        </section>
      ))}
    </div>
  );
}
