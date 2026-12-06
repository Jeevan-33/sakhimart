import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../components/Header.jsx';
import { Stepper } from '../components/ProductCard.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { errorText, imgUrl } from '../api/axios.js';
import { rupee } from '../constants.js';

const BLANK = { fullName: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '' };

export default function Cart() {
  const { list, total, clear } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [addr, setAddr] = useState(BLANK);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setAddr({ ...addr, [k]: e.target.value });

  useEffect(() => {
    if (user?.name) setAddr((a) => (a.fullName ? a : { ...a, fullName: user.name }));
  }, [user]);

  // Group lines by shop, because each shop gets its own sub-order
  const byShop = list.reduce((m, r) => {
    const id = r.product.shop?._id;
    (m[id] ||= { name: r.product.shop?.shopName, rows: [] }).rows.push(r);
    return m;
  }, {});

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/orders', {
        items: list.map((r) => ({ productId: r.product._id, qty: r.qty })),
        address: { ...addr, line2: addr.line2 || undefined },
        paymentMethod: 'cod',
      });
      clear();
      navigate('/customer', { state: { placed: data.order.orderNumber } });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (list.length === 0) {
    return (
      <>
        <Header />
        <main className="page narrow">
          <h1 className="title">Your cart is empty</h1>
          <p className="muted">Add something from a women-led shop to get started.</p>
          <Link to="/" className="btn primary">Browse products</Link>
        </main>
      </>
    );
  }

  const shopCount = Object.keys(byShop).length;
  return (
    <>
      <Header />
      <main className="page">
        <h1 className="title">Your cart</h1>
        <div className="layout2">
          <div className="stack">
            {Object.entries(byShop).map(([id, g]) => (
              <section key={id} className="card">
                <b>{g.name}</b>
                {g.rows.map(({ product: p, qty }) => (
                  <div key={p._id} className="line">
                    {p.images?.[0] ? <img className="thumb sm" src={imgUrl(p.images[0])} alt="" /> : <span className="thumb sm blank" />}
                    <div className="grow"><div>{p.name}</div><span className="muted">{rupee(p.price)} each · {p.stock} in stock</span></div>
                    <Stepper p={p} />
                    <b>{rupee(p.price * qty)}</b>
                  </div>
                ))}
              </section>
            ))}
          </div>

          <form className="card form" onSubmit={submit}>
            <h2>Delivery address</h2>
            {user?.role !== 'customer' ? (
              <p className="note">{user ? 'Only customer accounts can place orders.' : <><Link to="/login" className="link"><u>Sign in</u></Link> or <Link to="/register" className="link"><u>create an account</u></Link> to place your order.</>}</p>
            ) : null}
            <label>Full name<input required value={addr.fullName} onChange={set('fullName')} autoComplete="name" /></label>
            <label>Phone (10 digits)<input required inputMode="numeric" pattern="\d{10}" value={addr.phone} onChange={set('phone')} autoComplete="tel" /></label>
            <label>Address line 1<input required value={addr.line1} onChange={set('line1')} autoComplete="address-line1" /></label>
            <label>Address line 2 (optional)<input value={addr.line2} onChange={set('line2')} autoComplete="address-line2" /></label>
            <div className="grid2">
              <label>City<input required value={addr.city} onChange={set('city')} autoComplete="address-level2" /></label>
              <label>State<input required value={addr.state} onChange={set('state')} autoComplete="address-level1" /></label>
            </div>
            <label>PIN code (6 digits)<input required inputMode="numeric" pattern="\d{6}" value={addr.pincode} onChange={set('pincode')} autoComplete="postal-code" /></label>
            <div className="sumrow"><span>{shopCount} {shopCount === 1 ? 'seller' : 'sellers'} · free delivery</span><b>{rupee(total)}</b></div>
            <p className="hint">Pay on delivery. Each seller ships and updates their part of the order separately.</p>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn primary" disabled={busy || user?.role !== 'customer'}>{busy ? 'Placing order…' : 'Place order'}</button>
          </form>
        </div>
      </main>
    </>
  );
}
