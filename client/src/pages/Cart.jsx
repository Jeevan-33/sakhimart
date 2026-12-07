import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../components/Header.jsx';
import StockBadge from '../components/StockBadge.jsx';
import api, { imgUrl } from '../api/axios.js';
import { useCart, maxQty } from '../context/CartContext.jsx';
import { rs } from '../format.js';

export const groupByShop = (items) => items.reduce((g, i) => {
  (g[i.shopId] ||= { shopName: i.shopName, items: [] }).items.push(i);
  return g;
}, {});

export default function Cart() {
  const { items, setQty, remove, patch, total } = useCart();
  const navigate = useNavigate();
  const groups = Object.values(groupByShop(items));
  const blocked = items.some((i) => i.stock === 0);

  useEffect(() => {
    items.forEach((i) => {
      api.get(`/products/${i.productId}`)
        .then((r) => patch(i.productId, { stock: r.data.product.stock, price: r.data.product.price }))
        .catch((e) => e.response?.status === 404 && remove(i.productId));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Header />
      <main className="page">
        <h1 className="title">Your cart</h1>
        {items.length === 0 ? (
          <div className="card center-note">Your cart is empty. <Link to="/" className="link"><b>Browse products</b></Link></div>
        ) : (
          <div className="cartlayout">
            <div className="stack">
              {groups.map((g) => (
                <section key={g.items[0].shopId} className="card">
                  <div className="toolbar"><b>Sold by {g.shopName}</b><span className="pill info">Sent separately</span></div>
                  {g.items.map((i) => (
                    <div key={i.productId} className="cartitem">
                      {i.image ? <img className="thumb" src={imgUrl(i.image)} alt="" /> : <div className="thumb blank" />}
                      <div className="grow">
                        <b>{i.name}</b>
                        <div className="muted">{rs(i.price)} each</div>
                        <StockBadge p={{ stock: i.stock, lowStockLimit: 3 }} />
                      </div>
                      <div className="stepper">
                        <button aria-label="Decrease quantity" disabled={i.qty <= 1} onClick={() => setQty(i.productId, i.qty - 1)}>−</button>
                        <span aria-live="polite">{i.qty}</span>
                        <button aria-label="Increase quantity" disabled={i.qty >= maxQty(i)} onClick={() => setQty(i.productId, i.qty + 1)}>+</button>
                      </div>
                      <b className="linetotal">{rs(i.price * i.qty)}</b>
                      <button className="btn ghost small" onClick={() => remove(i.productId)}>Remove</button>
                    </div>
                  ))}
                </section>
              ))}
            </div>
            <aside className="card summary">
              <h2 className="sub">Order summary</h2>
              <div className="toolbar"><span>Items</span><span>{rs(total)}</span></div>
              <div className="toolbar"><span>Delivery</span><span>Free</span></div>
              <div className="toolbar"><b>Total</b><b>{rs(total)}</b></div>
              {blocked && <p className="error">Remove out-of-stock items to continue.</p>}
              <button className="btn primary" disabled={blocked} onClick={() => navigate('/checkout')}>Checkout</button>
              <p className="hint">Final prices are confirmed by the server when you place the order.</p>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}
