export default function StockBadge({ p }) {
  if (p.stock === 0) return <span className="pill bad">Out of stock</span>;
  if (p.stock <= p.lowStockLimit) return <span className="pill warn">Only {p.stock} left</span>;
  return <span className="pill ok">In stock - {p.stock} left</span>;
}
