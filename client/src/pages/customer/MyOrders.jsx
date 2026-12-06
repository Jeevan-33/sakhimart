import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Header from '../../components/Header.jsx';
import api, { errorText } from '../../api/axios.js';
import { rupee, STEPS } from '../../constants.js';
import { useSocketEvent } from '../../socket.js';

function Track({ sub }) {
  if (sub.status === 'Cancelled') return <p className="error">Cancelled{sub.cancelReason ? `: ${sub.cancelReason}` : ''}</p>;
  const at = STEPS.indexOf(sub.status);
  return (
    <ol className="track" aria-label={`Status: ${sub.status}`}>
      {STEPS.map((s, i) => <li key={s} className={i < at || sub.status === 'Delivered' ? 'done' : i === at ? 'now' : ''}>{s}</li>)}
    </ol>
  );
}

export default function MyOrders() {
  const placed = useLocation().state?.placed;
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/orders/mine').then((r) => setOrders(r.data.orders)).catch((e) => setError(errorText(e)));
  }, []);

  // Live tracking: a seller moves a parcel forward and it shows here without a refresh
  useSocketEvent('order:updated', ({ orderId, subOrderId, status, history }) =>
    setOrders((os) => os && os.map((o) => String(o._id) !== String(orderId) ? o : {
      ...o,
      subOrders: o.subOrders.map((s) => (String(s._id) === String(subOrderId) ? { ...s, status, history } : s)),
    }))
  );

  return (
    <>
      <Header />
      <main className="page">
        <h1 className="title">My orders</h1>
        {placed && <p className="note" role="status">Order {placed} placed. You will pay on delivery.</p>}
        {error && <p className="error" role="alert">{error}</p>}
        {!orders && !error && <p className="center-note">Loading orders…</p>}
        {orders?.length === 0 && (
          <div className="card"><b>No orders yet</b><span>When you place an order it appears here with live tracking.</span><Link to="/" className="btn small primary">Browse products</Link></div>
        )}
        {orders?.map((o) => (
          <section key={o._id} className="card stack">
            <div className="toolbar">
              <div><b>{o.orderNumber}</b><div className="muted">{new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · Pay on delivery</div></div>
              <b>{rupee(o.total)}</b>
            </div>
            {o.subOrders.map((s) => (
              <div key={s._id} className="line suborder">
                <div className="grow">
                  <div className="toolbar"><b>{s.shopName}</b><span className="pill info">{s.status}</span></div>
                  <span className="muted">{s.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</span>
                  <Track sub={s} />
                </div>
              </div>
            ))}
          </section>
        ))}
      </main>
    </>
  );
}
