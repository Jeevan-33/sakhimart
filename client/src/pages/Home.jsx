import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header.jsx';
import ProductCard from '../components/ProductCard.jsx';
import api, { errorText } from '../api/axios.js';
import { CATEGORIES } from '../constants.js';
import { useSocketEvent } from '../context/SocketContext.jsx';

const SORTS = [['', 'Newest'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low']];

export default function Home() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('');
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let stale = false;
    setProducts(null);
    setError('');
    api.get('/products', { params: { search: query || undefined, category: category || undefined, sort: sort || undefined } })
      .then((r) => !stale && setProducts(r.data.products))
      .catch((e) => !stale && setError(errorText(e)));
    return () => { stale = true; };
  }, [query, category, sort]);

  useSocketEvent('stock:updated', ({ productId, stock }) =>
    setProducts((list) => list && list.map((p) => (p._id === productId ? { ...p, stock } : p))));

  return (
    <>
      <Header />
      <main className="page">
        <section className="hero">
          <div className="tags"><span>Live stock updates</span><span>Shops opened only by Aadhaar-verified women owners</span></div>
          <h1>One storefront for women-led small businesses</h1>
          <p>Buy from many sellers in one order, see real-time availability, and track every parcel.</p>
          <div className="row">
            <a href="#shop" className="btn gold">Start shopping</a>
            <Link to="/register?role=seller" className="btn outline-light">Open your shop</Link>
          </div>
        </section>
        <section className="cards3">
          <div className="card"><b>Live stock</b><span>See exactly what is in stock right now</span></div>
          <div className="card"><b>One checkout, many sellers</b><span>Buy from several shops in a single order</span></div>
          <div className="card"><b>Track every parcel</b><span>Each seller’s order has its own live status</span></div>
        </section>

        <section id="shop" className="stack">
          <div className="toolbar">
            <input className="grow" type="search" aria-label="Search products" placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className="chips" role="group" aria-label="Categories">
            {['', ...CATEGORIES].map((c) => (
              <button key={c} className={category === c ? 'chip on' : 'chip'} aria-pressed={category === c} onClick={() => setCategory(c)}>{c || 'All'}</button>
            ))}
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          {!error && products === null && <p className="center-note">Loading products…</p>}
          {products?.length === 0 && <p className="center-note">No products found</p>}
          <div className="pgrid">{products?.map((p) => <ProductCard key={p._id} p={p} />)}</div>
        </section>
      </main>
    </>
  );
}
