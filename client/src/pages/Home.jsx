import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header.jsx';
import ProductCard from '../components/ProductCard.jsx';
import api, { errorText } from '../api/axios.js';
import { CATEGORIES } from '../constants.js';
import { useSocketEvent } from '../socket.js';

export default function Home() {
  const [products, setProducts] = useState(null);
  const [shops, setShops] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [shop, setShop] = useState('');
  const [sort, setSort] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/shops/public').then((r) => setShops(r.data.shops)).catch(() => {});
  }, []);

  useEffect(() => {
    let stale = false;
    const t = setTimeout(() => {
      const params = { search: search.trim() || undefined, category: category || undefined, shop: shop || undefined, sort: sort || undefined };
      api.get('/products', { params })
        .then((r) => { if (!stale) { setProducts(r.data.products); setError(''); } })
        .catch((e) => { if (!stale) setError(errorText(e)); });
    }, 250);
    return () => { stale = true; clearTimeout(t); };
  }, [search, category, shop, sort]);

  // Live stock: numbers on the cards change without a refresh
  useSocketEvent('stock:updated', ({ productId, stock }) =>
    setProducts((ps) => ps && ps.map((p) => (p._id === productId ? { ...p, stock } : p)))
  );

  const filtered = search || category || shop;
  const clear = () => { setSearch(''); setCategory(''); setShop(''); };

  return (
    <>
      <Header />
      <main className="page">
        <section className="hero">
          <div className="tags"><span>Live stock updates</span><span>Shops opened only by Aadhaar-verified women owners</span></div>
          <h1>One storefront for women-led small businesses</h1>
          <p>Buy from many sellers in one order, see real-time availability, and track every parcel.</p>
          <div className="row">
            <a href="#products" className="btn gold">Shop now</a>
            <Link to="/register?role=seller" className="btn outline-light">Open your shop</Link>
          </div>
        </section>

        <section className="cards3">
          <div className="card"><b>Live stock</b><span>See exactly what is in stock right now</span></div>
          <div className="card"><b>One checkout, many sellers</b><span>Buy from several shops in a single order</span></div>
          <div className="card"><b>Track every parcel</b><span>Each seller’s order has its own live status</span></div>
        </section>

        <section id="products" className="stack">
          <div className="searchbar">
            <input type="search" aria-label="Search products" placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="">Newest first</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </div>
          <div className="chips" role="group" aria-label="Categories">
            {CATEGORIES.map((c) => (
              <button key={c} className="chip" aria-pressed={category === c} onClick={() => setCategory(category === c ? '' : c)}>{c}</button>
            ))}
          </div>

          {error && <p className="error" role="alert">{error}</p>}
          {!products && !error && <p className="center-note">Loading products…</p>}
          {products && products.length === 0 && (
            <div className="card">
              <b>{filtered ? 'No products match these filters' : 'No products yet'}</b>
              <span>{filtered ? 'Try a different word or category.' : 'Shops will list their products here once they are approved.'}</span>
              {filtered && <button className="btn small ghost" onClick={clear}>Clear filters</button>}
            </div>
          )}
          {products && products.length > 0 && <div className="pgrid">{products.map((p) => <ProductCard key={p._id} p={p} />)}</div>}
        </section>

        {shops.length > 0 && (
          <section className="stack">
            <h2 className="sub">Women-led shops</h2>
            <div className="shops">
              {shops.map((s) => (
                <button key={s._id} className="card shopcard" aria-pressed={shop === s._id} onClick={() => { setShop(shop === s._id ? '' : s._id); document.getElementById('products').scrollIntoView(); }}>
                  <b>{s.shopName}</b>
                  <span>{s.category || 'Local products'}</span>
                  <span className="pill ok">Aadhaar-verified</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
