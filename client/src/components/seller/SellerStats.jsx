import { useCallback, useEffect, useState } from 'react';
import BarChart from '../BarChart.jsx';
import api, { errorText } from '../../api/axios.js';
import { rupee } from '../../constants.js';
import { useSocketEvent } from '../../socket.js';

export default function SellerStats() {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(false);

  const load = useCallback(() => {
    api.get('/orders/seller/summary').then((r) => setS(r.data)).catch((e) => setError(errorText(e)));
  }, []);
  useEffect(() => { load(); }, [load]);
  useSocketEvent('order:new', () => { setNotice(true); load(); });

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!s) return null;
  return (
    <div className="stack">
      {notice && <p className="note" role="status">You have a new order. Open the Orders tab to confirm it.</p>}
      <div className="stats">
        <div className="card"><span>New orders</span><b className="big">{s.newOrders}</b></div>
        <div className="card"><span>Products</span><b className="big">{s.products}</b></div>
        <div className="card"><span>Low-stock alerts</span><b className="big">{s.lowStockCount}</b></div>
        <div className="card"><span>Sales, last 7 days</span><b className="big">{rupee(s.salesLast7Days)}</b></div>
      </div>
      <div className="layout2">
        <div className="card"><b>Sales per day</b><BarChart days={s.last7Days} /></div>
        <div className="card">
          <b>Running low</b>
          {s.lowStock.length === 0 && <span>Nothing is running low.</span>}
          {s.lowStock.map((p) => (
            <div key={p._id} className="line"><div className="grow">{p.name}</div><span className={`pill ${p.stock === 0 ? 'bad' : 'warn'}`}>{p.stock === 0 ? 'Out of stock' : `${p.stock} left`}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}
