import { createContext, useContext, useEffect, useState } from 'react';
import { useSocketEvent } from '../socket.js';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

const KEY = 'sakhimart_cart';
const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
};

// items: { [productId]: { product, qty } }. The product is kept so the cart can show it without another request.
export function CartProvider({ children }) {
  const [items, setItems] = useState(read);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage unavailable */ }
  }, [items]);

  // Live stock: if stock drops below what is in the cart, the quantity is lowered
  useSocketEvent('stock:updated', ({ productId, stock }) =>
    setItems((prev) => {
      const row = prev[productId];
      if (!row) return prev;
      const next = { ...prev };
      if (stock <= 0) delete next[productId];
      else next[productId] = { product: { ...row.product, stock }, qty: Math.min(row.qty, stock) };
      return next;
    })
  );

  const setQty = (product, qty) =>
    setItems((prev) => {
      const next = { ...prev };
      const q = Math.max(0, Math.min(qty, product.stock, 20));
      if (q) next[product._id] = { product, qty: q };
      else delete next[product._id];
      return next;
    });

  const list = Object.values(items);
  const value = {
    list,
    count: list.reduce((n, r) => n + r.qty, 0),
    total: list.reduce((n, r) => n + r.qty * r.product.price, 0),
    qtyOf: (id) => items[id]?.qty || 0,
    setQty,
    clear: () => setItems({}),
  };
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
