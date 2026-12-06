import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export default function Header() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const shopper = !user || user.role === 'customer';
  return (
    <header className="header">
      <Link to="/" className="logo">SakhiMart</Link>
      <span className="spacer" />
      {!user && <Link to="/register?role=seller" className="link">Sell with us</Link>}
      {user && <Link to={`/${user.role}`} className="link">{user.role === 'customer' ? 'My orders' : 'My dashboard'}</Link>}
      {user ? (
        <>
          <span className="muted">Hi, {user.name.split(' ')[0]}</span>
          <button className="btn ghost" onClick={() => { logout(); navigate('/'); }}>Sign out</button>
        </>
      ) : (
        <>
          <Link to="/login" className="link">Sign in</Link>
          <Link to="/register" className="btn ghost">Create account</Link>
        </>
      )}
      {shopper && <Link to="/cart" className="btn gold">Cart<b className="cartcount">{count}</b></Link>}
    </header>
  );
}
