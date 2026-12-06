import { Link } from 'react-router-dom';
import { imgUrl } from '../api/axios.js';
import { useCart } from '../context/CartContext.jsx';
import { rupee } from '../constants.js';

export function Stepper({ p }) {
  const { qtyOf, setQty } = useCart();
  const n = qtyOf(p._id);
  return (
    <div className="stepper">
      <button aria-label={`Remove one ${p.name}`} onClick={() => setQty(p, n - 1)}>−</button>
      <span aria-live="polite">{n}</span>
      <button aria-label={`Add one ${p.name}`} disabled={n >= p.stock || n >= 20} onClick={() => setQty(p, n + 1)}>+</button>
    </div>
  );
}

export default function ProductCard({ p }) {
  const { qtyOf, setQty } = useCart();
  const off = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
  const out = p.stock <= 0;
  const low = !out && p.stock <= p.lowStockLimit;
  return (
    <article className="pcard">
      <div className="pimg">
        {p.images?.[0] && <Link to={`/product/${p._id}`}><img src={imgUrl(p.images[0])} alt={p.name} loading="lazy" /></Link>}
        {off > 0 && <span className="badge off">{off}% off</span>}
        <span className={`badge stock ${out ? 'out' : low ? 'low' : ''}`}>
          {out ? 'Out of stock' : low ? `Only ${p.stock} left` : `In stock · ${p.stock} left`}
        </span>
      </div>
      <div className="pbody">
        <h3><Link to={`/product/${p._id}`}>{p.name}</Link></h3>
        <p className="muted">by {p.shop?.shopName}</p>
        {p.ratingCount > 0 && <p className="muted">★ {p.ratingAvg} ({p.ratingCount})</p>}
        <div className="pprice">
          <div><b>{rupee(p.price)}</b>{off > 0 && <s>{rupee(p.mrp)}</s>}</div>
          {qtyOf(p._id) ? (
            <Stepper p={p} />
          ) : (
            <button className="btn small add" disabled={out} onClick={() => setQty(p, 1)}>{out ? 'Sold out' : 'Add'}</button>
          )}
        </div>
      </div>
    </article>
  );
}
