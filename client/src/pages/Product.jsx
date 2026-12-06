import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Header from '../components/Header.jsx';
import { Stepper } from '../components/ProductCard.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { errorText, imgUrl } from '../api/axios.js';
import { rupee } from '../constants.js';
import { useSocketEvent } from '../socket.js';

const REASONS = [['counterfeit', 'Counterfeit or fake'], ['inappropriate', 'Inappropriate'], ['misleading', 'Misleading description'], ['other', 'Other']];
const Stars = ({ n }) => <span className="stars" role="img" aria-label={`${n} out of 5`}>{'★'.repeat(Math.round(n))}{'☆'.repeat(5 - Math.round(n))}</span>;

export default function Product() {
  const { id } = useParams();
  const { user } = useAuth();
  const { qtyOf, setQty } = useCart();
  const [p, setP] = useState(null);
  const [error, setError] = useState('');
  const [img, setImg] = useState(0);
  const [reviews, setReviews] = useState(null);
  const [rev, setRev] = useState({ rating: 5, comment: '' });
  const [report, setReport] = useState(null); // null = form hidden
  const [msg, setMsg] = useState(null); // { ok, text } for the review and report forms

  const loadProduct = useCallback(() => {
    api.get(`/products/${id}`).then((r) => setP(r.data.product)).catch((e) => setError(errorText(e)));
  }, [id]);
  const loadReviews = useCallback((page = 1) => {
    api.get(`/reviews/product/${id}`, { params: { page, limit: 10 } })
      .then((r) => setReviews((prev) => ({ ...r.data, reviews: page > 1 && prev ? [...prev.reviews, ...r.data.reviews] : r.data.reviews })))
      .catch(() => {});
  }, [id]);
  useEffect(() => { setImg(0); loadProduct(); loadReviews(1); }, [loadProduct, loadReviews]);

  // Live stock on this page too
  useSocketEvent('stock:updated', ({ productId, stock }) => setP((cur) => (cur && cur._id === productId ? { ...cur, stock } : cur)));

  const send = async (fn, okText, dupText) => {
    setMsg(null);
    try {
      await fn();
      setMsg({ ok: true, text: okText });
      return true;
    } catch (e) {
      setMsg({ ok: false, text: e.response?.status === 409 ? dupText : errorText(e) });
      return false;
    }
  };
  const submitReview = async (e) => {
    e.preventDefault();
    const ok = await send(() => api.post('/reviews', { productId: id, rating: Number(rev.rating), comment: rev.comment || undefined }), 'Thanks, your review is posted.', 'You have already reviewed this product.');
    if (ok) { setRev({ rating: 5, comment: '' }); loadReviews(1); loadProduct(); }
  };
  const submitReport = async (e) => {
    e.preventDefault();
    const ok = await send(() => api.post('/reports', { productId: id, reason: report.reason, details: report.details || undefined }), 'Thanks. An admin will look at this item.', 'You have already reported this item.');
    if (ok) setReport(null);
  };

  if (error) return <><Header /><main className="page"><p className="error" role="alert">{error}</p><Link to="/" className="btn ghost">Back to shop</Link></main></>;
  if (!p) return <><Header /><p className="center-note">Loading product…</p></>;

  const off = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
  const out = p.stock <= 0;
  const low = !out && p.stock <= p.lowStockLimit;
  const isCustomer = user?.role === 'customer';

  return (
    <>
      <Header />
      <main className="page">
        <Link to="/" className="link">‹ Back to shop</Link>
        <div className="layout2">
          <div className="stack">
            <div className="bigimg">{p.images?.[img] && <img src={imgUrl(p.images[img])} alt={p.name} />}</div>
            {p.images?.length > 1 && (
              <div className="thumbs">
                {p.images.map((src, i) => (
                  <button key={src} className={`thumbbtn ${i === img ? 'on' : ''}`} onClick={() => setImg(i)} aria-label={`Show photo ${i + 1}`}><img className="thumb" src={imgUrl(src)} alt="" /></button>
                ))}
              </div>
            )}
          </div>

          <div className="card form">
            <h1 className="title">{p.name}</h1>
            <p className="muted">Sold by {p.shop?.shopName}{p.category ? ` · ${p.category}` : ''}</p>
            {p.ratingCount > 0 && <div><Stars n={p.ratingAvg} /> <span className="muted">{p.ratingAvg} ({p.ratingCount} {p.ratingCount === 1 ? 'review' : 'reviews'})</span></div>}
            <div className="pprice"><div><b className="big">{rupee(p.price)}</b>{off > 0 && <> <s>{rupee(p.mrp)}</s> <span className="pill ok">{off}% off</span></>}</div></div>
            <span className={`pill ${out ? 'bad' : low ? 'warn' : 'ok'}`}>{out ? 'Out of stock' : low ? `Only ${p.stock} left` : `In stock · ${p.stock} left`}</span>
            {p.description && <p>{p.description}</p>}
            {qtyOf(p._id) ? <Stepper p={p} /> : <button className="btn primary" disabled={out} onClick={() => setQty(p, 1)}>{out ? 'Unavailable' : 'Add to cart'}</button>}
            {qtyOf(p._id) > 0 && <Link to="/cart" className="btn gold">Go to cart</Link>}
            {isCustomer && !report && <button className="link reportbtn" onClick={() => { setMsg(null); setReport({ reason: 'counterfeit', details: '' }); }}>Report this item</button>}
          </div>
        </div>

        {report && (
          <form className="card form" onSubmit={submitReport}>
            <h2>Report this item</h2>
            <label>Reason<select value={report.reason} onChange={(e) => setReport({ ...report, reason: e.target.value })}>{REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label>Details (optional)<textarea rows="3" maxLength="500" value={report.details} onChange={(e) => setReport({ ...report, details: e.target.value })} /></label>
            <div className="actions"><button className="btn primary">Send report</button><button type="button" className="btn ghost" onClick={() => setReport(null)}>Cancel</button></div>
          </form>
        )}
        {msg && <p className={msg.ok ? 'note' : 'error'} role="status">{msg.text}</p>}

        <section className="stack">
          <h2 className="sub">Reviews{reviews ? ` (${reviews.total})` : ''}</h2>
          {isCustomer && (
            <form className="card form" onSubmit={submitReview}>
              <b>Write a review</b>
              <label>Rating<select value={rev.rating} onChange={(e) => setRev({ ...rev, rating: e.target.value })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'star' : 'stars'}</option>)}</select></label>
              <label>Comment (optional)<textarea rows="3" maxLength="500" value={rev.comment} onChange={(e) => setRev({ ...rev, comment: e.target.value })} /></label>
              <p className="hint">You can review a product after it has been delivered to you.</p>
              <button className="btn primary">Post review</button>
            </form>
          )}
          {!user && <p className="muted"><Link to="/login" className="link"><u>Sign in</u></Link> as a customer to write a review.</p>}
          {reviews && reviews.reviews.length === 0 && <p className="muted">No reviews yet.</p>}
          {reviews?.reviews.map((r) => (
            <div key={r._id} className="card">
              <div className="toolbar"><b>{r.customer?.name || 'Customer'}</b><span className="muted">{new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
              <Stars n={r.rating} />
              {r.comment && <p>{r.comment}</p>}
            </div>
          ))}
          {reviews && reviews.page < reviews.pages && <button className="btn ghost" onClick={() => loadReviews(reviews.page + 1)}>Show more reviews</button>}
        </section>
      </main>
    </>
  );
}
