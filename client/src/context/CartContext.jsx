import { createContext, useContext, useEffect, useState } from 'react';
import { useSocketEvent } from './SocketContext.jsx';

const KEY = 'sakhimart_cart';
const MAX_PER_ITEM = 20;
const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
export const maxQty = (i) => Math.max(1, Math.min(MAX_PER_ITEM, i.stock));

export function CartProvider({ children }) {
  const [items, setItems] = useState(read);
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(items)), [items]);

  const add = (p) => setItems((list) => {
    const have = list.find((i) => i.productId === p._id);
    if (have) return list.map((i) => (i === have ? { ...i, qty: Math.min(i.qty + 1, maxQty(i)) } : i));
    return [...list, { productId: p._id, qty: 1, name: p.name, price: p.price, image: p.images?.[0] || '', shopId: p.shop?._id, shopName: p.shop?.shopName, stock: p.stock }];
  });
  const setQty = (id, q) => setItems((l) => l.map((i) => (i.productId === id ? { ...i, qty: Math.max(1, Math.min(q, maxQty(i))) } : i)));
  const remove = (id) => setItems((l) => l.filter((i) => i.productId !== id));
  const clear = () => setItems([]);
  const patch = (id, f) => setItems((l) => l.map((i) => {
    if (i.productId !== id) return i;
    const n = { ...i, ...f };
    return { ...n, qty: Math.min(n.qty, maxQty(n)) };
  }));

  useSocketEvent('stock:updated', ({ productId, stock }) => patch(productId, { stock }));

  const count = items.reduce((s, i) => s + i.qty, 0);
  const total = items.reduce((s, i) => s + i.qty * i.price, 0);
  return <CartContext.Provider value={{ items, add, setQty, remove, clear, patch, count, total }}>{children}</CartContext.Provider>;
}
