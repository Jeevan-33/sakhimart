import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Header from '../../components/Header.jsx';
import api, { errorText } from '../../api/axios.js';
import { useSocket, useSocketEvent } from '../../context/SocketContext.jsx';
import { rs, when } from '../../format.js';

const STEPS = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];

function Progress({ sub }) {
  if (sub.status === 'Cancelled') {
    return <p className="error">Cancelled{sub.cancelReason ? `: ${sub.cancelReason}` : ''}</p>;
  }
  const now = STEPS.indexOf(sub.status);
  return (
    <ol className="track">
      {STEPS.map((s, i) => {
        const at = sub.history?.find((h) => h.status === s)?.at;
        return (
          <li key={s} className={i < now ? 'done' : i === now ? 'now' : ''}>
            <i />
            <b>{s}</b>
            <span>{at ? when(at) : ''}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default function OrderTracking() {
  const { id } = useParams();
  const { connected } = useSocket();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/orders/${id}`).then((r) => setOrder(r.data.order)).catch((e) => setError(errorText(e)));
  }, [id]);

  useSocketEvent('order:updated', (u) => {
    if (u.orderId !== id) return;
    setOrder((o) => o && { ...o, subOrders: o.subOrders.map((s) => (s._id === u.subOrderId ? { ...s, status: u.status, history: u.history } : s)) });
  });

  return (
    <>
      <Header />
      <main className="page">
        {error && <p className="error" role="alert">{error}</p>}
        {!error && !order && <p className="center-note">Loading order…</p>}
        {order && (
          <>
            <div className="toolbar">
              <div><p className="muted">Placed {when(order.createdAt)}</p><h1 className="title">Order #{order.orderNumber}</h1></div>
              {connected && <span className="pill ok live">● Live updates on</span>}
            </div>
            <p className="note">Each seller ships their part separately, so parcels may arrive on different days.</p>
            {order.subOrders.map((s) => (
              <section key={s._id} className="card stack">
                <div className="toolbar"><b>Sold by {s.shopName}</b><span className="pill info">{s.status}</span></div>
                <Progress sub={s} />
                {s.items.map((it, n) => <div key={n} className="toolbar"><span>{it.name} × {it.qty}</span><span>{rs(it.price * it.qty)}</span></div>)}
              </section>
            ))}
            <div className="card">
              <div className="toolbar"><b>Total (cash on delivery)</b><b>{rs(order.total)}</b></div>
              <span>Deliver to {order.address.fullName}, {order.address.line1}, {order.address.city} {order.address.pincode}</span>
            </div>
            <Link to="/" className="btn ghost">Continue shopping</Link>
          </>
        )}
      </main>
    </>
  );
}
