import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  PhoneAuthProvider,
  RecaptchaVerifier,
  createUserWithEmailAndPassword,
  getAuth,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
const configModules = import.meta.glob('../firebase-applet-config.json', { eager: true });
const firebaseConfig = configModules['../firebase-applet-config.json']?.default || {};

export const isFirebaseConfigured = Boolean(
  firebaseConfig?.apiKey && firebaseConfig.apiKey !== 'YOUR_API_KEY'
);

const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
export const db = app ? getFirestore(app, firebaseConfig.firestoreDatabaseId) : null;
export const auth = app ? getAuth(app) : null;

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

export function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid || null,
      email: u?.email || null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId || null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function signInWithGooglePopup(selectAccount = false) {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return null;
  }
  const provider = new GoogleAuthProvider();
  if (selectAccount) {
    provider.setCustomParameters({ prompt: 'select_account' });
  }
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function reauthenticateWithGoogle() {
  if (!auth?.currentUser) return null;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ login_hint: auth.currentUser.email || '' });
  const result = await reauthenticateWithPopup(auth.currentUser, provider);
  return result.user;
}

export function formatPhoneE164(phone) {
  const digits = String(phone || '').replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('84')) return `+${digits}`;
  if (digits.startsWith('0')) return `+84${digits.slice(1)}`;
  return `+84${digits}`;
}

export async function sendPhoneSmsOtp(phone, containerId = 'recaptcha-container') {
  const e164 = formatPhoneE164(phone);
  if (!e164 || e164.length < 10) {
    throw new Error('Số điện thoại không hợp lệ (VD: 0986660679).');
  }
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Cần kết nối Firebase Phone Auth (firebase-applet-config.json) để gửi tin nhắn SMS OTP thật về điện thoại.');
  }
  if (window._hvdRecaptcha) {
    try {
      window._hvdRecaptcha.clear();
    } catch {}
    window._hvdRecaptcha = null;
  }
  window._hvdRecaptcha = new RecaptchaVerifier(auth, containerId, { size: 'invisible' });
  const confirmationResult = await signInWithPhoneNumber(auth, e164, window._hvdRecaptcha);
  return confirmationResult;
}

export async function reauthenticateWithPhoneSms(phone, code, verificationId) {
  if (!isFirebaseConfigured || !auth?.currentUser) {
    throw new Error('Cần kết nối Firebase Phone Auth để xác thực SMS.');
  }
  const cred = PhoneAuthProvider.credential(verificationId, code);
  const res = await reauthenticateWithCredential(auth.currentUser, cred);
  return res.user;
}

function resolveAuthKey(identifier) {
  const raw = String(identifier || '').trim();
  if (raw.includes('@')) {
    return { key: raw.toLowerCase(), isPhone: false, phone: '', email: raw.toLowerCase() };
  }
  const e164 = formatPhoneE164(raw);
  const digits = e164.replace(/\D/g, '');
  return {
    key: e164 || raw.toLowerCase(),
    isPhone: true,
    phone: e164,
    email: `${digits}@phone.huevuongduong.local`,
  };
}

const LOCAL_TOKEN_KEY = 'hvd_local_token';

export function getLocalToken() {
  try {
    return localStorage.getItem(LOCAL_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setLocalToken(token) {
  try {
    if (token) localStorage.setItem(LOCAL_TOKEN_KEY, token);
    else localStorage.removeItem(LOCAL_TOKEN_KEY);
  } catch {}
}

export async function localApi(path, method = 'GET', body = undefined) {
  const token = getLocalToken();
  const resp = await fetch(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || data?.ok === false) {
    throw new Error(data?.error || 'Lỗi kết nối máy chủ.');
  }
  return data;
}

export async function getLocalSessionUser() {
  const token = getLocalToken();
  if (!token) return null;
  try {
    const data = await localApi('/api/local/me', 'GET');
    return data.user || null;
  } catch {
    setLocalToken('');
    return null;
  }
}

export async function verifyLocalPassword(password) {
  await localApi('/api/local/verify-password', 'POST', { password });
  return true;
}

export async function registerWithEmail(displayName, identifier, password, phone = '') {
  const resolved = resolveAuthKey(identifier);
  const cleanName = String(displayName || '').trim() || 'Chủ nhà thuốc';
  const cleanPhone = formatPhoneE164(phone) || resolved.phone;
  if (isFirebaseConfigured && auth) {
    const cred = await createUserWithEmailAndPassword(auth, resolved.email, password);
    if (cred.user) {
      await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
    }
    return cred.user;
  }
  const data = await localApi('/api/local/register', 'POST', {
    displayName: cleanName,
    email: resolved.isPhone ? `${resolved.phone.replace(/\D/g, '')}@phone.huevuongduong.local` : resolved.email,
    phoneNumber: cleanPhone,
    password,
  });
  setLocalToken(data.token);
  return data.user;
}

export async function signInWithEmail(identifier, password) {
  const resolved = resolveAuthKey(identifier);
  if (isFirebaseConfigured && auth) {
    const cred = await signInWithEmailAndPassword(auth, resolved.email, password);
    return cred.user;
  }
  const data = await localApi('/api/local/login', 'POST', {
    identifier: String(identifier || '').trim(),
    password,
  });
  setLocalToken(data.token);
  return data.user;
}

export async function signOutUser() {
  setLocalToken('');
  if (!auth) return;
  await signOut(auth);
}
