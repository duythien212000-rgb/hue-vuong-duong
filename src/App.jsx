import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BarChart3,
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  Copy,
  Crown,
  Download,
  ExternalLink,
  HelpCircle,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquare,
  MessageSquareText,
  Package,
  Palette,
  QrCode,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Truck,
  User,
  Users,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import logoImg from './assets/logo.jpg';
import {
  OperationType,
  auth,
  db,
  formatPhoneE164,
  getLocalSessionUser,
  getLocalToken,
  handleFirestoreError,
  isFirebaseConfigured,
  localApi,
  reauthenticateWithGoogle,
  reauthenticateWithPhoneSms,
  registerWithEmail,
  sendPhoneSmsOtp,
  signInWithEmail,
  signInWithGooglePopup,
  signOutUser,
  verifyLocalPassword,
} from './firebase';
import {
  DEFAULT_SERVICES,
  DEFAULT_SETTINGS,
  DEFAULT_SUPPLIES,
  EXPENSE_CATEGORIES,
  VIETQR_BANKS,
  applyTheme,
  compressImageFile,
  formatDots,
  formatMoneyInputValue,
  formatVND,
  getSavedThemeId,
  getVietQRUrl,
  hasSecurityPin,
  parseMoney,
  saveSecurityPin,
  verifySecurityPin,
} from './data/store';
import OverviewTab from './components/OverviewTab';
import PosTab from './components/PosTab';
import BankLedgerTab from './components/BankLedgerTab';
import BankSyncTab from './components/BankSyncTab';
import CustomersTab from './components/CustomersTab';
import ShippingTab from './components/ShippingTab';
import ErpProTab from './components/ErpProTab';
import SuperAdminTab from './components/SuperAdminTab';
import SaasUpgradeModal from './components/SaasUpgradeModal';
import SuppliesTab from './components/SuppliesTab';
import SettingsTab from './components/SettingsTab';
import ThemeTab from './components/ThemeTab';
import AiSupportBot from './components/AiSupportBot';
import OmnichannelChatTab from './components/OmnichannelChatTab';
import ReportsTab from './components/ReportsTab';
import BrandIcon from './components/BrandIcon';

const NAV_ITEMS = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard, group: 'VẬN HÀNH CỐT LÕI', color: '#15803D', bg: '#DCFCE7' },
  { id: 'pos', label: 'Bán hàng (POS)', icon: ShoppingCart, group: 'VẬN HÀNH CỐT LÕI', color: '#16A34A', bg: '#DCFCE7' },
  { id: 'bank', label: 'Sổ quỹ & Tiền TK', icon: Wallet, group: 'VẬN HÀNH CỐT LÕI', color: '#0D9488', bg: '#CCFBF1' },
  { id: 'supplies', label: 'Kho & Giá nhập', icon: Package, group: 'VẬN HÀNH CỐT LÕI', color: '#7C3AED', bg: '#EDE9FE' },
  { id: 'shipping', label: 'Vận chuyển & COD', icon: Truck, group: 'VẬN HÀNH CỐT LÕI', color: '#EA580C', bg: '#FFEDD5' },
  { id: 'reports', label: 'Báo cáo', icon: BarChart3, group: 'VẬN HÀNH CỐT LÕI', color: '#0EA5E9', bg: '#E0F2FE' },
  { id: 'customers', label: 'Khách hàng (CRM)', icon: Users, group: 'KÊNH & CHĂM SÓC', color: '#D97706', bg: '#FEF3C7' },
  { id: 'omnichannel', label: 'Chat đa kênh', icon: MessageSquare, group: 'KÊNH & CHĂM SÓC', color: '#2563EB', bg: '#DBEAFE' },
  { id: 'erp', label: 'Quản trị Pro', icon: Briefcase, group: 'KÊNH & CHĂM SÓC', color: '#4F46E5', bg: '#E0E7FF' },
  { id: 'theme', label: 'Giao diện', icon: Palette, group: 'HỆ THỐNG', color: '#DB2777', bg: '#FCE7F3' },
  { id: 'bank-sync', label: 'Đọc tin CK', icon: MessageSquareText, group: 'HỆ THỐNG', color: '#0284C7', bg: '#E0F2FE' },
  { id: 'settings', label: 'Cấu hình', icon: Settings, group: 'HỆ THỐNG', color: '#475569', bg: '#F1F5F9' },
];

function generateWebhookToken() {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return 'hvd_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function getOrCreateDeviceId() {
  try {
    let id = localStorage.getItem('hvd_device_id');
    if (!id) {
      const bytes = new Uint8Array(8);
      crypto.getRandomValues(bytes);
      id = 'dev_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem('hvd_device_id', id);
    }
    return id;
  } catch {
    return 'dev_session';
  }
}

function getDeviceLabel() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const standalone =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator?.standalone === true);
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return standalone ? 'iPhone (App)' : 'iPhone (Safari)';
  }
  if (/Android/i.test(ua)) {
    return standalone ? 'Android (App)' : 'Android (Chrome)';
  }
  return 'Máy tính (Web)';
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [popupFallbackUrl, setPopupFallbackUrl] = useState('');
  const [authError, setAuthError] = useState('');
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register' | 'phone'
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authPasswordConfirm, setAuthPasswordConfirm] = useState('');
  const [phoneTabOrigin, setPhoneTabOrigin] = useState('login'); // 'login' | 'register'
  const [phoneConfirmResult, setPhoneConfirmResult] = useState(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [deviceId] = useState(() => getOrCreateDeviceId());
  const [tabSessionId] = useState(() => 'tab_' + Math.random().toString(36).slice(2, 10));
  const [deviceBlocked, setDeviceBlocked] = useState(null);
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [isStandalone, setIsStandalone] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.navigator?.standalone === true
    );
  });

  useEffect(() => {
    applyTheme(getSavedThemeId());
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    const handleAppInstalled = () => {
      setInstallPromptEvent(null);
      setIsStandalone(true);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPromptEvent) return;
    installPromptEvent.prompt();
    const { outcome } = await installPromptEvent.userChoice;
    if (outcome === 'accepted') {
      setInstallPromptEvent(null);
    }
  };

  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS, webhookToken: '' });
  const [services, setServices] = useState(
    DEFAULT_SERVICES.map((s, idx) => ({ ...s, id: `preview-s-${idx}` }))
  );
  const [transfers, setTransfers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [supplies, setSupplies] = useState(
    DEFAULT_SUPPLIES.map((s, idx) => ({ ...s, id: `preview-p-${idx}` }))
  );
  const [customers, setCustomers] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [staff, setStaff] = useState([]);
  const [debts, setDebts] = useState([]);
  const [promos, setPromos] = useState([]);
  const [branches, setBranches] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [activeStaff, setActiveStaffState] = useState(() => {
    try {
      const saved = localStorage.getItem('hvd_active_staff');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const setActiveStaff = (st) => {
    setActiveStaffState(st);
    try {
      if (st) localStorage.setItem('hvd_active_staff', JSON.stringify(st));
      else localStorage.removeItem('hvd_active_staff');
    } catch {
      // ignore
    }
  };
  const [ownerUnlockModal, setOwnerUnlockModal] = useState(false);
  const [ownerUnlockPass, setOwnerUnlockPass] = useState('');
  const [ownerUnlockErr, setOwnerUnlockErr] = useState('');
  const [ownerUnlockLoading, setOwnerUnlockLoading] = useState(false);
  const [mirrorRestoreAvailable, setMirrorRestoreAvailable] = useState(false);
  const [subscription, setSubscription] = useState(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const activeRoleMeta = Array.isArray(settings?.customRoles)
    ? settings.customRoles.find((r) => r.id === activeStaff?.role)
    : null;
  const hideCost = Boolean(
    activeStaff && (activeRoleMeta ? activeRoleMeta.hideCost : (activeStaff.role === 'pharmacist' || activeStaff.role === 'cashier'))
  );
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [offlineCount, setOfflineCount] = useState(0);
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);
  const [quickSearchQuery, setQuickSearchQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((v) => !v);
      }
      if (e.key === 'Escape') {
        setQuickSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const [activeTab, setActiveTab] = useState('overview');
  const [toast, setToast] = useState(null);

  const handleVerifyOwnerUnlock = async (e) => {
    e.preventDefault();
    setOwnerUnlockErr('');
    if (!ownerUnlockPass.trim()) {
      setOwnerUnlockErr('Vui lòng nhập mật khẩu Chủ cửa hàng hoặc Mã PIN bảo mật.');
      return;
    }
    setOwnerUnlockLoading(true);
    try {
      let ok = false;
      if (settings.securityPinHash) {
        ok = await verifySecurityPin(user?.uid, ownerUnlockPass.trim(), settings.securityPinHash);
      }
      if (!ok && user?.uid && user.uid !== 'demo-local' && !isFirebaseConfigured) {
        try {
          await localApi('/api/local/verify-password', 'POST', { password: ownerUnlockPass });
          ok = true;
        } catch {
          ok = false;
        }
      }
      if (!ok && user?.uid === 'demo-local' && ownerUnlockPass.trim() === '123456') {
        ok = true;
      }
      if (!ok) {
        setOwnerUnlockErr(
          user?.uid === 'demo-local'
            ? 'Sai mật khẩu (ở Bản xem trước nhập 123456).'
            : 'Mật khẩu tài khoản Chủ hoặc Mã PIN bảo mật chưa đúng.'
        );
        return;
      }
      const prevName = activeStaff?.name || 'Nhân viên';
      setActiveStaff(null);
      setOwnerUnlockModal(false);
      setOwnerUnlockPass('');
      showToast('Đã xác thực — Quay về quyền Chủ cửa hàng!');
      await handleAddAuditLog(`Xác thực mật khẩu về quyền Chủ (từ ca ${prevName})`);
    } finally {
      setOwnerUnlockLoading(false);
    }
  };

  const baseNav = hideCost ? NAV_ITEMS.filter((item) => item.id !== 'settings') : NAV_ITEMS;
  const visibleNavItems = isSuperAdmin && !activeStaff
    ? [
        ...baseNav.slice(0, -1),
        { id: 'superadmin', label: 'Siêu quản trị', icon: Crown, group: 'HỆ THỐNG' },
        baseNav[baseNav.length - 1],
      ]
    : baseNav;

  // Modals
  const [transferModal, setTransferModal] = useState(null); // null | 'new' | transferObj
  const [expenseModal, setExpenseModal] = useState(null); // null | 'new' | expenseObj
  const [showShopQR, setShowShopQR] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [switchAuthModal, setSwitchAuthModal] = useState(null); // { step: 1 | 2, hasPin, emailSent, sendingEmail, verifying }
  const [pinInput, setPinInput] = useState('');
  const [pinConfirmInput, setPinConfirmInput] = useState('');
  const [reauthPassword, setReauthPassword] = useState('');
  const [switchSmsCode, setSwitchSmsCode] = useState('');
  const [switchSmsConfirm, setSwitchSmsConfirm] = useState(null);
  const [newBankForm, setNewBankForm] = useState({
    bankId: DEFAULT_SETTINGS.bankId,
    accountNumber: DEFAULT_SETTINGS.accountNumber,
    accountName: DEFAULT_SETTINGS.accountName,
    customQrImage: '',
  });
  const [localIncomingSwitchReq, setLocalIncomingSwitchReq] = useState(null);
  const [switchAuthError, setSwitchAuthError] = useState('');

  const [transferForm, setTransferForm] = useState({
    amount: '',
    customerName: '',
    senderBank: '',
    serviceName: 'Đơn hàng tại quầy',
    transferContent: '',
    bankRef: '',
  });

  const [expenseForm, setExpenseForm] = useState({
    title: '',
    amount: '',
    category: EXPENSE_CATEGORIES[0],
    imageUrl: '',
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleCopy = (text, message = 'Đã sao chép') => {
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast(message);
  };

  const loadLocalShopState = async (u) => {
    if (!u || u.uid === 'demo-local') return;
    try {
      let state = await localApi('/api/local/state', 'GET');
      if (!state.settings) {
        await localApi('/api/local/seed-defaults', 'POST', {
          settings: {
            ...DEFAULT_SETTINGS,
            shopName: u.displayName || DEFAULT_SETTINGS.shopName,
            bankId: '',
            accountNumber: '',
            accountName: '',
            ownerEmail: u.email || '',
            ownerPhone: u.phoneNumber || '',
            webhookToken: generateWebhookToken(),
            primaryDeviceId: deviceId,
            authorizedDevices: [{ id: deviceId, name: getDeviceLabel(), lastActiveAt: new Date().toISOString() }],
          },
          services: [],
          supplies: [],
        });
        state = await localApi('/api/local/state', 'GET');
      }
      if (state.settings) setSettings({ ...DEFAULT_SETTINGS, ...state.settings });
      if (state.subscription) setSubscription(state.subscription);
      setIsSuperAdmin(Boolean(state.isSuperAdmin));
      if (Array.isArray(state.services)) setServices(state.services);
      if (Array.isArray(state.supplies)) setSupplies(state.supplies);
      if (Array.isArray(state.transfers)) setTransfers(state.transfers);
      if (Array.isArray(state.expenses)) setExpenses(state.expenses);
      if (Array.isArray(state.customers)) setCustomers(state.customers);
      if (Array.isArray(state.shipments)) setShipments(state.shipments);
      if (Array.isArray(state.staff)) setStaff(state.staff);
      if (Array.isArray(state.debts)) setDebts(state.debts);
      if (Array.isArray(state.promos)) setPromos(state.promos);
      if (Array.isArray(state.branches)) setBranches(state.branches);
      if (Array.isArray(state.auditLogs)) setAuditLogs(state.auditLogs);
      if (Array.isArray(state.attendance)) setAttendance(state.attendance);

      const hasServerOrders = (state.transfers?.length || 0) > 0 || (state.customers?.length || 0) > 0;
      const mirrorKey = `hvd_backup_snapshot_${u.uid}`;
      if (!hasServerOrders) {
        try {
          const rawSnap = localStorage.getItem(mirrorKey);
          if (rawSnap) {
            const parsed = JSON.parse(rawSnap);
            if ((parsed?.transfers?.length || 0) > 0 || (parsed?.customers?.length || 0) > 0) {
              setMirrorRestoreAvailable(true);
            }
          }
        } catch {
          // ignore
        }
      } else {
        setMirrorRestoreAvailable(false);
      }
    } catch (err) {
      console.error('Load local shop state error:', err);
    }
  };

  // Online / Offline listener + auto-sync offline queue
  useEffect(() => {
    const syncOfflineQueue = async () => {
      const uid = user?.uid;
      if (!uid || uid === 'demo-local' || !navigator.onLine || isFirebaseConfigured) return;
      const key = `hvd_offline_queue_${uid}`;
      try {
        const queue = JSON.parse(localStorage.getItem(key) || '[]');
        if (!Array.isArray(queue) || queue.length === 0) {
          setOfflineCount(0);
          return;
        }
        const remaining = [];
        let synced = 0;
        for (const order of queue) {
          try {
            const res = await localApi('/api/local/transfers', 'POST', order);
            setTransfers((prev) => [res.item, ...prev.filter((t) => t.id !== order.localTempId)]);
            synced++;
          } catch {
            remaining.push(order);
          }
        }
        localStorage.setItem(key, JSON.stringify(remaining));
        setOfflineCount(remaining.length);
        if (synced > 0) showToast(`Đã đồng bộ ${synced} đơn bán hàng offline lên máy chủ!`);
      } catch {
        // ignore storage parse error
      }
    };

    const handleOnline = () => {
      setIsOnline(true);
      syncOfflineQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    syncOfflineQueue();
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [user]);

  useEffect(() => {
    if (!user?.uid || user.uid === 'demo-local' || isFirebaseConfigured) return;
    if (transfers.length === 0 && customers.length === 0 && shipments.length === 0 && staff.length === 0) return;
    try {
      localStorage.setItem(
        `hvd_backup_snapshot_${user.uid}`,
        JSON.stringify({
          version: 1,
          exportedAt: new Date().toISOString(),
          settings,
          services,
          supplies,
          transfers,
          expenses,
          customers,
          shipments,
          staff,
          debts,
          promos,
          branches,
          auditLogs,
          attendance,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [user?.uid, settings, services, supplies, transfers, expenses, customers, shipments, staff, debts, promos, branches, auditLogs, attendance]);

  const handleDownloadBackup = async () => {
    const u = await ensureSignedIn();
    if (!u) return;
    let snapshot = {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      services,
      supplies,
      transfers,
      expenses,
      customers,
      shipments,
      staff,
      debts,
      promos,
      branches,
      auditLogs,
      attendance,
    };
    if (u.uid !== 'demo-local' && !isFirebaseConfigured) {
      try {
        const res = await localApi('/api/local/backup', 'GET');
        if (res?.snapshot) snapshot = res.snapshot;
      } catch {
        // fallback to in-memory state
      }
    }
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hue-vuong-duong-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã tải xuống tệp sao lưu toàn bộ dữ liệu!');
  };

  const handleRestoreSnapshotObject = async (snap) => {
    const u = await ensureSignedIn();
    if (!u || !snap) return;
    if (u.uid !== 'demo-local' && !isFirebaseConfigured) {
      await localApi('/api/local/restore', 'POST', { snapshot: snap });
      await loadLocalShopState(u);
    } else {
      if (snap.settings) setSettings({ ...DEFAULT_SETTINGS, ...snap.settings });
      if (Array.isArray(snap.services)) setServices(snap.services);
      if (Array.isArray(snap.supplies)) setSupplies(snap.supplies);
      if (Array.isArray(snap.transfers)) setTransfers(snap.transfers);
      if (Array.isArray(snap.expenses)) setExpenses(snap.expenses);
      if (Array.isArray(snap.customers)) setCustomers(snap.customers);
      if (Array.isArray(snap.shipments)) setShipments(snap.shipments);
      if (Array.isArray(snap.staff)) setStaff(snap.staff);
      if (Array.isArray(snap.debts)) setDebts(snap.debts);
      if (Array.isArray(snap.promos)) setPromos(snap.promos);
      if (Array.isArray(snap.branches)) setBranches(snap.branches);
      if (Array.isArray(snap.auditLogs)) setAuditLogs(snap.auditLogs);
      if (Array.isArray(snap.attendance)) setAttendance(snap.attendance);
    }
    setMirrorRestoreAvailable(false);
    showToast('Đã khôi phục toàn bộ dữ liệu thành công!');
  };

  const handleRestoreBackupFile = (file) => {
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const snap = JSON.parse(String(ev.target?.result || '{}'));
        await handleRestoreSnapshotObject(snap);
      } catch {
        alert('Tệp sao lưu .json không hợp lệ hoặc bị lỗi.');
      }
    };
    reader.readAsText(file);
  };

  // Auth + Scoped Firestore Listeners
  useEffect(() => {
    if (isFirebaseConfigured || !user || user.uid === 'demo-local') return;
    const timer = setInterval(async () => {
      try {
        const state = await localApi('/api/local/state', 'GET');
        if (Array.isArray(state.transfers)) {
          setTransfers((prev) => {
            if (prev.length === state.transfers.length && prev[0]?.id === state.transfers[0]?.id) {
              return prev;
            }
            if (state.transfers.length > prev.length && state.transfers[0]?.source === 'webhook') {
              const latest = state.transfers[0];
              showToast(`Tiền vào tự động: +${formatVND(latest.amount)} (${latest.customerName || 'Khách CK'})`);
            }
            return state.transfers;
          });
        }
        if (Array.isArray(state.expenses)) setExpenses(state.expenses);
        if (Array.isArray(state.customers)) setCustomers(state.customers);
        if (Array.isArray(state.shipments)) setShipments(state.shipments);
      } catch {
        // ignore transient polling errors
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [user]);

  useEffect(() => {
    let unsubShop = null;
    let unsubServices = null;
    let unsubTransfers = null;
    let unsubExpenses = null;
    let unsubSupplies = null;

    const cleanupSubs = () => {
      unsubShop?.();
      unsubServices?.();
      unsubTransfers?.();
      unsubExpenses?.();
      unsubSupplies?.();
      unsubShop = unsubServices = unsubTransfers = unsubExpenses = unsubSupplies = null;
    };

    if (!isFirebaseConfigured) {
      getLocalSessionUser()
        .then((u) => {
          if (u) {
            setUser(u);
            return loadLocalShopState(u);
          }
          return null;
        })
        .finally(() => setAuthReady(true));
      return;
    }

    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      cleanupSubs();
      setUser(u);
      setAuthReady(true);

      if (!u) {
        setDeviceBlocked(null);
        setSettings({ ...DEFAULT_SETTINGS, webhookToken: '' });
        setServices(DEFAULT_SERVICES.map((s, idx) => ({ ...s, id: `preview-s-${idx}` })));
        setTransfers([]);
        setExpenses([]);
        setSupplies(DEFAULT_SUPPLIES.map((s, idx) => ({ ...s, id: `preview-p-${idx}` })));
        return;
      }

      // Initialize shop & default menu on first sign-in
      try {
        const shopRef = doc(db, 'shops', u.uid);
        const shopSnap = await getDoc(shopRef);
        if (!shopSnap.exists()) {
          await setDoc(shopRef, {
            ownerId: u.uid,
            ownerEmail: u.email || '',
            ownerPhone: u.phoneNumber || '',
            ...DEFAULT_SETTINGS,
            webhookToken: generateWebhookToken(),
            primaryDeviceId: deviceId,
            authorizedDevices: [
              { id: deviceId, name: getDeviceLabel(), lastActiveAt: new Date().toISOString() },
            ],
            updatedAt: new Date().toISOString(),
          });
        } else if (u.email && shopSnap.data()?.ownerEmail !== u.email) {
          await updateDoc(shopRef, { ownerEmail: u.email }).catch(() => {});
        }
        const srvSnap = await getDocs(
          query(collection(db, 'services'), where('ownerId', '==', u.uid))
        );
        if (srvSnap.empty) {
          for (const srv of DEFAULT_SERVICES) {
            await addDoc(collection(db, 'services'), {
              ownerId: u.uid,
              ...srv,
              createdAt: new Date().toISOString(),
            });
          }
        }
        const supSnap = await getDocs(
          query(collection(db, 'supplies'), where('ownerId', '==', u.uid))
        );
        if (supSnap.empty) {
          for (const sup of DEFAULT_SUPPLIES) {
            await addDoc(collection(db, 'supplies'), {
              ownerId: u.uid,
              ...sup,
              createdAt: new Date().toISOString(),
            });
          }
        }
      } catch (err) {
        console.error('Init user workspace error:', err);
      }

      unsubShop = onSnapshot(
        doc(db, 'shops', u.uid),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            if (data.slogan === 'Thư giãn từ tâm • Nâng niu mái tóc') {
              updateDoc(doc(db, 'shops', u.uid), { slogan: 'Thư giãn từ tâm' }).catch(() => {});
              data.slogan = 'Thư giãn từ tâm';
            }
            const list = Array.isArray(data.authorizedDevices) ? data.authorizedDevices : [];
            const exists = list.some((d) => d.id === deviceId);
            let nextList = list;
            let blocked = false;
            if (!exists) {
              if (list.length < 2) {
                nextList = [
                  ...list,
                  { id: deviceId, name: getDeviceLabel(), lastActiveAt: new Date().toISOString() },
                ];
              } else {
                blocked = true;
              }
            }
            let primaryId = data.primaryDeviceId;
            if (!primaryId || !nextList.some((d) => d.id === primaryId)) {
              const iphoneDev = nextList.find((d) => /iPhone/i.test(d.name || ''));
              primaryId = iphoneDev?.id || nextList[0]?.id || '';
            }
            if (!blocked && (!exists || primaryId !== data.primaryDeviceId)) {
              updateDoc(doc(db, 'shops', u.uid), {
                authorizedDevices: nextList,
                primaryDeviceId: primaryId,
              }).catch(() => {});
              data.authorizedDevices = nextList;
              data.primaryDeviceId = primaryId;
            }
            if (blocked) {
              setDeviceBlocked({ devices: list, primaryDeviceId: primaryId });
            } else {
              setDeviceBlocked(null);
            }
            setSettings({ ...DEFAULT_SETTINGS, ...data });
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, `shops/${u.uid}`)
      );

      unsubServices = onSnapshot(
        query(collection(db, 'services'), where('ownerId', '==', u.uid)),
        (snap) => {
          setServices(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'services')
      );

      unsubTransfers = onSnapshot(
        query(collection(db, 'transfers'), where('ownerId', '==', u.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
          setTransfers(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'transfers')
      );

      unsubExpenses = onSnapshot(
        query(collection(db, 'expenses'), where('ownerId', '==', u.uid)),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
          setExpenses(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'expenses')
      );

      unsubSupplies = onSnapshot(
        query(collection(db, 'supplies'), where('ownerId', '==', u.uid)),
        (snap) => {
          setSupplies(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'supplies')
      );
    });

    return () => {
      cleanupSubs();
      unsubAuth();
    };
  }, []);

  const ensureSignedIn = async () => {
    if (!isFirebaseConfigured) {
      return user || { uid: 'demo-local', displayName: 'Quản lý bán hàng thông minh (Xem thử)' };
    }
    if (auth.currentUser) return auth.currentUser;
    try {
      setPopupFallbackUrl('');
      setAuthError('');
      return await signInWithGooglePopup();
    } catch (err) {
      const code = err?.code || '';
      if (
        window.self !== window.top ||
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setPopupFallbackUrl(window.location.href);
      }
      if (code === 'auth/popup-blocked') {
        setAuthError('Trình duyệt đang chặn cửa sổ đăng nhập Google. Vui lòng mở bằng Safari / Chrome hoặc cho phép cửa sổ bật lên.');
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Bạn đã đóng cửa sổ đăng nhập Google. Vui lòng thử lại.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError('Tên miền hiện tại chưa được cấp phép đăng nhập Google. Vui lòng mở đúng link chính thức của ứng dụng.');
      } else {
        setAuthError(
          'Không thể mở đăng nhập Google trong trình duyệt này (lỗi bảo mật WebView). Vui lòng mở bằng Safari hoặc Chrome.'
        );
      }
      showToast('Vui lòng đăng nhập Google để lưu dữ liệu');
      return null;
    }
  };

  const applyOrderSideEffects = async (u, order) => {
    // 1. Auto-deduct stock for prescription/product ingredients
    if (Array.isArray(order.deductItems) && order.deductItems.length > 0) {
      for (const d of order.deductItems) {
        const sup = supplies.find(
          (s) => s.name.trim().toLowerCase() === String(d.name || '').trim().toLowerCase()
        );
        if (sup) {
          const nextStock = Math.max(0, Math.round((Number(sup.stock) || 0) - (Number(d.grams) || 0)));
          await handleUpdateSupplyStock(sup.id, nextStock).catch(() => {});
        }
      }
    }
    // 2. Auto-upsert Customer CRM if phone provided
    const cleanPhone = String(order.customerPhone || '').replace(/\D/g, '');
    if (cleanPhone.length >= 8 && u && u.uid !== 'demo-local' && !isFirebaseConfigured) {
      const existing = customers.find((c) => (c.phone || '').replace(/\D/g, '') === cleanPhone);
      const addedSpent = Number(order.amount) || 0;
      if (existing) {
        const nextSpent = (Number(existing.totalSpent) || 0) + addedSpent;
        await handleSaveCustomer(existing.id, {
          name: order.customerName || existing.name,
          totalSpent: nextSpent,
          ordersCount: (Number(existing.ordersCount) || 0) + 1,
          points: Math.floor(nextSpent / 10000),
          updatedAt: new Date().toISOString(),
        }).catch(() => {});
      } else {
        await handleSaveCustomer(null, {
          name: order.customerName || 'Khách hàng',
          phone: order.customerPhone.trim(),
          totalSpent: addedSpent,
          ordersCount: 1,
          returnedCount: 0,
          points: Math.floor(addedSpent / 10000),
          updatedAt: new Date().toISOString(),
        }).catch(() => {});
      }
    }
    // 3. Auto-record Customer Debt if partial payment
    if (Number(order.debtRemainder) > 0 && u && u.uid !== 'demo-local' && !isFirebaseConfigured) {
      await saveLocalCol('debts', setDebts, null, {
        kind: 'receivable',
        partyName: order.customerName || 'Khách mua hàng',
        phone: order.customerPhone || '',
        totalAmount: Number(order.fullOrderTotal) || Number(order.amount) + Number(order.debtRemainder),
        paidAmount: Number(order.amount) || 0,
        note: `Thanh toán một phần POS: ${order.serviceName || ''}`,
      }).catch(() => {});
    }
    // 4. Auto-create Shipment if delivery/COD selected on POS
    if (order.createShipment && u && u.uid !== 'demo-local' && !isFirebaseConfigured) {
      await handleSaveShipment(null, {
        carrier: order.shippingCarrier || 'GHTK',
        trackingCode: order.bankRef || `POS${String(Date.now()).slice(-6)}`,
        customerName: order.customerName || 'Khách nhận hàng',
        customerPhone: order.customerPhone || '',
        address: order.deliveryAddress || 'Giao tận nơi',
        itemsSummary: order.serviceName || 'Đơn POS',
        codAmount: order.paymentMethod === 'Thu hộ (COD)' ? (Number(order.fullOrderTotal) || 0) : (Number(order.debtRemainder) || 0),
        status: 'pending',
        createdAt: new Date().toISOString(),
      }).catch(() => {});
    }
  };

  // Actions
  const handleCompleteTransfer = async (order) => {
    const u = await ensureSignedIn();
    if (!u) return false;
    const { deductItems, ...rawCleanOrder } = order;
    const cleanOrder = {
      ...rawCleanOrder,
      staffId: rawCleanOrder.staffId || activeStaff?.id || 'owner',
      staffName: rawCleanOrder.staffName || activeStaff?.name || (u.displayName || 'Chủ cửa hàng'),
    };
    const item = {
      id: `demo-tr-${Date.now()}`,
      ownerId: u.uid,
      ...cleanOrder,
      createdAt: new Date().toISOString(),
    };
    if (!isFirebaseConfigured) {
      if (u.uid !== 'demo-local') {
        const saveOffline = () => {
          const key = `hvd_offline_queue_${u.uid}`;
          const prevQ = JSON.parse(localStorage.getItem(key) || '[]');
          const queued = { ...cleanOrder, localTempId: item.id, createdAt: item.createdAt };
          localStorage.setItem(key, JSON.stringify([...prevQ, queued]));
          setOfflineCount(prevQ.length + 1);
          setTransfers((prev) => [item, ...prev]);
          showToast('Mất mạng: Đã lưu đơn vào máy, sẽ tự đồng bộ khi có Internet!');
        };
        if (!navigator.onLine) {
          saveOffline();
          return true;
        }
        try {
          const res = await localApi('/api/local/transfers', 'POST', {
            ...cleanOrder,
            createdAt: item.createdAt,
          });
          setTransfers((prev) => [res.item, ...prev]);
          await applyOrderSideEffects(u, order);
          showToast('Đã lưu đơn, trừ tồn kho & cập nhật CRM!');
          return true;
        } catch {
          saveOffline();
          return true;
        }
      }
      setTransfers((prev) => [item, ...prev]);
      showToast('Đã cộng tiền chuyển khoản (Chế độ xem thử)!');
      return true;
    }
    try {
      await addDoc(collection(db, 'transfers'), {
        ownerId: u.uid,
        ...cleanOrder,
        createdAt: new Date().toISOString(),
      });
      await applyOrderSideEffects(u, order);
      showToast('Đã cộng tiền chuyển khoản vào tài khoản!');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'transfers');
      return false;
    }
  };

  const handleSaveCustomer = async (id, data) => {
    const u = await ensureSignedIn();
    if (!u) return;
    if (!isFirebaseConfigured) {
      if (u.uid === 'demo-local') {
        if (!id) setCustomers((prev) => [{ id: `demo-cust-${Date.now()}`, ...data }, ...prev]);
        else setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
      } else if (!id) {
        const res = await localApi('/api/local/customers', 'POST', data);
        setCustomers((prev) => [res.item, ...prev]);
      } else {
        const res = await localApi(`/api/local/customers/${id}`, 'PUT', data);
        setCustomers((prev) => prev.map((c) => (c.id === id ? res.item : c)));
      }
      showToast(id ? 'Đã cập nhật khách hàng!' : 'Đã thêm khách hàng mới!');
    }
  };

  const handleDeleteCustomer = async (id) => {
    const u = await ensureSignedIn();
    if (!u) return;
    if (!isFirebaseConfigured) {
      if (u.uid !== 'demo-local') await localApi(`/api/local/customers/${id}`, 'DELETE');
      setCustomers((prev) => prev.filter((c) => c.id !== id));
      showToast('Đã xóa hồ sơ khách hàng');
    }
  };

  const handleSaveShipment = async (id, data) => {
    const u = await ensureSignedIn();
    if (!u) return;
    if (!isFirebaseConfigured) {
      if (u.uid === 'demo-local') {
        if (!id) setShipments((prev) => [{ id: `demo-ship-${Date.now()}`, ...data }, ...prev]);
        else setShipments((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
      } else if (!id) {
        const res = await localApi('/api/local/shipments', 'POST', data);
        setShipments((prev) => [res.item, ...prev]);
      } else {
        const prevShip = shipments.find((s) => s.id === id);
        const res = await localApi(`/api/local/shipments/${id}`, 'PUT', data);
        setShipments((prev) => prev.map((s) => (s.id === id ? res.item : s)));
        if (data.status === 'returned' && prevShip?.status !== 'returned' && prevShip?.customerPhone) {
          const clean = prevShip.customerPhone.replace(/\D/g, '');
          const cust = customers.find((c) => (c.phone || '').replace(/\D/g, '') === clean);
          if (cust) {
            await handleSaveCustomer(cust.id, { returnedCount: (Number(cust.returnedCount) || 0) + 1 }).catch(() => {});
          }
        }
      }
      showToast(id ? 'Đã cập nhật vận đơn!' : 'Đã tạo vận đơn mới!');
    }
  };

  const handleDeleteShipment = async (id) => {
    const u = await ensureSignedIn();
    if (!u) return;
    if (!isFirebaseConfigured) {
      if (u.uid !== 'demo-local') await localApi(`/api/local/shipments/${id}`, 'DELETE');
      setShipments((prev) => prev.filter((s) => s.id !== id));
      showToast('Đã xóa vận đơn');
    }
  };

  const saveLocalCol = async (col, setter, id, data, label) => {
    const u = await ensureSignedIn();
    if (!u || isFirebaseConfigured) return;
    if (u.uid === 'demo-local') {
      if (!id) setter((prev) => [{ id: `demo-${col}-${Date.now()}`, ...data, createdAt: new Date().toISOString() }, ...prev]);
      else setter((prev) => prev.map((x) => (x.id === id ? { ...x, ...data } : x)));
    } else if (!id) {
      const res = await localApi(`/api/local/${col}`, 'POST', data);
      setter((prev) => [res.item, ...prev]);
    } else {
      const res = await localApi(`/api/local/${col}/${id}`, 'PUT', data);
      setter((prev) => prev.map((x) => (x.id === id ? res.item : x)));
    }
    if (label) showToast(label);
  };

  const deleteLocalCol = async (col, setter, id, label) => {
    const u = await ensureSignedIn();
    if (!u || isFirebaseConfigured) return;
    if (u.uid !== 'demo-local') await localApi(`/api/local/${col}/${id}`, 'DELETE');
    setter((prev) => prev.filter((x) => x.id !== id));
    if (label) showToast(label);
  };

  const handleAddAuditLog = async (action) => {
    const actor = activeStaff ? activeStaff.name : (user?.displayName || 'Chủ cửa hàng');
    await saveLocalCol('auditLogs', setAuditLogs, null, { action, actor, createdAt: new Date().toISOString() });
  };

  const openNewTransfer = () => {
    setTransferForm({
      amount: '',
      customerName: '',
      senderBank: '',
      serviceName: 'Đơn hàng tại quầy',
      transferContent: '',
      bankRef: '',
    });
    setTransferModal('new');
  };

  const openEditTransfer = (item) => {
    setTransferForm({
      amount: formatDots(item.amount),
      customerName: item.customerName || '',
      senderBank: item.senderBank || '',
      serviceName: item.serviceName || '',
      transferContent: item.transferContent || '',
      bankRef: item.bankRef || '',
    });
    setTransferModal(item);
  };

  const handleSubmitTransfer = async (e) => {
    e.preventDefault();
    const u = await ensureSignedIn();
    if (!u) return;
    const amount = parseMoney(transferForm.amount);
    if (!amount || amount <= 0) return;
    const payload = {
      ownerId: u.uid,
      amount,
      customerName: transferForm.customerName.trim() || 'Khách chuyển khoản',
      senderBank: transferForm.senderBank.trim(),
      serviceName: transferForm.serviceName.trim() || 'Đơn hàng tại quầy',
      transferContent: transferForm.transferContent.trim() || 'KHACH CHUYEN KHOAN HUE VUONG DUONG',
      bankRef: transferForm.bankRef.trim() || `FT${Math.floor(1000000000 + Math.random() * 9000000000)}`,
      staffId: activeStaff?.id || 'owner',
      staffName: activeStaff?.name || (u.displayName || 'Chủ cửa hàng'),
    };
    try {
      if (!isFirebaseConfigured) {
        if (u.uid === 'demo-local') {
          if (transferModal === 'new') {
            setTransfers((prev) => [{ id: `demo-tr-${Date.now()}`, ...payload, source: 'manual', createdAt: new Date().toISOString() }, ...prev]);
          } else {
            setTransfers((prev) => prev.map((t) => (t.id === transferModal.id ? { ...t, ...payload } : t)));
          }
        } else if (transferModal === 'new') {
          const res = await localApi('/api/local/transfers', 'POST', { ...payload, source: 'manual', createdAt: new Date().toISOString() });
          setTransfers((prev) => [res.item, ...prev]);
        } else {
          const res = await localApi(`/api/local/transfers/${transferModal.id}`, 'PUT', payload);
          setTransfers((prev) => prev.map((t) => (t.id === transferModal.id ? res.item : t)));
        }
        showToast(transferModal === 'new' ? 'Đã cộng tiền chuyển khoản vào app!' : 'Đã cập nhật giao dịch!');
        setTransferModal(null);
        return;
      }
      if (transferModal === 'new') {
        await addDoc(collection(db, 'transfers'), {
          ...payload,
          source: 'manual',
          createdAt: new Date().toISOString(),
        });
        showToast('Đã cộng tiền chuyển khoản vào app!');
      } else {
        await updateDoc(doc(db, 'transfers', transferModal.id), payload);
        showToast('Đã cập nhật giao dịch!');
      }
      setTransferModal(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'transfers');
    }
  };

  const handleAddParsedTransfers = async (items) => {
    const u = user || { uid: 'demo-local' };
    const created = [];
    for (const item of items) {
      const payload = {
        ownerId: u.uid,
        amount: Math.round(Number(item.amount) || 0),
        customerName: (item.customerName || 'Khách chuyển khoản').trim(),
        senderBank: (item.senderBank || '').trim(),
        serviceName: (item.serviceName || 'Đơn hàng tại quầy').trim(),
        transferContent: (item.transferContent || 'Chuyển khoản ngân hàng').trim(),
        bankRef: (item.bankRef || `SMS${Date.now()}`).trim(),
        source: 'webhook',
        createdAt: new Date().toISOString(),
      };
      if (!isFirebaseConfigured) {
        if (u.uid === 'demo-local') {
          created.push({ id: `demo-sms-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ...payload });
        } else {
          const res = await localApi('/api/local/transfers', 'POST', payload);
          created.push(res.item);
        }
      } else {
        await addDoc(collection(db, 'transfers'), payload);
      }
    }
    if (!isFirebaseConfigured && created.length) {
      setTransfers((prev) => [...created.reverse(), ...prev]);
    }
    showToast(`Đã cộng ${items.length} giao dịch từ tin nhắn vào Tiền vào TK!`);
  };

  const handleRefundTransfer = async (item) => {
    const u = await ensureSignedIn();
    if (!u || !item) return;
    const refundAmount = -Math.abs(Number(item.amount) || 0);
    if (refundAmount === 0) return;
    const payload = {
      amount: refundAmount,
      customerName: item.customerName || 'Khách trả hàng',
      customerPhone: item.customerPhone || '',
      senderBank: item.senderBank || '',
      serviceName: `Hoàn trả: ${item.serviceName || 'Đơn hàng'}`,
      transferContent: `REFUND ${item.id || ''}`.trim(),
      source: 'refund',
      createdAt: new Date().toISOString(),
    };
    try {
      if (!isFirebaseConfigured) {
        if (u.uid !== 'demo-local') {
          const r = await localApi('/api/local/transfers', 'POST', payload);
          const saved = r.item || { id: r.id || `ref_${Date.now()}`, ...payload };
          setTransfers((prev) => [saved, ...prev]);
        } else {
          setTransfers((prev) => [{ id: `ref_${Date.now()}`, ...payload }, ...prev]);
        }
        showToast(`Đã ghi nhận Trả hàng / Hoàn tiền ${formatVND(Math.abs(refundAmount))}`);
        return;
      }
      await addDoc(collection(db, 'transfers'), { ...payload, ownerId: u.uid });
      showToast(`Đã ghi nhận Trả hàng / Hoàn tiền ${formatVND(Math.abs(refundAmount))}`);
    } catch (err) {
      showToast(err?.message || 'Không ghi nhận được hoàn tiền');
    }
  };

  const handleCreateCashVoucher = async ({ type, fundType, targetParty, reason, amount, note }) => {
    const u = await ensureSignedIn();
    if (!u) return;
    const amt = Math.round(Number(amount) || 0);
    if (amt <= 0) return;
    const nowIso = new Date().toISOString();

    const postTransfer = async (payload) => {
      if (!isFirebaseConfigured) {
        if (u.uid === 'demo-local') {
          setTransfers((prev) => [{ id: `demo-tr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, ...payload }, ...prev]);
        } else {
          const res = await localApi('/api/local/transfers', 'POST', payload);
          setTransfers((prev) => [res.item || { id: res.id, ...payload }, ...prev]);
        }
      } else {
        await addDoc(collection(db, 'transfers'), { ...payload, ownerId: u.uid });
      }
    };

    const postExpense = async (payload) => {
      if (!isFirebaseConfigured) {
        if (u.uid === 'demo-local') {
          setExpenses((prev) => [{ id: `demo-ex-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, ...payload }, ...prev]);
        } else {
          const res = await localApi('/api/local/expenses', 'POST', payload);
          setExpenses((prev) => [res.item || { id: res.id, ...payload }, ...prev]);
        }
      } else {
        await addDoc(collection(db, 'expenses'), { ...payload, ownerId: u.uid });
      }
    };

    try {
      if (type === 'in') {
        const isCash = String(fundType || '').toLowerCase().includes('tiền mặt');
        await postTransfer({
          ownerId: u.uid,
          amount: amt,
          customerName: targetParty || 'Phiếu thu Sổ quỹ',
          senderBank: isCash ? 'Quỹ Tiền mặt' : 'Tài khoản Ngân hàng',
          paymentMethod: isCash ? 'Tiền mặt' : 'Chuyển khoản',
          serviceName: `Phiếu thu: ${reason || 'Thu tiền'}`,
          transferContent: note || reason || 'Phiếu thu Sổ quỹ',
          bankRef: `PT${Date.now().toString().slice(-8)}`,
          source: 'cashbook_in',
          createdAt: nowIso,
        });
        showToast(`Đã lập Phiếu thu ${formatVND(amt)} vào ${isCash ? 'Quỹ Tiền mặt' : 'Quỹ Ngân hàng'}`);
      } else if (type === 'out') {
        const isCash = String(fundType || '').toLowerCase().includes('tiền mặt');
        await postExpense({
          ownerId: u.uid,
          title: `Phiếu chi: ${reason || 'Chi vận hành'}${targetParty ? ` (${targetParty})` : ''}`,
          amount: amt,
          category: isCash ? 'Phiếu chi Tiền mặt' : 'Phiếu chi Ngân hàng',
          paymentMethod: isCash ? 'Tiền mặt' : 'Ngân hàng',
          note: note || '',
          source: 'cashbook_out',
          createdAt: nowIso,
        });
        showToast(`Đã lập Phiếu chi ${formatVND(amt)} từ ${isCash ? 'Quỹ Tiền mặt' : 'Quỹ Ngân hàng'}`);
      } else if (type === 'move') {
        const bankToCash = String(fundType || '').startsWith('Ngân hàng');
        await postExpense({
          ownerId: u.uid,
          title: `Chuyển quỹ nội bộ (${bankToCash ? 'Ngân hàng → Tiền mặt' : 'Tiền mặt → Ngân hàng'}): ${reason || 'Điều chuyển'}`,
          amount: amt,
          category: 'Chuyển quỹ nội bộ',
          paymentMethod: bankToCash ? 'Ngân hàng' : 'Tiền mặt',
          note: note || '',
          source: 'fund_transfer',
          createdAt: nowIso,
        });
        await postTransfer({
          ownerId: u.uid,
          amount: amt,
          customerName: 'Chuyển quỹ nội bộ',
          senderBank: bankToCash ? 'Ngân hàng → Tiền mặt' : 'Tiền mặt → Ngân hàng',
          paymentMethod: bankToCash ? 'Tiền mặt' : 'Chuyển khoản',
          serviceName: `Nhận chuyển quỹ: ${reason || 'Điều chuyển'}`,
          transferContent: note || 'Chuyển quỹ nội bộ Sổ quỹ',
          bankRef: `CQ${Date.now().toString().slice(-8)}`,
          source: 'fund_transfer',
          createdAt: nowIso,
        });
        showToast(`Đã chuyển quỹ ${formatVND(amt)} (${bankToCash ? 'NH → Tiền mặt' : 'Tiền mặt → NH'})`);
      }
    } catch (err) {
      showToast(err?.message || 'Không lưu được phiếu Sổ quỹ');
    }
  };

  const handleCreateSupplyVoucher = async ({ actionType, supplyId, supplyName, unit, qty, amount, partnerName, branchName, note, newStock }) => {
    const u = await ensureSignedIn();
    if (!u) return;
    await handleUpdateSupplyStock(supplyId, newStock);
    const nowIso = new Date().toISOString();
    const amt = Math.round(Number(amount) || 0);
    try {
      if (actionType === 'import' && amt > 0) {
        const payload = {
          ownerId: u.uid,
          title: `Nhập hàng NCC${partnerName ? ` (${partnerName})` : ''}: ${supplyName} (+${formatDots(qty)} ${unit})`,
          amount: amt,
          category: EXPENSE_CATEGORIES[0] || 'Nhập hàng NCC',
          paymentMethod: 'Ngân hàng',
          note: note || '',
          createdAt: nowIso,
        };
        if (!isFirebaseConfigured && u.uid !== 'demo-local') {
          const res = await localApi('/api/local/expenses', 'POST', payload);
          setExpenses((prev) => [res.item || { id: res.id, ...payload }, ...prev]);
        } else if (!isFirebaseConfigured) {
          setExpenses((prev) => [{ id: `demo-imp-${Date.now()}`, ...payload }, ...prev]);
        } else {
          await addDoc(collection(db, 'expenses'), payload);
        }
      } else if (actionType === 'return_supplier' && amt > 0) {
        const payload = {
          ownerId: u.uid,
          amount: amt,
          customerName: partnerName || 'Nhà cung cấp',
          senderBank: 'Hoàn tiền NCC',
          paymentMethod: 'Chuyển khoản',
          serviceName: `Trả hàng NCC: ${supplyName} (-${formatDots(qty)} ${unit})`,
          transferContent: note || 'Phiếu trả hàng nhập cho Nhà cung cấp',
          bankRef: `THNCC${Date.now().toString().slice(-7)}`,
          source: 'supplier_return',
          createdAt: nowIso,
        };
        if (!isFirebaseConfigured && u.uid !== 'demo-local') {
          const res = await localApi('/api/local/transfers', 'POST', payload);
          setTransfers((prev) => [res.item || { id: res.id, ...payload }, ...prev]);
        } else if (!isFirebaseConfigured) {
          setTransfers((prev) => [{ id: `demo-ret-${Date.now()}`, ...payload }, ...prev]);
        } else {
          await addDoc(collection(db, 'transfers'), payload);
        }
      }
      await handleAddAuditLog(
        actionType === 'import'
          ? `Nhập NCC ${partnerName || ''}: ${supplyName} (+${qty} ${unit})`
          : actionType === 'return_supplier'
            ? `Trả NCC ${partnerName || ''}: ${supplyName} (-${qty} ${unit})`
            : `Chuyển kho sang ${branchName || 'chi nhánh khác'}: ${supplyName} (-${qty} ${unit})`
      );
      showToast(
        actionType === 'import'
          ? `Đã nhập kho +${formatDots(qty)} ${unit} ${supplyName}`
          : actionType === 'return_supplier'
            ? `Đã lập phiếu Trả hàng NCC ${supplyName}`
            : `Đã xuất chuyển kho ${supplyName} sang ${branchName || 'chi nhánh khác'}`
      );
    } catch (err) {
      showToast(err?.message || 'Lỗi khi ghi nhận chứng từ kho');
    }
  };

  const handleDeleteTransfer = async (id) => {
    const u = await ensureSignedIn();
    if (!u) return;
    try {
      if (!isFirebaseConfigured) {
        if (u.uid !== 'demo-local') await localApi(`/api/local/transfers/${id}`, 'DELETE');
        setTransfers((prev) => prev.filter((t) => t.id !== id));
        showToast('Đã xóa giao dịch');
        return;
      }
      await deleteDoc(doc(db, 'transfers', id));
      showToast('Đã xóa giao dịch');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `transfers/${id}`);
    }
  };

  const openNewExpense = () => {
    setExpenseForm({
      title: '',
      amount: '',
      category: EXPENSE_CATEGORIES[0],
      imageUrl: '',
    });
    setExpenseModal('new');
  };

  const openEditExpense = (exp) => {
    setExpenseForm({
      title: exp.title || '',
      amount: formatDots(exp.amount),
      category: exp.category || EXPENSE_CATEGORIES[0],
      imageUrl: exp.imageUrl || '',
    });
    setExpenseModal(exp);
  };

  const handleExpenseImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setExpenseForm((prev) => ({ ...prev, imageUrl: dataUrl }));
    } catch {
      showToast('Không thể đọc tệp ảnh');
    }
  };

  const handleSubmitExpense = async (e) => {
    e.preventDefault();
    const u = await ensureSignedIn();
    if (!u) return;
    const amount = parseMoney(expenseForm.amount);
    if (!expenseForm.title.trim() || !amount || amount <= 0) return;
    const payload = {
      ownerId: u.uid,
      title: expenseForm.title.trim(),
      amount,
      category: expenseForm.category,
      imageUrl: expenseForm.imageUrl || '',
    };
    try {
      if (!isFirebaseConfigured) {
        if (u.uid === 'demo-local') {
          if (expenseModal === 'new') {
            setExpenses((prev) => [{ id: `demo-ex-${Date.now()}`, ...payload, createdAt: new Date().toISOString() }, ...prev]);
          } else {
            setExpenses((prev) => prev.map((e) => (e.id === expenseModal.id ? { ...e, ...payload } : e)));
          }
        } else if (expenseModal === 'new') {
          const res = await localApi('/api/local/expenses', 'POST', { ...payload, createdAt: new Date().toISOString() });
          setExpenses((prev) => [res.item, ...prev]);
        } else {
          const res = await localApi(`/api/local/expenses/${expenseModal.id}`, 'PUT', payload);
          setExpenses((prev) => prev.map((e) => (e.id === expenseModal.id ? res.item : e)));
        }
        showToast(expenseModal === 'new' ? 'Đã ghi nhận chi phí nhập hàng' : 'Đã cập nhật khoản chi');
        setExpenseModal(null);
        return;
      }
      if (expenseModal === 'new') {
        await addDoc(collection(db, 'expenses'), {
          ...payload,
          createdAt: new Date().toISOString(),
        });
        showToast('Đã ghi nhận chi phí vật tư');
      } else {
        await updateDoc(doc(db, 'expenses', expenseModal.id), payload);
        showToast('Đã cập nhật khoản chi');
      }
      setExpenseModal(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'expenses');
    }
  };

  const handleDeleteExpense = async (id) => {
    const u = await ensureSignedIn();
    if (!u) return;
    try {
      if (!isFirebaseConfigured) {
        if (u.uid !== 'demo-local') await localApi(`/api/local/expenses/${id}`, 'DELETE');
        setExpenses((prev) => prev.filter((e) => e.id !== id));
        showToast('Đã xóa khoản chi');
        return;
      }
      await deleteDoc(doc(db, 'expenses', id));
      showToast('Đã xóa khoản chi');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `expenses/${id}`);
    }
  };

  const handleSaveService = async (id, data) => {
    const u = await ensureSignedIn();
    if (!u) return;
    if (!isFirebaseConfigured) {
      if (u.uid === 'demo-local') {
        if (!id) setServices((prev) => [...prev, { id: `demo-s-${Date.now()}`, ...data }]);
        else setServices((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
      } else if (!id) {
        const res = await localApi('/api/local/services', 'POST', data);
        setServices((prev) => [res.item, ...prev]);
      } else {
        const res = await localApi(`/api/local/services/${id}`, 'PUT', data);
        setServices((prev) => prev.map((s) => (s.id === id ? res.item : s)));
      }
      showToast(!id ? 'Đã thêm sản phẩm / dịch vụ mới' : 'Đã cập nhật sản phẩm / dịch vụ');
      return;
    }
    try {
      if (!id) {
        await addDoc(collection(db, 'services'), {
          ownerId: u.uid,
          ...data,
          createdAt: new Date().toISOString(),
        });
        showToast('Đã thêm dịch vụ mới');
      } else {
        await updateDoc(doc(db, 'services', id), { ownerId: u.uid, ...data });
        showToast('Đã cập nhật dịch vụ');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'services');
    }
  };

  const handleDeleteService = async (id) => {
    const u = await ensureSignedIn();
    if (!u) return;
    if (!isFirebaseConfigured) {
      if (u.uid !== 'demo-local') await localApi(`/api/local/services/${id}`, 'DELETE');
      setServices((prev) => prev.filter((s) => s.id !== id));
      showToast('Đã xóa sản phẩm / dịch vụ');
      return;
    }
    try {
      await deleteDoc(doc(db, 'services', id));
      showToast('Đã xóa dịch vụ');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `services/${id}`);
    }
  };

  const handleUpdateSupplyStock = async (id, nextStock) => {
    const u = await ensureSignedIn();
    if (!u) return;
    if (!isFirebaseConfigured) {
      if (u.uid !== 'demo-local') await localApi(`/api/local/supplies/${id}`, 'PUT', { stock: nextStock });
      setSupplies((prev) => prev.map((s) => (s.id === id ? { ...s, stock: nextStock } : s)));
      return;
    }
    try {
      await updateDoc(doc(db, 'supplies', id), { stock: nextStock });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `supplies/${id}`);
    }
  };

  const handleSaveSupplyItem = async (id, data) => {
    const u = await ensureSignedIn();
    if (!u) return;
    if (!isFirebaseConfigured) {
      if (u.uid === 'demo-local') {
        if (!id) setSupplies((prev) => [...prev, { id: `demo-p-${Date.now()}`, ...data }]);
        else setSupplies((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
      } else if (!id) {
        const res = await localApi('/api/local/supplies', 'POST', data);
        setSupplies((prev) => [res.item, ...prev]);
      } else {
        const res = await localApi(`/api/local/supplies/${id}`, 'PUT', data);
        setSupplies((prev) => prev.map((s) => (s.id === id ? res.item : s)));
      }
      showToast(!id ? 'Đã thêm mặt hàng vào kho' : 'Đã cập nhật mặt hàng');
      return;
    }
    try {
      if (!id) {
        await addDoc(collection(db, 'supplies'), {
          ownerId: u.uid,
          ...data,
          createdAt: new Date().toISOString(),
        });
        showToast('Đã thêm vật tư vào kho');
      } else {
        await updateDoc(doc(db, 'supplies', id), { ownerId: u.uid, ...data });
        showToast('Đã cập nhật vật tư kho');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'supplies');
    }
  };

  const handleDeleteSupplyItem = async (id) => {
    const u = await ensureSignedIn();
    if (!u) return;
    if (!isFirebaseConfigured) {
      if (u.uid !== 'demo-local') await localApi(`/api/local/supplies/${id}`, 'DELETE');
      setSupplies((prev) => prev.filter((s) => s.id !== id));
      showToast('Đã xóa mặt hàng');
      return;
    }
    try {
      await deleteDoc(doc(db, 'supplies', id));
      showToast('Đã xóa vật tư kho');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `supplies/${id}`);
    }
  };

  const handleSaveSettings = async (newSettings) => {
    const u = await ensureSignedIn();
    if (!u) return false;
    if (!isFirebaseConfigured) {
      try {
        if (u.uid !== 'demo-local') {
          const res = await localApi('/api/local/settings', 'PUT', {
            ...newSettings,
            webhookToken: settings.webhookToken || generateWebhookToken(),
          });
          setSettings((prev) => ({ ...prev, ...res.settings }));
        } else {
          setSettings((prev) => ({ ...prev, ...newSettings }));
        }
        showToast('Đã lưu thông tin cửa hàng & tài khoản');
        return true;
      } catch (err) {
        showToast(err?.message || 'Không lưu được cài đặt, vui lòng thử lại.', 'error');
        return false;
      }
    }
    try {
      await setDoc(
        doc(db, 'shops', u.uid),
        {
          ownerId: u.uid,
          ...newSettings,
          webhookToken: settings.webhookToken || generateWebhookToken(),
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      showToast('Đã lưu thông tin cửa hàng & tài khoản');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shops/${u.uid}`);
      return false;
    }
  };

  const handleRegenerateWebhookToken = async () => {
    const u = await ensureSignedIn();
    if (!u) return;
    const nextToken = generateWebhookToken();
    if (!isFirebaseConfigured) {
      if (u.uid !== 'demo-local') {
        await localApi('/api/local/settings', 'PUT', { webhookToken: nextToken });
      }
      setSettings((prev) => ({ ...prev, webhookToken: nextToken }));
      showToast('Đã tạo mã bảo mật Webhook mới');
      return;
    }
    try {
      await updateDoc(doc(db, 'shops', u.uid), {
        webhookToken: nextToken,
        updatedAt: new Date().toISOString(),
      });
      showToast('Đã tạo mã bảo mật Webhook mới');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shops/${u.uid}`);
    }
  };

  const handleTestWebhook = async () => {
    const u = await ensureSignedIn();
    if (!u) return;
    try {
      const idToken = isFirebaseConfigured && u.getIdToken ? await u.getIdToken() : getLocalToken();
      const res = await fetch('/api/webhook/simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          amount: 179000,
          customerName: 'Khách chuyển khoản Vietcombank',
          transferContent: 'CK THUOC DONG Y HUE VUONG DUONG',
        }),
      });
      if (!res.ok) throw new Error('Webhook test failed');
      if (!isFirebaseConfigured) await loadLocalShopState(u);
      showToast('Đã nhận +179.000₫ tự động vào tài khoản!');
    } catch {
      showToast('Không thể thử Webhook lúc này');
    }
  };

  const handleRemoveDevice = async (targetDeviceId) => {
    const u = auth.currentUser;
    if (!u) return;
    if (deviceId !== settings.primaryDeviceId) {
      showToast('Chỉ Máy chính mới có quyền gỡ thiết bị');
      return;
    }
    if (targetDeviceId === settings.primaryDeviceId) {
      showToast('Không thể gỡ Máy chính');
      return;
    }
    try {
      const currentList = Array.isArray(settings.authorizedDevices)
        ? settings.authorizedDevices
        : [];
      const nextList = currentList.filter((d) => d.id !== targetDeviceId);
      await updateDoc(doc(db, 'shops', u.uid), {
        authorizedDevices: nextList,
        updatedAt: new Date().toISOString(),
      });
      showToast('Đã gỡ Máy phụ khỏi tài khoản');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shops/${u.uid}`);
    }
  };

  const handleTransferPrimary = async (targetDeviceId) => {
    const u = auth.currentUser;
    if (!u || deviceId !== settings.primaryDeviceId) {
      showToast('Chỉ Máy chính mới có quyền chuyển quyền quản lý');
      return;
    }
    try {
      await updateDoc(doc(db, 'shops', u.uid), {
        primaryDeviceId: targetDeviceId,
        updatedAt: new Date().toISOString(),
      });
      showToast('Đã chuyển quyền Máy chính thành công');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shops/${u.uid}`);
    }
  };

  const handleSignOut = async () => {
    const u = auth?.currentUser;
    try {
      setShowAccountMenu(false);
      if (u && isFirebaseConfigured && Array.isArray(settings.authorizedDevices) && deviceId !== settings.primaryDeviceId) {
        const nextList = settings.authorizedDevices.filter((d) => d.id !== deviceId);
        await updateDoc(doc(db, 'shops', u.uid), {
          authorizedDevices: nextList,
        }).catch(() => {});
      }
      await signOutUser().catch(() => {});
    } finally {
      setUser(null);
      setActiveTab('overview');
      showToast('Đã thoát về màn hình đăng nhập');
    }
  };

  const handleSwitchAccount = () => {
    setShowAccountMenu(false);
    setPinInput('');
    setPinConfirmInput('');
    setReauthPassword('');
    setSwitchSmsCode('');
    setSwitchSmsConfirm(null);
    setSwitchAuthError('');
    setSwitchAuthModal({
      step: 1,
      hasPin: hasSecurityPin(user?.uid, settings.securityPinHash),
      waitingDeviceApproval: false,
      sendingSms: false,
      smsSent: false,
      verifying: false,
    });
  };

  const handleSaveSecurityPinSynced = async (pin) => {
    const hash = await saveSecurityPin(pin, user?.uid);
    setSettings((prev) => ({ ...prev, securityPinHash: hash }));
    if (isFirebaseConfigured && auth?.currentUser) {
      await updateDoc(doc(db, 'shops', auth.currentUser.uid), {
        securityPinHash: hash,
      }).catch(() => {});
    } else if (user?.uid && user.uid !== 'demo-local') {
      await localApi('/api/local/settings', 'PUT', { securityPinHash: hash }).catch(() => {});
    }
    return hash;
  };

  const handleVerifySwitchStep1 = async (e) => {
    e.preventDefault();
    setSwitchAuthError('');
    if (!switchAuthModal.hasPin) {
      if (!/^\d{6}$/.test(pinInput)) {
        setSwitchAuthError('Mã PIN phải gồm đúng 6 chữ số.');
        return;
      }
      if (pinInput !== pinConfirmInput) {
        setSwitchAuthError('Mã PIN nhập lại không khớp.');
        return;
      }
      await handleSaveSecurityPinSynced(pinInput);
      setSwitchAuthModal((prev) => ({ ...prev, step: 2, hasPin: true }));
      return;
    }

    const ok = await verifySecurityPin(pinInput, user?.uid, settings.securityPinHash);
    if (!ok) {
      setSwitchAuthError('Mã PIN bảo mật không đúng. Vui lòng thử lại.');
      return;
    }
    setSwitchAuthModal((prev) => ({ ...prev, step: 2 }));
  };

  const handleSendDeviceApproval = async () => {
    setSwitchAuthError('');
    const reqObj = {
      id: `sw_${Date.now()}`,
      fromDeviceId: deviceId,
      fromTabId: tabSessionId,
      fromLabel: getDeviceLabel(),
      email: user?.email || '',
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    if (!isFirebaseConfigured || !auth?.currentUser) {
      setSwitchAuthModal((prev) => ({ ...prev, waitingDeviceApproval: true }));
      try {
        localStorage.setItem('hvd_local_switch_req', JSON.stringify(reqObj));
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel('hvd_switch_channel');
          ch.postMessage({ type: 'request', req: reqObj });
          ch.close();
        }
        showToast('Đã gửi yêu cầu duyệt sang tab/cửa sổ khác cùng tài khoản!');
      } catch {
        setSwitchAuthError('Không gửi được yêu cầu sang thiết bị khác.');
        setSwitchAuthModal((prev) => ({ ...prev, waitingDeviceApproval: false }));
      }
      return;
    }

    const otherDevices = (settings.authorizedDevices || []).filter((d) => d.id !== deviceId);
    if (otherDevices.length === 0) {
      setSwitchAuthError('Chưa có thiết bị thứ 2 nào đang đăng nhập cùng tài khoản này. Vui lòng dùng nút Xác thực qua Google ở trên.');
      return;
    }
    setSwitchAuthModal((prev) => ({ ...prev, waitingDeviceApproval: true }));
    try {
      await updateDoc(doc(db, 'shops', auth.currentUser.uid), {
        switchRequest: reqObj,
      });
      showToast('Đã gửi yêu cầu xác nhận sang thiết bị khác của bạn!');
    } catch {
      setSwitchAuthError('Không gửi được yêu cầu sang thiết bị khác.');
      setSwitchAuthModal((prev) => ({ ...prev, waitingDeviceApproval: false }));
    }
  };

  const handleRespondSwitchRequest = async (approved) => {
    if (!isFirebaseConfigured || !auth?.currentUser) {
      if (!localIncomingSwitchReq) return;
      const updated = {
        ...localIncomingSwitchReq,
        status: approved ? 'approved' : 'rejected',
        respondedAt: new Date().toISOString(),
      };
      setLocalIncomingSwitchReq(null);
      try {
        localStorage.setItem('hvd_local_switch_req', JSON.stringify(updated));
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel('hvd_switch_channel');
          ch.postMessage({ type: 'respond', req: updated });
          ch.close();
        }
      } catch {}
      showToast(approved ? 'Đã cho phép đổi tài khoản' : 'Đã từ chối yêu cầu đổi tài khoản');
      return;
    }
    if (!settings.switchRequest) return;
    try {
      await updateDoc(doc(db, 'shops', auth.currentUser.uid), {
        switchRequest: {
          ...settings.switchRequest,
          status: approved ? 'approved' : 'rejected',
          respondedAt: new Date().toISOString(),
        },
      });
      showToast(approved ? 'Đã cho phép đổi tài khoản trên thiết bị kia' : 'Đã từ chối yêu cầu đổi tài khoản');
    } catch {}
  };

  useEffect(() => {
    if (isFirebaseConfigured || !user?.email) return;
    const handleReq = (req) => {
      if (!req || req.email !== user.email) return;
      if (req.status === 'pending' && req.fromTabId !== tabSessionId) {
        setLocalIncomingSwitchReq(req);
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try {
            new Notification('Huệ Vương Đường — Yêu cầu đổi tài khoản', {
              body: `Tab/Thiết bị khác đang xin phép đổi tài khoản cho ${user.email}`,
            });
          } catch {}
        }
      } else if (req.fromTabId === tabSessionId && switchAuthModal?.step === 2) {
        if (req.status === 'approved') {
          localStorage.removeItem('hvd_local_switch_req');
          executeSwitchAccount();
        } else if (req.status === 'rejected') {
          localStorage.removeItem('hvd_local_switch_req');
          setSwitchAuthError('Thiết bị / cửa sổ khác đã từ chối yêu cầu đổi tài khoản.');
          setSwitchAuthModal((prev) => (prev ? { ...prev, waitingDeviceApproval: false } : null));
        }
      }
    };

    const onStorage = (e) => {
      if (e.key === 'hvd_local_switch_req' && e.newValue) {
        try {
          handleReq(JSON.parse(e.newValue));
        } catch {}
      }
    };
    window.addEventListener('storage', onStorage);

    let ch = null;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel('hvd_switch_channel');
      ch.onmessage = (ev) => {
        if (ev.data?.req) handleReq(ev.data.req);
      };
    }

    return () => {
      window.removeEventListener('storage', onStorage);
      ch?.close();
    };
  }, [user?.email, deviceId, switchAuthModal?.step]);

  useEffect(() => {
    const req = settings?.switchRequest;
    if (!req || req.fromDeviceId !== deviceId) return;
    if (req.status === 'approved' && switchAuthModal?.step === 2) {
      if (isFirebaseConfigured && auth?.currentUser) {
        updateDoc(doc(db, 'shops', auth.currentUser.uid), { switchRequest: null }).catch(() => {});
      }
      executeSwitchAccount();
    } else if (req.status === 'rejected' && switchAuthModal?.step === 2) {
      setSwitchAuthError('Thiết bị khác của bạn đã từ chối yêu cầu đổi tài khoản.');
      setSwitchAuthModal((prev) => (prev ? { ...prev, waitingDeviceApproval: false } : null));
      if (isFirebaseConfigured && auth?.currentUser) {
        updateDoc(doc(db, 'shops', auth.currentUser.uid), { switchRequest: null }).catch(() => {});
      }
    }
  }, [settings?.switchRequest, switchAuthModal?.step]);

  const handleSendSwitchSmsOtp = async () => {
    setSwitchAuthError('');
    const targetPhone = user?.phoneNumber || settings?.ownerPhone || '';
    if (!targetPhone) {
      setSwitchAuthError('Tài khoản này chưa gắn Số điện thoại. Vui lòng dùng Cách 1 (Mật khẩu) hoặc đăng nhập bằng Số điện thoại.');
      return;
    }
    setSwitchAuthModal((prev) => ({ ...prev, sendingSms: true }));
    try {
      const confirm = await sendPhoneSmsOtp(targetPhone, 'recaptcha-switch');
      setSwitchSmsConfirm(confirm);
      setSwitchAuthModal((prev) => ({ ...prev, sendingSms: false, smsSent: true }));
      showToast(`Đã gửi mã SMS OTP tới ${targetPhone}`);
    } catch (err) {
      setSwitchAuthError(err?.message || 'Không gửi được SMS OTP.');
      setSwitchAuthModal((prev) => ({ ...prev, sendingSms: false }));
    }
  };

  const handleVerifySwitchSmsOtp = async () => {
    setSwitchAuthError('');
    if (!switchSmsConfirm || switchSmsCode.trim().length !== 6) {
      setSwitchAuthError('Vui lòng nhập đủ 6 số mã SMS OTP.');
      return;
    }
    setSwitchAuthModal((prev) => ({ ...prev, verifying: true }));
    try {
      await reauthenticateWithPhoneSms(
        user?.phoneNumber || settings?.ownerPhone || '',
        switchSmsCode.trim(),
        switchSmsConfirm.verificationId
      );
      await executeSwitchAccount();
    } catch {
      setSwitchAuthError('Mã SMS OTP chưa chính xác hoặc đã hết hạn.');
      setSwitchAuthModal((prev) => (prev ? { ...prev, verifying: false } : null));
    }
  };

  const handleGoogleReauthSwitch = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setSwitchAuthError('');
    if (!isFirebaseConfigured || !auth?.currentUser) {
      if (user?.uid === 'demo-local') {
        await executeSwitchAccount();
        return;
      }
      if (!reauthPassword) {
        setSwitchAuthError('Vui lòng nhập mật khẩu đăng nhập của tài khoản này để xác thực.');
        return;
      }
      setSwitchAuthModal((prev) => ({ ...prev, verifying: true }));
      try {
        await verifyLocalPassword(reauthPassword);
        await executeSwitchAccount();
      } catch {
        setSwitchAuthError('Mật khẩu tài khoản chưa chính xác.');
        setSwitchAuthModal((prev) => (prev ? { ...prev, verifying: false } : null));
      }
      return;
    }
    setSwitchAuthModal((prev) => ({ ...prev, verifying: true }));
    try {
      await reauthenticateWithGoogle();
      await executeSwitchAccount();
    } catch {
      setSwitchAuthError('Xác nhận qua Google không thành công hoặc đã bị hủy.');
      setSwitchAuthModal((prev) => (prev ? { ...prev, verifying: false } : null));
    }
  };

  const executeSwitchAccount = async () => {
    setNewBankForm({
      bankId: settings.bankId || 'VCB',
      accountNumber: settings.accountNumber || '',
      accountName: settings.accountName || '',
      customQrImage: settings.customQrImage || '',
    });
    setSwitchAuthError('');
    setSwitchAuthModal((prev) => ({ ...(prev || {}), step: 3, verifying: false, waitingDeviceApproval: false }));
  };

  const handleVerifySwitchStep2 = async (e) => {
    e.preventDefault();
    setSwitchAuthError('');
    const targetEmail = (user?.email || '').trim();
    if (!otpInput.trim() || otpInput.trim().length !== 6) {
      setSwitchAuthError('Vui lòng nhập đủ mã xác nhận 6 số đã gửi về Email.');
      return;
    }
    setSwitchAuthModal((prev) => ({ ...prev, verifying: true }));
    try {
      const idToken = auth?.currentUser ? await auth.currentUser.getIdToken() : '';
      const resp = await fetch('/api/security/verify-switch-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
        body: JSON.stringify({ email: targetEmail, code: otpInput.trim() }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        setSwitchAuthError(data.error || 'Mã xác nhận qua Email không đúng hoặc đã hết hạn.');
        setSwitchAuthModal((prev) => ({ ...prev, verifying: false }));
        return;
      }
      await executeSwitchAccount();
    } catch {
      setSwitchAuthError('Không kết nối được máy chủ để kiểm tra mã Email.');
      setSwitchAuthModal((prev) => ({ ...prev, verifying: false }));
    }
  };

  const handleEmailAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    const rawId = authEmail.trim().toLowerCase();
    const digits = rawId.replace(/\D/g, '');
    if (authMode === 'register') {
      if (!/^[a-z0-9._%+-]+@gmail\.com$/i.test(rawId)) {
        setAuthError('Email đăng ký phải đúng chuẩn Google (@gmail.com). Vui lòng kiểm tra lại (tránh nhầm .con / gmai).');
        return;
      }
    } else if (!rawId || (!rawId.includes('@') && digits.length < 9)) {
      setAuthError('Vui lòng nhập Email hoặc Số điện thoại hợp lệ.');
      return;
    }
    if (authPassword.length < 6) {
      setAuthError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    if (authMode === 'register' && authPassword !== authPasswordConfirm) {
      setAuthError('Mật khẩu nhập lại không khớp.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const loggedUser =
        authMode === 'register'
          ? await registerWithEmail(authName, authEmail, authPassword, authPhone)
          : await signInWithEmail(authEmail, authPassword);
      if (loggedUser) {
        setUser(loggedUser);
        if (!isFirebaseConfigured) await loadLocalShopState(loggedUser);
        showToast(authMode === 'register' ? 'Đăng ký tài khoản thành công!' : 'Đăng nhập thành công!');
      }
    } catch (err) {
      const msg = err?.message || '';
      if (msg.includes('email-already-in-use')) {
        setAuthError('Tài khoản này đã được đăng ký. Vui lòng chuyển sang Đăng nhập.');
      } else if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found')) {
        setAuthError('Email hoặc mật khẩu chưa chính xác.');
      } else {
        setAuthError(msg || 'Không thể thực hiện. Vui lòng thử lại.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleBankQrUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setNewBankForm((p) => ({ ...p, customQrImage: dataUrl }));
    } catch {
      setSwitchAuthError('Không thể đọc tệp ảnh QR.');
    }
  };

  const handleSaveNewBankAccount = async (e) => {
    e.preventDefault();
    setSwitchAuthError('');
    const cleanAcc = newBankForm.accountNumber.replace(/\s+/g, '').trim();
    const cleanName = newBankForm.accountName.trim().toUpperCase();
    if ((!cleanAcc || !cleanName) && !newBankForm.customQrImage) {
      setSwitchAuthError('Vui lòng nhập Số tài khoản & Tên chủ TK hoặc tải ảnh QR lên.');
      return;
    }
    await handleSaveSettings({
      ...settings,
      bankId: newBankForm.bankId,
      accountNumber: cleanAcc,
      accountName: cleanName,
      customQrImage: newBankForm.customQrImage || '',
    });
    setSwitchAuthModal(null);
    showToast('Đã đổi tài khoản ngân hàng nhận tiền thành công!');
  };

  const handlePhoneAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    const digits = authPhone.replace(/\D/g, '');
    if (digits.length < 9) {
      setAuthError('Vui lòng nhập Số điện thoại hợp lệ (VD: 0986660679).');
      return;
    }
    if (isFirebaseConfigured) {
      if (phoneConfirmResult) {
        await handleVerifyLoginSms(e);
      } else {
        await handleSendLoginSms(e);
      }
      return;
    }
    if (authPassword.length < 6) {
      setAuthError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const loggedUser =
        phoneTabOrigin === 'register'
          ? await registerWithEmail(authName, authPhone, authPassword, authPhone)
          : await signInWithEmail(authPhone, authPassword);
      if (loggedUser) {
        setUser(loggedUser);
        await loadLocalShopState(loggedUser);
        showToast(phoneTabOrigin === 'register' ? 'Đăng ký bằng Số điện thoại thành công!' : 'Đăng nhập bằng Số điện thoại thành công!');
      }
    } catch (err) {
      setAuthError(err?.message || 'Số điện thoại hoặc mật khẩu chưa chính xác.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSendLoginSms = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const confirm = await sendPhoneSmsOtp(authPhone, 'recaptcha-login');
      setPhoneConfirmResult(confirm);
      showToast(`Đã gửi mã SMS 6 số tới ${formatPhoneE164(authPhone)}`);
    } catch (err) {
      setAuthError(err?.message || 'Không gửi được tin nhắn SMS OTP.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleVerifyLoginSms = async (e) => {
    e.preventDefault();
    if (!phoneConfirmResult) return;
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const cred = await phoneConfirmResult.confirm(phoneOtpCode.trim());
      if (cred?.user) {
        setUser(cred.user);
        showToast('Đăng nhập bằng Số điện thoại thành công!');
      }
    } catch {
      setAuthError('Mã SMS OTP chưa chính xác hoặc đã hết hạn.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleQuickLocalSwitch = (acc) => {
    setUser({ uid: acc.uid, displayName: acc.displayName, email: acc.email, phoneNumber: acc.phoneNumber || '' });
    setSwitchAuthModal(null);
    showToast(`Đã đổi sang tài khoản ${acc.email}`);
  };

  const shopQRUrl =
    settings.customQrImage ||
    getVietQRUrl({
      bankId: settings.bankId,
      accountNumber: settings.accountNumber,
      accountName: settings.accountName,
      amount: 0,
      addInfo: 'HUE VUONG DUONG',
    });

  const bankInfo = VIETQR_BANKS.find((b) => b.id === settings.bankId);
  const isInAppBrowser = /Zalo|FBAN|FBAV|Instagram|Line/i.test(navigator.userAgent || '');

  if (!authReady) {
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20 }}>
        <img src={logoImg} alt="Quản lý bán hàng thông minh" style={{ width: 64, height: 64, borderRadius: 18, boxShadow: 'var(--shadow-sm)' }} />
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, color: 'var(--brand-primary)' }}>
          Quản lý bán hàng thông minh
        </div>
        <div style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>Đang kiểm tra bảo mật...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
          background: 'radial-gradient(circle at top right, #E7EFEA 0%, #FAF7F2 60%)',
        }}
      >
        <div className="card" style={{ width: '100%', maxWidth: 420, padding: '28px 24px', textAlign: 'center', boxShadow: 'var(--shadow-md)' }}>
          <img
            src={logoImg}
            alt="Quản lý bán hàng thông minh"
            style={{ width: 72, height: 72, borderRadius: 20, objectFit: 'cover', boxShadow: 'var(--shadow-sm)', marginBottom: 14 }}
          />
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, color: 'var(--brand-primary)', margin: '0 0 4px' }}>
            {DEFAULT_SETTINGS.shopName}
          </h1>
          <p style={{ fontSize: 14, color: 'var(--brand-accent)', fontWeight: 600, fontStyle: 'italic', margin: '0 0 20px' }}>
            {DEFAULT_SETTINGS.slogan}
          </p>

          <div
            style={{
              background: 'var(--brand-primary-soft)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 14px',
              marginBottom: 18,
              textAlign: 'left',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              fontSize: 13,
              color: 'var(--brand-primary)',
            }}
          >
            <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Bảo mật riêng tư:</strong> Vui lòng đăng nhập bằng tài khoản của chủ cửa hàng (Email hoặc Số điện thoại) để xem sổ tiền chuyển khoản và quản lý dược liệu.
            </div>
          </div>

          {isInAppBrowser && (
            <div
              style={{
                background: 'var(--warning-soft)',
                border: '1px solid #E5C896',
                borderRadius: 'var(--radius-sm)',
                padding: '12px',
                marginBottom: 14,
                fontSize: 12.5,
                color: 'var(--text-primary)',
                textAlign: 'left',
              }}
            >
              <div>
                <strong>Để bảo vệ an toàn Gmail, Google không cho phép đăng nhập bên trong Zalo/Facebook</strong> (gây màn hình trắng).
              </div>
              {typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent) ? (
                <a
                  href={`intent://${window.location.host}${window.location.pathname}${window.location.search}#Intent;scheme=https;package=com.android.chrome;end`}
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%', marginTop: 8, textDecoration: 'none' }}
                >
                  <ExternalLink size={14} /> Mở ngay bằng Chrome để đăng nhập
                </a>
              ) : (
                <div style={{ marginTop: 6 }}>
                  Trên iPhone: Bấm dấu <strong>⋯</strong> ở góc trên bên phải → chọn <strong>Mở bằng Safari</strong>, sau đó đăng nhập Gmail bình thường.
                </div>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ width: '100%', marginTop: 8 }}
                onClick={() => handleCopy(window.location.href, 'Đã sao chép link! Hãy dán vào Safari hoặc Chrome.')}
              >
                <Copy size={14} /> Sao chép link mở bằng Safari / Chrome
              </button>
            </div>
          )}

          {authError && (
            <div
              style={{
                background: 'var(--danger-soft)',
                border: '1px solid #E5A9AE',
                borderRadius: 'var(--radius-sm)',
                padding: '10px 12px',
                marginBottom: 14,
                fontSize: 12.5,
                color: 'var(--danger)',
                textAlign: 'left',
              }}
            >
              {authError}
            </div>
          )}

          <div style={{ display: 'flex', gap: 6, marginBottom: 14, background: 'var(--bg-canvas)', padding: 4, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-hairline)' }}>
            <button
              type="button"
              className={`btn btn-sm ${authMode === 'login' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1 }}
              onClick={() => { setAuthMode('login'); setAuthError(''); }}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              className={`btn btn-sm ${authMode === 'register' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1 }}
              onClick={() => { setAuthMode('register'); setAuthError(''); }}
            >
              Đăng ký
            </button>
          </div>

          {authMode === 'phone' ? (
            <form onSubmit={handlePhoneAuthSubmit} style={{ textAlign: 'left', marginBottom: 14 }}>
              {!isFirebaseConfigured && phoneTabOrigin === 'register' && (
                <div className="form-group" style={{ marginBottom: 10 }}>
                  <label className="form-label">Họ tên / Tên chủ cửa hàng *</label>
                  <input
                    className="form-input"
                    required
                    placeholder="VD: Nguyễn Duy Thiện"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                  />
                </div>
              )}
              <div className="form-group" style={{ marginBottom: 10 }}>
                <label className="form-label">Số điện thoại chủ cửa hàng *</label>
                <input
                  type="tel"
                  className="form-input tabular-nums"
                  required
                  disabled={Boolean(phoneConfirmResult)}
                  placeholder="0986660679"
                  value={authPhone}
                  onChange={(e) => setAuthPhone(e.target.value)}
                />
              </div>
              {!isFirebaseConfigured && (
                <div className="form-group" style={{ marginBottom: 12 }}>
                  <label className="form-label">Mật khẩu (tối thiểu 6 ký tự) *</label>
                  <input
                    type="password"
                    className="form-input"
                    required
                    minLength={6}
                    placeholder="••••••"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                  />
                </div>
              )}
              {isFirebaseConfigured && phoneConfirmResult && (
                <div className="form-group" style={{ marginBottom: 12 }}>
                  <label className="form-label">Nhập mã xác nhận 6 số *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    autoFocus
                    className="form-input tabular-nums"
                    placeholder="••••••"
                    value={phoneOtpCode}
                    onChange={(e) => setPhoneOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                </div>
              )}
              <div id="recaptcha-login" />
              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '12px 16px', fontSize: 15 }}
                disabled={authSubmitting}
              >
                <Smartphone size={17} />{' '}
                {authSubmitting
                  ? 'Đang xử lý...'
                  : !isFirebaseConfigured
                    ? phoneTabOrigin === 'register'
                      ? 'Đăng ký qua Số điện thoại'
                      : 'Đăng nhập qua Số điện thoại'
                    : phoneConfirmResult
                      ? 'Xác nhận mã & Đăng nhập'
                      : 'Tiếp tục với Số điện thoại'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ width: '100%', marginTop: 8 }}
                onClick={() => { setAuthMode(phoneTabOrigin); setPhoneConfirmResult(null); setAuthError(''); }}
              >
                Quay lại đăng nhập Email
              </button>
            </form>
          ) : (
            <form onSubmit={handleEmailAuthSubmit} style={{ textAlign: 'left', marginBottom: 14 }}>
              {authMode === 'register' && (
                <>
                  <div className="form-group" style={{ marginBottom: 10 }}>
                    <label className="form-label">Họ tên / Tên chủ cửa hàng *</label>
                    <input
                      className="form-input"
                      required
                      placeholder="VD: Nguyễn Duy Thiện"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 10 }}>
                    <label className="form-label">Số điện thoại (nhận SMS bảo mật) *</label>
                    <input
                      type="tel"
                      className="form-input tabular-nums"
                      required
                      placeholder="0986660679"
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value)}
                    />
                  </div>
                </>
              )}
              <div className="form-group" style={{ marginBottom: 10 }}>
                <label className="form-label">
                  {authMode === 'register'
                    ? 'Email Google đăng ký (@gmail.com) *'
                    : 'Email đăng nhập *'}
                </label>
                <input
                  type="email"
                  className="form-input"
                  required
                  placeholder="tenban@gmail.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                />
                {authMode === 'register' && /@(gmail\.(con|co|cm|om|cpm|com\.vn)|gmai\.com|gmial\.com|gmal\.com|gamil\.com|gnail\.com)$/i.test(authEmail.trim()) && (
                  <div style={{ marginTop: 6, fontSize: 12, color: '#B45309', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, background: '#FEF3C7', padding: '6px 10px', borderRadius: 8 }}>
                    <span>Có phải bạn muốn nhập <strong>@gmail.com</strong>?</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '2px 8px', fontSize: 11.5 }}
                      onClick={() => setAuthEmail((prev) => prev.trim().replace(/@[^@]+$/, '@gmail.com'))}
                    >
                      Sửa thành @gmail.com
                    </button>
                  </div>
                )}
              </div>
              <div className="form-group" style={{ marginBottom: 10 }}>
                <label className="form-label">Mật khẩu (tối thiểu 6 ký tự) *</label>
                <input
                  type="password"
                  className="form-input"
                  required
                  minLength={6}
                  placeholder="••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                />
              </div>
              {authMode === 'register' && (
                <div className="form-group" style={{ marginBottom: 12 }}>
                  <label className="form-label">Nhập lại mật khẩu *</label>
                  <input
                    type="password"
                    className="form-input"
                    required
                    minLength={6}
                    placeholder="••••••"
                    value={authPasswordConfirm}
                    onChange={(e) => setAuthPasswordConfirm(e.target.value)}
                  />
                </div>
              )}
              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '12px 16px', fontSize: 15 }}
                disabled={authSubmitting}
              >
                <LogIn size={17} /> {authSubmitting ? 'Đang xử lý...' : authMode === 'register' ? 'Đăng ký qua Email' : 'Đăng nhập qua Email'}
              </button>
            </form>
          )}

          {(authMode === 'login' || authMode === 'register') && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '12px 0', color: 'var(--text-muted)', fontSize: 12 }}>
                <span style={{ flex: 1, height: 1, background: 'var(--border-hairline)' }} />
                <span>hoặc</span>
                <span style={{ flex: 1, height: 1, background: 'var(--border-hairline)' }} />
              </div>

              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%', padding: '12px 16px', fontSize: 14.5 }}
                onClick={() => { setPhoneTabOrigin(authMode); setAuthMode('phone'); setPhoneConfirmResult(null); setAuthError(''); }}
              >
                <Smartphone size={17} /> {authMode === 'register' ? 'Đăng ký qua Số điện thoại' : 'Đăng nhập qua Số điện thoại'}
              </button>
            </>
          )}

          {popupFallbackUrl && (
            <a
              href={popupFallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ width: '100%', marginTop: 10, textDecoration: 'none' }}
            >
              <ExternalLink size={15} /> Mở bằng trình duyệt để đăng nhập
            </a>
          )}

          {isStandalone ? (
            <div
              style={{
                marginTop: 14,
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--success-soft)',
                color: 'var(--success)',
                fontSize: 12,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Smartphone size={14} /> Đang chạy App độc lập trên điện thoại • Bảo mật Gmail
            </div>
          ) : !isInAppBrowser && (
            <div
              style={{
                marginTop: 16,
                padding: '12px 14px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--surface-muted)',
                border: '1px solid var(--border-subtle)',
                textAlign: 'left',
                fontSize: 12.5,
                color: 'var(--text-secondary)',
              }}
            >
              <div style={{ fontWeight: 700, color: 'var(--brand-primary)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Smartphone size={15} /> Đưa App về màn hình chính điện thoại
              </div>
              {installPromptEvent ? (
                <>
                  <div style={{ marginBottom: 8 }}>
                    Cài thành ứng dụng riêng trên máy để mở trực tiếp, không qua trình duyệt và giữ đăng nhập Gmail an toàn.
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ width: '100%' }}
                    onClick={handleInstallApp}
                  >
                    <Download size={14} /> Cài đặt App về điện thoại ngay
                  </button>
                </>
              ) : (
                <div>
                  Trên <strong>iPhone (Safari)</strong>: Bấm biểu tượng <strong>Chia sẻ (↑)</strong> ở dưới màn hình → chọn <strong>Thêm vào màn hình chính</strong> để dùng như app riêng, giữ đăng nhập Gmail bảo mật.
                </div>
              )}
            </div>
          )}

          <div
            style={{
              marginTop: 14,
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: '#F6FBF7',
              border: '1px solid var(--border-hairline)',
              textAlign: 'left',
              fontSize: 12,
              color: 'var(--text-secondary)',
            }}
          >
            <div style={{ fontWeight: 700, color: 'var(--brand-primary)', marginBottom: 4 }}>
              Bảng giá Phần mềm Quản lý bán hàng thông minh
            </div>
            <div>• <strong>Dùng thử Pro:</strong> Miễn phí 14 ngày đầu</div>
            <div>• <strong>Gói Cơ Bản:</strong> 99.000đ/tháng (POS, Kho Lô/HSD, VietQR, CRM)</div>
            <div>• <strong>Gói Pro:</strong> 199.000đ/tháng (Thêm Nhân sự, 4 Hãng ship, Chi nhánh, HĐĐT)</div>
          </div>
        </div>
      </div>
    );
  }

  if (deviceBlocked) {
    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
          background: 'radial-gradient(circle at top right, #F9E6E7 0%, #FDF8F5 60%)',
        }}
      >
        <div className="card" style={{ width: '100%', maxWidth: 430, padding: '26px 22px', textAlign: 'center', boxShadow: 'var(--shadow-md)' }}>
          <img
            src={logoImg}
            alt="Huệ Vương Đường"
            style={{ width: 64, height: 64, borderRadius: 18, objectFit: 'cover', boxShadow: 'var(--shadow-sm)', marginBottom: 12 }}
          />
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 25, fontWeight: 700, color: 'var(--brand-primary)', margin: '0 0 6px' }}>
            Giới hạn 2 thiết bị / tài khoản
          </h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
            Tài khoản <strong>{user.email}</strong> đã đủ 2 thiết bị. Chỉ <strong>Máy chính (iPhone chứa mail gốc)</strong> mới có quyền vào <strong>Cài đặt → Thiết bị đang đăng nhập</strong> để gỡ máy phụ.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16, textAlign: 'left' }}>
            {(deviceBlocked.devices || []).map((dev, idx) => {
              const isPrimary = dev.id === deviceBlocked.primaryDeviceId;
              return (
                <div
                  key={dev.id || idx}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: isPrimary ? 'var(--brand-primary-soft)' : 'var(--surface-muted)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Smartphone size={14} color="var(--brand-primary)" /> {dev.name || `Thiết bị ${idx + 1}`}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                      Đăng nhập: {dev.lastActiveAt ? new Date(dev.lastActiveAt).toLocaleString('vi-VN') : 'Đang hoạt động'}
                    </div>
                  </div>
                  <span className={isPrimary ? 'badge badge-warning' : 'badge badge-info'}>
                    {isPrimary ? 'Máy chính' : 'Máy phụ'}
                  </span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%' }}
            onClick={handleSignOut}
          >
            <LogOut size={16} /> Đăng xuất khỏi thiết bị này
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="desktop-sidebar">
        <div className="brand-lockup">
          <img src={settings.customLogo || logoImg} alt={settings.shopName} className="brand-logo" />
          <div style={{ minWidth: 0 }}>
            <h1 className="brand-title" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {settings.shopName}
            </h1>
            <div className="brand-subtitle" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {settings.slogan}
            </div>
          </div>
        </div>

        {visibleNavItems.some((it) => it.id === 'pos') && (
          <button
            type="button"
            className="sidebar-pos-cta"
            onClick={() => setActiveTab('pos')}
          >
            <ShoppingCart size={16} /> Bán hàng tại quầy (POS)
          </button>
        )}

        <nav className="nav-list">
          {['VẬN HÀNH CỐT LÕI', 'KÊNH & CHĂM SÓC', 'HỆ THỐNG'].map((grp) => {
            const grpItems = visibleNavItems.filter((it) => (it.group || 'HỆ THỐNG') === grp);
            if (grpItems.length === 0) return null;
            return (
              <div key={grp} style={{ marginBottom: 4 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#64748B', letterSpacing: '0.08em', padding: '8px 10px 4px', textTransform: 'uppercase' }}>
                  {grp}
                </div>
                {grpItems.map((item) => {
                  const Icon = item.icon;
                  const isAct = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      className={`nav-item ${isAct ? 'active' : ''}`}
                      onClick={() => setActiveTab(item.id)}
                    >
                      <Icon size={16} style={{ color: isAct ? '#38BDF8' : '#94A3B8', flexShrink: 0 }} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}

          {!hideCost && (
            <>
              <div style={{ marginBottom: 4 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#64748B', letterSpacing: '0.08em', padding: '8px 10px 4px', textTransform: 'uppercase' }}>
                  KẾ TOÁN &amp; THUẾ
                </div>
                <button type="button" className="nav-item" onClick={() => setActiveTab('erp')}>
                  <BrandIcon brand="invoice" size={18} />
                  <span>Hóa đơn điện tử</span>
                </button>
                <button type="button" className="nav-item" onClick={() => setActiveTab('bank')}>
                  <BrandIcon brand="accounting" size={18} />
                  <span>Sổ quỹ Thu Chi</span>
                </button>
              </div>

              <div style={{ marginBottom: 4 }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#64748B', letterSpacing: '0.08em', padding: '8px 10px 4px', textTransform: 'uppercase' }}>
                  KÊNH BÁN HÀNG
                </div>
                {[
                  { brand: 'pos', label: 'POS Tại quầy', tab: 'pos' },
                  { brand: 'tiktok', label: 'TikTok Shop', tab: 'omnichannel' },
                  { brand: 'facebook', label: 'Facebook', tab: 'omnichannel' },
                  { brand: 'lazada', label: 'Lazada', tab: 'omnichannel' },
                  { brand: 'shopee', label: 'Shopee', tab: 'omnichannel' },
                  { brand: 'tiki', label: 'Tiki', tab: 'omnichannel' },
                  { brand: 'zalo', label: 'Zalo OA', tab: 'omnichannel' },
                ].map((ch) => (
                  <button
                    key={ch.brand}
                    type="button"
                    className="nav-item"
                    onClick={() => setActiveTab(ch.tab)}
                  >
                    <BrandIcon brand={ch.brand} size={18} />
                    <span>{ch.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </nav>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
          <div style={{ fontSize: 12, color: '#CBD5E1', padding: '0 4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            <strong style={{ color: '#FFFFFF' }}>{user.displayName || 'Chủ cửa hàng'}</strong> • {user.email}
          </div>
          {subscription && !isSuperAdmin && user?.uid !== 'demo-local' && (
            <button
              type="button"
              className="btn btn-sm"
              style={{ justifyContent: 'space-between', background: 'rgba(245, 158, 11, 0.16)', border: '1px solid rgba(245, 158, 11, 0.35)', color: '#FDE68A' }}
              onClick={() => setShowUpgradeModal(true)}
            >
              <span><Crown size={13} style={{ display: 'inline', marginRight: 4 }} />{subscription.planName}</span>
              <strong>Còn {subscription.daysLeft}đ</strong>
            </button>
          )}
          {isSuperAdmin && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setActiveTab('superadmin')}
            >
              <Crown size={14} /> Siêu quản trị SaaS
            </button>
          )}
          <button
            className="btn btn-sm"
            style={{ background: 'rgba(255, 255, 255, 0.08)', color: '#E2E8F0', border: '1px solid rgba(255, 255, 255, 0.12)' }}
            onClick={() => setShowShopQR(true)}
          >
            <QrCode size={15} /> Mã QR VietQR
          </button>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="btn btn-sm"
              style={{ flex: 1, background: 'rgba(255, 255, 255, 0.08)', color: '#E2E8F0', border: '1px solid rgba(255, 255, 255, 0.12)' }}
              onClick={handleSwitchAccount}
            >
              Đổi TK
            </button>
            <button
              className="btn btn-sm"
              style={{ flex: 1, background: 'rgba(239, 68, 68, 0.16)', color: '#FCA5A5', border: '1px solid rgba(239, 68, 68, 0.25)' }}
              onClick={handleSignOut}
            >
              <LogOut size={14} /> Thoát
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="mobile-header">
        <div className="mobile-brand">
          <img src={settings.customLogo || logoImg} alt={settings.shopName} />
          <div>
            <h1>{settings.shopName}</h1>
            <span style={{ fontStyle: 'italic' }}>{settings.slogan}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowShopQR(true)}>
            <QrCode size={15} /> QR
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAccountMenu(true)}>
            <User size={15} /> Tài khoản
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="main-content">
        <div className="workspace-topbar">
          <button
            type="button"
            className="topbar-search-btn"
            onClick={() => { setQuickSearchQuery(''); setQuickSearchOpen(true); }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Search size={14} color="var(--brand-primary)" />
              Tìm nhanh đơn hàng, sản phẩm, khách hàng, vận đơn...
            </span>
            <kbd style={{ fontSize: 11, padding: '2px 6px', borderRadius: 5, background: '#fff', border: '1px solid var(--border-hairline)', color: 'var(--text-secondary)' }}>
              Ctrl + K
            </kbd>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}
              onClick={() => setActiveTab('settings')}
              title="Mẫu in & Cấu hình"
            >
              <HelpCircle size={15} /> Cấu hình &amp; Mẫu in
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowShopQR(true)}
            >
              <QrCode size={14} /> QR Quầy
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '4px 10px', borderRadius: 99, background: 'var(--bg-canvas)', border: '1px solid var(--border-hairline)', fontSize: 12.5, fontWeight: 600 }}>
              <span style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--brand-primary)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800 }}>
                {(user?.displayName || settings?.shopName || 'A').trim().slice(0, 1).toUpperCase()}
              </span>
              <span style={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeStaff ? `Ca: ${activeStaff.name}` : (user?.displayName || settings?.shopName || 'Chủ cửa hàng')}
              </span>
            </div>
          </div>
        </div>

        <div className="mobile-search-only">
          <button
            type="button"
            onClick={() => { setQuickSearchQuery(''); setQuickSearchOpen(true); }}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid var(--border-hairline)',
              background: '#fff',
              color: 'var(--text-muted)',
              fontSize: 13,
              cursor: 'pointer',
              boxShadow: 'var(--shadow-xs)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Search size={15} color="var(--brand-primary)" />
              Tìm nhanh đơn hàng, sản phẩm, khách hàng...
            </span>
          </button>
        </div>
        {mirrorRestoreAvailable && (
          <div
            className="card"
            style={{
              marginBottom: 14,
              background: '#ECFDF5',
              borderColor: '#10B981',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              fontSize: 13,
            }}
          >
            <span style={{ color: '#065F46', fontWeight: 600 }}>
              Phát hiện bản sao lưu dữ liệu gần nhất trên máy của bạn. Bấm để khôi phục lại toàn bộ đơn hàng, khách hàng &amp; kho!
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                try {
                  const snap = JSON.parse(localStorage.getItem(`hvd_backup_snapshot_${user?.uid}`) || '{}');
                  handleRestoreSnapshotObject(snap);
                } catch {
                  alert('Không đọc được bản sao lưu trên máy.');
                }
              }}
            >
              Khôi phục dữ liệu ngay (1 chạm)
            </button>
          </div>
        )}
        {activeStaff && (() => {
          const myOrders = transfers.filter((t) => t.staffId === activeStaff.id);
          const myRev = myOrders.reduce((s, t) => s + (Number(t.amount) || 0), 0);
          const myCusts = new Set(myOrders.map((t) => (t.customerPhone || t.customerName || '').trim().toLowerCase()).filter(Boolean)).size;
          return (
            <div
              className="card"
              style={{
                marginBottom: 14,
                background: '#FEF3C7',
                borderColor: '#F59E0B',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                fontSize: 13,
              }}
            >
              <div>
                <div style={{ color: '#92400E', fontWeight: 700 }}>
                  Ca của <strong>{activeStaff.name}</strong>
                </div>
                <div style={{ color: '#78350F', fontSize: 12.5, marginTop: 2 }}>
                  Thành tích của bạn: <strong>{myOrders.length} đơn</strong> • <strong>{myCusts} khách hàng</strong> • Doanh thu: <strong>{formatVND(myRev)}</strong>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setOwnerUnlockPass('');
                  setOwnerUnlockErr('');
                  setOwnerUnlockModal(true);
                }}
              >
                <ShieldCheck size={14} /> Về quyền Chủ (Cần mật khẩu)
              </button>
            </div>
          );
        })()}
        {user?.uid === 'demo-local' && (
          <div
            className="card"
            style={{
              marginBottom: 14,
              background: '#EFF6FF',
              borderColor: '#93C5FD',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              fontSize: 13,
            }}
          >
            <span style={{ color: '#1E3A8A', fontWeight: 600 }}>
              Bạn đang xem <strong>Bản xem trước</strong> (dữ liệu dùng thử). Đăng nhập hoặc Đăng ký để lưu dữ liệu nhà thuốc của bạn.
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setUser(null)}
            >
              <LogIn size={14} /> Đăng nhập / Đăng ký
            </button>
          </div>
        )}
        {(!isOnline || offlineCount > 0) && (
          <div
            className="card"
            style={{
              marginBottom: 14,
              background: '#FEF3C7',
              borderColor: '#F59E0B',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 13.5,
              fontWeight: 600,
              color: '#92400E',
            }}
          >
            <WifiOff size={18} />
            {!isOnline
              ? `Đang mất kết nối mạng — Chế độ bán hàng Offline đang bật (${offlineCount} đơn chờ đồng bộ).`
              : `Đang có ${offlineCount} đơn bán hàng Offline chờ đồng bộ lên máy chủ...`}
          </div>
        )}
        {popupFallbackUrl && (
          <div
            className="card"
            style={{
              marginBottom: 16,
              background: 'var(--warning-soft)',
              borderColor: '#E5C896',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: 13.5, fontWeight: 600 }}>
              Trình duyệt nhúng đang chặn cửa sổ đăng nhập Google.
            </span>
            <a
              href={popupFallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
              style={{ textDecoration: 'none' }}
            >
              <ExternalLink size={14} /> Open in Browser to Sign In
            </a>
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewTab
            settings={settings}
            transfers={transfers}
            expenses={expenses}
            supplies={supplies}
            shipments={shipments}
            onNavigate={setActiveTab}
            onOpenQuickTransfer={openNewTransfer}
            onOpenQuickExpense={openNewExpense}
            onOpenShopQR={() => setShowShopQR(true)}
            onCopy={handleCopy}
            hideCost={hideCost}
          />
        )}
        {activeTab === 'pos' && (
          <PosTab
            settings={settings}
            services={services}
            supplies={supplies}
            customers={customers}
            staff={staff}
            promos={promos}
            activeStaff={activeStaff}
            onSaveService={handleSaveService}
            onDeleteService={handleDeleteService}
            onCompleteTransfer={handleCompleteTransfer}
            onCopy={handleCopy}
            onRequestConfirm={setConfirmDialog}
          />
        )}
        {activeTab === 'bank' && (
          <BankLedgerTab
            settings={settings}
            transfers={transfers}
            expenses={expenses}
            onEditTransfer={openEditTransfer}
            onDeleteTransfer={handleDeleteTransfer}
            onRefundTransfer={handleRefundTransfer}
            onOpenQuickTransfer={openNewTransfer}
            onTestWebhook={handleTestWebhook}
            onCreateCashVoucher={handleCreateCashVoucher}
            onRequestConfirm={setConfirmDialog}
          />
        )}
        {activeTab === 'bank-sync' && (
          <BankSyncTab
            user={user}
            settings={settings}
            transfers={transfers}
            onAddParsedTransfers={handleAddParsedTransfers}
            onNavigate={setActiveTab}
            onRegenerateWebhookToken={handleRegenerateWebhookToken}
            onTestWebhook={handleTestWebhook}
            onCopy={handleCopy}
          />
        )}
        {activeTab === 'supplies' && (
          <SuppliesTab
            settings={settings}
            branches={branches}
            expenses={expenses}
            supplies={supplies}
            onOpenQuickExpense={openNewExpense}
            onEditExpense={openEditExpense}
            onDeleteExpense={handleDeleteExpense}
            onUpdateSupplyStock={handleUpdateSupplyStock}
            onSaveSupplyItem={handleSaveSupplyItem}
            onDeleteSupplyItem={handleDeleteSupplyItem}
            onCreateSupplyVoucher={handleCreateSupplyVoucher}
            onRequestConfirm={setConfirmDialog}
            hideCost={hideCost}
            onAddAuditLog={handleAddAuditLog}
          />
        )}
        {activeTab === 'customers' && (
          <CustomersTab
            customers={customers}
            onSaveCustomer={handleSaveCustomer}
            onDeleteCustomer={handleDeleteCustomer}
            onCopy={handleCopy}
            onRequestConfirm={setConfirmDialog}
          />
        )}
        {activeTab === 'shipping' && (
          <ShippingTab
            settings={settings}
            shipments={shipments}
            customers={customers}
            transfers={transfers}
            expenses={expenses}
            onSaveShipment={handleSaveShipment}
            onDeleteShipment={handleDeleteShipment}
            onSaveSettings={handleSaveSettings}
            onRequestConfirm={setConfirmDialog}
          />
        )}
        {activeTab === 'reports' && (
          <ReportsTab
            transfers={transfers}
            expenses={expenses}
            supplies={supplies}
            shipments={shipments}
            customers={customers}
            staff={staff}
            hideCost={hideCost}
          />
        )}
        {activeTab === 'erp' && (
          <ErpProTab
            settings={settings}
            activeStaff={activeStaff}
            hideCost={hideCost}
            onSelectActiveStaff={setActiveStaff}
            onRequestOwnerUnlock={() => {
              setOwnerUnlockPass('');
              setOwnerUnlockErr('');
              setOwnerUnlockModal(true);
            }}
            staff={staff}
            debts={debts}
            promos={promos}
            branches={branches}
            auditLogs={auditLogs}
            attendance={attendance}
            transfers={transfers}
            customers={customers}
            onSaveAttendance={(id, d) => saveLocalCol('attendance', setAttendance, id, d)}
            onSaveStaff={(id, d) => saveLocalCol('staff', setStaff, id, d, id ? 'Đã cập nhật nhân viên' : 'Đã thêm nhân viên')}
            onDeleteStaff={(id) => deleteLocalCol('staff', setStaff, id, 'Đã xóa nhân viên')}
            onSaveDebt={(id, d) => saveLocalCol('debts', setDebts, id, d, 'Đã cập nhật công nợ')}
            onDeleteDebt={(id) => deleteLocalCol('debts', setDebts, id, 'Đã xóa công nợ')}
            onSavePromo={(id, d) => saveLocalCol('promos', setPromos, id, d, 'Đã lưu khuyến mãi')}
            onDeletePromo={(id) => deleteLocalCol('promos', setPromos, id, 'Đã xóa khuyến mãi')}
            onSaveBranch={(id, d) => saveLocalCol('branches', setBranches, id, d, 'Đã lưu chi nhánh')}
            onDeleteBranch={(id) => deleteLocalCol('branches', setBranches, id, 'Đã xóa chi nhánh')}
            onSaveSettings={handleSaveSettings}
            onAddAuditLog={handleAddAuditLog}
            onCopy={handleCopy}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsTab
            user={user}
            settings={settings}
            auditLogs={auditLogs}
            currentDeviceId={deviceId}
            onRemoveDevice={handleRemoveDevice}
            onTransferPrimary={handleTransferPrimary}
            onSaveSettings={handleSaveSettings}
            onRegenerateWebhookToken={handleRegenerateWebhookToken}
            onTestWebhook={handleTestWebhook}
            onSwitchAccount={handleSwitchAccount}
            onSignOut={handleSignOut}
            onSaveSecurityPin={handleSaveSecurityPinSynced}
            onCopy={handleCopy}
            onNavigate={setActiveTab}
            onDownloadBackup={handleDownloadBackup}
            onRestoreBackup={handleRestoreBackupFile}
          />
        )}
        {activeTab === 'theme' && (
          <ThemeTab
            settings={settings}
            defaultLogo={logoImg}
            onSaveSettings={handleSaveSettings}
          />
        )}
        {activeTab === 'omnichannel' && (
          <OmnichannelChatTab
            user={user}
            settings={settings}
            services={services}
            onOrderCreated={() => loadLocalShopState(user)}
            onShowToast={showToast}
            onCopy={handleCopy}
          />
        )}
        {activeTab === 'superadmin' && isSuperAdmin && (
          <SuperAdminTab
            localApi={localApi}
            onCopy={handleCopy}
          />
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="mobile-bottom-nav">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              className={`bottom-nav-btn ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <div className="nav-icon-wrap">
                <Icon size={19} />
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Add/Edit Transfer Modal */}
      {transferModal && (
        <div className="modal-backdrop" onClick={() => setTransferModal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--brand-primary)' }}>
                {transferModal === 'new' ? 'Cộng tiền chuyển khoản vào app' : 'Chỉnh sửa giao dịch chuyển khoản'}
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setTransferModal(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmitTransfer}>
              <div className="form-group">
                <label className="form-label">Mã chuyển tiền / Mã giao dịch *</label>
                <input
                  required
                  className="form-input"
                  placeholder="VD: FT2635..."
                  value={transferForm.bankRef}
                  onChange={(e) => setTransferForm({ ...transferForm, bankRef: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Số tiền khách chuyển (VNĐ) *</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  className="form-input tabular-nums"
                  placeholder="179.000"
                  value={transferForm.amount}
                  onChange={(e) =>
                    setTransferForm({ ...transferForm, amount: formatMoneyInputValue(e.target.value) })
                  }
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Tên người chuyển</label>
                  <input
                    className="form-input"
                    placeholder="VD: Chị Hương"
                    value={transferForm.customerName}
                    onChange={(e) => setTransferForm({ ...transferForm, customerName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Ngân hàng chuyển</label>
                  <input
                    className="form-input"
                    placeholder="VD: Vietcombank, MB..."
                    value={transferForm.senderBank}
                    onChange={(e) => setTransferForm({ ...transferForm, senderBank: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Dịch vụ sử dụng</label>
                <input
                  className="form-input"
                  value={transferForm.serviceName}
                  onChange={(e) => setTransferForm({ ...transferForm, serviceName: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Nội dung chuyển khoản</label>
                <input
                  className="form-input"
                  placeholder="VD: HUONG CK GOI DAU"
                  value={transferForm.transferContent}
                  onChange={(e) => setTransferForm({ ...transferForm, transferContent: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                {transferModal === 'new' ? 'Cộng tiền vào app' : 'Lưu thay đổi'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Expense Modal (No Supplier, Direct Product Image Upload) */}
      {expenseModal && (
        <div className="modal-backdrop" onClick={() => setExpenseModal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--danger)' }}>
                {expenseModal === 'new' ? 'Ghi chi phí nhập hàng' : 'Chỉnh sửa chi phí nhập hàng'}
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setExpenseModal(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmitExpense}>
              <div className="form-group">
                <label className="form-label">Tên vật tư *</label>
                <input
                  className="form-input"
                  required
                  placeholder="VD: Dầu gừng, bồ kết & sả"
                  value={expenseForm.title}
                  onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Số tiền chi (VNĐ) *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    className="form-input tabular-nums"
                    placeholder="120.000"
                    value={expenseForm.amount}
                    onChange={(e) =>
                      setExpenseForm({ ...expenseForm, amount: formatMoneyInputValue(e.target.value) })
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Danh mục</label>
                  <select
                    className="form-select"
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Hình ảnh sản phẩm (tùy chọn)</label>
                <label
                  style={{
                    display: 'block',
                    border: '1.5px dashed var(--border-strong)',
                    borderRadius: 'var(--radius-md)',
                    padding: 12,
                    textAlign: 'center',
                    background: 'var(--bg-canvas)',
                    cursor: 'pointer',
                  }}
                >
                  <input type="file" accept="image/*" hidden onChange={handleExpenseImage} />
                  {expenseForm.imageUrl ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                      <img src={expenseForm.imageUrl} alt="Preview" style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover' }} />
                      <button
                        type="button"
                        className="btn btn-danger-soft btn-sm"
                        onClick={(e) => {
                          e.preventDefault();
                          setExpenseForm((prev) => ({ ...prev, imageUrl: '' }));
                        }}
                      >
                        Xóa ảnh
                      </button>
                    </div>
                  ) : (
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Camera size={16} /> Chạm để tải ảnh từ điện thoại / máy tính
                    </span>
                  )}
                </label>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                {expenseModal === 'new' ? 'Lưu khoản chi vật tư' : 'Lưu thay đổi'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Shop Static QR Modal */}
      {showShopQR && (
        <div className="modal-backdrop" onClick={() => setShowShopQR(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--brand-primary)' }}>
                Mã QR {settings.shopName}
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowShopQR(false)}>
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 12px' }}>
              Đưa mã này cho khách quét chuyển khoản nhanh
            </p>
            {shopQRUrl && (
              <img
                src={shopQRUrl}
                alt="QR Huệ Vương Đường"
                style={{ width: '100%', maxWidth: 260, borderRadius: 14, background: '#fff', padding: 8, boxShadow: 'var(--shadow-sm)' }}
              />
            )}
            <div style={{ marginTop: 12, fontSize: 14, fontWeight: 600 }}>
              {bankInfo ? bankInfo.name : settings.bankId} •{' '}
              <span className="tabular-nums">{settings.accountNumber}</span>
              <button
                className="btn btn-ghost btn-sm"
                style={{ marginLeft: 4 }}
                onClick={() => handleCopy(settings.accountNumber, 'Đã sao chép số tài khoản')}
              >
                <Copy size={14} />
              </button>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
              {settings.accountName}
            </div>
          </div>
        </div>
      )}

      {/* Account Menu Modal (Mobile & Quick Switch) */}
      {showAccountMenu && (
        <div className="modal-backdrop" onClick={() => setShowAccountMenu(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--brand-primary)' }}>
                Tài khoản đang đăng nhập
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowAccountMenu(false)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ background: 'var(--bg-canvas)', padding: 14, borderRadius: 'var(--radius-md)', marginBottom: 16 }}>
              <div style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--brand-primary)' }}>
                {user.displayName || 'Chủ cửa hàng'}
              </div>
              <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                {user.email}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button className="btn btn-secondary" style={{ width: '100%' }} onClick={handleSwitchAccount}>
                Đổi tài khoản Google khác
              </button>
              <button
                className="btn btn-danger-soft"
                style={{ width: '100%' }}
                onClick={() => {
                  handleSignOut();
                }}
              >
                <LogOut size={16} /> Đăng xuất khỏi cửa hàng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2-Layer Security Verification Modal for Switching Account */}
      {switchAuthModal && (
        <div
          className="modal-backdrop"
          style={{ alignItems: 'center', padding: 20, zIndex: 155 }}
          onClick={() => setSwitchAuthModal(null)}
        >
          <div
            className="modal-sheet"
            style={{ borderRadius: 'var(--radius-lg)', maxWidth: 420, padding: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={20} color="var(--brand-primary)" />
                <h3 style={{ margin: 0, fontSize: 17.5, fontWeight: 700, color: 'var(--brand-primary)' }}>
                  Bảo mật 2 lớp — Đổi TK ngân hàng
                </h3>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSwitchAuthModal(null)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
              <span className={`badge ${switchAuthModal.step === 1 ? 'badge-success' : 'badge-neutral'}`}>
                Lớp 1: Mã PIN chủ cửa hàng
              </span>
              <span className={`badge ${switchAuthModal.step === 2 ? 'badge-success' : 'badge-neutral'}`}>
                Lớp 2: Xác nhận chính chủ
              </span>
              {switchAuthModal.step === 3 && (
                <span className="badge badge-success">Đổi TK ngân hàng</span>
              )}
            </div>

            {switchAuthError && (
              <div
                style={{
                  background: 'var(--danger-soft)',
                  color: 'var(--danger)',
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 13,
                  marginBottom: 12,
                }}
              >
                {switchAuthError}
              </div>
            )}

            {switchAuthModal.step === 3 ? (
              <form onSubmit={handleSaveNewBankAccount}>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 12px' }}>
                  Xác thực 2 lớp thành công! Nhập thông tin <strong>Tài khoản ngân hàng nhận tiền (VietQR)</strong> mới:
                </p>

                <div className="form-group">
                  <label className="form-label">Ngân hàng nhận tiền (VietQR) *</label>
                  <select
                    className="form-select"
                    value={newBankForm.bankId}
                    onChange={(e) => setNewBankForm((p) => ({ ...p, bankId: e.target.value }))}
                  >
                    {VIETQR_BANKS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Số tài khoản *</label>
                  <input
                    className="form-input tabular-nums"
                    required
                    placeholder="VD: 9866606791"
                    value={newBankForm.accountNumber}
                    onChange={(e) => setNewBankForm((p) => ({ ...p, accountNumber: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Tên chủ tài khoản (không dấu) *</label>
                  <input
                    className="form-input"
                    required
                    placeholder="VD: NGUYEN DUY THIEN"
                    value={newBankForm.accountName}
                    onChange={(e) => setNewBankForm((p) => ({ ...p, accountName: e.target.value.toUpperCase() }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Hoặc tải ảnh mã QR ngân hàng lên (tùy chọn)</label>
                  <label
                    style={{
                      display: 'block',
                      border: '1.5px dashed var(--border-strong)',
                      borderRadius: 'var(--radius-md)',
                      padding: 12,
                      textAlign: 'center',
                      background: 'var(--bg-canvas)',
                      cursor: 'pointer',
                    }}
                  >
                    <input type="file" accept="image/*" hidden onChange={handleBankQrUpload} />
                    {newBankForm.customQrImage ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                        <img
                          src={newBankForm.customQrImage}
                          alt="QR đã tải lên"
                          style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--border-hairline)' }}
                        />
                        <button
                          type="button"
                          className="btn btn-danger-soft btn-sm"
                          onClick={(e) => {
                            e.preventDefault();
                            setNewBankForm((p) => ({ ...p, customQrImage: '' }));
                          }}
                        >
                          Xóa ảnh QR
                        </button>
                      </div>
                    ) : (
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <Camera size={16} /> Chạm để tải ảnh QR từ điện thoại / máy tính
                      </span>
                    )}
                  </label>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setSwitchAuthModal(null)}>
                    Huỷ
                  </button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 2 }}>
                    Lưu tài khoản ngân hàng mới
                  </button>
                </div>
              </form>
            ) : switchAuthModal.step === 1 ? (
              <form onSubmit={handleVerifySwitchStep1}>
                {!switchAuthModal.hasPin ? (
                  <>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 12px' }}>
                      Lần đầu sử dụng: vui lòng tạo <strong>Mã PIN bảo mật 6 số</strong> để bảo vệ thao tác đổi tài khoản.
                    </p>
                    <div className="form-group">
                      <label className="form-label">Tạo Mã PIN mới (6 chữ số) *</label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        className="form-input tabular-nums"
                        placeholder="••••••"
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Nhập lại Mã PIN *</label>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        className="form-input tabular-nums"
                        placeholder="••••••"
                        value={pinConfirmInput}
                        onChange={(e) => setPinConfirmInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      />
                    </div>
                  </>
                ) : (
                  <div className="form-group">
                    <label className="form-label">Nhập Mã PIN bảo mật (6 số) *</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      autoFocus
                      className="form-input tabular-nums"
                      placeholder="••••••"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                  </div>
                )}
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setSwitchAuthModal(null)}>
                    Huỷ
                  </button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 2 }}>
                    Tiếp tục (Sang lớp 2)
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleGoogleReauthSwitch}>
                <div className="form-group">
                  <label className="form-label">Email đăng nhập chủ cửa hàng (khóa cố định)</label>
                  <input
                    type="email"
                    className="form-input"
                    readOnly
                    disabled
                    style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)', cursor: 'not-allowed' }}
                    value={user?.email || ''}
                  />
                </div>

                {!isFirebaseConfigured && user?.uid !== 'demo-local' && (
                  <div className="form-group">
                    <label className="form-label">Mật khẩu tài khoản đăng ký *</label>
                    <input
                      type="password"
                      className="form-input"
                      placeholder="Nhập mật khẩu để xác nhận chính chủ"
                      value={reauthPassword}
                      onChange={(e) => setReauthPassword(e.target.value)}
                    />
                  </div>
                )}

                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: 1.45 }}>
                  {isFirebaseConfigured
                    ? 'Chọn 1 trong 2 cách để xác nhận chính chủ trước khi đổi tài khoản:'
                    : 'Xác nhận mật khẩu chính chủ trước khi đổi tài khoản:'}
                </p>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: '100%', marginBottom: 10 }}
                  disabled={switchAuthModal.verifying}
                >
                  <ShieldCheck size={17} />{' '}
                  {switchAuthModal.verifying
                    ? 'Đang xác nhận...'
                    : isFirebaseConfigured
                      ? 'Xác nhận qua Google (trên điện thoại / máy khác)'
                      : user?.uid === 'demo-local'
                        ? 'Xác nhận đổi tài khoản (Xem thử)'
                        : 'Xác nhận bằng Mật khẩu tài khoản'}
                </button>

                <div id="recaptcha-switch" />
                {isFirebaseConfigured &&
                  (switchAuthModal.smsSent ? (
                  <div style={{ marginBottom: 12 }}>
                    <div className="form-group" style={{ marginBottom: 8 }}>
                      <label className="form-label">Nhập mã SMS 6 số đã gửi về {user?.phoneNumber || settings?.ownerPhone} *</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        className="form-input tabular-nums"
                        placeholder="••••••"
                        value={switchSmsCode}
                        onChange={(e) => setSwitchSmsCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ width: '100%' }}
                      disabled={switchAuthModal.verifying}
                      onClick={handleVerifySwitchSmsOtp}
                    >
                      <Smartphone size={17} /> Xác nhận mã SMS để đổi tài khoản
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ width: '100%', marginBottom: 12 }}
                    disabled={switchAuthModal.sendingSms}
                    onClick={handleSendSwitchSmsOtp}
                  >
                    <Smartphone size={17} />{' '}
                    {switchAuthModal.sendingSms
                      ? 'Đang gửi SMS OTP...'
                      : `Cách 2: Xác thực SMS điện thoại (${user?.phoneNumber || settings?.ownerPhone || 'Chưa có SĐT'})`}
                  </button>
                ))}

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => setSwitchAuthModal((prev) => ({ ...prev, step: 1 }))}
                  >
                    Quay lại
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ flex: 1 }}
                    onClick={() => setSwitchAuthModal(null)}
                  >
                    Đóng
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Incoming Cross-Device Approval Modal */}
      {((settings?.switchRequest?.status === 'pending' &&
        settings.switchRequest.fromDeviceId !== deviceId) ||
        localIncomingSwitchReq) && (
          <div className="modal-backdrop" style={{ alignItems: 'center', padding: 20, zIndex: 160 }}>
            <div className="modal-sheet" style={{ borderRadius: 'var(--radius-lg)', maxWidth: 380, padding: 24, textAlign: 'center' }}>
              <ShieldCheck size={32} color="var(--brand-primary)" style={{ marginBottom: 8 }} />
              <h3 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 700, color: 'var(--brand-primary)' }}>
                Yêu cầu đổi tài khoản từ máy khác
              </h3>
              <p style={{ margin: '0 0 18px', fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Thiết bị <strong>{(settings?.switchRequest || localIncomingSwitchReq)?.fromLabel || 'Thiết bị khác'}</strong> đang yêu cầu xác nhận bảo mật 2 lớp để đổi tài khoản cho <strong>{user?.email}</strong>.
              </p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-danger-soft"
                  style={{ flex: 1 }}
                  onClick={() => handleRespondSwitchRequest(false)}
                >
                  Từ chối
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => handleRespondSwitchRequest(true)}
                >
                  Cho phép
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Centered In-App Confirmation Modal */}
      {confirmDialog && (
        <div
          className="modal-backdrop"
          style={{ alignItems: 'center', padding: 20, zIndex: 150 }}
          onClick={() => setConfirmDialog(null)}
        >
          <div
            className="modal-sheet"
            style={{ borderRadius: 'var(--radius-lg)', maxWidth: 380, padding: 24, textAlign: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 700, color: 'var(--brand-primary)' }}>
              {confirmDialog.title}
            </h3>
            <p style={{ margin: '0 0 20px', fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {confirmDialog.message}
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1 }}
                onClick={() => setConfirmDialog(null)}
              >
                Huỷ
              </button>
              <button
                type="button"
                className="btn btn-danger-soft"
                style={{ flex: 1, fontWeight: 700 }}
                onClick={() => {
                  const fn = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  fn?.();
                }}
              >
                {confirmDialog.confirmLabel || 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}

      {ownerUnlockModal && (
        <div className="modal-backdrop" onClick={() => setOwnerUnlockModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 380 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={18} color="var(--brand-primary)" /> Xác thực về quyền Chủ
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setOwnerUnlockModal(false)}>
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 12px' }}>
              Nhập <strong>Mật khẩu tài khoản Chủ</strong> (hoặc Mã PIN bảo mật 6 số) để thoát ca nhân viên và mở lại toàn quyền.
              {user?.uid === 'demo-local' && ' (Bản xem trước nhập: 123456)'}
            </p>
            <form onSubmit={handleVerifyOwnerUnlock}>
              <input
                type="password"
                className="form-input"
                placeholder="Nhập mật khẩu Chủ / Mã PIN"
                value={ownerUnlockPass}
                onChange={(e) => setOwnerUnlockPass(e.target.value)}
                autoFocus
                style={{ marginBottom: 10 }}
              />
              {ownerUnlockErr && (
                <div style={{ fontSize: 12.5, color: 'var(--danger)', marginBottom: 10 }}>{ownerUnlockErr}</div>
              )}
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setOwnerUnlockModal(false)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={ownerUnlockLoading}>
                  {ownerUnlockLoading ? 'Đang kiểm tra...' : 'Mở quyền Chủ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <SaasUpgradeModal
        open={
          showUpgradeModal ||
          Boolean(
            subscription &&
              !isSuperAdmin &&
              user?.uid !== 'demo-local' &&
              (subscription.status === 'expired' || subscription.status === 'suspended')
          )
        }
        locked={Boolean(
          subscription &&
            !isSuperAdmin &&
            user?.uid !== 'demo-local' &&
            (subscription.status === 'expired' || subscription.status === 'suspended')
        )}
        user={user}
        subscription={subscription}
        onClose={() => setShowUpgradeModal(false)}
        onRefreshState={() => loadLocalShopState(user)}
        onSignOut={handleSignOut}
        onCopy={handleCopy}
      />

      <AiSupportBot activeTab={activeTab} onNavigateTab={setActiveTab} isStaffShift={Boolean(activeStaff)} />

      {/* Global Quick Search Modal (Ctrl + K) */}
      {quickSearchOpen && (
        <div className="modal-backdrop" onClick={() => setQuickSearchOpen(false)} style={{ alignItems: 'flex-start', paddingTop: 64 }}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 10, borderBottom: '1px solid var(--border-hairline)', marginBottom: 10 }}>
              <Search size={18} color="var(--brand-primary)" />
              <input
                autoFocus
                className="form-input"
                style={{ border: 'none', padding: '4px 6px', boxShadow: 'none', flex: 1 }}
                placeholder="Gõ tên sản phẩm, SĐT khách, mã vận đơn hoặc tên mục..."
                value={quickSearchQuery}
                onChange={(e) => setQuickSearchQuery(e.target.value)}
              />
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQuickSearchOpen(false)}>
                <X size={17} />
              </button>
            </div>
            <div style={{ maxHeight: '55vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {(() => {
                const q = quickSearchQuery.trim().toLowerCase();
                const results = [];
                for (const nav of visibleNavItems) {
                  if (!q || nav.label.toLowerCase().includes(q)) {
                    results.push({ type: 'Mục chức năng', title: nav.label, sub: 'Mở nhanh', tab: nav.id });
                  }
                }
                if (q) {
                  for (const s of services.filter((x) => `${x.name}`.toLowerCase().includes(q)).slice(0, 4)) {
                    results.push({ type: 'Sản phẩm', title: s.name, sub: formatVND(s.price), tab: 'pos' });
                  }
                  for (const c of customers.filter((x) => `${x.name} ${x.phone}`.toLowerCase().includes(q)).slice(0, 4)) {
                    results.push({ type: 'Khách hàng', title: `${c.name} (${c.phone || ''})`, sub: `${c.points || 0} điểm`, tab: 'customers' });
                  }
                  for (const sh of shipments.filter((x) => `${x.trackingCode} ${x.customerName} ${x.customerPhone}`.toLowerCase().includes(q)).slice(0, 4)) {
                    results.push({ type: 'Vận đơn', title: `${sh.trackingCode} • ${sh.customerName}`, sub: `${sh.carrier} • COD ${formatVND(sh.codAmount)}`, tab: 'shipping' });
                  }
                  for (const t of transfers.filter((x) => `${x.customerName} ${x.serviceName}`.toLowerCase().includes(q)).slice(0, 4)) {
                    results.push({ type: 'Giao dịch / Đơn', title: `${t.customerName || 'Khách'} — ${t.serviceName}`, sub: formatVND(t.amount), tab: 'bank' });
                  }
                }
                if (results.length === 0) {
                  return <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>Không tìm thấy kết quả phù hợp.</div>;
                }
                return results.slice(0, 14).map((r, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveTab(r.tab);
                      setQuickSearchOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '9px 12px',
                      borderRadius: 10,
                      border: '1px solid var(--border-hairline)',
                      background: '#fff',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>{r.title}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{r.type}</div>
                    </div>
                    <span className="badge badge-neutral">{r.sub}</span>
                  </button>
                ));
              })()}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
