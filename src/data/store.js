export const VIETQR_BANKS = [
  { id: 'TCB', name: 'Techcombank' },
  { id: 'MB', name: 'MB Bank (Quân Đội)' },
  { id: 'VCB', name: 'Vietcombank' },
  { id: 'BIDV', name: 'BIDV' },
  { id: 'ACB', name: 'ACB (Á Châu)' },
  { id: 'VPB', name: 'VPBank' },
  { id: 'TPB', name: 'TPBank' },
  { id: 'VBA', name: 'Agribank' },
];

export const APP_THEMES = [
  {
    id: 'sapphire-saas',
    name: 'Sapphire Hiện Đại (Mặc định)',
    desc: 'Chuẩn SaaS doanh nghiệp: nền sáng sạch, xanh Sapphire & chữ rõ nét',
    colors: ['#F4F6F8', '#0066FF', '#182537'],
    vars: {
      '--bg-canvas': '#F4F6F8',
      '--bg-subtle': '#F1F5F9',
      '--bg-hover': '#E2E8F0',
      '--brand-primary': '#0066FF',
      '--brand-primary-hover': '#0052CC',
      '--brand-primary-soft': '#EFF6FF',
      '--brand-accent': '#0EA5E9',
      '--brand-accent-soft': '#F0F9FF',
      '--text-primary': '#0F172A',
      '--text-secondary': '#475569',
      '--text-muted': '#64748B',
      '--border-hairline': '#E2E8F0',
      '--border-strong': '#CBD5E1',
    },
  },
  {
    id: 'emerald-pro',
    name: 'Ngọc Lục Bảo SaaS',
    desc: 'Nền trắng thoáng mắt, xanh Emerald tươi mới & hiện đại',
    colors: ['#F4F7F6', '#059669', '#0F766E'],
    vars: {
      '--bg-canvas': '#F4F7F6',
      '--bg-subtle': '#ECFDF5',
      '--bg-hover': '#D1FAE5',
      '--brand-primary': '#059669',
      '--brand-primary-hover': '#047857',
      '--brand-primary-soft': '#ECFDF5',
      '--brand-accent': '#0D9488',
      '--brand-accent-soft': '#F0FDFA',
      '--text-primary': '#0F172A',
      '--text-secondary': '#475569',
      '--text-muted': '#64748B',
      '--border-hairline': '#E2E8F0',
      '--border-strong': '#CBD5E1',
    },
  },
  {
    id: 'herbal-gold',
    name: 'Thảo Mộc Hoàng Kim',
    desc: 'Sáng ấm, xanh thảo dược & vàng đồng sang trọng',
    colors: ['#FAF7F2', '#2B5B32', '#B8863B'],
    vars: {
      '--bg-canvas': '#FAF7F2',
      '--bg-subtle': '#EFF4EE',
      '--bg-hover': '#E1ECE0',
      '--brand-primary': '#2B5B32',
      '--brand-primary-hover': '#1E4223',
      '--brand-primary-soft': '#E9F3EA',
      '--brand-accent': '#B8863B',
      '--brand-accent-soft': '#FBF4E6',
      '--text-primary': '#1E293B',
      '--text-secondary': '#475569',
      '--text-muted': '#64748B',
      '--border-hairline': '#E2E8F0',
      '--border-strong': '#CBD5E1',
    },
  },
  {
    id: 'crimson-gold',
    name: 'Đỏ Ruby Sang Trọng',
    desc: 'Nền trắng sạch, đỏ Ruby nổi bật & tinh tế',
    colors: ['#F8FAFC', '#DC2626', '#F59E0B'],
    vars: {
      '--bg-canvas': '#F8FAFC',
      '--bg-subtle': '#FEF2F2',
      '--bg-hover': '#FEE2E2',
      '--brand-primary': '#DC2626',
      '--brand-primary-hover': '#B91C1C',
      '--brand-primary-soft': '#FEF2F2',
      '--brand-accent': '#D97706',
      '--brand-accent-soft': '#FFFBEB',
      '--text-primary': '#0F172A',
      '--text-secondary': '#475569',
      '--text-muted': '#64748B',
      '--border-hairline': '#E2E8F0',
      '--border-strong': '#CBD5E1',
    },
  },
];

export function getSavedThemeId() {
  try {
    return localStorage.getItem('hvd_theme_v2') || 'sapphire-saas';
  } catch {
    return 'sapphire-saas';
  }
}

export function applyTheme(themeId) {
  const theme = APP_THEMES.find((t) => t.id === themeId) || APP_THEMES[0];
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    Object.entries(theme.vars).forEach(([k, v]) => root.style.setProperty(k, v));
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', '#182537');
  }
  try {
    localStorage.setItem('hvd_theme_v2', theme.id);
  } catch {}
  return theme.id;
}

function pinKey(uid) {
  return uid ? `hvd_pin_${uid}` : 'hvd_security_pin_hash';
}

export async function hashSecurityPin(pin) {
  const text = `hvd_pin_${String(pin).trim()}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return btoa(text);
}

export function hasSecurityPin(uid, remoteHash = '') {
  if (remoteHash) return true;
  try {
    return Boolean(localStorage.getItem(pinKey(uid)) || localStorage.getItem('hvd_security_pin_hash'));
  } catch {
    return false;
  }
}

export async function saveSecurityPin(pin, uid) {
  const hash = await hashSecurityPin(pin);
  try {
    localStorage.setItem(pinKey(uid), hash);
  } catch {}
  return hash;
}

export async function verifySecurityPin(pin, uid, remoteHash = '') {
  try {
    const saved = remoteHash || localStorage.getItem(pinKey(uid)) || localStorage.getItem('hvd_security_pin_hash');
    if (!saved) return false;
    const hash = await hashSecurityPin(pin);
    return saved === hash;
  } catch {
    return false;
  }
}

export const SERVICE_CATEGORIES = [
  'Sản phẩm bán lẻ',
  'Combo / Định lượng',
  'Dịch vụ',
  'Thực phẩm / Đồ uống',
  'Mỹ phẩm / Làm đẹp',
  'Thời trang / Phụ kiện',
  'Sức khỏe / Dược phẩm',
  'Khác',
];

export const EXPENSE_CATEGORIES = [
  'Nhập hàng hóa / nguyên liệu',
  'Bao bì & Đóng gói',
  'Trang thiết bị',
  'Điện nước & Mặt bằng',
];

export const DEFAULT_SETTINGS = {
  shopName: 'Quản lý bán hàng thông minh',
  slogan: 'Giải pháp bán hàng, kho vận & tài chính toàn diện',
  bankId: '',
  accountNumber: '',
  accountName: '',
};

export const DEFAULT_SERVICES = [
  {
    name: 'Bài thuốc Tứ Vật Thang — Bổ Huyết (1 thang)',
    duration: '100g khô',
    price: 85000,
    importPrice: 48000,
    dryWeight: 100,
    category: 'Thuốc thang',
    ingredients: [
      { name: 'Thục địa (củ sấy khô)', grams: 30, importPricePerKg: 170000, sellPricePerKg: 260000 },
      { name: 'Đương quy (thái lát khô)', grams: 25, importPricePerKg: 240000, sellPricePerKg: 380000 },
      { name: 'Bạch thược (thái lát khô)', grams: 25, importPricePerKg: 210000, sellPricePerKg: 320000 },
      { name: 'Xuyên khung (thái lát khô)', grams: 20, importPricePerKg: 230000, sellPricePerKg: 350000 },
    ],
  },
  {
    name: 'Bài thuốc Độc Hoạt Tang Ký Sinh — Xương Khớp (1 thang)',
    duration: '130g khô',
    price: 115000,
    importPrice: 65000,
    dryWeight: 130,
    category: 'Bài thuốc gia truyền',
    ingredients: [
      { name: 'Độc hoạt (rễ khô thái lát)', grams: 15, importPricePerKg: 210000, sellPricePerKg: 330000 },
      { name: 'Tang ký sinh (cành lá khô)', grams: 20, importPricePerKg: 110000, sellPricePerKg: 180000 },
      { name: 'Đỗ trọng (vỏ khô)', grams: 15, importPricePerKg: 160000, sellPricePerKg: 250000 },
      { name: 'Ngưu tất Nam (rễ khô)', grams: 15, importPricePerKg: 110000, sellPricePerKg: 180000 },
      { name: 'Đương quy (thái lát khô)', grams: 15, importPricePerKg: 240000, sellPricePerKg: 380000 },
      { name: 'Bạch thược (thái lát khô)', grams: 15, importPricePerKg: 210000, sellPricePerKg: 320000 },
      { name: 'Thục địa (củ sấy khô)', grams: 15, importPricePerKg: 170000, sellPricePerKg: 260000 },
      { name: 'Xuyên khung (thái lát khô)', grams: 10, importPricePerKg: 230000, sellPricePerKg: 350000 },
      { name: 'Chích thảo (cam thảo chích)', grams: 10, importPricePerKg: 120000, sellPricePerKg: 185000 },
    ],
  },
  {
    name: 'Bài thuốc Bổ Trung Ích Khí (1 thang)',
    duration: '120g khô',
    price: 95000,
    importPrice: 54000,
    dryWeight: 120,
    category: 'Thuốc thang',
    ingredients: [
      { name: 'Hoàng kỳ sao (thái lát khô)', grams: 25, importPricePerKg: 160000, sellPricePerKg: 250000 },
      { name: 'Đảng sâm (rễ khô)', grams: 20, importPricePerKg: 280000, sellPricePerKg: 420000 },
      { name: 'Bạch truật (thái lát khô)', grams: 20, importPricePerKg: 130000, sellPricePerKg: 200000 },
      { name: 'Đương quy (thái lát khô)', grams: 15, importPricePerKg: 240000, sellPricePerKg: 380000 },
      { name: 'Trần bì (vỏ quýt khô)', grams: 15, importPricePerKg: 65000, sellPricePerKg: 105000 },
      { name: 'Chích thảo (cam thảo chích)', grams: 15, importPricePerKg: 120000, sellPricePerKg: 185000 },
      { name: 'Gừng khô (can khương)', grams: 10, importPricePerKg: 80000, sellPricePerKg: 125000 },
    ],
  },
  {
    name: 'Khám bệnh & Bắt mạch Đông y',
    duration: '30 phút',
    price: 100000,
    importPrice: 0,
    dryWeight: 0,
    category: 'Khám & Tư vấn',
  },
  {
    name: 'Châm cứu & Xoa bóp bấm huyệt',
    duration: '45 phút',
    price: 180000,
    importPrice: 0,
    dryWeight: 0,
    category: 'Châm cứu - Bấm huyệt',
  },
  {
    name: 'Công sắc thuốc & Đóng túi chân không',
    duration: '1 thang',
    price: 20000,
    importPrice: 5000,
    dryWeight: 0,
    category: 'Cao - Hoàn - Tán',
  },
];

export const DEFAULT_SUPPLIES = [
  // Nhóm Bổ Khí Huyết & Hoạt Huyết (Trang 1)
  { name: 'Đương quy (thái lát khô)', stock: 1000, minStock: 300, unit: 'g', importPricePerKg: 240000, sellPricePerKg: 380000, imageUrl: '/herbs/duong-quy.jpg' },
  { name: 'Hoàng kỳ sao (thái lát khô)', stock: 1000, minStock: 300, unit: 'g', importPricePerKg: 160000, sellPricePerKg: 250000, imageUrl: '/herbs/hoang-ky.jpg' },
  { name: 'Đảng sâm (rễ khô)', stock: 1000, minStock: 300, unit: 'g', importPricePerKg: 280000, sellPricePerKg: 420000, imageUrl: '/herbs/dang-sam.jpg' },
  { name: 'Bạch truật (thái lát khô)', stock: 1000, minStock: 300, unit: 'g', importPricePerKg: 130000, sellPricePerKg: 200000, imageUrl: '/herbs/bach-truat.jpg' },
  { name: 'Thục địa (củ sấy khô)', stock: 1500, minStock: 300, unit: 'g', importPricePerKg: 170000, sellPricePerKg: 260000, imageUrl: '/herbs/thuc-dia.jpg' },
  { name: 'Bạch thược (thái lát khô)', stock: 1000, minStock: 300, unit: 'g', importPricePerKg: 210000, sellPricePerKg: 320000, imageUrl: '/herbs/bach-thuoc.jpg' },
  { name: 'Xuyên khung (thái lát khô)', stock: 2000, minStock: 400, unit: 'g', importPricePerKg: 230000, sellPricePerKg: 350000, imageUrl: '/herbs/xuyen-khung.jpg' },
  { name: 'Kỷ tử ăn (khô)', stock: 1000, minStock: 300, unit: 'g', importPricePerKg: 160000, sellPricePerKg: 240000, imageUrl: '/herbs/ky-tu.jpg' },
  { name: 'Hồng hoa (khô)', stock: 1000, minStock: 200, unit: 'g', importPricePerKg: 300000, sellPricePerKg: 460000, imageUrl: '/herbs/hong-hoa.jpg' },
  { name: 'Đào nhân (khô)', stock: 1000, minStock: 200, unit: 'g', importPricePerKg: 150000, sellPricePerKg: 230000, imageUrl: '/herbs/dao-nhan.jpg' },
  // Nhóm Mạnh Gân Cốt - Xương Khớp (Trang 1 & bổ sung)
  { name: 'Đỗ trọng (vỏ khô)', stock: 2000, minStock: 400, unit: 'g', importPricePerKg: 160000, sellPricePerKg: 250000, imageUrl: '/herbs/do-trong.jpg' },
  { name: 'Ngưu tất Nam (rễ khô)', stock: 2000, minStock: 400, unit: 'g', importPricePerKg: 110000, sellPricePerKg: 180000, imageUrl: '/herbs/nguu-tat.jpg' },
  { name: 'Tục đoạn (rễ khô)', stock: 2000, minStock: 400, unit: 'g', importPricePerKg: 130000, sellPricePerKg: 200000, imageUrl: '/herbs/tuc-doan.jpg' },
  { name: 'Độc hoạt (rễ khô thái lát)', stock: 1800, minStock: 400, unit: 'g', importPricePerKg: 210000, sellPricePerKg: 330000, imageUrl: '/herbs/doc-hoat.jpg' },
  { name: 'Tang ký sinh (cành lá khô)', stock: 3000, minStock: 500, unit: 'g', importPricePerKg: 110000, sellPricePerKg: 180000, imageUrl: '/herbs/tang-ky-sinh.jpg' },
  { name: 'Kê huyết đằng (thân lát khô)', stock: 4000, minStock: 600, unit: 'g', importPricePerKg: 80000, sellPricePerKg: 130000, imageUrl: '/herbs/ke-huyet-dang.jpg' },
  { name: 'Cốt toái bổ (thân rễ khô)', stock: 2500, minStock: 500, unit: 'g', importPricePerKg: 95000, sellPricePerKg: 150000, imageUrl: '/herbs/cot-toai-bo.jpg' },
  // Nhóm An Thần - Hóa Đàm - Thanh Nhiệt (Trang 2)
  { name: 'Bạch chỉ (khô)', stock: 1000, minStock: 200, unit: 'g', importPricePerKg: 80000, sellPricePerKg: 130000, imageUrl: '/herbs/bach-chi.jpg' },
  { name: 'Phụ tử chế (khô)', stock: 500, minStock: 100, unit: 'g', importPricePerKg: 210000, sellPricePerKg: 320000, imageUrl: '/herbs/phu-tu-che.jpg' },
  { name: 'Hoạt thạch (bột/khoáng)', stock: 1000, minStock: 200, unit: 'g', importPricePerKg: 55000, sellPricePerKg: 90000, imageUrl: '/herbs/hoat-thach.jpg' },
  { name: 'Đậu xanh nguyên hạt (khô)', stock: 2000, minStock: 500, unit: 'g', importPricePerKg: 38000, sellPricePerKg: 55000, imageUrl: '/herbs/dau-xanh.jpg' },
  { name: 'Hạt sen (khô)', stock: 1000, minStock: 300, unit: 'g', importPricePerKg: 130000, sellPricePerKg: 200000, imageUrl: '/herbs/hat-sen.jpg' },
  { name: 'Viễn chí (khô)', stock: 800, minStock: 200, unit: 'g', importPricePerKg: 280000, sellPricePerKg: 430000, imageUrl: '/herbs/vien-chi.jpg' },
  { name: 'Táo nhân (toan táo nhân)', stock: 800, minStock: 200, unit: 'g', importPricePerKg: 260000, sellPricePerKg: 400000, imageUrl: '/herbs/tao-nhan.jpg' },
  { name: 'Phục linh (bạch phục linh)', stock: 1500, minStock: 300, unit: 'g', importPricePerKg: 115000, sellPricePerKg: 180000, imageUrl: '/herbs/phuc-linh.jpg' },
  { name: 'Chỉ thực (khô)', stock: 1000, minStock: 200, unit: 'g', importPricePerKg: 95000, sellPricePerKg: 150000, imageUrl: '/herbs/chi-thuc.jpg' },
  { name: 'Trần bì (vỏ quýt khô)', stock: 1200, minStock: 300, unit: 'g', importPricePerKg: 65000, sellPricePerKg: 105000, imageUrl: '/herbs/tran-bi.jpg' },
  { name: 'Chích thảo (cam thảo chích)', stock: 1500, minStock: 300, unit: 'g', importPricePerKg: 120000, sellPricePerKg: 185000, imageUrl: '/herbs/chich-thao.jpg' },
  { name: 'Bán hạ chế (chế gừng)', stock: 1000, minStock: 200, unit: 'g', importPricePerKg: 130000, sellPricePerKg: 200000, imageUrl: '/herbs/ban-ha-che.jpg' },
  { name: 'Gừng khô (can khương)', stock: 1000, minStock: 200, unit: 'g', importPricePerKg: 80000, sellPricePerKg: 125000, imageUrl: '/herbs/gung-kho.jpg' },
  { name: 'Trúc nhự (khô)', stock: 1000, minStock: 200, unit: 'g', importPricePerKg: 95000, sellPricePerKg: 150000, imageUrl: '/herbs/truc-nhu.jpg' },
];

export function calcDryWeightPrice(weightGrams, pricePerKg) {
  const w = Number(weightGrams) || 0;
  const p = Number(pricePerKg) || 0;
  return Math.round((w * p) / 1000);
}

export function formatDots(n) {
  const num = Math.round(Number(n) || 0);
  return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatVND(amount) {
  return formatDots(amount) + '₫';
}

export function parseMoney(str) {
  return Number(String(str ?? '').replace(/[^\d]/g, '')) || 0;
}

export function formatMoneyInputValue(val) {
  const raw = String(val ?? '').replace(/[^\d]/g, '');
  return raw ? raw.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
}

export function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())} • ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function isSameDay(iso, date = new Date()) {
  if (!iso) return false;
  const d = new Date(iso);
  return (
    d.getFullYear() === date.getFullYear() &&
    d.getMonth() === date.getMonth() &&
    d.getDate() === date.getDate()
  );
}

export function isWithinDays(iso, days) {
  if (!iso) return false;
  return Date.now() - new Date(iso).getTime() <= days * 24 * 3600 * 1000;
}

export function getVietQRUrl({ bankId, accountNumber, accountName, amount, addInfo }) {
  if (!bankId || !accountNumber) return '';
  const cleanAcc = accountNumber.replace(/\s+/g, '');
  const params = new URLSearchParams();
  if (amount > 0) params.set('amount', String(Math.round(amount)));
  if (addInfo) params.set('addInfo', addInfo.slice(0, 50));
  if (accountName) params.set('accountName', accountName);
  return `https://img.vietqr.io/image/${bankId}-${cleanAcc}-compact2.png?${params.toString()}`;
}

export function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp ảnh không hợp lệ'));
      img.onload = () => {
        const maxDim = 480;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export function exportTransactionsCSV(transfers, expenses) {
  const headers = ['Loại', 'Thời gian', 'Mã CK', 'Người chuyển', 'Ngân hàng chuyển', 'Nội dung', 'Số tiền (VND)'];
  const rows = [
    ...transfers.map((i) => [
      i.source === 'webhook' ? 'THU CK TỰ ĐỘNG' : 'THU CK',
      formatDateTime(i.createdAt),
      i.bankRef || '',
      i.customerName || 'Khách chuyển khoản',
      i.senderBank || '',
      i.serviceName || i.transferContent,
      i.amount,
    ]),
    ...expenses.map((e) => [
      'CHI VẬT TƯ',
      formatDateTime(e.createdAt),
      '',
      '',
      e.category,
      e.title,
      -Math.abs(e.amount),
    ]),
  ];

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `so-quy-hue-vuong-duong-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const BANK_SMS_KEYWORDS = [
  ['Vietcombank', /\b(vietcombank|vcb|mbvcb)\b/i],
  ['Techcombank', /\b(techcombank|tcb)\b/i],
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
  ['MoMo', /\b(momo)\b/i],
  ['ZaloPay', /\b(zalopay)\b/i],
];

function detectBankLabel(text) {
  for (const [label, regex] of BANK_SMS_KEYWORDS) {
    if (regex.test(text)) return label;
  }
  return '';
}

function detectSenderFromText(text) {
  const m =
    text.match(/\bCT\s+tu\s+[A-Z0-9]+\s+([A-Za-zÀ-ỹ\s]{2,50}?)\s+toi\b/i) ||
    text.match(/\.([A-Za-zÀ-ỹ][A-Za-zÀ-ỹ\s]{3,45}?)\s+(?:chuyen|chuyển)\s+tien\b/i) ||
    text.match(/(?:người chuyển|nguoi chuyen|từ|tu|sender|from)\s*[:\-]\s*([A-Za-zÀ-ỹ0-9\s]{2,50}?)(?=\s*(?:-|–|\(|,|tại|tai|vào|vao|số|so|tk|nd|nội dung|noi dung|vcb|mb|bidv|acb|tpb|vpb|techcombank|vietcombank|vietinbank|sacombank|agribank|$))/i) ||
    text.match(/(?:Ref|ND|Nội dung)[:\s]+([A-ZÀ-Ỹ][A-ZÀ-Ỹ\s]{3,35}?)(?=\s+(?:chuyen|ck|thanh|mua|don|thuoc|$))/i) ||
    text.match(/^([A-ZÀ-Ỹ][A-ZÀ-Ỹ\s]{3,40})\s+(?:chuyển|chuyen|ck)\b/i);
  return m && m[1] ? m[1].trim().replace(/\s+/g, ' ') : '';
}

/**
 * Parse one or multiple pasted bank SMS/notification lines into structured transfer candidates.
 */
export function parseBankSmsLines(rawText) {
  if (!rawText || !rawText.trim()) return [];
  const lines = rawText
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line, idx) => {
    const isDebit =
      /\-\s*(?:VND|VNĐ|đ|d)?\s*[\d.,]+/i.test(line) &&
      !/\+\s*(?:VND|VNĐ|đ|d)?\s*[\d.,]+/i.test(line);

    const amtMatch =
      line.match(/\+\s*(?:VND|VNĐ|đ|d)?\s*([\d.,]+)/i) ||
      line.match(/(?:nhận|nhan|cộng|cong|biến động|bien dong|so tien|số tiền)\s*[:+]?\s*([\d.,]+)\s*(?:VND|VNĐ|đ|d)\b/i) ||
      line.match(/([\d.,]{4,})\s*(?:VND|VNĐ|đ)\b/i);

    const amount = amtMatch ? Number(amtMatch[1].replace(/[.,]/g, '')) : 0;
    const refMatch = line.match(/\b(FT\d{6,}|MB\d{6,}|VCB\d{6,}|REF[:\s]*[A-Z0-9]{5,})/i);
    const bankRef = refMatch
      ? refMatch[1].replace(/^REF[:\s]*/i, '').toUpperCase()
      : `SMS${Date.now().toString().slice(-6)}${idx}`;

    const senderBank = detectBankLabel(line);
    const customerName = detectSenderFromText(line) || 'Khách chuyển khoản';

    const contentMatch = line.match(/(?:Ref|ND|Nội dung|noi dung)\s*[:\-]?\s*(.+)$/i);
    const transferContent = (contentMatch ? contentMatch[1] : line).slice(0, 140).trim();

    return {
      id: `parsed-${Date.now()}-${idx}`,
      raw: line,
      isDebit,
      valid: !isDebit && amount >= 1000,
      amount: amount >= 1000 ? amount : 0,
      senderBank,
      customerName,
      serviceName: 'Thuốc thang Đông y',
      transferContent,
      bankRef,
    };
  });
}

export function getCustomerTier(totalSpent = 0) {
  const v = Number(totalSpent) || 0;
  if (v >= 10000000) return { id: 'diamond', label: 'Kim Cương', color: '#0369A1', bg: '#E0F2FE', discountPct: 8 };
  if (v >= 5000000) return { id: 'gold', label: 'Vàng', color: '#B45309', bg: '#FEF3C7', discountPct: 5 };
  if (v >= 2000000) return { id: 'silver', label: 'Bạc', color: '#475569', bg: '#F1F5F9', discountPct: 3 };
  return { id: 'member', label: 'Thành viên', color: '#166534', bg: '#DCFCE7', discountPct: 0 };
}

export function getDaysUntilExpiry(expiryDate) {
  if (!expiryDate) return null;
  const diff = new Date(expiryDate).getTime() - Date.now();
  return Math.ceil(diff / 86400000);
}

export function getDaysInStock(restockedAt) {
  if (!restockedAt) return 0;
  const diff = Date.now() - new Date(restockedAt).getTime();
  return Math.max(0, Math.floor(diff / 86400000));
}

export function formatOrderCode(settings = {}, seq = 1001) {
  const prefix = settings?.orderPrefix ?? '#';
  const suffix = settings?.orderSuffix || '';
  return `${prefix}${seq}${suffix}`;
}

export function estimateShippingQuotes(weightGram = 500, zone = 'inter') {
  const kg = Math.max(0.5, (Number(weightGram) || 500) / 1000);
  const extraSteps = Math.max(0, Math.ceil((kg - 0.5) / 0.5));
  const isLocal = zone === 'local';
  const carriers = [
    { id: 'SPX', name: 'SPX Express', fee: (isLocal ? 16500 : 27000) + extraSteps * (isLocal ? 3000 : 5000), eta: isLocal ? '1 ngày' : '2–3 ngày' },
    { id: 'GHTK', name: 'Giao Hàng Tiết Kiệm', fee: (isLocal ? 18000 : 28000) + extraSteps * (isLocal ? 3000 : 5000), eta: isLocal ? '1 ngày' : '2–3 ngày' },
    { id: 'J&T', name: 'J&T Express', fee: (isLocal ? 17500 : 29000) + extraSteps * (isLocal ? 3500 : 5500), eta: isLocal ? '1–2 ngày' : '2–3 ngày' },
    { id: 'BEST', name: 'BEST Express', fee: (isLocal ? 17000 : 28500) + extraSteps * (isLocal ? 3000 : 5000), eta: isLocal ? '1–2 ngày' : '2–3 ngày' },
    { id: 'GHN', name: 'Giao Hàng Nhanh', fee: (isLocal ? 20000 : 31000) + extraSteps * (isLocal ? 3500 : 5000), eta: isLocal ? 'Trong ngày' : '1–2 ngày' },
    { id: 'VTP', name: 'Viettel Post', fee: (isLocal ? 19000 : 30000) + extraSteps * (isLocal ? 3000 : 4500), eta: isLocal ? '1–2 ngày' : '2–4 ngày' },
    { id: 'VNPOST', name: 'Vietnam Post', fee: (isLocal ? 18500 : 29500) + extraSteps * (isLocal ? 3000 : 4500), eta: isLocal ? '1–2 ngày' : '2–4 ngày' },
  ];
  if (isLocal) {
    carriers.push(
      { id: 'AHAMOVE', name: 'Ahamove (Hỏa tốc)', fee: 26000 + extraSteps * 4000, eta: '1–2 giờ' },
      { id: 'GRAB', name: 'GrabExpress', fee: 28000 + extraSteps * 4500, eta: '30–60 phút' },
      { id: 'GREENSM', name: 'Xanh SM Express', fee: 25000 + extraSteps * 4000, eta: '30–60 phút' }
    );
  }
  return carriers.sort((a, b) => a.fee - b.fee);
}

export const PRINT_PAPER_SIZES = [
  { id: 'K58', label: 'K58 (58mm)', widthCss: '54mm', fontSize: '10.5px', desc: 'Máy in bill mini cầm tay / Bluetooth' },
  { id: 'K80', label: 'K80 (80mm)', widthCss: '76mm', fontSize: '12px', desc: 'Máy in bill nhiệt tiêu chuẩn tại quầy' },
  { id: 'A5', label: 'A5 (148×210)', widthCss: '142mm', fontSize: '12.5px', desc: 'Hóa đơn bán hàng / Phiếu thu chi nửa trang' },
  { id: 'A4', label: 'A4 (210×297)', widthCss: '198mm', fontSize: '13px', desc: 'Hóa đơn VAT / Biên bản bàn giao đầy đủ' },
  { id: 'LABEL', label: 'Tem 50×30mm', widthCss: '52mm', fontSize: '10px', desc: 'Tem mã vạch dán sản phẩm & túi hàng' },
];

export const PRINT_DOC_TYPES = [
  { id: 'pos', label: 'Hóa đơn bán hàng (POS)' },
  { id: 'order', label: 'Hóa đơn đặt hàng' },
  { id: 'shipping', label: 'Phiếu giao hàng' },
  { id: 'import', label: 'Phiếu nhập hàng NCC' },
  { id: 'voucher', label: 'Phiếu thu / Phiếu chi' },
  { id: 'barcode', label: 'Tem mã vạch sản phẩm' },
];

export const PRINT_DESIGN_STYLES = [
  { id: 'modern', label: 'Hiện đại (SaaS)' },
  { id: 'classic', label: 'Chuẩn lưới VAT' },
  { id: 'compact', label: 'Nhiệt tối giản' },
];

export function printReceiptWindow({
  shopName,
  slogan,
  address,
  phone,
  customerName,
  customerPhone,
  staffName,
  orderCode,
  serviceName,
  items = [],
  totalAmount,
  discountAmount = 0,
  taxPct = 0,
  taxAmount = 0,
  qrUrl,
  transferContent,
  bankInfo,
  paperSize = 'K80',
  printStyle = 'modern',
  receiptTitle = 'HÓA ĐƠN BÁN HÀNG',
  receiptNote = 'Quý khách vui lòng kiểm tra hóa đơn trước khi rời quầy',
  receiptFooter = 'CẢM ƠN QUÝ KHÁCH & HẸN GẶP LẠI!',
  showLogo = true,
  showAddress = true,
  showStaff = true,
  showCustomer = true,
  showQr = true,
}) {
  const sizeSpec = PRINT_PAPER_SIZES.find((p) => p.id === paperSize) || PRINT_PAPER_SIZES[1];
  const win = window.open('', '_blank', 'width=820,height=760');
  if (!win) return false;
  const isClassic = printStyle === 'classic';
  const rowsHtml = items.length
    ? items
        .map(
          (i, idx) => `<tr>
            ${isClassic ? `<td style="text-align:center">${idx + 1}</td>` : ''}
            <td>${i.name}${i.sku ? ` <small style="color:#666">[${i.sku}]</small>` : ''}</td>
            <td style="text-align:right">${i.qty || (i.grams ? i.grams + 'g' : 1)}</td>
            <td style="text-align:right">${formatVND(i.amount || 0)}</td>
          </tr>`
        )
        .join('')
    : `<tr>${isClassic ? '<td style="text-align:center">1</td>' : ''}<td>${serviceName || 'Đơn hàng tại quầy'}</td><td style="text-align:right">1</td><td style="text-align:right">${formatVND(totalAmount)}</td></tr>`;

  const tdBorder = isClassic ? '1px solid #333' : '1px dashed #CBD5E1';
  const winW = sizeSpec.widthCss;

  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${receiptTitle} — ${shopName}</title>
  <style>
    @page { margin: 4mm; }
    body { font-family: 'Be Vietnam Pro', Arial, sans-serif; width: ${winW}; max-width: 100%; margin: 0 auto; padding: 10px; color: #0F172A; font-size: ${sizeSpec.fontSize}; line-height: 1.45; }
    h1,h2,p { margin: 2px 0; text-align: center; }
    .meta { border-top: 1px dashed #CBD5E1; border-bottom: 1px dashed #CBD5E1; padding: 6px 0; margin: 8px 0; font-size: 0.92em; }
    .meta div { display: flex; justify-content: space-between; gap: 6px; }
    table { width: 100%; border-collapse: collapse; margin: 8px 0; }
    th, td { border-bottom: ${tdBorder}; ${isClassic ? 'border: 1px solid #333; padding: 5px 6px;' : 'padding: 5px 2px;'} font-size: 0.92em; }
    th { ${isClassic ? 'background: #F1F5F9;' : ''} font-weight: 700; }
    .totals { margin-top: 6px; text-align: right; }
    .grand { font-size: 1.25em; font-weight: 800; margin-top: 4px; color: #0F172A; }
    .qr { text-align: center; margin-top: 10px; padding-top: 8px; border-top: 1px dashed #CBD5E1; }
    .qr img { width: 132px; height: 132px; border-radius: 6px; }
    @media print { .no-print { display: none; } body { padding: 0; } }
  </style></head>
  <body>
    ${showLogo ? `<h2>${shopName || 'Quản lý bán hàng thông minh'}</h2>` : ''}
    ${showLogo && slogan ? `<p style="font-size:0.88em;color:#475569">${slogan}</p>` : ''}
    ${showAddress && (address || phone) ? `<p style="font-size:0.85em;color:#475569">${[address, phone].filter(Boolean).join(' • ')}</p>` : ''}
    <h1 style="font-size:1.15em;margin:8px 0 4px;letter-spacing:0.03em">${receiptTitle}</h1>
    <div class="meta">
      <div><span>Số phiếu: <strong>${orderCode || '#' + Date.now().toString().slice(-6)}</strong></span><span>Khổ: ${sizeSpec.id}</span></div>
      <div><span>Ngày: ${new Date().toLocaleString('vi-VN')}</span>${showStaff && staffName ? `<span>Thu ngân: ${staffName}</span>` : ''}</div>
      ${showCustomer ? `<div><span>Khách: <strong>${customerName || 'Khách lẻ'}</strong></span><span>${customerPhone || ''}</span></div>` : ''}
    </div>
    <table>
      <thead><tr>${isClassic ? '<th style="width:28px;text-align:center">STT</th>' : ''}<th style="text-align:left">Sản phẩm / DV</th><th style="text-align:right">SL</th><th style="text-align:right">Thành tiền</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="totals">
      ${discountAmount > 0 ? `<div>Giảm giá: -${formatVND(discountAmount)}</div>` : ''}
      ${taxPct > 0 ? `<div>Thuế VAT (${taxPct}%): ${formatVND(taxAmount)}</div>` : ''}
      <div class="grand">TỔNG CỘNG: ${formatVND(totalAmount)}</div>
    </div>
    ${showQr && qrUrl ? `<div class="qr"><img src="${qrUrl}" alt="VietQR"/><div style="font-size:0.85em;color:#475569">${bankInfo || ''}<br/>ND: ${transferContent || ''}</div></div>` : ''}
    ${receiptNote ? `<p style="margin-top:8px;font-size:0.84em;font-style:italic;color:#475569">${receiptNote}</p>` : ''}
    <p style="margin-top:6px;font-size:0.9em;font-weight:700">${receiptFooter}</p>
    <div class="no-print" style="text-align:center;margin-top:14px">
      <button onclick="window.print()" style="padding:8px 18px;background:#0066FF;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer">In hóa đơn (${sizeSpec.label})</button>
    </div>
  </body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 300);
  return true;
}

export function printBatchShippingLabels(shipments = [], shopName = 'Quản lý bán hàng thông minh') {
  if (!shipments.length) return false;
  const win = window.open('', '_blank', 'width=860,height=760');
  if (!win) return false;
  const cards = shipments.map((s) => `
    <div class="label">
      <div class="head"><strong>${shopName}</strong><span>${s.carrier || 'GHN'} • ${s.trackingCode || s.id}</span></div>
      <div class="row"><strong>Người nhận:</strong> ${s.customerName} — <strong>${s.customerPhone || ''}</strong></div>
      <div class="row"><strong>Địa chỉ:</strong> ${s.address || 'Nhận tại quầy'}</div>
      <div class="row"><strong>Nội dung:</strong> ${s.itemsSummary || 'Đơn hàng tại quầy'} (${s.weightGram || 500}g)</div>
      <div class="cod">THU HỘ (COD): ${formatVND(s.codAmount || 0)}</div>
    </div>`).join('');
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>In hàng loạt phiếu gửi</title>
  <style>body{font-family:Arial,sans-serif;padding:12px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .label{border:1.5px solid #222;padding:10px;border-radius:6px;page-break-inside:avoid;font-size:12px}
  .head{display:flex;justify-content:space-between;border-bottom:1px dashed #666;padding-bottom:4px;margin-bottom:6px}
  .row{margin:3px 0}.cod{margin-top:8px;padding:6px;background:#f3f4f6;font-weight:bold;font-size:14px;text-align:center;border:1px solid #999}
  @media print{.no-print{display:none}}</style></head>
  <body><div class="no-print" style="margin-bottom:10px"><button onclick="window.print()">In ${shipments.length} phiếu gửi hàng</button></div>
  <div class="grid">${cards}</div></body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 300);
  return true;
}

export function printHandoverManifest(shipments = [], shopName = 'Quản lý bán hàng thông minh') {
  if (!shipments.length) return false;
  const win = window.open('', '_blank', 'width=900,height=780');
  if (!win) return false;
  const totalCod = shipments.reduce((sum, s) => sum + (Number(s.codAmount) || 0), 0);
  const rows = shipments.map((s, idx) => `
    <tr>
      <td style="text-align:center">${idx + 1}</td>
      <td><strong>${s.trackingCode || s.id}</strong></td>
      <td>${s.carrier || 'GHTK'}</td>
      <td>${s.customerName || ''} (${s.customerPhone || ''})</td>
      <td>${s.itemsSummary || ''}</td>
      <td style="text-align:right">${formatVND(s.codAmount || 0)}</td>
    </tr>`).join('');
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Phiếu bàn giao vận đơn</title>
  <style>body{font-family:Arial,sans-serif;padding:18px;color:#111;font-size:12.5px}
  h2,p{margin:3px 0}table{width:100%;border-collapse:collapse;margin:14px 0}
  th,td{border:1px solid #444;padding:6px 8px}th{background:#f3f4f6}
  .signs{display:flex;justify-content:space-between;margin-top:36px;padding:0 32px;text-align:center}
  @media print{.no-print{display:none}}</style></head>
  <body>
    <div class="no-print" style="margin-bottom:12px"><button onclick="window.print()">In Phiếu bàn giao (${shipments.length} đơn)</button></div>
    <h2>PHIẾU BÀN GIAO VẬN ĐƠN — ${shopName}</h2>
    <p>Ngày lập: ${new Date().toLocaleString('vi-VN')} • Tổng số kiện: <strong>${shipments.length}</strong> • Tổng thu hộ COD: <strong>${formatVND(totalCod)}</strong></p>
    <table>
      <thead><tr><th>STT</th><th>Mã vận đơn</th><th>Hãng VC</th><th>Người nhận</th><th>Sản phẩm</th><th>COD</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="signs">
      <div><strong>Đại diện Cửa hàng</strong><br/><em>(Ký &amp; ghi rõ họ tên)</em></div>
      <div><strong>Nhân viên Giao nhận (Bưu tá)</strong><br/><em>(Ký &amp; ghi rõ họ tên)</em></div>
    </div>
  </body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 300);
  return true;
}

