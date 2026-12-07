import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Header from '../components/Header.jsx';
import api, { errorText } from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { rs } from '../format.js';

function validate(a) {
  if (a.fullName.trim().length < 2) return 'Enter the full name';
  if (!/^\d{10}$/.test(a.phone)) return 'Phone must be exactly 10 digits';
  if (!a.line1.trim()) return 'Enter address line 1';
  if (!a.city.trim() || !a.state.trim()) return 'Enter city and state';
  if (!/^\d{6}$/.test(a.pincode)) return 'PIN code must be exactly 6 digits';
  return '';
}

export default function Checkout() {
  const { user } = useAuth();
  const { items, total, clear } = useCart();
  const navigate = useNavigate();
  const [a, setA] = useState({ fullName: user?.name || '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setA({ ...a, [k]: e.target.value });

  if (items.length === 0 && !busy) return <Navigate to="/cart" replace />;

  const submit = async (e) => {
    e.preventDefault();
    const problem = validate(a);
    if (problem) return setError(problem);
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/orders', {
        items: items.map((i) => ({ productId: i.productId, qty: i.qty })),
        address: { ...a, line2: a.line2.trim() || undefined },
        paymentMethod: 'cod',
      });
      clear();
      navigate(`/orders/${data.order._id}`, { replace: true });
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <>
      <Header />
      <main className="page">
        <h1 className="title">Checkout</h1>
        <div className="cartlayout">
          <form className="card form" onSubmit={submit}>
            <h2>Delivery address</h2>
            <label>Full name<input required value={a.fullName} onChange={set('fullName')} autoComplete="name" /></label>
            <label>Phone (10 digits)<input required inputMode="numeric" maxLength={10} value={a.phone} onChange={set('phone')} autoComplete="tel" /></label>
            <label>Address line 1<input required value={a.line1} onChange={set('line1')} autoComplete="address-line1" /></label>
            <label>Address line 2 (optional)<input value={a.line2} onChange={set('line2')} autoComplete="address-line2" /></label>
            <div className="grid2">
              <label>City<input required value={a.city} onChange={set('city')} /></label>
              <label>State<input required value={a.state} onChange={set('state')} /></label>
            </div>
            <label>PIN code (6 digits)<input required inputMode="numeric" maxLength={6} value={a.pincode} onChange={set('pincode')} autoComplete="postal-code" /></label>
            <h2>Payment</h2>
            <label className="check"><input type="radio" checked readOnly />Cash on delivery (only option for now)</label>
            {error && <p className="error" role="alert">{error} {' '}<Link to="/cart"><u>Back to cart</u></Link></p>}
            <button className="btn primary" disabled={busy}>{busy ? 'Placing order…' : `Place order · ${rs(total)}`}</button>
          </form>
          <aside className="card summary">
            <h2 className="sub">Your items</h2>
            {items.map((i) => <div key={i.productId} className="toolbar"><span>{i.name} × {i.qty}</span><span>{rs(i.price * i.qty)}</span></div>)}
            <div className="toolbar"><span>Delivery</span><span>Free</span></div>
            <div className="toolbar"><b>Total</b><b>{rs(total)}</b></div>
          </aside>
        </div>
      </main>
    </>
  );
}
