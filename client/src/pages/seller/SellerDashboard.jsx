import { useCallback, useEffect, useState } from 'react';
import Header from '../../components/Header.jsx';
import AadhaarFlow from '../../components/seller/AadhaarFlow.jsx';
import ShopForm from '../../components/seller/ShopForm.jsx';
import ProductManager from '../../components/seller/ProductManager.jsx';
import SellerOrders from '../../components/seller/SellerOrders.jsx';
import SellerStats from '../../components/seller/SellerStats.jsx';
import api, { errorText } from '../../api/axios.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function SellerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null); // { aadhaarStatus, shop }
  const [error, setError] = useState('');
  const [tab, setTab] = useState('orders');

  const load = useCallback(() => {
    api.get('/shops/mine').then((r) => setData(r.data)).catch((e) => setError(errorText(e)));
  }, []);
  useEffect(() => { load(); }, [load]);

  const shop = data?.shop;
  let body = <p className="center-note">Loading…</p>;

  if (error) body = <p className="error" role="alert">{error}</p>;
  else if (data) {
    if (!shop && data.aadhaarStatus !== 'verified') {
      // Key forces a fresh flow whenever the saved status changes
      body = <AadhaarFlow key={data.aadhaarStatus} initialStatus={data.aadhaarStatus} onChanged={load} />;
    } else if (!shop) {
      body = <ShopForm onDone={load} />;
    } else if (shop.approvalStatus === 'pending') {
      body = (
        <div className="card form">
          <span className="pill info">Waiting for approval</span>
          <h2>{shop.shopName} is being reviewed</h2>
          <p className="muted">The admin will approve your shop soon. After that you can add products and start selling.</p>
          <button className="btn ghost" onClick={load}>Check status</button>
        </div>
      );
    } else if (shop.approvalStatus === 'approved') {
      body = (
        <>
          <SellerStats />
          <div className="tabs" role="tablist">
            {[['orders', 'Orders'], ['products', 'Products']].map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'tab on' : 'tab'} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>
          {tab === 'orders' ? <SellerOrders /> : <ProductManager />}
        </>
      );
    } else {
      body = (
        <div className="card form">
          <span className="pill bad">{shop.approvalStatus === 'suspended' ? 'Suspended' : 'Not approved'}</span>
          <h2>Your shop is not live</h2>
          <p className="muted">Please contact the SakhiMart admin for details.</p>
        </div>
      );
    }
  }

  return (
    <>
      <Header />
      <main className="page">
        <div className="toolbar">
          <div>
            <p className="muted">Seller dashboard</p>
            <h1 className="title">{shop ? shop.shopName : `Hello, ${user.name}`}</h1>
          </div>
          {shop?.aadhaarVerified && <span className="pill ok">Aadhaar-verified shop</span>}
        </div>
        {body}
      </main>
    </>
  );
}
