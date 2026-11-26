import { httpError } from '../utils/httpError.js';

/*
  SANDBOX Aadhaar verification (prototype only).

  Real Aadhaar authentication needs a UIDAI-approved provider (or DigiLocker), and private apps
  may not store Aadhaar numbers. This mock keeps the same flow so the real service can replace it later:
    1. startCheck(userId, number)  -> "sends" an OTP
    2. verifyOtp(userId, otp)      -> returns the gender from the (fake) verified response

  Sandbox rules, for testing both outcomes:
    - OTP is always 123456
    - A number ending in an EVEN digit returns female, an ODD digit returns male

  The Aadhaar number is NEVER saved. Only the last 4 digits are returned for display,
  and only the result (verified / not_eligible) is stored on the user.
*/
const SANDBOX_OTP = '123456';
const sessions = new Map(); // userId -> { gender, expires, tries }

export function startCheck(userId, aadhaar) {
  if (!/^[2-9]\d{11}$/.test(aadhaar)) throw httpError(400, 'Enter a valid 12-digit Aadhaar number');
  const gender = Number(aadhaar[11]) % 2 === 0 ? 'F' : 'M';
  sessions.set(String(userId), { gender, expires: Date.now() + 5 * 60 * 1000, tries: 0 });
  return { masked: `XXXX XXXX ${aadhaar.slice(-4)}` };
}

export function verifyOtp(userId, otp) {
  const key = String(userId);
  const s = sessions.get(key);
  if (!s) throw httpError(400, 'Start the verification again');
  if (Date.now() > s.expires) {
    sessions.delete(key);
    throw httpError(400, 'OTP expired. Start again');
  }
  if (s.tries >= 5) {
    sessions.delete(key);
    throw httpError(429, 'Too many wrong attempts. Start again');
  }
  if (otp !== SANDBOX_OTP) {
    s.tries += 1;
    throw httpError(400, 'Wrong OTP');
  }
  sessions.delete(key);
  return { gender: s.gender };
}
