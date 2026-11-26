import Header from '../components/Header.jsx';
import { useAuth } from '../context/AuthContext.jsx';

// One shell reused for the three role dashboards. Each phase fills in real content.
const CONTENT = {
  customer: { title: 'Customer dashboard', next: ['My orders and live tracking (Phase 6)', 'Reviews (Phase 7)', 'Saved addresses (Phase 7)'] },
  seller: { title: 'Seller dashboard', next: ['Aadhaar check and shop profile (Phase 3)', 'Products and live stock (Phase 3)', 'Orders and status updates (Phase 6)', 'Sales charts (Phase 7)'] },
  admin: { title: 'Admin dashboard', next: ['Seller approvals (Phase 3)', 'Moderation queue (Phase 7)', 'Marketplace summary (Phase 7)'] },
};

export default function Dashboard({ role }) {
  const { user } = useAuth();
  const c = CONTENT[role];
  return (
    <>
      <Header />
      <main className="page">
        <p className="muted">{c.title}</p>
        <h1 className="title">Hello, {user.name}</h1>
        <div className="card">
          <b>Signed in as {user.role}</b>
          <span className="muted">{user.email}</span>
        </div>
        <h2 className="sub">Coming next</h2>
        <ul className="list">{c.next.map((n) => <li key={n}>{n}</li>)}</ul>
      </main>
    </>
  );
}
