import { useCallback, useEffect, useState } from 'react';
import api, { errorText } from '../../api/axios.js';
import { rupee } from '../../constants.js';
import { useSocketEvent } from '../../socket.js';

const NEXT = { Placed: 'Confirmed', Confirmed: 'Packed', Packed: 'Shipped', Shipped: 'Delivered' };
const PILL = { Placed: 'info', Confirmed: 'info', Packed: 'warn', Shipped: 'warn', Delivered: 'ok', Cancelled: 'bad' };

export default function SellerOrders() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/orders/seller').then((r) => setRows(r.data.orders)).catch((e) => setError(errorText(e)));
  }, []);
  useEffect(() => { load(); }, [load]);
  useSocketEvent('order:new', load); // a customer just ordered from this shop

  const move = async (row, status) => {
    setError('');
    try {
      await api.patch(`/orders/${row.orderId}/sub-orders/${row.subOrder._id}/status`, { status });
      load();
    } catch (e) {
      setError(errorText(e));
    }
  };

  if (!rows) return error ? <p className="error" role="alert">{error}</p> : <p className="center-note">Loading orders…</p>;
  return (
    <div className="stack">
      {error && <p className="error" role="alert">{error}</p>}
      {rows.length === 0 && <div className="card"><b>No orders yet</b><span>New orders appear here the moment a customer places them.</span></div>}
      {rows.map((r) => {
        const s = r.subOrder;
        return (
          <section key={s._id} className="card stack">
            <div className="toolbar">
              <div><b>{r.orderNumber}</b><div className="muted">{r.customerName} · {new Date(r.placedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div></div>
              <span className={`pill ${PILL[s.status]}`}>{s.status}</span>
            </div>
            <div>{s.items.map((i) => <div key={i.product}>{i.name} × {i.qty}</div>)}</div>
            <div className="muted">Ship to {r.address.fullName}, {r.address.line1}, {r.address.city} {r.address.pincode} · {r.address.phone} · Pay on delivery · {rupee(s.subtotal)}</div>
            <div className="actions">
              {NEXT[s.status] && <button className="btn small primary" onClick={() => move(r, NEXT[s.status])}>Mark {NEXT[s.status].toLowerCase()}</button>}
              {['Placed', 'Confirmed'].includes(s.status) && <button className="btn small danger" onClick={() => move(r, 'Cancelled')}>Cancel order</button>}
            </div>
          </section>
        );
      })}
    </div>
  );
}
