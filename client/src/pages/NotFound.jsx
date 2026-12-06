import { Link } from 'react-router-dom';
import Header from '../components/Header.jsx';

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="page narrow">
        <h1 className="title">Page not found</h1>
        <p className="muted">The address may be mistyped, or the page may have moved.</p>
        <Link to="/" className="btn primary">Back to the shop</Link>
      </main>
    </>
  );
}
