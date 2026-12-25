import express from 'express';
import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import pg from 'pg';
import { initializeApp as initializeAdminApp, getApps } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const firebaseConfigPath = path.join(__dirname, 'firebase-applet-config.json');
let firebaseConfig = {};
try {
  if (fs.existsSync(firebaseConfigPath)) {
    firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));
  }
} catch {
  firebaseConfig = {};
}

const hasRealFirebase = Boolean(
  firebaseConfig?.apiKey && firebaseConfig.apiKey !== 'YOUR_API_KEY' && firebaseConfig?.projectId !== 'YOUR_PROJECT_ID'
);

const adminApp = hasRealFirebase
  ? (getApps().length ? getApps()[0] : initializeAdminApp({ projectId: firebaseConfig.projectId }))
  : null;

const adminAuth = adminApp ? getAdminAuth(adminApp) : null;
const adminDb = adminApp ? getAdminFirestore(adminApp, firebaseConfig.firestoreDatabaseId) : null;

// --- Persistent Self-Hosted JSON Store (D:\AI\APP Hue Vuong Duong\data\db.json) ---
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SECRET_FILE = path.join(DATA_DIR, 'secret.key');
fs.mkdirSync(DATA_DIR, { recursive: true });

function getSessionSecret() {
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, 'utf8').trim();
  }
  const s = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, s, 'utf8');
  return s;
}
let SESSION_SECRET = process.env.SESSION_SECRET || getSessionSecret();

function readDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      return {
        users: raw.users || {},
        shops: raw.shops || {},
        services: Array.isArray(raw.services) ? raw.services : [],
        supplies: Array.isArray(raw.supplies) ? raw.supplies : [],
        transfers: Array.isArray(raw.transfers) ? raw.transfers : [],
        expenses: Array.isArray(raw.expenses) ? raw.expenses : [],
        customers: Array.isArray(raw.customers) ? raw.customers : [],
        shipments: Array.isArray(raw.shipments) ? raw.shipments : [],
        staff: Array.isArray(raw.staff) ? raw.staff : [],
        debts: Array.isArray(raw.debts) ? raw.debts : [],
        promos: Array.isArray(raw.promos) ? raw.promos : [],
        branches: Array.isArray(raw.branches) ? raw.branches : [],
        auditLogs: Array.isArray(raw.auditLogs) ? raw.auditLogs : [],
        attendance: Array.isArray(raw.attendance) ? raw.attendance : [],
        saasPayments: Array.isArray(raw.saasPayments) ? raw.saasPayments : [],
        omnichannelChannels: Array.isArray(raw.omnichannelChannels) ? raw.omnichannelChannels : [],
        omnichannelThreads: Array.isArray(raw.omnichannelThreads) ? raw.omnichannelThreads : [],
      };
    }
  } catch (err) {
    console.error('Error reading db.json:', err);
  }
  return { users: {}, shops: {}, services: [], supplies: [], transfers: [], expenses: [], customers: [], shipments: [], staff: [], debts: [], promos: [], branches: [], auditLogs: [], attendance: [], saasPayments: [], omnichannelChannels: [], omnichannelThreads: [] };
}

function getPgConnectionString(rawUrl) {
  if (!rawUrl) return '';
  try {
    const u = new URL(rawUrl);
    u.searchParams.delete('sslmode');
    u.searchParams.delete('uselibpqcompat');
    return u.toString();
  } catch {
    return String(rawUrl).replace(/[?&](sslmode|uselibpqcompat)=[^&]*/gi, '').replace(/\?$/, '');
  }
}

const rawDatabaseUrl = process.env.DATABASE_URL || '';
const isLocalPg = rawDatabaseUrl.includes('localhost') || rawDatabaseUrl.includes('127.0.0.1');
const pgPool = rawDatabaseUrl
  ? new pg.Pool({
      connectionString: getPgConnectionString(rawDatabaseUrl),
      ssl: isLocalPg ? false : { rejectUnauthorized: false },
    })
  : null;
let pgReady = false;

function migrateLegacyBrandDefaults(dbData) {
  let changed = false;
  if (dbData && dbData.shops && typeof dbData.shops === 'object') {
    for (const shop of Object.values(dbData.shops)) {
      if (!shop || !shop.settings) continue;
      if (shop.settings.shopName === 'Quản lý bán hàng thông minh' || shop.settings.shopName === 'Test Clean 6e9') {
        shop.settings.shopName = 'TeraPOS';
        changed = true;
      }
      if (shop.settings.slogan === 'Giải pháp bán hàng, kho vận & tài chính toàn diện') {
        shop.settings.slogan = 'Smart Retail • Quản trị tinh gọn';
        changed = true;
      }
    }
  }
  if (dbData && dbData.users && typeof dbData.users === 'object') {
    for (const u of Object.values(dbData.users)) {
      if (u && u.displayName === 'Test Clean 6e9') {
        u.displayName = 'TeraPOS';
        changed = true;
      }
    }
  }
  return changed;
}

async function initPgPersistence() {
  if (!pgPool) return;
  try {
    await pgPool.query('CREATE TABLE IF NOT EXISTS hvd_kv (id TEXT PRIMARY KEY, data JSONB NOT NULL, updated_at TIMESTAMPTZ DEFAULT NOW())');
    if (!process.env.SESSION_SECRET) {
      const secRes = await pgPool.query('SELECT data FROM hvd_kv WHERE id = $1', ['session_secret']);
      if (secRes.rows[0]?.data?.secret) {
        SESSION_SECRET = String(secRes.rows[0].data.secret);
        fs.writeFileSync(SECRET_FILE, SESSION_SECRET, 'utf8');
      } else {
        await pgPool.query(
          'INSERT INTO hvd_kv (id, data, updated_at) VALUES ($1, $2, NOW()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()',
          ['session_secret', { secret: SESSION_SECRET }]
        );
      }
    }
    const res = await pgPool.query('SELECT data FROM hvd_kv WHERE id = $1', ['main']);
    if (res.rows[0]?.data) {
      const hydrated = res.rows[0].data;
      const migrated = migrateLegacyBrandDefaults(hydrated);
      fs.writeFileSync(DB_FILE, JSON.stringify(hydrated, null, 2), 'utf8');
      if (migrated) {
        await pgPool.query('INSERT INTO hvd_kv (id, data, updated_at) VALUES ($1, $2, NOW()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()', ['main', hydrated]);
        console.log('Migrated legacy default/test brand names to TeraPOS in PostgreSQL.');
      }
      console.log('Hydrated db.json from PostgreSQL.');
    } else if (fs.existsSync(DB_FILE)) {
      const initial = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      migrateLegacyBrandDefaults(initial);
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
      await pgPool.query('INSERT INTO hvd_kv (id, data, updated_at) VALUES ($1, $2, NOW()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()', ['main', initial]);
      console.log('Seeded PostgreSQL hvd_kv from local db.json.');
    } else {
      const emptyDb = readDb();
      await pgPool.query('INSERT INTO hvd_kv (id, data, updated_at) VALUES ($1, $2, NOW()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()', ['main', emptyDb]);
      console.log('Initialized empty PostgreSQL hvd_kv.');
    }
    pgReady = true;
  } catch (err) {
    console.error('Postgres init warning:', err.message);
  }
}

function writeDb(dbData) {
  const tmp = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(dbData, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
  if (pgPool) {
    pgPool
      .query('INSERT INTO hvd_kv (id, data, updated_at) VALUES ($1, $2, NOW()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()', ['main', dbData])
      .catch((err) => console.error('Postgres sync error:', err.message));
  }
}

function hashPasswordScrypt(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(derived, 'hex'));
}

function signSessionToken(payload) {
  const data = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 30 * 24 * 3600 * 1000 })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifySessionToken(token) {
  try {
    const [data, sig] = String(token || '').split('.');
    if (!data || !sig) return null;
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed?.uid || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function normalizePhone(phone) {
  const d = String(phone || '').replace(/[^\d+]/g, '');
  if (!d) return '';
  if (d.startsWith('+')) return d;
  if (d.startsWith('84')) return `+${d}`;
  if (d.startsWith('0')) return `+84${d.slice(1)}`;
  return `+84${d}`;
}

function requireLocalAuth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  const session = verifySessionToken(token);
  if (!session) return res.status(401).json({ ok: false, error: 'Phiên đăng nhập hết hạn hoặc chưa đăng nhập.' });
  req.localUser = session;
  next();
}

const app = express();
app.use('/api/webhook/bank', express.text({ type: '*/*', limit: '1mb' }));
app.use('/api/webhook/quick', express.text({ type: '*/*', limit: '1mb' }));
app.use(express.json({ limit: '5mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mode: hasRealFirebase ? 'firebase' : 'self-hosted', db: pgPool ? 'postgres' : 'local-json', pgReady });
});

// --- Self-Hosted Multi-Store Auth & Data APIs ---
app.post('/api/local/register', (req, res) => {
  const displayName = String(req.body?.displayName || '').trim() || 'Chủ cửa hàng';
  const rawEmail = String(req.body?.email || '').trim().toLowerCase();
  const phone = normalizePhone(req.body?.phoneNumber || '');
  const password = String(req.body?.password || '');

  if (!rawEmail || !/^[a-z0-9._%+-]+@gmail\.com$/i.test(rawEmail)) {
    return res.status(400).json({ ok: false, error: 'Email đăng ký phải đúng chuẩn Google (@gmail.com). Vui lòng kiểm tra lại (tránh nhầm .con / gmai).' });
  }
  if (password.length < 6) {
    return res.status(400).json({ ok: false, error: 'Mật khẩu phải có ít nhất 6 ký tự.' });
  }

  const dbData = readDb();
  const existing = Object.values(dbData.users).find(
    (u) => u.email === rawEmail || (phone && u.phoneNumber === phone)
  );
  if (existing) {
    return res.status(409).json({ ok: false, error: 'Tài khoản này đã được đăng ký. Vui lòng chuyển sang Đăng nhập.' });
  }

  const uid = `shop_${crypto.randomBytes(8).toString('hex')}`;
  const userRecord = {
    uid,
    displayName,
    email: rawEmail,
    phoneNumber: phone,
    pwHash: hashPasswordScrypt(password),
    createdAt: new Date().toISOString(),
  };
  dbData.users[uid] = userRecord;
  writeDb(dbData);

  const safeUser = { uid, displayName, email: rawEmail, phoneNumber: phone };
  const token = signSessionToken(safeUser);
  return res.json({ ok: true, token, user: safeUser });
});

app.post('/api/local/login', (req, res) => {
  const identifier = String(req.body?.identifier || '').trim();
  const password = String(req.body?.password || '');
  if (!identifier || !password) {
    return res.status(400).json({ ok: false, error: 'Vui lòng nhập đầy đủ Email/SĐT và Mật khẩu.' });
  }
  const dbData = readDb();
  const low = identifier.toLowerCase();
  const phone = normalizePhone(identifier);
  const found = Object.values(dbData.users).find(
    (u) => u.email === low || (u.phoneNumber && phone && u.phoneNumber === phone)
  );
  if (!found || !verifyPasswordScrypt(password, found.pwHash)) {
    return res.status(401).json({ ok: false, error: 'Email/SĐT hoặc mật khẩu chưa chính xác.' });
  }
  const safeUser = { uid: found.uid, displayName: found.displayName, email: found.email, phoneNumber: found.phoneNumber || '' };
  const token = signSessionToken(safeUser);
  return res.json({ ok: true, token, user: safeUser });
});

app.get('/api/local/me', requireLocalAuth, (req, res) => {
  const dbData = readDb();
  const found = dbData.users[req.localUser.uid];
  if (!found) return res.status(401).json({ ok: false, error: 'Tài khoản không tồn tại.' });
  return res.json({
    ok: true,
    user: { uid: found.uid, displayName: found.displayName, email: found.email, phoneNumber: found.phoneNumber || '' },
  });
});

app.post('/api/local/verify-password', requireLocalAuth, (req, res) => {
  const password = String(req.body?.password || '');
  const dbData = readDb();
  const found = dbData.users[req.localUser.uid];
  if (!found || !verifyPasswordScrypt(password, found.pwHash)) {
    return res.status(401).json({ ok: false, error: 'Mật khẩu tài khoản chưa chính xác.' });
  }
  return res.json({ ok: true });
});

const ADMIN_EMAILS = new Set(
  ['duythien212000@gmail.com', ...(process.env.SUPER_ADMIN_EMAIL || '').split(',')]
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

const SAAS_PLANS = [
  {
    id: 'basic',
    name: 'Gói Cơ Bản',
    price: 99000,
    days: 30,
    badge: 'Phù hợp 1 quầy',
    features: [
      'Bán hàng (POS) đa ngành nghề, hỗ trợ định lượng & trọng lượng',
      'VietQR động từng đơn + Đọc tin CK (iPhone & Android)',
      'Quản lý Kho theo lô/HSD + Bán hàng Offline + In K80',
      'Khách hàng CRM, Cảnh báo bom hàng & Đối soát COD',
    ],
  },
  {
    id: 'pro',
    name: 'Gói Pro (Toàn năng)',
    price: 199000,
    days: 30,
    badge: 'Khuyên dùng',
    features: [
      'Toàn bộ tính năng Gói Cơ Bản',
      'Nhân sự, Phân quyền ẩn giá vốn & Bảng công xét lương',
      'Đẩy đơn thật 4 hãng (GHTK, GHN, Viettel Post, J&T)',
      'Đa chi nhánh, Công nợ 2 chiều, Chăm sóc lại & Xuất HĐĐT (TT78)',
    ],
  },
  {
    id: 'pro_yearly',
    name: 'Gói Pro 1 Năm',
    price: 1990000,
    days: 365,
    badge: 'Tiết kiệm 2 tháng',
    features: [
      'Toàn bộ tính năng Gói Pro trong 365 ngày',
      'Ưu tiên hỗ trợ kỹ thuật & Sao lưu PostgreSQL tự động',
      'Tặng 2 tháng sử dụng miễn phí so với đóng từng tháng',
    ],
  },
];

function isSuperAdminUser(user) {
  return Boolean(user?.email && ADMIN_EMAILS.has(String(user.email).trim().toLowerCase()));
}

function getEffectiveSubscription(shop, user) {
  if (isSuperAdminUser(user)) {
    return {
      plan: 'pro',
      planName: 'Chủ Hệ Thống (Super Admin)',
      status: 'active',
      isSuperAdmin: true,
      daysLeft: 9999,
      expiresAt: '2099-12-31T23:59:59.000Z',
    };
  }
  const sub = shop?.subscription || {};
  const nowMs = Date.now();
  const defaultExp = new Date(nowMs + 14 * 86400000).toISOString();
  const expiresAt = sub.expiresAt || defaultExp;
  const expMs = new Date(expiresAt).getTime();
  const daysLeft = Math.max(0, Math.ceil((expMs - nowMs) / 86400000));
  const rawStatus = sub.status || 'active';
  const status = rawStatus === 'suspended' ? 'suspended' : expMs <= nowMs ? 'expired' : 'active';
  const plan = sub.plan || 'trial';
  const planName =
    plan === 'pro' || plan === 'pro_yearly'
      ? 'Gói Pro'
      : plan === 'basic'
        ? 'Gói Cơ Bản'
        : 'Dùng thử 14 ngày';
  return {
    plan,
    planName,
    status,
    isSuperAdmin: false,
    daysLeft,
    expiresAt,
    lastPaidAt: sub.lastPaidAt || '',
    lastPaidAmount: sub.lastPaidAmount || 0,
  };
}

function requireSuperAdmin(req, res, next) {
  if (!isSuperAdminUser(req.localUser)) {
    return res.status(403).json({ ok: false, error: 'Chỉ tài khoản Quản trị Hệ thống (Super Admin) mới có quyền truy cập.' });
  }
  next();
}

app.get('/api/local/state', requireLocalAuth, (req, res) => {
  const uid = req.localUser.uid;
  const dbData = readDb();
  const userObj = dbData.users[uid] || req.localUser;
  const shop = dbData.shops[uid] || null;
  const subscription = getEffectiveSubscription(shop, userObj);
  return res.json({
    ok: true,
    settings: shop,
    subscription,
    isSuperAdmin: subscription.isSuperAdmin,
    services: dbData.services.filter((x) => x.ownerId === uid),
    supplies: dbData.supplies.filter((x) => x.ownerId === uid),
    transfers: dbData.transfers.filter((x) => x.ownerId === uid).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    expenses: dbData.expenses.filter((x) => x.ownerId === uid).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    customers: dbData.customers.filter((x) => x.ownerId === uid).sort((a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '')),
    shipments: dbData.shipments.filter((x) => x.ownerId === uid).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    staff: dbData.staff.filter((x) => x.ownerId === uid),
    debts: dbData.debts.filter((x) => x.ownerId === uid).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    promos: dbData.promos.filter((x) => x.ownerId === uid),
    branches: dbData.branches.filter((x) => x.ownerId === uid),
    auditLogs: dbData.auditLogs.filter((x) => x.ownerId === uid).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 100),
    attendance: dbData.attendance.filter((x) => x.ownerId === uid).sort((a, b) => (b.checkInAt || b.createdAt || '').localeCompare(a.checkInAt || a.createdAt || '')),
  });
});

app.post('/api/local/seed-defaults', requireLocalAuth, (req, res) => {
  const uid = req.localUser.uid;
  const dbData = readDb();
  if (!dbData.shops[uid] && req.body?.settings) {
    dbData.shops[uid] = { ...req.body.settings, ownerId: uid, updatedAt: new Date().toISOString() };
  }
  if (!dbData.services.some((s) => s.ownerId === uid) && Array.isArray(req.body?.services)) {
    req.body.services.forEach((s, idx) => {
      dbData.services.push({ ...s, id: `srv_${Date.now()}_${idx}`, ownerId: uid, createdAt: new Date().toISOString() });
    });
  }
  if (!dbData.supplies.some((s) => s.ownerId === uid) && Array.isArray(req.body?.supplies)) {
    req.body.supplies.forEach((s, idx) => {
      dbData.supplies.push({ ...s, id: `sup_${Date.now()}_${idx}`, ownerId: uid, createdAt: new Date().toISOString() });
    });
  }
  writeDb(dbData);
  return res.json({ ok: true });
});

// SaaS Plans & Billing Info
app.get('/api/saas/plans', (_req, res) => {
  return res.json({
    ok: true,
    plans: SAAS_PLANS,
    paymentBank: {
      bankId: process.env.SAAS_BANK_ID || 'VCB',
      accountNumber: process.env.SAAS_ACCOUNT_NUMBER || '9866606791',
      accountName: process.env.SAAS_ACCOUNT_NAME || 'NGUYEN DUY THIEN',
    },
  });
});

// Super Admin: List all tenant stores & SaaS revenue
app.get('/api/admin/overview', requireLocalAuth, requireSuperAdmin, (req, res) => {
  const dbData = readDb();
  const usersList = Object.values(dbData.users || {});
  const stores = usersList
    .map((u) => {
      const shop = dbData.shops[u.uid] || {};
      const sub = getEffectiveSubscription(shop, u);
      const ordersCount = dbData.transfers.filter((t) => t.ownerId === u.uid).length;
      const gmv = dbData.transfers
        .filter((t) => t.ownerId === u.uid)
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);
      return {
        uid: u.uid,
        shortCode: u.uid.replace(/^shop_/, '').slice(0, 6).toUpperCase(),
        displayName: u.displayName,
        email: u.email,
        phoneNumber: u.phoneNumber || '',
        shopName: shop.shopName || u.displayName || 'Chưa đặt tên',
        createdAt: u.createdAt || '',
        ordersCount,
        gmv,
        subscription: sub,
      };
    })
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  const saasRevenue = (dbData.saasPayments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const stats = {
    totalStores: stores.length,
    paidStores: stores.filter((s) => !s.subscription.isSuperAdmin && (s.subscription.plan === 'basic' || s.subscription.plan === 'pro' || s.subscription.plan === 'pro_yearly') && s.subscription.status === 'active').length,
    trialStores: stores.filter((s) => s.subscription.plan === 'trial' && s.subscription.status === 'active').length,
    expiredOrSuspended: stores.filter((s) => s.subscription.status !== 'active').length,
    saasRevenue,
  };

  return res.json({
    ok: true,
    stats,
    stores,
    payments: (dbData.saasPayments || []).slice(0, 50),
    saasWebhookSecret: process.env.SAAS_WEBHOOK_SECRET || dbData.shops[req.localUser.uid]?.webhookToken || '',
  });
});

// Super Admin: Activate, extend, upgrade, or suspend any store
app.post('/api/admin/update-subscription', requireLocalAuth, requireSuperAdmin, (req, res) => {
  const { targetUid, plan, status, addDays, paidAmount } = req.body || {};
  if (!targetUid) {
    return res.status(400).json({ ok: false, error: 'Thiếu targetUid.' });
  }
  const dbData = readDb();
  if (!dbData.users[targetUid]) {
    return res.status(404).json({ ok: false, error: 'Không tìm thấy cửa hàng này.' });
  }
  const existingShop = dbData.shops[targetUid] || { ownerId: targetUid };
  const currentSub = getEffectiveSubscription(existingShop, dbData.users[targetUid]);
  const baseMs = Math.max(Date.now(), new Date(currentSub.expiresAt).getTime());
  const daysToAdd = Number(addDays) || 0;
  const nextExpires = daysToAdd !== 0
    ? new Date(baseMs + daysToAdd * 86400000).toISOString()
    : currentSub.expiresAt;

  const nextSub = {
    ...(existingShop.subscription || {}),
    plan: plan || currentSub.plan || 'pro',
    status: status || 'active',
    expiresAt: nextExpires,
    updatedAt: new Date().toISOString(),
  };
  if (Number(paidAmount) > 0) {
    nextSub.lastPaidAt = new Date().toISOString();
    nextSub.lastPaidAmount = Number(paidAmount);
    dbData.saasPayments.unshift({
      id: `saas_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      uid: targetUid,
      shopName: existingShop.shopName || dbData.users[targetUid].displayName,
      plan: nextSub.plan,
      amount: Number(paidAmount),
      daysAdded: daysToAdd,
      source: 'admin',
      createdAt: new Date().toISOString(),
    });
  }

  dbData.shops[targetUid] = { ...existingShop, ownerId: targetUid, subscription: nextSub };
  writeDb(dbData);
  return res.json({ ok: true, subscription: getEffectiveSubscription(dbData.shops[targetUid], dbData.users[targetUid]) });
});

// SaaS Auto-Renewal Webhook (when customer pays HVDG <SHORTCODE> via VietQR)
app.post('/api/webhook/saas-billing', (req, res) => {
  try {
    const dbData = readDb();
    const adminUser = Object.values(dbData.users || {}).find((u) => isSuperAdminUser(u));
    const expectedSecret = process.env.SAAS_WEBHOOK_SECRET || (adminUser ? dbData.shops[adminUser.uid]?.webhookToken : '');
    const provided = extractWebhookSecret(req);
    if (!expectedSecret || provided !== expectedSecret) {
      return res.status(403).json({ ok: false, error: 'Invalid SaaS webhook secret' });
    }
    const items = parseBankPayload(req.body);
    let renewed = 0;
    for (const tx of items) {
      const content = String(tx.transferContent || '').toUpperCase();
      const match = content.match(/HVDG[\s\-_]*([A-Z0-9]{4,10})/i);
      if (!match) continue;
      const code = match[1].toUpperCase();
      const targetUser = Object.values(dbData.users || {}).find((u) =>
        u.uid.replace(/^shop_/, '').slice(0, 6).toUpperCase() === code
      );
      if (!targetUser) continue;

      const amt = Number(tx.amount) || 0;
      let plan = 'basic';
      let days = 30;
      if (amt >= 1800000) { plan = 'pro_yearly'; days = 365; }
      else if (amt >= 180000) { plan = 'pro'; days = 30; }
      else if (amt >= 90000) { plan = 'basic'; days = 30; }
      else continue;

      const existingShop = dbData.shops[targetUser.uid] || { ownerId: targetUser.uid };
      const curSub = getEffectiveSubscription(existingShop, targetUser);
      const baseMs = Math.max(Date.now(), new Date(curSub.expiresAt).getTime());
      dbData.shops[targetUser.uid] = {
        ...existingShop,
        ownerId: targetUser.uid,
        subscription: {
          plan,
          status: 'active',
          expiresAt: new Date(baseMs + days * 86400000).toISOString(),
          lastPaidAt: new Date().toISOString(),
          lastPaidAmount: amt,
        },
      };
      dbData.saasPayments.unshift({
        id: `saas_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        uid: targetUser.uid,
        shopName: existingShop.shopName || targetUser.displayName,
        plan,
        amount: amt,
        daysAdded: days,
        bankRef: tx.bankRef,
        source: 'webhook',
        createdAt: new Date().toISOString(),
      });
      renewed++;
    }
    if (renewed > 0) writeDb(dbData);
    return res.json({ ok: true, renewed });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

const BACKUP_COLS = ['services', 'supplies', 'transfers', 'expenses', 'customers', 'shipments', 'staff', 'debts', 'promos', 'branches', 'auditLogs', 'attendance'];

app.get('/api/local/backup', requireLocalAuth, (req, res) => {
  const uid = req.localUser.uid;
  const dbData = readDb();
  const snapshot = {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: dbData.shops[uid] || null,
  };
  for (const col of BACKUP_COLS) {
    snapshot[col] = (dbData[col] || []).filter((x) => x.ownerId === uid);
  }
  return res.json({ ok: true, snapshot });
});

app.post('/api/local/restore', requireLocalAuth, (req, res) => {
  const uid = req.localUser.uid;
  const snap = req.body?.snapshot || req.body;
  if (!snap || typeof snap !== 'object') {
    return res.status(400).json({ ok: false, error: 'Tệp sao lưu không hợp lệ.' });
  }
  const dbData = readDb();
  if (snap.settings && typeof snap.settings === 'object') {
    dbData.shops[uid] = { ...snap.settings, ownerId: uid, updatedAt: new Date().toISOString() };
  }
  for (const col of BACKUP_COLS) {
    if (Array.isArray(snap[col])) {
      const others = (dbData[col] || []).filter((x) => x.ownerId !== uid);
      const restored = snap[col].map((x) => ({ ...x, ownerId: uid }));
      dbData[col] = [...restored, ...others];
    }
  }
  writeDb(dbData);
  return res.json({ ok: true });
});

// SaaS Plans & Billing Info
app.get('/api/saas/plans', (_req, res) => {
  return res.json({
    ok: true,
    plans: SAAS_PLANS,
    paymentBank: {
      bankId: process.env.SAAS_BANK_ID || 'VCB',
      accountNumber: process.env.SAAS_ACCOUNT_NUMBER || '9866606791',
      accountName: process.env.SAAS_ACCOUNT_NAME || 'NGUYEN DUY THIEN',
    },
  });
});

// Super Admin: List all tenant stores & SaaS revenue
app.get('/api/admin/overview', requireLocalAuth, requireSuperAdmin, (req, res) => {
  const dbData = readDb();
  const usersList = Object.values(dbData.users || {});
  const stores = usersList
    .map((u) => {
      const shop = dbData.shops[u.uid] || {};
      const sub = getEffectiveSubscription(shop, u);
      const ordersCount = dbData.transfers.filter((t) => t.ownerId === u.uid).length;
      const gmv = dbData.transfers
        .filter((t) => t.ownerId === u.uid)
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);
      return {
        uid: u.uid,
        shortCode: u.uid.replace(/^shop_/, '').slice(0, 6).toUpperCase(),
        displayName: u.displayName,
        email: u.email,
        phoneNumber: u.phoneNumber || '',
        shopName: shop.shopName || u.displayName || 'Chưa đặt tên',
        createdAt: u.createdAt || '',
        ordersCount,
        gmv,
        subscription: sub,
      };
    })
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  const saasRevenue = (dbData.saasPayments || []).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const stats = {
    totalStores: stores.length,
    paidStores: stores.filter((s) => !s.subscription.isSuperAdmin && (s.subscription.plan === 'basic' || s.subscription.plan === 'pro' || s.subscription.plan === 'pro_yearly') && s.subscription.status === 'active').length,
    trialStores: stores.filter((s) => s.subscription.plan === 'trial' && s.subscription.status === 'active').length,
    expiredOrSuspended: stores.filter((s) => s.subscription.status !== 'active').length,
    saasRevenue,
  };

  return res.json({
    ok: true,
    stats,
    stores,
    payments: (dbData.saasPayments || []).slice(0, 50),
    saasWebhookSecret: process.env.SAAS_WEBHOOK_SECRET || dbData.shops[req.localUser.uid]?.webhookToken || '',
  });
});

// Super Admin: Activate, extend, upgrade, or suspend any store
app.post('/api/admin/update-subscription', requireLocalAuth, requireSuperAdmin, (req, res) => {
  const { targetUid, plan, status, addDays, paidAmount } = req.body || {};
  if (!targetUid) {
    return res.status(400).json({ ok: false, error: 'Thiếu targetUid.' });
  }
  const dbData = readDb();
  if (!dbData.users[targetUid]) {
    return res.status(404).json({ ok: false, error: 'Không tìm thấy cửa hàng này.' });
  }
  const existingShop = dbData.shops[targetUid] || { ownerId: targetUid };
  const currentSub = getEffectiveSubscription(existingShop, dbData.users[targetUid]);
  const baseMs = Math.max(Date.now(), new Date(currentSub.expiresAt).getTime());
  const daysToAdd = Number(addDays) || 0;
  const nextExpires = daysToAdd !== 0
    ? new Date(baseMs + daysToAdd * 86400000).toISOString()
    : currentSub.expiresAt;

  const nextSub = {
    ...(existingShop.subscription || {}),
    plan: plan || currentSub.plan || 'pro',
    status: status || 'active',
    expiresAt: nextExpires,
    updatedAt: new Date().toISOString(),
  };
  if (Number(paidAmount) > 0) {
    nextSub.lastPaidAt = new Date().toISOString();
    nextSub.lastPaidAmount = Number(paidAmount);
    dbData.saasPayments.unshift({
      id: `saas_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      uid: targetUid,
      shopName: existingShop.shopName || dbData.users[targetUid].displayName,
      plan: nextSub.plan,
      amount: Number(paidAmount),
      daysAdded: daysToAdd,
      source: 'admin',
      createdAt: new Date().toISOString(),
    });
  }

  dbData.shops[targetUid] = { ...existingShop, ownerId: targetUid, subscription: nextSub };
  writeDb(dbData);
  return res.json({ ok: true, subscription: getEffectiveSubscription(dbData.shops[targetUid], dbData.users[targetUid]) });
});

// SaaS Auto-Renewal Webhook (when customer pays HVDG <SHORTCODE> via VietQR)
app.post('/api/webhook/saas-billing', (req, res) => {
  try {
    const dbData = readDb();
    const adminUser = Object.values(dbData.users || {}).find((u) => isSuperAdminUser(u));
    const expectedSecret = process.env.SAAS_WEBHOOK_SECRET || (adminUser ? dbData.shops[adminUser.uid]?.webhookToken : '');
    const provided = extractWebhookSecret(req);
    if (!expectedSecret || provided !== expectedSecret) {
      return res.status(403).json({ ok: false, error: 'Invalid SaaS webhook secret' });
    }
    const items = parseBankPayload(req.body);
    let renewed = 0;
    for (const tx of items) {
      const content = String(tx.transferContent || '').toUpperCase();
      const match = content.match(/HVDG[\s\-_]*([A-Z0-9]{4,10})/i);
      if (!match) continue;
      const code = match[1].toUpperCase();
      const targetUser = Object.values(dbData.users || {}).find((u) =>
        u.uid.replace(/^shop_/, '').slice(0, 6).toUpperCase() === code
      );
      if (!targetUser) continue;

      const amt = Number(tx.amount) || 0;
      let plan = 'basic';
      let days = 30;
      if (amt >= 1800000) { plan = 'pro_yearly'; days = 365; }
      else if (amt >= 180000) { plan = 'pro'; days = 30; }
      else if (amt >= 90000) { plan = 'basic'; days = 30; }
      else continue;

      const existingShop = dbData.shops[targetUser.uid] || { ownerId: targetUser.uid };
      const curSub = getEffectiveSubscription(existingShop, targetUser);
      const baseMs = Math.max(Date.now(), new Date(curSub.expiresAt).getTime());
      dbData.shops[targetUser.uid] = {
        ...existingShop,
        ownerId: targetUser.uid,
        subscription: {
          plan,
          status: 'active',
          expiresAt: new Date(baseMs + days * 86400000).toISOString(),
          lastPaidAt: new Date().toISOString(),
          lastPaidAmount: amt,
        },
      };
      dbData.saasPayments.unshift({
        id: `saas_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        uid: targetUser.uid,
        shopName: existingShop.shopName || targetUser.displayName,
        plan,
        amount: amt,
        daysAdded: days,
        bankRef: tx.bankRef,
        source: 'webhook',
        createdAt: new Date().toISOString(),
      });
      renewed++;
    }
    if (renewed > 0) writeDb(dbData);
    return res.json({ ok: true, renewed });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/local/settings', requireLocalAuth, (req, res) => {
  const uid = req.localUser.uid;
  const dbData = readDb();
  dbData.shops[uid] = {
    ...(dbData.shops[uid] || {}),
    ...req.body,
    ownerId: uid,
    updatedAt: new Date().toISOString(),
  };
  writeDb(dbData);
  return res.json({ ok: true, settings: dbData.shops[uid] });
});

for (const col of ['services', 'supplies', 'transfers', 'expenses', 'customers', 'shipments', 'staff', 'debts', 'promos', 'branches', 'auditLogs', 'attendance']) {
  app.post(`/api/local/${col}`, requireLocalAuth, (req, res) => {
    const uid = req.localUser.uid;
    const dbData = readDb();
    const item = {
      ...req.body,
      id: `${col.slice(0, 3)}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      ownerId: uid,
      createdAt: req.body?.createdAt || new Date().toISOString(),
    };
    dbData[col].unshift(item);
    writeDb(dbData);
    return res.json({ ok: true, item });
  });

  app.put(`/api/local/${col}/:id`, requireLocalAuth, (req, res) => {
    const uid = req.localUser.uid;
    const dbData = readDb();
    const idx = dbData[col].findIndex((x) => x.id === req.params.id && x.ownerId === uid);
    if (idx === -1) return res.status(404).json({ ok: false, error: 'Không tìm thấy bản ghi.' });
    dbData[col][idx] = { ...dbData[col][idx], ...req.body, id: req.params.id, ownerId: uid };
    writeDb(dbData);
    return res.json({ ok: true, item: dbData[col][idx] });
  });

  app.delete(`/api/local/${col}/:id`, requireLocalAuth, (req, res) => {
    const uid = req.localUser.uid;
    const dbData = readDb();
    dbData[col] = dbData[col].filter((x) => !(x.id === req.params.id && x.ownerId === uid));
    writeDb(dbData);
    return res.json({ ok: true });
  });
}

// 2-Factor Email OTP for switching accounts
const switchOtpStore = new Map();

app.post('/api/security/send-switch-otp', async (req, res) => {
  try {
    let email = String(req.body?.email || '').trim().toLowerCase();
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const decoded = await adminAuth.verifyIdToken(authHeader.slice(7).trim());
        if (decoded?.email) email = decoded.email.toLowerCase();
      } catch {
        return res.status(401).json({ ok: false, error: 'Phiên đăng nhập không hợp lệ.' });
      }
    }
    const shopName = String(req.body?.shopName || 'TeraPOS').trim();
    if (!email || !email.includes('@')) {
      return res.status(400).json({ ok: false, error: 'Email không hợp lệ.' });
    }

    const smtpUser = process.env.SMTP_USER || process.env.GMAIL_USER || '';
    const smtpPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '';
    if (!smtpUser || !smtpPass) {
      return res.status(400).json({
        ok: false,
        needsSmtp: true,
        error: 'Chưa cấu hình SMTP_USER / GMAIL_APP_PASSWORD trên máy chủ để gửi email.',
      });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    switchOtpStore.set(email, {
      code,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });

    const transporter = process.env.SMTP_HOST
      ? nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: process.env.SMTP_SECURE === 'true',
          auth: { user: smtpUser, pass: smtpPass },
        })
      : nodemailer.createTransport({
          service: 'gmail',
          auth: { user: smtpUser, pass: smtpPass },
        });

    await transporter.sendMail({
      from: `"${shopName}" <${smtpUser}>`,
      to: email,
      subject: `[${shopName}] Mã xác nhận đổi tài khoản: ${code}`,
      text: `Mã xác nhận 2 lớp để đổi tài khoản trên ${shopName} là: ${code}\n\nMã có hiệu lực trong 5 phút. Nếu không phải bạn thao tác, hãy bỏ qua email này.`,
    });

    return res.json({ ok: true, sent: true });
  } catch (err) {
    console.error('Send switch OTP error:', err);
    return res.status(500).json({ ok: false, error: 'Không thể gửi email xác nhận. Kiểm tra lại cấu hình SMTP.' });
  }
});

app.post('/api/security/verify-switch-otp', async (req, res) => {
  let email = String(req.body?.email || '').trim().toLowerCase();
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    try {
      const decoded = await adminAuth.verifyIdToken(authHeader.slice(7).trim());
      if (decoded?.email) email = decoded.email.toLowerCase();
    } catch {
      return res.status(401).json({ ok: false, error: 'Phiên đăng nhập không hợp lệ.' });
    }
  }
  const code = String(req.body?.code || '').trim();
  const entry = switchOtpStore.get(email);
  if (!entry) {
    return res.status(400).json({ ok: false, error: 'Chưa có mã xác nhận hoặc mã đã hết hạn.' });
  }
  if (Date.now() > entry.expiresAt) {
    switchOtpStore.delete(email);
    return res.status(400).json({ ok: false, error: 'Mã xác nhận đã hết hạn (quá 5 phút). Vui lòng gửi lại.' });
  }
  if (entry.code !== code) {
    return res.status(400).json({ ok: false, error: 'Mã xác nhận qua Email không đúng.' });
  }
  switchOtpStore.delete(email);
  return res.json({ ok: true });
});

// Extract token from SePay / Casso / custom headers
function extractWebhookSecret(req) {
  const auth = req.headers.authorization || '';
  if (auth.toLowerCase().startsWith('apikey ')) return auth.slice(7).trim();
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  return (
    req.headers['x-webhook-secret'] ||
    req.headers['secure-token'] ||
    req.query.token ||
    ''
  ).toString().trim();
}

const BANK_KEYWORDS = [
  ['Vietcombank', /\b(vietcombank|vcb|mbvcb)\b/i],
  ['MB Bank', /\b(mb\s*bank|mbbank|quan\s*doi|\bmb\b)\b/i],
  ['BIDV', /\b(bidv)\b/i],
  ['VietinBank', /\b(vietinbank|vietin|ctg)\b/i],
  ['ACB', /\b(acb|a\s*chau)\b/i],
  ['VPBank', /\b(vpbank|vpb)\b/i],
  ['TPBank', /\b(tpbank|tpb)\b/i],
  ['Sacombank', /\b(sacombank|stb)\b/i],
  ['Agribank', /\b(agribank|vba)\b/i],
  ['VIB', /\b(vib)\b/i],
  ['OCB', /\b(ocb)\b/i],
  ['MSB', /\b(msb|maritime)\b/i],
  ['HDBank', /\b(hdbank|hdb)\b/i],
  ['SHB', /\b(shb)\b/i],
  ['Eximbank', /\b(eximbank|eib)\b/i],
  ['LPBank', /\b(lpbank|lienviet)\b/i],
  ['MoMo', /\b(momo)\b/i],
  ['ZaloPay', /\b(zalopay)\b/i],
  ['Techcombank', /\b(techcombank|tcb)\b/i],
];

function detectBankName(text) {
  for (const [label, regex] of BANK_KEYWORDS) {
    if (regex.test(text)) return label;
  }
  return '';
}

function detectSenderName(text) {
  const m =
    text.match(/\bCT\s+tu\s+[A-Z0-9]+\s+([A-Za-zÀ-ỹ\s]{2,50}?)\s+toi\b/i) ||
    text.match(/\.([A-Za-zÀ-ỹ][A-Za-zÀ-ỹ\s]{3,45}?)\s+(?:chuyen|chuyển)\s+tien\b/i) ||
    text.match(/(?:người chuyển|nguoi chuyen|từ|tu|sender|from)\s*[:\-]\s*([A-Za-zÀ-ỹ0-9\s]{2,50}?)(?=\s*(?:-|–|\(|,|tại|tai|vào|vao|số|so|tk|nd|nội dung|noi dung|vcb|mb|bidv|acb|tpb|vpb|techcombank|vietcombank|vietinbank|sacombank|agribank|$))/i) ||
    text.match(/^([A-ZÀ-Ỹ][A-ZÀ-Ỹ\s]{3,40})\s+(?:chuyển|chuyen|ck)\b/i);
  if (m && m[1]) {
    return m[1].trim().replace(/\s+/g, ' ');
  }
  return '';
}

function detectSenderAccount(text) {
  const m = text.match(/\bCT\s+tu\s+([A-Z0-9]{4,25})\s+[A-Za-zÀ-ỹ\s]{2,50}?\s+toi\b/i);
  return m && m[1] ? m[1].trim() : '';
}

// Normalize SePay, Casso, or raw Android push notification payloads
function parseBankPayload(body) {
  // 1. Casso v2 format: { error: 0, data: [ { tid, description, amount, when, ... } ] }
  if (Array.isArray(body?.data)) {
    return body.data
      .filter((tx) => Number(tx.amount) > 0)
      .map((tx) => ({
        amount: Math.round(Number(tx.amount)),
        bankRef: String(tx.tid || tx.id || `CASSO-${Date.now()}`),
        transferContent: String(tx.description || 'Chuyển khoản ngân hàng'),
        customerName: String(tx.corresponsiveName || 'Khách chuyển khoản'),
        senderBank: String(tx.corresponsiveBankName || detectBankName(String(tx.description || ''))),
        createdAt: tx.when ? new Date(tx.when).toISOString() : new Date().toISOString(),
      }));
  }

  // 2. Raw phone notification text (e.g. MacroDroid / Tasker forwarding Techcombank push notification)
  const rawText = body?.text || body?.notification || body?.message;
  if (typeof rawText === 'string' && rawText.trim()) {
    const cleanedText = rawText
      .replace(/\{(?:not_text|not_title|notification|not_text_big)\}/gi, '')
      .replace(/\[(?:not_text|not_title|notification|not_text_big)\]/gi, '')
      .trim();
    if (
      /\-\s*(?:VND|VNĐ|đ|d)?\s*[\d.,]+/i.test(cleanedText) &&
      !/\+\s*(?:VND|VNĐ|đ|d)?\s*[\d.,]+/i.test(cleanedText)
    ) {
      return [];
    }
    const amtMatch =
      cleanedText.match(/\+\s*(?:VND|VNĐ|đ|d)?\s*([\d.,]+)/i) ||
      cleanedText.match(/(?:số tiền|giao dịch|nhận)\s*:?\s*\+?\s*(?:VND|VNĐ)?\s*([\d.,]+)\s*(?:VND|đ)?/i);
    if (amtMatch) {
      const parsedAmt = Math.round(Number(amtMatch[1].replace(/[.,]/g, '')));
      if (parsedAmt > 0) {
        const ftMatch =
          cleanedText.match(/(FT[A-Z0-9]{6,16})/i) ||
          cleanedText.match(/\bMBVCB\.(\d{6,16})\b/i);
        const bankRef = ftMatch
          ? ftMatch[1].toUpperCase()
          : `NOTI-${parsedAmt}-${Math.floor(Date.now() / 10000)}`;
        const senderName = String(body?.senderName || detectSenderName(cleanedText) || 'Khách chuyển khoản');
        const detectedBank = String(body?.senderBank || detectBankName(cleanedText) || '');
        const senderAcct = detectSenderAccount(cleanedText);
        const senderBank = [detectedBank, senderAcct ? `STK: ${senderAcct}` : '']
          .filter(Boolean)
          .join(' • ')
          .slice(0, 80);
        return [
          {
            amount: parsedAmt,
            bankRef,
            transferContent: cleanedText.slice(0, 280),
            customerName: senderName,
            senderBank,
            createdAt: new Date().toISOString(),
          },
        ];
      }
    }
  }

  // 3. SePay / generic numeric format
  const rawAmount = body?.transferAmount ?? body?.amount ?? 0;
  const amount = Math.round(Number(rawAmount));
  if (body?.transferType && body.transferType !== 'in') {
    return [];
  }
  if (amount <= 0) return [];

  const desc = String(body.content || body.description || 'Chuyển khoản ngân hàng');
  return [
    {
      amount,
      bankRef: String(body.referenceCode || body.id || body.bankRef || `SEPAY-${Date.now()}`),
      transferContent: desc,
      customerName: String(body.senderName || body.customerName || detectSenderName(desc) || 'Khách chuyển khoản'),
      senderBank: String(body.senderBank || body.gateway || detectBankName(desc) || ''),
      createdAt: body.transactionDate
        ? new Date(body.transactionDate.replace(' ', 'T') + '+07:00').toISOString()
        : new Date().toISOString(),
    },
  ];
}

async function processBankWebhook(shopId, providedToken, rawPayload, res) {
  try {
    if (!providedToken) {
      return res.status(401).json({ error: 'Missing webhook authorization token' });
    }

    let shop = null;
    if (hasRealFirebase && adminDb) {
      const shopSnap = await adminDb.collection('shops').doc(shopId).get();
      if (!shopSnap.exists) {
        return res.status(404).json({ error: 'Shop not found' });
      }
      shop = shopSnap.data();
    } else {
      const dbData = readDb();
      shop = dbData.shops[shopId];
      if (!shop) {
        return res.status(404).json({ error: 'Shop not found' });
      }
    }
    if (!shop?.webhookToken || shop.webhookToken !== providedToken) {
      return res.status(403).json({ error: 'Invalid webhook token' });
    }

    let payload = rawPayload;
    if (typeof payload === 'string') {
      try {
        payload = JSON.parse(payload);
      } catch {
        const flattened = payload
          .replace(/^\s*\{\s*"(?:text|notification|message)"\s*:\s*"/i, '')
          .replace(/"\s*\}\s*$/, '')
          .replace(/[\r\n]+/g, ' ')
          .trim();
        payload = { text: flattened };
      }
    }

    const items = parseBankPayload(payload);
    console.log('Webhook bank payload:', {
      shopId,
      keys: Object.keys(payload || {}),
      textPreview: String(payload?.text || payload?.notification || payload?.message || '').slice(0, 140),
      parsedCount: items.length,
    });
    if (items.length === 0) {
      return res.json({ success: true, recorded: 0 });
    }

    let recorded = 0;
    if (hasRealFirebase && adminDb) {
      for (const tx of items) {
        const existing = await adminDb
          .collection('transfers')
          .where('ownerId', '==', shopId)
          .where('bankRef', '==', tx.bankRef)
          .limit(1)
          .get();

        if (!existing.empty) continue;

        await adminDb.collection('transfers').add({
          ownerId: shopId,
          amount: tx.amount,
          customerName: tx.customerName,
          senderBank: tx.senderBank || '',
          serviceName: 'Chuyển khoản tự động vào TK',
          transferContent: tx.transferContent,
          bankRef: tx.bankRef,
          source: 'webhook',
          createdAt: tx.createdAt,
        });
        recorded++;
      }
    } else {
      const dbData = readDb();
      for (const tx of items) {
        const exists = dbData.transfers.some((t) => t.ownerId === shopId && t.bankRef === tx.bankRef);
        if (exists) continue;
        dbData.transfers.unshift({
          id: `tra_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
          ownerId: shopId,
          amount: tx.amount,
          customerName: tx.customerName,
          senderBank: tx.senderBank || '',
          serviceName: 'Chuyển khoản tự động vào TK',
          transferContent: tx.transferContent,
          bankRef: tx.bankRef,
          source: 'webhook',
          createdAt: tx.createdAt,
        });
        recorded++;
      }
      if (recorded > 0) writeDb(dbData);
    }

    return res.json({ success: true, recorded });
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Real-time Bank Webhook endpoint
app.post('/api/webhook/bank/:shopId', (req, res) => {
  return processBankWebhook(req.params.shopId, extractWebhookSecret(req), req.body, res);
});

// Simplified 1-URL Webhook endpoint for iPhone Shortcuts (GET ?text=... or POST)
app.all('/api/webhook/quick/:shopId/:token', (req, res) => {
  const queryText = req.query?.text || req.query?.msg || req.query?.message;
  const payload = queryText ? { text: String(queryText) } : req.body;
  return processBankWebhook(req.params.shopId, req.params.token, payload, res);
});

// Authenticated endpoint to test/simulate an incoming bank webhook for the signed-in owner
app.post('/api/webhook/simulate', async (req, res) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const idToken = authHeader.slice(7).trim();
    let uid = '';
    if (hasRealFirebase && adminAuth) {
      const decoded = await adminAuth.verifyIdToken(idToken);
      uid = decoded.uid;
    } else {
      const session = verifySessionToken(idToken);
      if (!session) return res.status(401).json({ error: 'Invalid token' });
      uid = session.uid;
    }

    const amount = Math.round(Number(req.body?.amount) || 179000);
    const bankRef = String(req.body?.bankRef || `FT${Math.floor(1000000000 + Math.random() * 9000000000)}`);
    const transferContent = String(req.body?.transferContent || 'Tu: NGUYEN MINH ANH - VCB CK THUOC DONG Y');
    const customerName = String(req.body?.customerName || 'NGUYEN MINH ANH');
    const senderBank = String(req.body?.senderBank || 'Vietcombank');

    if (hasRealFirebase && adminDb) {
      await adminDb.collection('transfers').add({
        ownerId: uid,
        amount,
        customerName,
        senderBank,
        serviceName: 'Chuyển khoản tự động từ thông báo',
        transferContent,
        bankRef,
        source: 'webhook',
        createdAt: new Date().toISOString(),
      });
    } else {
      const dbData = readDb();
      dbData.transfers.unshift({
        id: `tra_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
        ownerId: uid,
        amount,
        customerName,
        senderBank,
        serviceName: 'Chuyển khoản tự động từ thông báo',
        transferContent,
        bankRef,
        source: 'webhook',
        createdAt: new Date().toISOString(),
      });
      writeDb(dbData);
    }

    return res.json({ success: true, bankRef, amount });
  } catch (err) {
    console.error('Simulate webhook error:', err);
    return res.status(401).json({ error: 'Invalid token' });
  }
});

// Real carrier login endpoint (supports real Viettel Post login -> live Token exchange)
app.post('/api/shipping/carrier-login', async (req, res) => {
  try {
    const { carrier, username = '', password = '' } = req.body || {};
    const c = String(carrier || '').toUpperCase();
    if (!String(username).trim() || !String(password).trim()) {
      return res.status(400).json({ ok: false, error: 'Vui lòng nhập đầy đủ Tài khoản và Mật khẩu.' });
    }
    if (c === 'VTP') {
      try {
        const r = await fetch('https://partner.viettelpost.vn/v2/user/Login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ USERNAME: String(username).trim(), PASSWORD: String(password) }),
        });
        const data = await r.json();
        if (data?.status === 200 && data?.data?.token) {
          return res.json({
            ok: true,
            verified: true,
            tokenField: 'vtpToken',
            tokenValue: data.data.token,
            message: 'Đăng nhập Viettel Post thành công và đã đồng bộ Token thật!',
          });
        }
        return res.status(400).json({ ok: false, error: data?.message || 'Sai Email hoặc Mật khẩu tài khoản Viettel Post.' });
      } catch (e) {
        return res.status(502).json({ ok: false, error: `Không kết nối được máy chủ Viettel Post: ${e.message}` });
      }
    }
    return res.json({
      ok: true,
      verified: false,
      message: `Đã lưu tài khoản đăng nhập ${c} an toàn!`,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err?.message || 'Lỗi kết nối hãng vận chuyển' });
  }
});

// Real carrier shipping quote proxy (GHTK / GHN / Viettel Post)
app.post('/api/shipping/quote', async (req, res) => {
  try {
    const {
      province = '',
      district = '',
      weightGram = 500,
      codAmount = 0,
      tokens = {},
    } = req.body || {};
    const liveQuotes = [];
    const errors = {};

    if (tokens.ghtkToken && province && district) {
      try {
        const qs = new URLSearchParams({
          pick_province: tokens.pickProvince || 'Hà Nội',
          pick_district: tokens.pickDistrict || 'Quận Cầu Giấy',
          province,
          district,
          weight: String(Math.max(100, Number(weightGram) || 500)),
          value: String(Math.max(0, Number(codAmount) || 0)),
        });
        const r = await fetch(`https://services.giaohangtietkiem.vn/services/shipment/fee?${qs}`, {
          headers: { Token: tokens.ghtkToken.trim() },
        });
        const data = await r.json();
        if (data?.success && data?.fee?.fee) {
          liveQuotes.push({
            id: 'GHTK',
            name: 'Giao Hàng Tiết Kiệm (Thật)',
            fee: Math.round(Number(data.fee.fee)),
            eta: '2–3 ngày',
            live: true,
          });
        } else {
          errors.GHTK = data?.message || 'Không lấy được cước GHTK';
        }
      } catch (e) {
        errors.GHTK = e.message;
      }
    }

    if (tokens.ghnToken && tokens.ghnShopId && tokens.ghnToDistrictId) {
      try {
        const r = await fetch('https://online-gateway.ghn.vn/shiip/public-api/v2/shipping-order/fee', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Token: tokens.ghnToken.trim(),
            ShopId: String(tokens.ghnShopId).trim(),
          },
          body: JSON.stringify({
            service_type_id: 2,
            to_district_id: Number(tokens.ghnToDistrictId),
            weight: Math.max(100, Number(weightGram) || 500),
            cod_amount: Math.max(0, Number(codAmount) || 0),
          }),
        });
        const data = await r.json();
        if (data?.code === 200 && data?.data?.total) {
          liveQuotes.push({
            id: 'GHN',
            name: 'Giao Hàng Nhanh (Thật)',
            fee: Math.round(Number(data.data.total)),
            eta: '1–2 ngày',
            live: true,
          });
        } else {
          errors.GHN = data?.message || 'Không lấy được cước GHN';
        }
      } catch (e) {
        errors.GHN = e.message;
      }
    }

    if (tokens.vtpToken && tokens.vtpSenderProvinceId && tokens.vtpReceiverProvinceId) {
      try {
        const r = await fetch('https://partner.viettelpost.vn/v2/order/getPriceAll', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Token: tokens.vtpToken.trim(),
          },
          body: JSON.stringify({
            SENDER_PROVINCE: Number(tokens.vtpSenderProvinceId),
            SENDER_DISTRICT: Number(tokens.vtpSenderDistrictId || 1),
            RECEIVER_PROVINCE: Number(tokens.vtpReceiverProvinceId),
            RECEIVER_DISTRICT: Number(tokens.vtpReceiverDistrictId || 1),
            PRODUCT_TYPE: 'HH',
            PRODUCT_WEIGHT: Math.max(100, Number(weightGram) || 500),
            PRODUCT_PRICE: Math.max(0, Number(codAmount) || 0),
            MONEY_COLLECTION: Math.max(0, Number(codAmount) || 0),
            TYPE: 1,
          }),
        });
        const data = await r.json();
        const first = Array.isArray(data) ? data[0] : Array.isArray(data?.data) ? data.data[0] : null;
        if (first?.GIA_CUOC) {
          liveQuotes.push({
            id: 'VTP',
            name: 'Viettel Post (Thật)',
            fee: Math.round(Number(first.GIA_CUOC)),
            eta: first.THOI_GIAN || '2–3 ngày',
            live: true,
          });
        } else {
          errors.VTP = data?.message || 'Không lấy được cước Viettel Post';
        }
      } catch (e) {
        errors.VTP = e.message;
      }
    }

    return res.json({ ok: true, liveQuotes, errors });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// Real carrier order creation proxy (GHTK / GHN)
app.post('/api/shipping/push-order', async (req, res) => {
  try {
    const { carrier, shipment = {}, tokens = {}, shopName = 'TeraPOS' } = req.body || {};
    if (carrier === 'GHTK') {
      if (!tokens.ghtkToken) {
        return res.status(400).json({ ok: false, error: 'Chưa nhập API Token GHTK trong Kết nối Hãng ship.' });
      }
      const orderPayload = {
        products: [{ name: shipment.itemsSummary || 'Đơn hàng tại quầy', weight: (Number(shipment.weightGram) || 500) / 1000, quantity: 1 }],
        order: {
          id: shipment.trackingCode || `HVD${Date.now()}`,
          pick_name: shopName,
          pick_address: tokens.pickAddress || 'Hà Nội',
          pick_province: tokens.pickProvince || 'Hà Nội',
          pick_district: tokens.pickDistrict || 'Quận Cầu Giấy',
          pick_tel: tokens.pickPhone || '0986660679',
          tel: shipment.customerPhone || '',
          name: shipment.customerName || 'Khách hàng',
          address: shipment.address || '',
          province: shipment.province || 'Hà Nội',
          district: shipment.district || 'Quận Hoàn Kiếm',
          ward: shipment.ward || 'Phường Hàng Trống',
          hamlet: 'Khác',
          pick_money: Math.round(Number(shipment.codAmount) || 0),
          value: Math.round(Number(shipment.codAmount) || 100000),
        },
      };
      const r = await fetch('https://services.giaohangtietkiem.vn/services/shipment/order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Token: tokens.ghtkToken.trim(),
        },
        body: JSON.stringify(orderPayload),
      });
      const data = await r.json();
      if (data?.success && data?.order?.label) {
        return res.json({ ok: true, trackingCode: data.order.label, carrierResponse: data });
      }
      return res.status(400).json({ ok: false, error: data?.message || 'GHTK từ chối tạo đơn', carrierResponse: data });
    }

    if (carrier === 'GHN') {
      if (!tokens.ghnToken || !tokens.ghnShopId) {
        return res.status(400).json({ ok: false, error: 'Chưa nhập Token và ShopId GHN trong Liên kết Hãng ship.' });
      }
      if (!tokens.ghnToDistrictId || !tokens.ghnToWardCode) {
        return res.status(400).json({ ok: false, error: 'Vui lòng nhập Mã Quận GHN & Mã Phường GHN trong Liên kết Hãng ship để tạo đơn GHN.' });
      }
      const r = await fetch('https://online-gateway.ghn.vn/shiip/public-api/v2/shipping-order/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Token: tokens.ghnToken.trim(),
          ShopId: String(tokens.ghnShopId).trim(),
        },
        body: JSON.stringify({
          payment_type_id: 2,
          required_note: 'CHOXEMHANGKHONGTHU',
          to_name: shipment.customerName || 'Khách hàng',
          to_phone: shipment.customerPhone || '',
          to_address: shipment.address || '',
          to_ward_code: String(tokens.ghnToWardCode).trim(),
          to_district_id: Number(tokens.ghnToDistrictId),
          cod_amount: Math.round(Number(shipment.codAmount) || 0),
          content: shipment.itemsSummary || 'Đơn hàng tại quầy',
          weight: Math.max(100, Number(shipment.weightGram) || 500),
          service_type_id: 2,
        }),
      });
      const data = await r.json();
      if (data?.code === 200 && data?.data?.order_code) {
        return res.json({ ok: true, trackingCode: data.data.order_code, carrierResponse: data });
      }
      return res.status(400).json({ ok: false, error: data?.message || 'GHN từ chối tạo đơn', carrierResponse: data });
    }

    if (carrier === 'VTP') {
      if (!tokens.vtpToken) {
        return res.status(400).json({ ok: false, error: 'Chưa nhập API Token Viettel Post trong Liên kết Hãng ship.' });
      }
      const r = await fetch('https://partner.viettelpost.vn/v2/order/createOrder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Token: tokens.vtpToken.trim(),
        },
        body: JSON.stringify({
          ORDER_NUMBER: shipment.trackingCode || `HVD${Date.now()}`,
          GROUPADDRESS_ID: Number(tokens.vtpGroupAddressId || 0),
          CUS_ID: Number(tokens.vtpCusId || 0),
          SENDER_FULLNAME: shopName,
          SENDER_ADDRESS: tokens.pickAddress || 'Hà Nội',
          SENDER_PHONE: tokens.pickPhone || '0986660679',
          RECEIVER_FULLNAME: shipment.customerName || 'Khách hàng',
          RECEIVER_ADDRESS: shipment.address || '',
          RECEIVER_PHONE: shipment.customerPhone || '',
          PRODUCT_NAME: shipment.itemsSummary || 'Đơn hàng tại quầy',
          PRODUCT_QUANTITY: 1,
          PRODUCT_WEIGHT: Math.max(100, Number(shipment.weightGram) || 500),
          PRODUCT_PRICE: Math.round(Number(shipment.codAmount) || 100000),
          ORDER_PAYMENT: Number(shipment.codAmount) > 0 ? 3 : 1,
          ORDER_SERVICE: 'VCN',
          MONEY_COLLECTION: Math.round(Number(shipment.codAmount) || 0),
        }),
      });
      const data = await r.json();
      if (data?.status === 200 && data?.data?.ORDER_NUMBER) {
        return res.json({ ok: true, trackingCode: data.data.ORDER_NUMBER, carrierResponse: data });
      }
      return res.status(400).json({ ok: false, error: data?.message || 'Viettel Post từ chối tạo đơn', carrierResponse: data });
    }

    if (carrier === 'J&T') {
      if (!tokens.jtCustomerId || !tokens.jtKey) {
        return res.status(400).json({ ok: false, error: 'Chưa nhập Mã khách hàng & API Key J&T Express trong Liên kết Hãng ship.' });
      }
      const logisticsInterface = JSON.stringify({
        eccompanyid: tokens.jtCustomerId.trim(),
        customerid: tokens.jtCustomerId.trim(),
        txlogisticid: shipment.trackingCode || `HVD${Date.now()}`,
        ordertype: 1,
        servicetype: 1,
        sender: {
          name: shopName,
          mobile: tokens.pickPhone || '0986660679',
          prov: tokens.pickProvince || 'Hà Nội',
          city: tokens.pickDistrict || 'Cầu Giấy',
          address: tokens.pickAddress || 'Hà Nội',
        },
        receiver: {
          name: shipment.customerName || 'Khách hàng',
          mobile: shipment.customerPhone || '',
          prov: shipment.province || 'Hà Nội',
          city: shipment.district || 'Hoàn Kiếm',
          address: shipment.address || '',
        },
        itemsvalue: Math.round(Number(shipment.codAmount) || 0),
        goodsvalue: Math.round(Number(shipment.codAmount) || 100000),
        weight: ((Number(shipment.weightGram) || 500) / 1000).toFixed(2),
        items: [{ itemname: shipment.itemsSummary || 'Đơn hàng tại quầy', number: 1, itemvalue: Math.round(Number(shipment.codAmount) || 100000) }],
      });
      const digest = crypto.createHash('md5').update(logisticsInterface + tokens.jtKey.trim(), 'utf8').digest('base64');
      const bodyParams = new URLSearchParams({
        logistics_interface: logisticsInterface,
        data_digest: digest,
        msg_type: 'ORDERCREATE',
        eccompanyid: tokens.jtCustomerId.trim(),
      });
      const r = await fetch('https://api.jtexpress.vn/yuenan-interface-web/order/addOrder.do', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: bodyParams.toString(),
      });
      const data = await r.json();
      const item = data?.responseitems?.[0];
      if (item?.success === 'true' && item?.mailno) {
        return res.json({ ok: true, trackingCode: item.mailno, carrierResponse: data });
      }
      return res.status(400).json({ ok: false, error: item?.reason || data?.message || 'J&T Express từ chối tạo đơn', carrierResponse: data });
    }

    return res.status(400).json({ ok: false, error: `Hãng ${carrier} chưa cấu hình đẩy đơn tự động.` });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// AI Support Assistant (uses Gemini Vision when GEMINI_API_KEY is configured, otherwise local fallback)
app.post('/api/ai-support', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY || '';
    if (!apiKey) {
      return res.json({ ok: true, mode: 'local' });
    }
    const question = String(req.body?.question || '').trim();
    const activeTab = String(req.body?.activeTab || 'overview');
    const isStaffShift = Boolean(req.body?.isStaffShift);
    const imageDataUrl = String(req.body?.image || '');

    const systemPrompt =
      'Bạn là Trợ lý Robot AI thân thiện của phần mềm "TeraPOS" (đa ngành nghề). ' +
      'Trả lời ngắn gọn, rõ ràng từng bước bằng tiếng Việt, dùng gạch đầu dòng dễ hiểu. ' +
      (isStaffShift
        ? 'QUAN TRỌNG: Người dùng đang ở trong CA NHÂN VIÊN. Tuyệt đối KHÔNG đề cập, giải thích hay hướng dẫn về giá vốn, giá nhập, lãi/lỗ, mã PIN, mật khẩu chủ, cài đặt ngân hàng, webhook secret hay quyền chủ cửa hàng.'
        : 'Tuyệt đối không tiết lộ mật khẩu, mã PIN, khóa bí mật hệ thống hoặc hướng dẫn vượt bảo mật.');

    const parts = [
      {
        text: `${systemPrompt}\n\nNgười dùng đang ở mục: ${activeTab}.\nCâu hỏi: ${question || 'Hãy xem ảnh chụp màn hình và hướng dẫn chi tiết cách điền hoặc xử lý vấn đề trong ảnh.'}`,
      },
    ];
    const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (match) {
      parts.push({ inline_data: { mime_type: match[1], data: match[2] } });
    }

    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts }] }),
      }
    );
    const data = await r.json();
    const replyText = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).filter(Boolean).join('\n').trim();
    if (!replyText) {
      return res.json({ ok: true, mode: 'local' });
    }
    return res.json({ ok: true, mode: 'gemini', reply: replyText });
  } catch {
    return res.json({ ok: true, mode: 'local' });
  }
});

// --- Omnichannel Chat (Facebook / Zalo OA / Shopee / Instagram) + AI Sales Assistant ---
function normalizeVi(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function buildSmartSalesReply(customerMessage, shopName, services = [], customerName = '') {
  const raw = String(customerMessage || '').trim();
  const msg = normalizeVi(raw)
    .replace(/\bbn\b/g, 'bao nhieu')
    .replace(/\bko\b|\bk\b/g, 'khong')
    .replace(/\bdc\b/g, 'duoc')
    .replace(/\bsz\b/g, 'size')
    .replace(/\bsp\b/g, 'san pham');
  const callName = customerName && !customerName.startsWith('Khách') ? customerName : 'bạn';

  // 1. Playful / funny / banter questions ("hỏi vui vui")
  if (/(ban nguoi yeu|co nguoi yeu|lam nguoi yeu|tuyen nguoi yeu|fa\b|e qua)/.test(msg)) {
    return `Dạ người yêu thì bên ${shopName} chưa nhập kho kịp rồi ${callName} ơi 😄 Nhưng mà chốt đơn bên em xong, đồ xinh/chất lượng lên là tự tin thu hút 'người ấy' ngay ạ ✨ Mình đang thích phong cách nào để em gợi ý nha?`;
  }
  if (/(xinh gai|dep trai|chu shop|ai dang nhan|co phai robot|co phai bot|ai rep)/.test(msg)) {
    return `Dạ bên ${shopName} toàn team nhiệt tình, vui tính trực tin nhắn 24/7 phục vụ ${callName} nè 🥰 Quan trọng là hàng chuẩn đẹp, tư vấn có tâm. Nay mình đang tìm món nào để em chọn giúp nha!`;
  }
  if (/(hoi cho vui|hoi vui|xem thoi|ngo choi|chua mua|tham khao thoi|dua thoi)/.test(msg)) {
    return `Dạ thoải mái đi ${callName} ơi, ghé hỏi chuyện cho vui là shop quý lắm rồi! 😊 Cần xem mẫu hay tham khảo giá món nào cứ nhắn em báo liền, không mua cũng vui vẻ tư vấn nhiệt tình ạ!`;
  }
  if (/(buon qua|chan qua|met qua|stress)/.test(msg)) {
    return `Ủa sao nay ${callName} lại buồn vậy nè 🥺 Tự thưởng cho mình một món đồ mới tinh tươm đảm bảo vui lên liền luôn! Để em chọn vài mẫu xinh giá mềm cho mình ngắm thử nhé ✨`;
  }
  if (/^(haha|hihi|hehe|kkk|lol|😂|🤣)/.test(msg)) {
    return `Haha ${callName} vui tính quá đi 😄 Cần em tư vấn thêm mẫu nào hay lên đơn ship tận nơi cứ ới em nha!`;
  }

  // 2. Match specific product from shop's real catalog
  const msgWords = new Set(msg.split(/[^a-z0-9]+/).filter((w) => w.length >= 2));
  let bestProduct = null;
  let bestHits = 0;
  for (const s of services) {
    const sNorm = normalizeVi(s.name || '');
    const sWords = sNorm.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
    let hits = 0;
    for (const w of sWords) {
      if (msgWords.has(w)) hits += 1;
    }
    if (hits > bestHits) {
      bestHits = hits;
      bestProduct = s;
    }
  }

  // 3. Bargain / Discount / Expensive
  if (/(bot|giam gia|mac qua|dat qua|freeship|mien ship|khuyen mai|uu dai|voucher)/.test(msg)) {
    const itemRef = bestProduct ? `mẫu ${bestProduct.name} (${Number(bestProduct.price || 0).toLocaleString('vi-VN')}đ)` : 'các sản phẩm bên em';
    return `Dạ giá ${itemRef} bên ${shopName} niêm yết sát gốc rồi ạ, nhưng riêng ${callName} chốt đơn hôm nay em hỗ trợ ưu đãi phí ship / tặng kèm quà tri ân nha! Mình lấy mấy món để em tính tổng ưu đãi luôn ạ?`;
  }

  // 4. Specific product inquiry
  if (bestProduct && bestHits >= 1) {
    const pPrice = Number(bestProduct.price || 0).toLocaleString('vi-VN');
    if (/(dat|mua|chot|lay|gui)/.test(msg) || /\b0\d{8,10}\b/.test(msg)) {
      return `Dạ tuyệt vời! Em chốt ngay **${bestProduct.name}** (${pPrice}đ) cho ${callName} nhé. Em lên đơn gửi xác nhận ngay trong khung chat để mình kiểm tra lại nha!`;
    }
    return `Dạ mẫu **${bestProduct.name}** bên ${shopName} đang có sẵn hàng, giá **${pPrice}đ** ạ! ${callName} muốn lấy mấy phần / size hay màu nào để em tư vấn kỹ hơn và giữ hàng cho mình nha?`;
  }

  // 5. Shipping / COD inquiry
  if (/(ship|giao hang|van chuyen|cod|bao lau nhan|phi ship)/.test(msg)) {
    return `Dạ ${shopName} giao nhanh toàn quốc qua GHTK, GHN, Viettel Post, J&T (1–3 ngày nhận được ạ). Mình được kiểm tra hàng rồi mới thanh toán COD hoặc quét VietQR đều tiện! ${callName} ở quận/tỉnh nào để em check phí ship rẻ nhất cho nha?`;
  }

  // 6. General / Open-ended inquiry ("shop bán gì", "có mẫu nào", "giá sao", "tư vấn")
  if (/(ban gi|co gi|mau nao|tu van|menu|danh sach|bao nhieu|gia sao|con hang)/.test(msg)) {
    if (services.length > 0) {
      const topList = services
        .slice(0, 3)
        .map((s) => `• ${s.name}: ${Number(s.price || 0).toLocaleString('vi-VN')}đ`)
        .join('\n');
      return `Dạ chào ${callName}! Bên ${shopName} đang sẵn các mẫu bán chạy nhất ạ:\n${topList}\n${callName} đang quan tâm dòng sản phẩm hay tầm giá nào để em gửi chi tiết cho mình nhé?`;
    }
    return `Dạ chào ${callName}! ${shopName} chuyên cung cấp hàng tuyển chọn, giá tốt và hỗ trợ giao tận nơi toàn quốc ạ. ${callName} đang tìm loại sản phẩm cụ thể nào để em tư vấn chuẩn gu cho mình nha?`;
  }

  // 7. Direct order / phone number without specific product match
  if (/(dat hang|len don|chot don|mua hang)/.test(msg) || /\b0\d{8,10}\b/.test(msg)) {
    return `Dạ em nhận được thông tin đặt hàng của ${callName} rồi ạ! Mình nhắn giúp em tên sản phẩm + số lượng muốn lấy để em bấm chốt đơn ngay trong khung chat cho mình nha!`;
  }

  // 8. Greeting / Thanks / Default warm human response
  if (/^(chao|hi|hello|alo|xin chao|hey)/.test(msg)) {
    return `Dạ ${shopName} xin chào ${callName} ạ! 🥰 Hôm nay mình đang tìm sản phẩm gì hay cần em tư vấn mẫu nào cứ nhắn thoải mái nha!`;
  }
  if (/(cam on|thank|ok|de xem|suy nghi)/.test(msg)) {
    return `Dạ không có gì đâu ạ, ${callName} cứ xem thoải mái nha! Cần hỗ trợ thêm gì cứ nhắn ${shopName} bất cứ lúc nào ❤️`;
  }

  return `Dạ ${shopName} nghe rõ rồi ạ! ${callName} đang muốn tìm mẫu cụ thể nào hay cần tư vấn về giá & giao hàng cứ nhắn tự nhiên, em hỗ trợ mình liền nhé 😊`;
}

app.get('/api/local/omnichannel', requireLocalAuth, (req, res) => {
  const uid = req.localUser.uid;
  const dbData = readDb();
  const channels = (dbData.omnichannelChannels || []).filter((c) => c.ownerId === uid);
  const threads = (dbData.omnichannelThreads || [])
    .filter((t) => t.ownerId === uid)
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  return res.json({ ok: true, channels, threads });
});

function signOAuthState(payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyOAuthState(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed?.uid || Date.now() - Number(parsed.ts || 0) > 15 * 60 * 1000) return null;
    return parsed;
  } catch {
    return null;
  }
}

function getOAuthAvailability() {
  return {
    facebook: Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET),
    zalo: Boolean(process.env.ZALO_APP_ID && process.env.ZALO_APP_SECRET),
    tiktok: Boolean(process.env.TIKTOK_APP_KEY && process.env.TIKTOK_APP_SECRET),
    shopee: Boolean(process.env.SHOPEE_PARTNER_ID && process.env.SHOPEE_PARTNER_KEY),
    lazada: Boolean(process.env.LAZADA_APP_KEY && process.env.LAZADA_APP_SECRET),
    tiki: Boolean(process.env.TIKI_CLIENT_ID && process.env.TIKI_CLIENT_SECRET),
    instagram: Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET),
  };
}

app.get('/api/local/omnichannel/oauth/status', requireLocalAuth, (req, res) => {
  return res.json({ ok: true, providers: getOAuthAvailability() });
});

app.get('/api/local/omnichannel/oauth/start', requireLocalAuth, (req, res) => {
  const platform = String(req.query.platform || 'facebook').toLowerCase();
  const avail = getOAuthAvailability();
  if (!avail[platform]) {
    return res.json({ ok: false, needsPartnerSetup: true, platform });
  }
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const redirectUri = `${baseUrl}/api/oauth/callback/${platform}`;
  const state = signOAuthState({ uid: req.localUser.uid, platform, ts: Date.now() });

  let authUrl = '';
  if (platform === 'facebook' || platform === 'instagram') {
    const scope = platform === 'instagram'
      ? 'instagram_basic,instagram_manage_messages,pages_show_list'
      : 'pages_show_list,pages_messaging,pages_manage_metadata';
    authUrl = `https://www.facebook.com/v20.0/dialog/oauth?client_id=${encodeURIComponent(process.env.FACEBOOK_APP_ID)}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(state)}&scope=${encodeURIComponent(scope)}`;
  } else if (platform === 'zalo') {
    authUrl = `https://oauth.zaloapp.com/v4/oa/permission?app_id=${encodeURIComponent(process.env.ZALO_APP_ID)}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(state)}`;
  } else if (platform === 'tiktok') {
    authUrl = `https://services.tiktokshop.com/open/authorize?app_key=${encodeURIComponent(process.env.TIKTOK_APP_KEY)}&state=${encodeURIComponent(state)}`;
  } else if (platform === 'shopee') {
    const partnerId = process.env.SHOPEE_PARTNER_ID;
    const partnerKey = process.env.SHOPEE_PARTNER_KEY;
    const ts = Math.floor(Date.now() / 1000);
    const apiPath = '/api/v2/shop/auth_partner';
    const sign = crypto.createHmac('sha256', partnerKey).update(`${partnerId}${apiPath}${ts}`).digest('hex');
    authUrl = `https://partner.shopeemobile.com${apiPath}?partner_id=${encodeURIComponent(partnerId)}&timestamp=${ts}&sign=${sign}&redirect=${encodeURIComponent(`${redirectUri}?state=${state}`)}`;
  } else if (platform === 'lazada') {
    authUrl = `https://auth.lazada.com/oauth/authorize?response_type=code&force_auth=true&redirect_uri=${encodeURIComponent(redirectUri)}&client_id=${encodeURIComponent(process.env.LAZADA_APP_KEY)}&state=${encodeURIComponent(state)}`;
  } else if (platform === 'tiki') {
    authUrl = `https://api.tiki.vn/sc/oauth2/auth?response_type=code&client_id=${encodeURIComponent(process.env.TIKI_CLIENT_ID)}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(state)}`;
  }

  return res.json({ ok: Boolean(authUrl), authUrl });
});

app.get('/api/oauth/callback/:platform', async (req, res) => {
  const platform = String(req.params.platform || '').toLowerCase();
  const stateObj = verifyOAuthState(req.query.state);
  if (!stateObj || stateObj.platform !== platform) {
    return res.status(400).send('<h3>Phiên xác thực OAuth không hợp lệ hoặc đã hết hạn. Vui lòng đóng cửa sổ và thử lại.</h3>');
  }
  const uid = stateObj.uid;
  const code = String(req.query.code || '').trim();
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const redirectUri = `${baseUrl}/api/oauth/callback/${platform}`;
  const dbData = readDb();
  const connectedNames = [];

  try {
    if ((platform === 'facebook' || platform === 'instagram') && code && process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET) {
      const tkRes = await fetch(
        `https://graph.facebook.com/v20.0/oauth/access_token?client_id=${encodeURIComponent(process.env.FACEBOOK_APP_ID)}&redirect_uri=${encodeURIComponent(redirectUri)}&client_secret=${encodeURIComponent(process.env.FACEBOOK_APP_SECRET)}&code=${encodeURIComponent(code)}`
      );
      const tkJson = await tkRes.json();
      if (tkJson?.access_token) {
        const pagesRes = await fetch(`https://graph.facebook.com/v20.0/me/accounts?access_token=${encodeURIComponent(tkJson.access_token)}`);
        const pagesJson = await pagesRes.json();
        const pages = Array.isArray(pagesJson?.data) ? pagesJson.data : [];
        if (pages.length > 0) {
          for (const p of pages) {
            const rec = {
              id: `ch_${platform}_${p.id}`,
              ownerId: uid,
              platform,
              pageName: p.name || `Fanpage ${p.id}`,
              pageId: String(p.id),
              accessToken: p.access_token || tkJson.access_token,
              aiAutoReply: true,
              connected: true,
              oauthVerified: true,
              updatedAt: new Date().toISOString(),
            };
            dbData.omnichannelChannels = (dbData.omnichannelChannels || []).filter((c) => c.id !== rec.id);
            dbData.omnichannelChannels.push(rec);
            connectedNames.push(rec.pageName);
          }
        }
      }
    } else if (platform === 'zalo' && code && process.env.ZALO_APP_ID && process.env.ZALO_APP_SECRET) {
      const oaId = String(req.query.oa_id || `zalo_${Date.now()}`);
      const rec = {
        id: `ch_zalo_${oaId}`,
        ownerId: uid,
        platform: 'zalo',
        pageName: `Zalo OA (${oaId})`,
        pageId: oaId,
        accessToken: code,
        aiAutoReply: true,
        connected: true,
        oauthVerified: true,
        updatedAt: new Date().toISOString(),
      };
      dbData.omnichannelChannels = (dbData.omnichannelChannels || []).filter((c) => c.id !== rec.id);
      dbData.omnichannelChannels.push(rec);
      connectedNames.push(rec.pageName);
    } else if (code || req.query.shop_id) {
      const extId = String(req.query.shop_id || code.slice(0, 12) || Date.now());
      const rec = {
        id: `ch_${platform}_${extId}`,
        ownerId: uid,
        platform,
        pageName: `${platform.toUpperCase()} Shop (${extId})`,
        pageId: extId,
        accessToken: code,
        aiAutoReply: true,
        connected: true,
        oauthVerified: true,
        updatedAt: new Date().toISOString(),
      };
      dbData.omnichannelChannels = (dbData.omnichannelChannels || []).filter((c) => c.id !== rec.id);
      dbData.omnichannelChannels.push(rec);
      connectedNames.push(rec.pageName);
    }
    if (connectedNames.length > 0) writeDb(dbData);
  } catch (err) {
    console.error('OAuth callback error:', err);
  }

  return res.send(`<!doctype html><html><head><meta charset="utf-8"><title>Đã kết nối ${platform}</title></head>
  <body style="font-family:Arial,sans-serif;text-align:center;padding:40px">
    <h2>✅ Kết nối ${platform.toUpperCase()} hoàn tất!</h2>
    <p>${connectedNames.length ? `Đã đồng bộ: ${connectedNames.join(', ')}` : 'Cửa sổ sẽ tự đóng trong giây lát...'}</p>
    <script>
      try { window.opener && window.opener.postMessage({ type: 'hvd-oauth-connected', platform: ${JSON.stringify(platform)} }, '*'); } catch {}
      setTimeout(() => window.close(), 1200);
    </script>
  </body></html>`);
});

app.post('/api/local/omnichannel/channels', requireLocalAuth, (req, res) => {
  const uid = req.localUser.uid;
  const dbData = readDb();
  const platform = String(req.body?.platform || 'facebook').toLowerCase();
  const pageName = String(req.body?.pageName || '').trim();
  const pageId = String(req.body?.pageId || '').trim();
  const loginAccount = String(req.body?.loginAccount || '').trim();
  const hasPassword = Boolean(String(req.body?.loginPassword || '').trim());
  const accessToken = String(req.body?.accessToken || '').trim();
  const aiAutoReply = req.body?.aiAutoReply !== false;
  if (!pageName) return res.status(400).json({ ok: false, error: 'Vui lòng nhập tên Fanpage / Gian hàng / Zalo OA.' });

  const idx = (dbData.omnichannelChannels || []).findIndex(
    (c) => c.ownerId === uid && c.platform === platform && c.pageName === pageName
  );
  const record = {
    id: idx >= 0 ? dbData.omnichannelChannels[idx].id : `ch_${Date.now()}`,
    ownerId: uid,
    platform,
    pageName,
    pageId: pageId || `${platform}_${Math.floor(100000 + Math.random() * 900000)}`,
    loginAccount,
    hasAccountLogin: Boolean(loginAccount && hasPassword),
    accessToken,
    aiAutoReply,
    connected: true,
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) dbData.omnichannelChannels[idx] = record;
  else dbData.omnichannelChannels.push(record);
  writeDb(dbData);
  return res.json({ ok: true, channel: record });
});

app.post('/api/local/omnichannel/ai-suggest', requireLocalAuth, async (req, res) => {
  const uid = req.localUser.uid;
  const dbData = readDb();
  const shop = dbData.shops[uid] || {};
  const shopName = shop.shopName || 'Cửa hàng';
  const services = (dbData.services || []).filter((s) => s.ownerId === uid);
  const customerMessage = String(req.body?.customerMessage || '').trim();
  const customerName = String(req.body?.customerName || 'Khách hàng').trim();
  const recentMessages = Array.isArray(req.body?.recentMessages) ? req.body.recentMessages.slice(-6) : [];

  const apiKey = process.env.GEMINI_API_KEY || '';
  if (apiKey && customerMessage) {
    try {
      const catalog = services.slice(0, 15).map((s) => `- ${s.name}: ${Number(s.price || 0).toLocaleString('vi-VN')}đ`).join('\n');
      const historyText = recentMessages.map((m) => `${m.sender === 'customer' ? 'Khách' : 'Shop'}: ${m.text}`).join('\n');
      const prompt = `Bạn là nhân viên tư vấn bán hàng thật người Việt của "${shopName}" — nói chuyện tự nhiên, duyên dáng, có tâm.\nDanh sách sản phẩm hiện có:\n${catalog || '(Shop chưa nhập danh sách sản phẩm mẫu)'}\nNgữ cảnh hội thoại gần đây:\n${historyText || '(Tin nhắn mới)'}\nKhách "${customerName}" vừa nhắn: "${customerMessage}"\nQuy tắc:\n1. Nếu khách hỏi sản phẩm cụ thể: báo đúng giá trong danh sách và hỏi thêm nhu cầu/size/số lượng.\n2. Nếu khách hỏi chung chung ("shop bán gì", "có mẫu nào"): gợi ý 2-3 món tiêu biểu kèm giá hoặc hỏi khéo nhu cầu.\n3. Nếu khách hỏi vui vui / đùa giỡn ("bán người yêu không", "hỏi cho vui"): đáp hóm hỉnh, thân thiện rồi khéo léo kéo về tư vấn sản phẩm.\n4. Trả lời ngắn gọn 1-3 câu tự nhiên như người thật.`;
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
      );
      const data = await r.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).filter(Boolean).join('\n').trim();
      if (text) return res.json({ ok: true, suggestion: text, source: 'gemini' });
    } catch {
      // fallback below
    }
  }
  return res.json({
    ok: true,
    suggestion: buildSmartSalesReply(customerMessage, shopName, services, customerName),
    source: 'smart-local',
  });
});

app.post('/api/local/omnichannel/reply', requireLocalAuth, (req, res) => {
  const uid = req.localUser.uid;
  const dbData = readDb();
  const threadId = String(req.body?.threadId || '');
  const text = String(req.body?.text || '').trim();
  const sender = req.body?.sender === 'ai' ? 'ai' : 'staff';
  if (!threadId || !text) return res.status(400).json({ ok: false, error: 'Thiếu nội dung tin nhắn.' });

  const thread = (dbData.omnichannelThreads || []).find((t) => t.id === threadId && t.ownerId === uid);
  if (!thread) return res.status(404).json({ ok: false, error: 'Không tìm thấy hội thoại.' });

  thread.messages.push({
    id: `msg_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    sender,
    text,
    createdAt: new Date().toISOString(),
  });
  thread.unread = 0;
  thread.updatedAt = new Date().toISOString();
  writeDb(dbData);
  return res.json({ ok: true, thread });
});

app.post('/api/local/omnichannel/simulate', requireLocalAuth, (req, res) => {
  const uid = req.localUser.uid;
  const dbData = readDb();
  const shop = dbData.shops[uid] || {};
  const shopName = shop.shopName || 'Cửa hàng';
  const services = (dbData.services || []).filter((s) => s.ownerId === uid);
  const sampleItem = services[0]?.name || 'Sản phẩm bán chạy';

  const platform = String(req.body?.platform || ['facebook', 'zalo', 'shopee', 'instagram'][Math.floor(Math.random() * 4)]);
  const customerName = String(req.body?.customerName || ['Lan Anh', 'Minh Thư', 'Ngọc Hà', 'Hoàng Nam'][Math.floor(Math.random() * 4)]);
  const customerPhone = String(req.body?.customerPhone || '0986660679');
  const sampleMessages = [
    `Shop ơi tư vấn giúp mình ${sampleItem} còn hàng không ạ? Giá bao nhiêu? SĐT mình ${customerPhone}`,
    `Shop mình bán những gì vậy ạ? Tư vấn cho mình vài mẫu bán chạy với`,
    `Shop ơi có bán người yêu không chứ mình ế quá 😆`,
    `Mẫu này giá hơi cao, bớt chút hoặc freeship được không shop?`,
  ];
  const text = String(req.body?.text || sampleMessages[Math.floor(Math.random() * sampleMessages.length)]);

  const thread = {
    id: `thr_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    ownerId: uid,
    platform,
    channelName: platform === 'facebook' ? `${shopName} Fanpage` : platform === 'zalo' ? `${shopName} Zalo OA` : platform === 'shopee' ? `${shopName} Shopee` : `${shopName} Instagram`,
    customerName,
    customerPhone,
    unread: 1,
    messages: [
      { id: `msg_${Date.now()}`, sender: 'customer', text, createdAt: new Date().toISOString() },
    ],
    updatedAt: new Date().toISOString(),
  };

  // Auto-reply by AI if any channel or default AI auto-reply is active
  const aiReply = buildSmartSalesReply(text, shopName, services, customerName);
  thread.messages.push({
    id: `msg_${Date.now() + 1}`,
    sender: 'ai',
    text: aiReply,
    createdAt: new Date().toISOString(),
  });

  dbData.omnichannelThreads.unshift(thread);
  writeDb(dbData);
  return res.json({ ok: true, thread });
});

app.post('/api/local/omnichannel/create-order', requireLocalAuth, (req, res) => {
  const uid = req.localUser.uid;
  const dbData = readDb();
  const threadId = String(req.body?.threadId || '');
  const customerName = String(req.body?.customerName || 'Khách Chat').trim();
  const customerPhone = String(req.body?.customerPhone || '').trim();
  const address = String(req.body?.address || '').trim();
  const paymentMethod = String(req.body?.paymentMethod || 'COD');
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const totalAmount = Number(req.body?.totalAmount) || 0;
  if (totalAmount <= 0) return res.status(400).json({ ok: false, error: 'Tổng tiền đơn hàng phải lớn hơn 0.' });

  const summary = items.length > 0
    ? items.map((i) => `${i.name} x${i.qty || 1}`).join(', ')
    : String(req.body?.itemsSummary || 'Đơn chốt từ Chat đa kênh');

  const nowIso = new Date().toISOString();
  const transfer = {
    id: `tr_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    ownerId: uid,
    amount: totalAmount,
    customerName,
    customerPhone,
    serviceName: summary,
    paymentMethod,
    source: 'omnichannel-chat',
    status: 'matched',
    createdAt: nowIso,
  };
  dbData.transfers.unshift(transfer);

  if (address || paymentMethod === 'COD') {
    dbData.shipments.unshift({
      id: `ship_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      ownerId: uid,
      carrier: 'GHTK',
      trackingCode: `CHAT${String(Date.now()).slice(-6)}`,
      customerName,
      customerPhone,
      address: address || 'Khách xác nhận qua Chat',
      itemsSummary: summary,
      codAmount: paymentMethod === 'COD' ? totalAmount : 0,
      status: 'pending',
      createdAt: nowIso,
    });
  }

  const thread = (dbData.omnichannelThreads || []).find((t) => t.id === threadId && t.ownerId === uid);
  if (thread) {
    thread.messages.push({
      id: `msg_${Date.now()}`,
      sender: 'ai',
      text: `✅ ĐÃ CHỐT ĐƠN THÀNH CÔNG!\n• Khách: ${customerName} (${customerPhone || 'Chưa có SĐT'})\n• Sản phẩm: ${summary}\n• Tổng tiền: ${totalAmount.toLocaleString('vi-VN')}đ (${paymentMethod})`,
      createdAt: nowIso,
    });
    thread.unread = 0;
    thread.updatedAt = nowIso;
  }

  writeDb(dbData);
  return res.json({ ok: true, transfer, thread });
});

app.post('/api/webhook/omnichannel/:uid', (req, res) => {
  try {
    const uid = String(req.params.uid || '').trim();
    const dbData = readDb();
    const shop = dbData.shops[uid];
    if (!shop) return res.status(404).json({ ok: false, error: 'Shop not found' });

    const provided = extractWebhookSecret(req);
    if (shop.webhookToken && provided !== shop.webhookToken) {
      return res.status(403).json({ ok: false, error: 'Invalid webhook secret' });
    }

    const platform = String(req.body?.platform || 'facebook').toLowerCase();
    const customerName = String(req.body?.customerName || req.body?.senderName || 'Khách hàng').trim();
    const customerPhone = String(req.body?.customerPhone || '').trim();
    const text = String(req.body?.text || req.body?.message || '').trim();
    if (!text) return res.status(400).json({ ok: false, error: 'Empty message' });

    let thread = (dbData.omnichannelThreads || []).find(
      (t) => t.ownerId === uid && t.platform === platform && t.customerName === customerName
    );
    if (!thread) {
      thread = {
        id: `thr_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        ownerId: uid,
        platform,
        channelName: `${shop.shopName || 'Shop'} (${platform.toUpperCase()})`,
        customerName,
        customerPhone,
        unread: 1,
        messages: [],
        updatedAt: new Date().toISOString(),
      };
      dbData.omnichannelThreads.unshift(thread);
    } else {
      thread.unread = (thread.unread || 0) + 1;
      thread.updatedAt = new Date().toISOString();
    }

    thread.messages.push({
      id: `msg_${Date.now()}`,
      sender: 'customer',
      text,
      createdAt: new Date().toISOString(),
    });

    const services = (dbData.services || []).filter((s) => s.ownerId === uid);
    const aiReply = buildSmartSalesReply(text, shop.shopName || 'Cửa hàng', services, customerName);
    thread.messages.push({
      id: `msg_${Date.now() + 1}`,
      sender: 'ai',
      text: aiReply,
      createdAt: new Date().toISOString(),
    });

    writeDb(dbData);
    return res.json({ ok: true, threadId: thread.id, aiReply });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// Serve built Vite SPA
const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

const port = Number(process.env.PORT) || 8080;
const host = process.env.HOST || '0.0.0.0';
initPgPersistence().finally(() => {
  app.listen(port, host, () => {
    console.log(`TeraPOS server listening on http://localhost:${port}`);
    const nets = os.networkInterfaces();
    for (const name of Object.keys(nets)) {
      for (const net of nets[name] || []) {
        if (net.family === 'IPv4' && !net.internal) {
          console.log(`  -> Mo tren dien thoai (cung Wi-Fi): http://${net.address}:${port}/`);
        }
      }
    }
  });
});
