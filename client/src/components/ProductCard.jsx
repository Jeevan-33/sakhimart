import { imgUrl } from '../api/axios.js';
import { useCart, maxQty } from '../context/CartContext.jsx';
import { rs } from '../format.js';
import StockBadge from './StockBadge.jsx';

export default function ProductCard({ p }) {
  const { items, add } = useCart();
  const inCart = items.find((i) => i.productId === p._id)?.qty || 0;
  const out = p.stock === 0;
  const atMax = inCart >= maxQty({ stock: p.stock });
  return (
    <article className="card product">
      {p.images?.[0] ? <img className="pimg" src={imgUrl(p.images[0])} alt={p.name} loading="lazy" /> : <div className="pimg blank" />}
      <span>{p.shop?.shopName}</span>
      <b>{p.name}</b>
      <div className="price">
        <b>{rs(p.price)}</b>
        {p.mrp > p.price && <s className="muted">{rs(p.mrp)}</s>}
      </div>
      {p.ratingCount > 0 && <span>★ {p.ratingAvg.toFixed(1)} ({p.ratingCount})</span>}
      <StockBadge p={p} />
      <button className="btn primary small" disabled={out || atMax} onClick={() => add(p)}>
        {out ? 'Unavailable' : atMax ? 'Max in cart' : inCart ? `Add another (${inCart} in cart)` : 'Add to cart'}
      </button>
    </article>
  );
}
