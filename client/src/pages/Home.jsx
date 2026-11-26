import { Link } from 'react-router-dom';
import Header from '../components/Header.jsx';

// Phase 4 will turn this into the full storefront (see the preview page)
export default function Home() {
  return (
    <>
      <Header />
      <main className="page">
        <section className="hero">
          <div className="tags"><span>Live stock updates</span><span>Shops opened only by Aadhaar-verified women owners</span></div>
          <h1>One storefront for women-led small businesses</h1>
          <p>Buy from many sellers in one order, see real-time availability, and track every parcel.</p>
          <div className="row">
            <Link to="/register" className="btn gold">Start shopping</Link>
            <Link to="/register?role=seller" className="btn outline-light">Open your shop</Link>
          </div>
        </section>
        <section className="cards3">
          <div className="card"><b>Live stock</b><span>See exactly what is in stock right now</span></div>
          <div className="card"><b>One checkout, many sellers</b><span>Buy from several shops in a single order</span></div>
          <div className="card"><b>Track every parcel</b><span>Each seller’s order has its own live status</span></div>
        </section>
      </main>
    </>
  );
}
