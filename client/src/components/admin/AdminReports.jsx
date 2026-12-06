import { useEffect, useState } from 'react';
import BarChart from '../BarChart.jsx';
import api, { errorText } from '../../api/axios.js';
import { rupee } from '../../constants.js';

export default function AdminReports() {
  const [r, setR] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/admin/reports').then((x) => setR(x.data)).catch((e) => setError(errorText(e))); }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!r) return <p className="center-note">Loading reports…</p>;
  return (
    <div className="stack">
      <div className="card"><b>Marketplace sales, last 7 days</b><BarChart days={r.last7Days} /></div>
      <div className="layout2">
        <div className="card tablewrap">
          <table className="table">
            <thead><tr><th>Top shops</th><th>Orders</th><th>Sales</th></tr></thead>
            <tbody>
              {r.topShops.length === 0 && <tr><td colSpan="3" className="muted">No sales yet.</td></tr>}
              {r.topShops.map((s) => <tr key={s._id}><td>{s.shopName}</td><td>{s.orders}</td><td>{rupee(s.sales)}</td></tr>)}
            </tbody>
          </table>
        </div>
        <div className="card tablewrap">
          <table className="table">
            <thead><tr><th>Top products</th><th>Units</th><th>Sales</th></tr></thead>
            <tbody>
              {r.topProducts.length === 0 && <tr><td colSpan="3" className="muted">No sales yet.</td></tr>}
              {r.topProducts.map((p) => <tr key={p._id}><td>{p.name}</td><td>{p.unitsSold}</td><td>{rupee(p.sales)}</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
