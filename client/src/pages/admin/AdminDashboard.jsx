import { useCallback, useEffect, useState } from 'react';
import Header from '../../components/Header.jsx';
import api, { errorText } from '../../api/axios.js';
import { rupee } from '../../constants.js';
import AdminOrders from '../../components/admin/AdminOrders.jsx';
import AdminReports from '../../components/admin/AdminReports.jsx';
import AdminModeration from '../../components/admin/AdminModeration.jsx';

const STATUS_PILL = { pending: 'info', approved: 'ok', rejected: 'bad', suspended: 'warn' };

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [shops, setShops] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [error, setError] = useState('');
  const [tab, setTab] = useState('approvals');

  const load = useCallback(async () => {
    try {
      const [s, sh, rv] = await Promise.all([
        api.get('/admin/summary'),
        api.get('/admin/shops', { params: filter === 'all' ? {} : { status: filter } }),
        api.get('/admin/aadhaar-reviews'),
      ]);
      setSummary(s.data);
      setShops(sh.data.shops);
      setReviews(rv.data.users);
    } catch (e) {
      setError(errorText(e));
    }
  }, [filter]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn) => {
    setError('');
    try { await fn(); await load(); } catch (e) { setError(errorText(e)); }
  };
  const setStatus = (id, status) => act(() => api.patch(`/admin/shops/${id}/status`, { status }));
  const decide = (id, decision) => act(() => api.patch(`/admin/users/${id}/aadhaar`, { decision }));

  return (
    <>
      <Header />
      <main className="page">
        <div><p className="muted">Admin dashboard</p><h1 className="title">Marketplace overview</h1></div>
        {error && <p className="error" role="alert">{error}</p>}

        <div className="stats">
          <div className="card"><span>Pending approvals</span><b className="big">{summary?.pendingShops ?? '–'}</b></div>
          <div className="card"><span>Active shops</span><b className="big">{summary?.activeShops ?? '–'}</b></div>
          <div className="card"><span>Aadhaar reviews</span><b className="big">{summary?.reviewRequests ?? '–'}</b></div>
          <div className="card"><span>Products</span><b className="big">{summary?.products ?? '–'}</b></div>
          <div className="card"><span>Orders</span><b className="big">{summary?.totalOrders ?? '–'}</b></div>
          <div className="card"><span>Customers</span><b className="big">{summary?.customers ?? '–'}</b></div>
          <div className="card"><span>Revenue</span><b className="big">{summary ? rupee(summary.revenue) : '–'}</b></div>
        </div>

        <div className="tabs" role="tablist">
          {[['approvals', 'Seller approvals'], ['orders', 'Orders'], ['reports', 'Reports'], ['moderation', 'Moderation']].map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'tab on' : 'tab'} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>

        {tab === 'approvals' && <>
        <div className="toolbar">
          <h2 className="sub">Seller shops</h2>
          <select aria-label="Filter shops" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="pending">Pending</option><option value="approved">Approved</option>
            <option value="rejected">Rejected</option><option value="suspended">Suspended</option><option value="all">All</option>
          </select>
        </div>
        <div className="card tablewrap">
          <table className="table">
            <thead><tr><th>Shop</th><th>Owner</th><th>Aadhaar</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {shops.length === 0 && <tr><td colSpan="5" className="muted">No shops in this list.</td></tr>}
              {shops.map((s) => (
                <tr key={s._id}>
                  <td><b>{s.shopName}</b><div className="muted">{s.category}</div></td>
                  <td>{s.owner?.name}<div className="muted">{s.owner?.email}</div></td>
                  <td>{s.aadhaarVerified ? <span className="pill ok">Verified</span> : <span className="pill bad">No</span>}</td>
                  <td><span className={`pill ${STATUS_PILL[s.approvalStatus]}`}>{s.approvalStatus}</span></td>
                  <td className="actions">
                    {s.approvalStatus !== 'approved' && <button className="btn small primary" onClick={() => setStatus(s._id, 'approved')}>Approve</button>}
                    {s.approvalStatus === 'pending' && <button className="btn small danger" onClick={() => setStatus(s._id, 'rejected')}>Reject</button>}
                    {s.approvalStatus === 'approved' && <button className="btn small danger" onClick={() => setStatus(s._id, 'suspended')}>Suspend</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2 className="sub">Aadhaar review requests</h2>
        <div className="card tablewrap">
          <table className="table">
            <thead><tr><th>Seller</th><th>Contact</th><th>Action</th></tr></thead>
            <tbody>
              {reviews.length === 0 && <tr><td colSpan="3" className="muted">No requests right now.</td></tr>}
              {reviews.map((u) => (
                <tr key={u._id}>
                  <td><b>{u.name}</b></td>
                  <td>{u.email}<div className="muted">{u.phone}</div></td>
                  <td className="actions">
                    <button className="btn small primary" onClick={() => decide(u._id, 'verified')}>Mark verified</button>
                    <button className="btn small danger" onClick={() => decide(u._id, 'not_eligible')}>Keep not eligible</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>}
        {tab === 'orders' && <AdminOrders />}
        {tab === 'reports' && <AdminReports />}
        {tab === 'moderation' && <AdminModeration />}
      </main>
    </>
  );
}
