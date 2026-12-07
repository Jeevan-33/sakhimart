import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export default function Header() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  return (
    <header className="header">
      <Link to="/" className="logo">SakhiMart</Link>
      <span className="spacer" />
      <Link to="/cart" className="link cartlink" aria-label={`Cart, ${count} items`}>Cart{count > 0 && <span className="badge">{count}</span>}</Link>
      {user ? (
        <>
          <Link to={`/${user.role}`} className="link">My dashboard</Link>
          <span className="muted">Hi, {user.name.split(' ')[0]}</span>
          <button className="btn ghost" onClick={() => { logout(); navigate('/'); }}>Sign out</button>
        </>
      ) : (
        <>
          <Link to="/register?role=seller" className="link">Sell with us</Link>
          <Link to="/login" className="link">Sign in</Link>
          <Link to="/register" className="btn gold">Create account</Link>
        </>
      )}
    </header>
  );
}
