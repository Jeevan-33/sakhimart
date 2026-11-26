import { useState } from 'react';
import api, { errorText } from '../../api/axios.js';

// Aadhaar check before a seller can open a shop. SANDBOX: see server/src/services/aadhaar.js
export default function AadhaarFlow({ initialStatus, onChanged }) {
  const blocked = initialStatus === 'not_eligible' || initialStatus === 'review_requested';
  const [step, setStep] = useState(blocked ? 'result' : 'number');
  const [status, setStatus] = useState(initialStatus);
  const [aadhaar, setAadhaar] = useState('');
  const [consent, setConsent] = useState(false);
  const [otp, setOtp] = useState('');
  const [masked, setMasked] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setError('');
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const start = (e) => {
    e.preventDefault();
    run(async () => {
      const r = await api.post('/shops/aadhaar/start', { aadhaar });
      setMasked(r.data.masked);
      setAadhaar(''); // do not keep the number in the page
      setStep('otp');
    });
  };

  const verify = (e) => {
    e.preventDefault();
    run(async () => {
      const r = await api.post('/shops/aadhaar/verify', { otp });
      setOtp('');
      if (r.data.status === 'verified') return onChanged();
      setStatus('not_eligible');
      setStep('result');
    });
  };

  const askReview = () =>
    run(async () => {
      await api.post('/shops/aadhaar/review-request');
      setStatus('review_requested');
    });

  const stepIndex = { number: 0, otp: 1, result: 2 }[step];

  return (
    <div className="card form">
      <div className="steps">
        {['1. Aadhaar number', '2. OTP', '3. Result', '4. Shop details'].map((s, i) => (
          <div key={s} className={i < stepIndex ? 'stp done' : i === stepIndex ? 'stp now' : 'stp'}>
            <i /><span>{s}</span>
          </div>
        ))}
      </div>
      <span className="pill info">Prototype: sandbox verification</span>

      {step === 'number' && (
        <form className="form" onSubmit={start}>
          <h2>Open your shop</h2>
          <p className="muted">Shops on SakhiMart are opened by women entrepreneurs. We confirm this with Aadhaar verification.</p>
          <label>Aadhaar number
            <input inputMode="numeric" maxLength={12} required value={aadhaar} onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, ''))} placeholder="12 digits" />
          </label>
          <label className="check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>I agree to share my name and gender from Aadhaar only to confirm that I can open a shop on SakhiMart.</span>
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy || !consent || aadhaar.length !== 12}>{busy ? 'Sending…' : 'Send OTP'}</button>
          <p className="hint">Sandbox: the OTP is 123456. A number ending in an even digit returns female, an odd digit returns male (use it to test “Not eligible”). Your Aadhaar number is not stored.</p>
        </form>
      )}

      {step === 'otp' && (
        <form className="form" onSubmit={verify}>
          <h2>Enter the OTP</h2>
          <p className="muted">Sent to the mobile number linked with Aadhaar {masked}.</p>
          <label>6-digit OTP
            <input inputMode="numeric" maxLength={6} required value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="• • • • • •" />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy || otp.length !== 6}>{busy ? 'Checking…' : 'Verify and continue'}</button>
          <button type="button" className="btn ghost" onClick={() => { setStep('number'); setError(''); }}>Start again</button>
        </form>
      )}

      {step === 'result' && status === 'not_eligible' && (
        <div className="form">
          <span className="pill bad">Not eligible</span>
          <h2>Shop opening is declined</h2>
          <p className="muted">The verification did not meet the requirement for opening a shop. If you think this is a mistake, you can ask the admin to review it.</p>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary" disabled={busy} onClick={askReview}>Ask the admin to review</button>
        </div>
      )}

      {step === 'result' && status === 'review_requested' && (
        <div className="form">
          <span className="pill info">Review requested</span>
          <h2>Your request is with the admin</h2>
          <p className="muted">You will be able to open your shop once the admin approves your verification. Check back later.</p>
          <button className="btn ghost" onClick={onChanged}>Check status</button>
        </div>
      )}
    </div>
  );
}
