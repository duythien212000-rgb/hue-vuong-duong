import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  ClipboardList,
  Clock,
  CornerUpLeft,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  PackageCheck,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Send,
  Settings2,
  Trash2,
  Truck,
  UserCheck,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  estimateShippingQuotes,
  formatDots,
  formatMoneyInputValue,
  formatOrderCode,
  formatVND,
  parseMoney,
  printBatchShippingLabels,
  printHandoverManifest,
} from '../data/store';
import CarrierLogo from './CarrierLogo';

const PIPELINE_STAGES = [
  { id: 'pending', label: 'Chờ lấy hàng', bg: '#FEF3C7', color: '#92400E', icon: Clock },
  { id: 'picked_up', label: 'Đã lấy hàng', bg: '#E0E7FF', color: '#3730A3', icon: PackageCheck },
  { id: 'shipping', label: 'Đang giao hàng', bg: '#E0F2FE', color: '#0369A1', icon: Truck },
  { id: 'retry_delivery', label: 'Chờ giao lại', bg: '#FFEDD5', color: '#9A3412', icon: RotateCw },
  { id: 'returning', label: 'Đang hoàn hàng', bg: '#FCE7F3', color: '#9D174D', icon: CornerUpLeft },
  { id: 'wait_to_confirm', label: 'Chờ xác nhận hoàn', bg: '#FEF2F2', color: '#B91C1C', icon: AlertTriangle },
  { id: 'returned', label: 'Đã hoàn hàng', bg: '#FEE2E2', color: '#991B1B', icon: RotateCcw },
  { id: 'delivered', label: 'Đã giao / Đối soát COD', bg: '#DCFCE7', color: '#166534', icon: CheckCircle2 },
  { id: 'cancelled', label: 'Hủy giao hàng', bg: '#F1F5F9', color: '#475569', icon: XCircle },
];

const STATUS_MAP = Object.fromEntries(PIPELINE_STAGES.map((s) => [s.id, s]));

const CARRIER_CATALOG = [
  {
    id: 'EXPRESS_ALL',
    name: 'Cổng Gộp Giao Hàng Nhanh (All-in-One)',
    short: 'ALL',
    color: '#15803D',
    badge: 'Khuyên dùng • Không cần hợp đồng riêng',
    desc: 'Một bước kích hoạt, đẩy đơn ngay qua GHN, GHTK, J&T, SPX, BEST, VTP kèm đối soát COD thẳng về ngân hàng.',
    portal: '',
    loginFields: [
      { key: 'expressShopName', label: 'Tên cửa hàng / Người gửi *', placeholder: 'VD: Cửa hàng Minh Tâm', required: true },
      { key: 'expressPhone', label: 'Số điện thoại kho lấy hàng *', placeholder: '0986660679', required: true },
      { key: 'expressAddress', label: 'Địa chỉ lấy hàng *', placeholder: 'Số nhà, Đường, Quận, Tỉnh/TP', required: true },
      { key: 'expressBankName', label: 'Ngân hàng nhận tiền đối soát COD *', placeholder: 'VD: Vietcombank / MB Bank / ACB', required: true },
      { key: 'expressBankAccount', label: 'Số tài khoản & Chủ TK đối soát COD *', placeholder: 'VD: 9866606791 - NGUYEN VAN A', required: true },
      { key: 'expressEmail', label: 'Email nhận bảng kê đối soát', placeholder: 'shop@gmail.com' },
    ],
    fields: [
      { key: 'expressBankAccount', label: 'Số tài khoản nhận tiền đối soát COD *', placeholder: 'VD: 9866606791 (VCB)' },
      { key: 'expressEmail', label: 'Email nhận bảng kê đối soát', placeholder: 'shop@gmail.com' },
    ],
  },
  {
    id: 'GHTK',
    name: 'Giao Hàng Tiết Kiệm (GHTK)',
    short: 'GHTK',
    color: '#069255',
    badge: 'Đẩy đơn & Báo cước thật',
    desc: 'Giao nhanh liên tỉnh, phủ sóng 63 tỉnh thành, thu hộ COD linh hoạt.',
    portal: 'https://khachhang.giaohangtietkiem.vn',
    loginFields: [
      { key: 'ghtkUsername', label: 'Email / SĐT đăng nhập GHTK *', placeholder: 'shop@gmail.com hoặc 098...', required: true },
      { key: 'ghtkPassInput', label: 'Mật khẩu tài khoản GHTK *', placeholder: 'Nhập mật khẩu GHTK', type: 'password', ephemeral: true },
    ],
    fields: [
      { key: 'ghtkToken', label: 'API Token GHTK *', placeholder: 'Dán Token từ khachhang.giaohangtietkiem.vn' },
    ],
  },
  {
    id: 'GHN',
    name: 'Giao Hàng Nhanh (GHN)',
    short: 'GHN',
    color: '#F26522',
    badge: 'Đẩy đơn & Báo cước thật',
    desc: 'Lấy hàng nhanh nội thành, đồng bộ trạng thái hoàn hàng tức thì.',
    portal: 'https://khachhang.ghn.vn',
    loginFields: [
      { key: 'ghnUsername', label: 'SĐT / Email đăng nhập GHN *', placeholder: '098... hoặc shop@gmail.com', required: true },
      { key: 'ghnPassInput', label: 'Mật khẩu tài khoản GHN *', placeholder: 'Nhập mật khẩu GHN', type: 'password', ephemeral: true },
      { key: 'ghnShopId', label: 'Shop ID GHN (nếu có)', placeholder: 'VD: 123456' },
    ],
    fields: [
      { key: 'ghnToken', label: 'Mã Token tài khoản GHN *', placeholder: 'Dán Token từ khachhang.ghn.vn' },
      { key: 'ghnShopId', label: 'Shop ID GHN *', placeholder: 'VD: 123456' },
    ],
  },
  {
    id: 'VTP',
    name: 'Viettel Post',
    short: 'VTP',
    color: '#E11D48',
    badge: 'Đẩy đơn & Báo cước thật',
    desc: 'Mạng lưới bưu cục sâu rộng tới từng xã/huyện toàn quốc (Hỗ trợ đăng nhập thật bằng Email & Mật khẩu).',
    portal: 'https://partner.viettelpost.vn',
    loginFields: [
      { key: 'vtpUsername', label: 'Email / SĐT đăng nhập Viettel Post *', placeholder: 'email@domain.com', required: true },
      { key: 'vtpPassInput', label: 'Mật khẩu Viettel Post *', placeholder: 'Tự động lấy Token thật từ Viettel Post', type: 'password', ephemeral: true, required: true },
    ],
    fields: [
      { key: 'vtpToken', label: 'API Token Viettel Post *', placeholder: 'Token từ partner.viettelpost.vn' },
      { key: 'vtpGroupAddressId', label: 'GroupAddress ID (Mã kho VTP)', placeholder: 'Mã kho gửi hàng' },
    ],
  },
  {
    id: 'J&T',
    name: 'J&T Express',
    short: 'J&T',
    color: '#DC2626',
    badge: 'Đẩy đơn & Báo cước thật',
    desc: 'Chuyển phát nhanh thương mại điện tử, giao 365 ngày.',
    portal: 'https://jtexpress.vn',
    loginFields: [
      { key: 'jtCustomerId', label: 'Mã khách hàng / SĐT J&T *', placeholder: 'VD: 098... hoặc Mã KH J&T', required: true },
      { key: 'jtPassInput', label: 'Mật khẩu tài khoản J&T *', placeholder: 'Nhập mật khẩu VIP/Partner J&T', type: 'password', ephemeral: true },
    ],
    fields: [
      { key: 'jtCustomerId', label: 'Customer ID (Mã KH J&T) *', placeholder: 'Mã khách hàng J&T' },
      { key: 'jtKey', label: 'API Key ký MD5 *', placeholder: 'Private Key từ CSKH J&T' },
    ],
  },
  {
    id: 'SPX',
    name: 'SPX Express',
    short: 'SPX',
    color: '#EE4D2D',
    badge: 'TMĐT • Giá cước tốt',
    desc: 'Tối ưu cước đơn hàng Shopee, TikTok & đơn bán lẻ toàn quốc.',
    portal: 'https://spx.vn',
    loginFields: [
      { key: 'spxUsername', label: 'Tài khoản / Email Shop SPX *', placeholder: 'shop@gmail.com', required: true },
      { key: 'spxPassInput', label: 'Mật khẩu SPX *', placeholder: 'Nhập mật khẩu tài khoản SPX', type: 'password', ephemeral: true },
    ],
    fields: [
      { key: 'spxToken', label: 'Mã khách hàng (User ID) *', placeholder: 'Nhập User ID SPX' },
      { key: 'spxSecret', label: 'Mã khóa (Secret Key) *', placeholder: 'Nhập Secret Key SPX' },
    ],
  },
  {
    id: 'BEST',
    name: 'BEST Express',
    short: 'BEST',
    color: '#0284C7',
    badge: 'Cước tiết kiệm',
    desc: 'Chi phí vận chuyển cạnh tranh cho đơn hàng nặng & liên tỉnh.',
    portal: 'https://best-inc.vn',
    loginFields: [
      { key: 'bestUsername', label: 'Tên đăng nhập BEST Express *', placeholder: 'Nhập tên đăng nhập BEST', required: true },
      { key: 'bestPassInput', label: 'Mật khẩu *', placeholder: 'Nhập mật khẩu BEST', type: 'password', ephemeral: true, required: true },
    ],
    fields: [
      { key: 'bestToken', label: 'Partner Key BEST Express *', placeholder: 'Nhập Partner Key BEST' },
    ],
  },
  {
    id: 'VNPOST',
    name: 'Vietnam Post (Bưu điện VN)',
    short: 'VNP',
    color: '#CA8A04',
    badge: 'Phủ 100% xã phường',
    desc: 'Giao hàng ổn định tới vùng sâu vùng xa, hải đảo.',
    portal: 'https://my.vnpost.vn',
    loginFields: [
      { key: 'vnpostUsername', label: 'Tên đăng nhập *', placeholder: 'Tên đăng nhập My VNPost', required: true },
      { key: 'vnpostPassInput', label: 'Mật khẩu *', placeholder: 'Mật khẩu tài khoản VNPost', type: 'password', ephemeral: true, required: true },
      { key: 'vnpostToken', label: 'Mã khách hàng (CRM Code) *', placeholder: 'VD: C000123456', required: true },
      { key: 'vnpostContract', label: 'Mã hợp đồng (nếu có)', placeholder: 'VD: HĐ-2026/VNP' },
    ],
    fields: [
      { key: 'vnpostToken', label: 'Mã kết nối / Customer Code VNPost *', placeholder: 'Nhập mã kết nối VNPost' },
    ],
  },
  {
    id: 'AHAMOVE',
    name: 'Ahamove (Giao hỏa tốc)',
    short: 'AHA',
    color: '#EA580C',
    badge: 'Hỏa tốc 1–2 giờ',
    desc: 'Giao siêu tốc nội thành bằng xe máy & xe tải nhỏ.',
    portal: 'https://ahamove.com',
    loginFields: [
      { key: 'ahamoveName', label: 'Họ và tên *', placeholder: 'Nguyễn Văn A', required: true },
      { key: 'ahamovePhone', label: 'Số điện thoại *', placeholder: '0986660679', required: true },
      { key: 'ahamoveEmail', label: 'Email *', placeholder: 'shop@gmail.com', required: true },
      { key: 'ahamoveAddress', label: 'Địa chỉ lấy hàng *', placeholder: 'Số nhà, đường, quận/huyện', required: true },
    ],
    fields: [
      { key: 'ahamoveToken', label: 'API Key Ahamove *', placeholder: 'Nhập API Key Ahamove' },
    ],
  },
  {
    id: 'GRAB',
    name: 'GrabExpress',
    short: 'GRAB',
    color: '#16A34A',
    badge: 'Hỏa tốc 30–60 phút',
    desc: 'Đặt tài xế Grab giao ngay nội thành trong 30–60 phút.',
    portal: 'https://express.grab.com',
    loginFields: [
      { key: 'grabName', label: 'Họ và tên chủ shop *', placeholder: 'Nguyễn Văn A', required: true },
      { key: 'grabEmail', label: 'Email tài khoản Grab *', placeholder: 'shop@gmail.com', required: true },
      { key: 'grabPhone', label: 'Số điện thoại *', placeholder: '0986660679', required: true },
    ],
    fields: [
      { key: 'grabToken', label: 'Client ID / API Token GrabExpress *', placeholder: 'Nhập mã kết nối GrabExpress' },
    ],
  },
  {
    id: 'GREENSM',
    name: 'Xanh SM Express',
    short: 'XSM',
    color: '#0D9488',
    badge: 'Giao nhanh xe điện',
    desc: 'Giao hàng nội thành bằng xe máy/ô tô điện Xanh SM chuẩn 5 sao.',
    portal: 'https://xanhsm.com',
    loginFields: [
      { key: 'greensmPhone', label: 'SĐT / Email tài khoản Xanh SM *', placeholder: '0986660679', required: true },
      { key: 'greensmPassInput', label: 'Mật khẩu tài khoản *', placeholder: 'Nhập mật khẩu Xanh SM', type: 'password', ephemeral: true },
    ],
    fields: [
      { key: 'greensmToken', label: 'API Key Xanh SM *', placeholder: 'Nhập API Key Xanh SM' },
    ],
  },
];

export default function ShippingTab({
  settings,
  shipments = [],
  customers = [],
  transfers = [],
  expenses = [],
  onSaveShipment,
  onDeleteShipment,
  onSaveSettings,
  onRequestConfirm,
}) {
  const [subTab, setSubTab] = useState('board'); // 'board' | 'carriers' | 'custom' | 'rules'
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewBatchOpen, setPreviewBatchOpen] = useState(false);
  const [drawerCarrier, setDrawerCarrier] = useState(null); // carrier object from CARRIER_CATALOG
  const [drawerMode, setDrawerMode] = useState('login'); // 'login' | 'token'
  const [drawerConsent, setDrawerConsent] = useState(true);
  const [drawerShowPw, setDrawerShowPw] = useState(false);
  const [drawerMsg, setDrawerMsg] = useState('');
  const [drawerSaving, setDrawerSaving] = useState(false);
  const [liveQuotes, setLiveQuotes] = useState([]);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteMsg, setQuoteMsg] = useState('');
  const [pushingId, setPushingId] = useState('');

  const carrierTokens = settings?.carrierTokens || {};
  const customShippers = Array.isArray(settings?.customShippers) ? settings.customShippers : [];
  const defaultPkg = settings?.shippingRules || {
    lengthCm: 10,
    widthCm: 10,
    heightCm: 10,
    defaultWeightGram: 500,
    inspectRule: 'Cho xem hàng không cho thử',
    syncOrderNote: true,
    autoRestockOnReturn: true,
    autoCancelOnPickupFail: true,
  };

  const [tokenForm, setTokenForm] = useState({ ...carrierTokens });
  const [rulesForm, setRulesForm] = useState({
    ...defaultPkg,
    pickProvince: carrierTokens.pickProvince || 'Hà Nội',
    pickDistrict: carrierTokens.pickDistrict || 'Quận Cầu Giấy',
    pickAddress: carrierTokens.pickAddress || '',
    pickPhone: carrierTokens.pickPhone || '',
  });
  const [customForm, setCustomForm] = useState({ name: '', phone: '', fee: '25.000', area: 'Nội thành' });

  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    address: '',
    province: 'Hà Nội',
    district: 'Quận Hoàn Kiếm',
    itemsSummary: 'Đơn hàng tại quầy',
    weightGram: defaultPkg.defaultWeightGram || 500,
    zone: 'inter',
    carrier: 'GHTK',
    shippingFee: '28.000',
    codAmount: '',
    platformFee: '',
    status: 'pending',
  });

  const quotes = useMemo(() => {
    const est = estimateShippingQuotes(form.weightGram, form.zone);
    return est
      .map((q) => {
        const live = liveQuotes.find((l) => l.id === q.id);
        return live ? { ...q, ...live } : q;
      })
      .sort((a, b) => a.fee - b.fee);
  }, [form.weightGram, form.zone, liveQuotes]);

  const isCarrierConnected = (carrierId) => {
    const cat = CARRIER_CATALOG.find((c) => c.id === carrierId);
    if (!cat) return false;
    const allKeys = [...(cat.loginFields || []), ...(cat.fields || [])]
      .filter((f) => !f.ephemeral)
      .map((f) => f.key);
    return allKeys.some((k) => Boolean(carrierTokens[k]));
  };

  const connectedCount = useMemo(
    () => CARRIER_CATALOG.filter((c) => isCarrierConnected(c.id)).length,
    [carrierTokens]
  );

  const stageCounts = useMemo(() => {
    return PIPELINE_STAGES.map((st) => {
      const list = shipments.filter((s) => (s.status || 'pending') === st.id);
      const cod = list.reduce((sum, s) => sum + (Number(s.codAmount) || 0), 0);
      return { ...st, count: list.length, cod };
    });
  }, [shipments]);

  const filteredShipments = useMemo(() => {
    if (statusFilter === 'all') return shipments;
    return shipments.filter((s) => (s.status || 'pending') === statusFilter);
  }, [shipments, statusFilter]);

  const handleFetchLiveQuotes = async () => {
    setQuoteLoading(true);
    setQuoteMsg('');
    try {
      const res = await fetch('/api/shipping/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          province: form.province,
          district: form.district,
          weightGram: Number(form.weightGram) || 500,
          codAmount: parseMoney(form.codAmount),
          tokens: carrierTokens,
        }),
      });
      const data = await res.json();
      if (Array.isArray(data.liveQuotes) && data.liveQuotes.length > 0) {
        setLiveQuotes(data.liveQuotes);
        setQuoteMsg(`Đã lấy giá thật từ ${data.liveQuotes.map((x) => x.id).join(', ')}!`);
      } else {
        const errs = Object.values(data.errors || {}).join('; ');
        setQuoteMsg(errs || 'Chưa kết nối Token hãng ship hoặc đang dùng bảng giá ước tính chuẩn.');
      }
    } catch {
      setQuoteMsg('Không thể kết nối máy chủ lấy giá cước.');
    } finally {
      setQuoteLoading(false);
    }
  };

  const handlePushToCarrier = async (shipment) => {
    setPushingId(shipment.id);
    try {
      const res = await fetch('/api/shipping/push-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carrier: shipment.carrier || 'GHTK',
          shipment,
          tokens: carrierTokens,
          shopName: settings?.shopName,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        alert(data.error || 'Chưa kết nối Token thật của hãng này — bạn có thể cập nhật Token trong mục Đối tác tích hợp.');
        return;
      }
      await onSaveShipment(shipment.id, {
        trackingCode: data.trackingCode,
        pushedToCarrier: true,
        status: 'shipping',
      });
      alert(`Đã đẩy đơn thành công sang ${shipment.carrier}! Mã vận đơn thật: ${data.trackingCode}`);
    } catch {
      alert('Lỗi kết nối khi đẩy đơn sang hãng vận chuyển.');
    } finally {
      setPushingId('');
    }
  };

  const handleSaveDrawerCarrier = async (e) => {
    e.preventDefault();
    if (!drawerCarrier || !drawerConsent) return;
    setDrawerMsg('');
    setDrawerSaving(true);
    try {
      const nextTokens = { ...carrierTokens, ...tokenForm };
      const passField = (drawerCarrier.loginFields || []).find((f) => f.ephemeral);
      const userField = (drawerCarrier.loginFields || []).find((f) => !f.ephemeral);
      const rawUser = userField ? String(nextTokens[userField.key] || '').trim() : '';
      const rawPass = passField ? String(nextTokens[passField.key] || '').trim() : '';
      if (drawerMode === 'login' && passField && rawPass) {
        const res = await fetch('/api/shipping/carrier-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            carrier: drawerCarrier.id,
            username: rawUser,
            password: rawPass,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setDrawerMsg(data?.error || 'Đăng nhập tài khoản hãng vận chuyển không thành công.');
          return;
        }
        if (data.tokenField && data.tokenValue) {
          nextTokens[data.tokenField] = data.tokenValue;
        }
      }
      // Never persist ephemeral password strings in shop settings
      for (const f of drawerCarrier.loginFields || []) {
        if (f.ephemeral) delete nextTokens[f.key];
      }
      await onSaveSettings?.({ carrierTokens: nextTokens });
      setDrawerCarrier(null);
    } finally {
      setDrawerSaving(false);
    }
  };

  const handleSaveRules = async (e) => {
    e.preventDefault();
    await onSaveSettings?.({
      shippingRules: {
        lengthCm: Number(rulesForm.lengthCm) || 10,
        widthCm: Number(rulesForm.widthCm) || 10,
        heightCm: Number(rulesForm.heightCm) || 10,
        defaultWeightGram: Number(rulesForm.defaultWeightGram) || 500,
        inspectRule: rulesForm.inspectRule,
        syncOrderNote: Boolean(rulesForm.syncOrderNote),
        autoRestockOnReturn: Boolean(rulesForm.autoRestockOnReturn),
        autoCancelOnPickupFail: Boolean(rulesForm.autoCancelOnPickupFail),
      },
      carrierTokens: {
        ...carrierTokens,
        pickProvince: rulesForm.pickProvince,
        pickDistrict: rulesForm.pickDistrict,
        pickAddress: rulesForm.pickAddress,
        pickPhone: rulesForm.pickPhone,
      },
    });
  };

  const handleAddCustomShipper = async (e) => {
    e.preventDefault();
    if (!customForm.name.trim()) return;
    const next = [
      ...customShippers,
      {
        id: `shipper_${Date.now()}`,
        name: customForm.name.trim(),
        phone: customForm.phone.trim(),
        fee: parseMoney(customForm.fee),
        area: customForm.area.trim() || 'Nội thành',
      },
    ];
    await onSaveSettings?.({ customShippers: next });
    setCustomForm({ name: '', phone: '', fee: '25.000', area: 'Nội thành' });
  };

  const handleRemoveCustomShipper = async (id) => {
    await onSaveSettings?.({ customShippers: customShippers.filter((s) => s.id !== id) });
  };

  const phoneRisk = useMemo(() => {
    const clean = form.customerPhone.replace(/\D/g, '');
    if (clean.length < 8) return null;
    const cust = customers.find((c) => (c.phone || '').replace(/\D/g, '') === clean);
    if (cust && (Number(cust.returnedCount) || 0) > 0) return cust.returnedCount;
    const prevReturns = shipments.filter(
      (s) => (s.customerPhone || '').replace(/\D/g, '') === clean && (s.status === 'returned' || s.status === 'wait_to_confirm')
    ).length;
    return prevReturns > 0 ? prevReturns : null;
  }, [form.customerPhone, customers, shipments]);

  const codStats = useMemo(() => {
    const pendingCod = shipments
      .filter((s) => ['pending', 'picked_up', 'shipping', 'retry_delivery'].includes(s.status || 'pending'))
      .reduce((sum, s) => sum + (Number(s.codAmount) || 0), 0);
    const settledCod = shipments
      .filter((s) => s.status === 'delivered')
      .reduce((sum, s) => sum + (Number(s.codAmount) || 0), 0);
    const returningCod = shipments
      .filter((s) => ['returning', 'wait_to_confirm', 'returned'].includes(s.status))
      .reduce((sum, s) => sum + (Number(s.codAmount) || 0), 0);
    const totalShipAndPlatform = shipments.reduce(
      (sum, s) => sum + (Number(s.shippingFee) || 0) + (Number(s.platformFee) || 0),
      0
    );
    const bankRevenue = transfers.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const netProfit = bankRevenue + settledCod - totalShipAndPlatform - totalExpenses;
    return { pendingCod, settledCod, returningCod, totalShipAndPlatform, netProfit };
  }, [shipments, transfers, expenses]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.customerName.trim()) return;
    const seq = 1001 + shipments.length;
    await onSaveShipment(null, {
      orderCode: formatOrderCode(settings, seq),
      trackingCode: `VC${Math.floor(100000 + Math.random() * 900000)}`,
      customerName: form.customerName.trim(),
      customerPhone: form.customerPhone.trim(),
      address: form.address.trim(),
      province: form.province.trim(),
      district: form.district.trim(),
      itemsSummary: form.itemsSummary.trim() || 'Đơn hàng tại quầy',
      weightGram: Number(form.weightGram) || 500,
      carrier: form.carrier,
      shippingFee: parseMoney(form.shippingFee),
      codAmount: parseMoney(form.codAmount),
      platformFee: parseMoney(form.platformFee),
      status: form.status,
      createdAt: new Date().toISOString(),
    });
    setModalOpen(false);
    setForm((prev) => ({ ...prev, customerName: '', customerPhone: '', address: '', codAmount: '' }));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Vận chuyển, 10 Hãng Ship &amp; Đối soát COD</h2>
          <p className="page-subtitle">
            Theo dõi 9 trạng thái vận đơn, kết nối riêng từng hãng (GHTK, GHN, VTP, J&amp;T, SPX, BEST, Ahamove, Grab, Xanh SM), chống bom &amp; in bàn giao
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {selectedIds.length > 0 && (
            <>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPreviewBatchOpen(true)}>
                <Printer size={15} /> In phiếu gửi ({selectedIds.length})
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => printHandoverManifest(shipments.filter((s) => selectedIds.includes(s.id)), settings?.shopName)}
              >
                <ClipboardList size={15} /> Phiếu bàn giao ({selectedIds.length})
              </button>
            </>
          )}
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Tạo vận đơn mới
          </button>
        </div>
      </div>

      {/* Sub-tabs (Sapo-grade separation of concerns) */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {[
          { id: 'board', label: `Tổng quan & 9 Trạng thái (${shipments.length})`, icon: Truck },
          { id: 'carriers', label: `Đối tác tích hợp (${connectedCount}/${CARRIER_CATALOG.length})`, icon: Link2 },
          { id: 'custom', label: `Đối tác tự liên hệ (${customShippers.length})`, icon: UserCheck },
          { id: 'rules', label: 'Cấu hình gói hàng & Hoàn', icon: Settings2 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              className={`btn btn-sm ${subTab === t.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSubTab(t.id)}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {subTab === 'board' && (
        <>
          {/* Top Financial COD Summary */}
          <div className="stats-grid" style={{ marginBottom: 14 }}>
            <div className="card">
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>COD đang giao / chờ đối soát</div>
              <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: '#B45309', marginTop: 4 }}>
                {formatVND(codStats.pendingCod)}
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>COD đã thu thành công</div>
              <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: 'var(--brand-primary)', marginTop: 4 }}>
                {formatVND(codStats.settledCod)}
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>COD đang hoàn / chờ xác nhận</div>
              <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: 'var(--danger)', marginTop: 4 }}>
                {formatVND(codStats.returningCod)}
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Lãi ròng (CK + COD - Ship - Chi)</div>
              <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: codStats.netProfit >= 0 ? 'var(--success)' : 'var(--danger)', marginTop: 4 }}>
                {formatVND(codStats.netProfit)}
              </div>
            </div>
          </div>

          {/* 9-Stage Delivery & COD Pipeline Cards */}
          <div className="card" style={{ marginBottom: 14, padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
              <strong style={{ fontSize: 14 }}>9 Trạng thái Xử lý Vận đơn &amp; Dòng tiền COD</strong>
              {statusFilter !== 'all' && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStatusFilter('all')}>
                  Xem tất cả ({shipments.length})
                </button>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 8 }}>
              {stageCounts.map((st) => {
                const active = statusFilter === st.id;
                const StageIcon = st.icon || Truck;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatusFilter(active ? 'all' : st.id)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: active ? '2px solid var(--brand-primary)' : '1px solid var(--border-hairline)',
                      background: active ? st.bg : '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: st.color, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <StageIcon size={13} /> {st.label}
                    </div>
                    <div className="tabular-nums" style={{ fontSize: 19, fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
                      {st.count} <span style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--text-muted)' }}>đơn</span>
                    </div>
                    <div className="tabular-nums" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      COD: {formatVND(st.cod)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {filteredShipments.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
              {shipments.length === 0
                ? 'Chưa có vận đơn nào. Bấm "Tạo vận đơn mới" để so sánh cước 10 hãng ship & cảnh báo bom hàng.'
                : 'Không có vận đơn nào ở trạng thái đang lọc.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filteredShipments.map((s) => {
                const st = STATUS_MAP[s.status] || STATUS_MAP.pending;
                const isSelected = selectedIds.includes(s.id);
                const cleanPhone = (s.customerPhone || '').replace(/\D/g, '');
                const cust = customers.find((c) => (c.phone || '').replace(/\D/g, '') === cleanPhone);
                const hasBomFlag = Boolean(s.bomWarning) || (cust && (Number(cust.returnedCount) || 0) > 0);
                return (
                  <div
                    key={s.id}
                    className="card"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                      borderColor: isSelected ? 'var(--brand-primary)' : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: '1 1 280px' }}>
                      <input type="checkbox" checked={isSelected} onChange={() => toggleSelect(s.id)} style={{ width: 18, height: 18, marginTop: 3 }} />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong>{s.customerName}</strong>
                          <span className="tabular-nums" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                            {s.customerPhone}
                          </span>
                          <span className="badge" style={{ background: st.bg, color: st.color }}>
                            {st.label}
                          </span>
                          {hasBomFlag && (
                            <span className="badge badge-danger" style={{ gap: 4 }}>
                              <AlertTriangle size={12} /> Cảnh báo bom hàng
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                          {s.orderCode ? <strong>{s.orderCode} • </strong> : ''}
                          Mã VĐ: <strong className="tabular-nums">{s.trackingCode}</strong> • Hãng: <strong>{s.carrier}</strong>
                          {s.pushedToCarrier && <span className="badge badge-success" style={{ marginLeft: 6 }}>Đã đẩy thật</span>}
                          {' '}• COD: <strong className="tabular-nums">{formatVND(s.codAmount || 0)}</strong> • Ship: {formatVND(s.shippingFee || 0)}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                          {s.itemsSummary} • {s.address || 'Nhận tại quầy'}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      <select
                        className="form-select"
                        style={{ width: 'auto', padding: '5px 8px', fontSize: 12 }}
                        value={s.status || 'pending'}
                        onChange={(e) => onSaveShipment(s.id, { status: e.target.value })}
                      >
                        {PIPELINE_STAGES.map((opt) => (
                          <option key={opt.id} value={opt.id}>{opt.label}</option>
                        ))}
                      </select>

                      {s.status === 'wait_to_confirm' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onSaveShipment(s.id, { status: 'returned' })}
                        >
                          <CheckCircle2 size={14} /> Xác nhận hoàn kho
                        </button>
                      )}

                      {!s.pushedToCarrier && ['GHTK', 'GHN', 'VTP', 'J&T'].includes(s.carrier) && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={pushingId === s.id}
                          onClick={() => handlePushToCarrier(s)}
                        >
                          <Send size={13} /> {pushingId === s.id ? 'Đang đẩy...' : `Đẩy ${s.carrier}`}
                        </button>
                      )}

                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--danger)' }}
                        onClick={() =>
                          onRequestConfirm({
                            title: 'Xóa vận đơn',
                            message: `Xóa vận đơn ${s.trackingCode}?`,
                            confirmLabel: 'Xóa',
                            onConfirm: () => onDeleteShipment(s.id),
                          })
                        }
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {subTab === 'carriers' && (() => {
        const aggCarrier = CARRIER_CATALOG.find((x) => x.id === 'EXPRESS_ALL');
        const directCarriers = CARRIER_CATALOG.filter((x) => x.id !== 'EXPRESS_ALL');
        const aggConnected = aggCarrier ? isCarrierConnected(aggCarrier.id) : false;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {aggCarrier && (
              <div
                className="card"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                  padding: '14px 18px',
                  borderLeft: '4px solid var(--brand-primary)',
                  background: 'linear-gradient(90deg, var(--brand-primary-soft) 0%, #FFFFFF 55%)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: '1 1 260px', minWidth: 0 }}>
                  <div style={{ flexShrink: 0 }}>
                    <CarrierLogo carrierId={aggCarrier.id} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 14.5, color: 'var(--text-primary)' }}>{aggCarrier.name}</strong>
                      <span className={`badge ${aggConnected ? 'badge-success' : 'badge-warning'}`}>
                        {aggConnected ? 'Đã kích hoạt' : aggCarrier.badge}
                      </span>
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3, lineHeight: 1.45 }}>
                      {aggCarrier.desc}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${aggConnected ? 'btn-secondary' : 'btn-primary'}`}
                  style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                  onClick={() => {
                    setTokenForm({ ...carrierTokens });
                    setDrawerMode('login');
                    setDrawerConsent(true);
                    setDrawerShowPw(false);
                    setDrawerMsg('');
                    setDrawerCarrier(aggCarrier);
                  }}
                >
                  <Link2 size={14} /> {aggConnected ? 'Cấu hình cổng gộp' : 'Kích hoạt ngay'}
                </button>
              </div>
            )}

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                style={{
                  padding: '14px 18px',
                  borderBottom: '1px solid var(--border-hairline)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  background: '#FFFFFF',
                }}
              >
                <div>
                  <strong style={{ fontSize: 15, color: 'var(--text-primary)' }}>
                    Kết nối trực tiếp với đối tác vận chuyển
                  </strong>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    Kết nối tài khoản riêng để đồng bộ cước, đẩy đơn tự động &amp; đối soát COD chính xác
                  </div>
                </div>
                <span className="badge badge-neutral">
                  {directCarriers.filter((c) => isCarrierConnected(c.id)).length}/{directCarriers.length} đã kết nối
                </span>
              </div>

              <div>
                {directCarriers.map((c, idx) => {
                  const connected = isCarrierConnected(c.id);
                  return (
                    <div
                      key={c.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 12,
                        padding: '13px 18px',
                        borderTop: idx > 0 ? '1px solid var(--border-hairline)' : 'none',
                        background: '#FFFFFF',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 16, flex: '1 1 260px', minWidth: 0 }}>
                        <div style={{ width: 132, flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                          <CarrierLogo carrierId={c.id} />
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: 14, color: 'var(--text-primary)' }}>{c.name}</strong>
                            <span
                              className={`badge ${connected ? 'badge-success' : 'badge-neutral'}`}
                              style={{ fontSize: 11, padding: '2px 8px' }}
                            >
                              {connected ? 'Đã kết nối' : c.badge}
                            </span>
                          </div>
                          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2, lineHeight: 1.4 }}>
                            {c.desc}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`btn btn-sm ${connected ? 'btn-secondary' : 'btn-primary'}`}
                        style={{ whiteSpace: 'nowrap', flexShrink: 0, minWidth: 108 }}
                        onClick={() => {
                          setTokenForm({ ...carrierTokens });
                          setDrawerMode('login');
                          setDrawerConsent(true);
                          setDrawerShowPw(false);
                          setDrawerMsg('');
                          setDrawerCarrier(c);
                        }}
                      >
                        <Link2 size={14} /> {connected ? 'Cấu hình' : 'Kết nối'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {subTab === 'custom' && (
        <div className="two-col-grid">
          <div className="card">
            <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700 }}>Thêm Shipper / Đối tác tự liên hệ</h3>
            <form onSubmit={handleAddCustomShipper}>
              <div className="form-group">
                <label className="form-label">Tên Shipper / Chành xe *</label>
                <input className="form-input" required placeholder="VD: Anh Tuấn Shipper nội thành" value={customForm.name} onChange={(e) => setCustomForm({ ...customForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Số điện thoại liên hệ</label>
                <input className="form-input tabular-nums" placeholder="0909123456" value={customForm.phone} onChange={(e) => setCustomForm({ ...customForm, phone: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Cước mặc định (VNĐ)</label>
                  <input className="form-input tabular-nums" value={customForm.fee} onChange={(e) => setCustomForm({ ...customForm, fee: formatMoneyInputValue(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Khu vực giao</label>
                  <input className="form-input" value={customForm.area} onChange={(e) => setCustomForm({ ...customForm, area: e.target.value })} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                <Plus size={15} /> Thêm đối tác tự liên hệ
              </button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700 }}>Danh sách đối tác tự liên hệ ({customShippers.length})</h3>
            {customShippers.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Chưa có shipper riêng nào.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {customShippers.map((cs) => (
                  <div key={cs.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 10, border: '1px solid var(--border-hairline)', borderRadius: 10 }}>
                    <div>
                      <strong>{cs.name}</strong>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {cs.phone || 'Chưa có SĐT'} • {cs.area} • Cước {formatVND(cs.fee)}
                      </div>
                    </div>
                    <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleRemoveCustomShipper(cs.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'rules' && (
        <form onSubmit={handleSaveRules} className="two-col-grid">
          <div className="card">
            <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Box size={17} /> Thông tin gói hàng mặc định &amp; Luật hoàn hàng
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 8 }}>
              <div className="form-group">
                <label className="form-label">Dài (cm)</label>
                <input type="number" className="form-input tabular-nums" value={rulesForm.lengthCm} onChange={(e) => setRulesForm({ ...rulesForm, lengthCm: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Rộng (cm)</label>
                <input type="number" className="form-input tabular-nums" value={rulesForm.widthCm} onChange={(e) => setRulesForm({ ...rulesForm, widthCm: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Cao (cm)</label>
                <input type="number" className="form-input tabular-nums" value={rulesForm.heightCm} onChange={(e) => setRulesForm({ ...rulesForm, heightCm: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Nặng (g)</label>
                <input type="number" className="form-input tabular-nums" value={rulesForm.defaultWeightGram} onChange={(e) => setRulesForm({ ...rulesForm, defaultWeightGram: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Yêu cầu giao hàng mặc định</label>
              <select className="form-select" value={rulesForm.inspectRule} onChange={(e) => setRulesForm({ ...rulesForm, inspectRule: e.target.value })}>
                <option value="Cho xem hàng không cho thử">Cho xem hàng, không cho thử</option>
                <option value="Không cho xem hàng">Không cho xem hàng</option>
                <option value="Cho thử hàng">Cho xem &amp; thử hàng</option>
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={rulesForm.syncOrderNote} onChange={(e) => setRulesForm({ ...rulesForm, syncOrderNote: e.target.checked })} />
                Tự động đồng bộ ghi chú đơn hàng sang ghi chú giao hàng
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={rulesForm.autoRestockOnReturn} onChange={(e) => setRulesForm({ ...rulesForm, autoRestockOnReturn: e.target.checked })} />
                Tự động cộng lại tồn kho khi hãng ship báo "Đã hoàn hàng"
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" checked={rulesForm.autoCancelOnPickupFail} onChange={(e) => setRulesForm({ ...rulesForm, autoCancelOnPickupFail: e.target.checked })} />
                Tự động chuyển sang "Hủy giao hàng" nếu hủy ở trạng thái Chờ lấy hàng
              </label>
            </div>
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700 }}>Địa chỉ Kho lấy hàng (Cho Shipper đến lấy)</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="form-group">
                <label className="form-label">Tỉnh / Thành phố</label>
                <input className="form-input" value={rulesForm.pickProvince} onChange={(e) => setRulesForm({ ...rulesForm, pickProvince: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Quận / Huyện</label>
                <input className="form-input" value={rulesForm.pickDistrict} onChange={(e) => setRulesForm({ ...rulesForm, pickDistrict: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Địa chỉ chi tiết kho</label>
              <input className="form-input" placeholder="Số nhà, đường, phường..." value={rulesForm.pickAddress} onChange={(e) => setRulesForm({ ...rulesForm, pickAddress: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">SĐT người giao nhận tại kho</label>
              <input className="form-input tabular-nums" placeholder="0986660679" value={rulesForm.pickPhone} onChange={(e) => setRulesForm({ ...rulesForm, pickPhone: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              <CheckCircle2 size={15} /> Lưu cấu hình gói hàng &amp; Kho lấy
            </button>
          </div>
        </form>
      )}

      {/* Create Shipment Modal with 10-Carrier Rate Comparison & Bom Check */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 580 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Tạo vận đơn &amp; So sánh giá cước</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Tên người nhận *</label>
                  <input className="form-input" required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">SĐT người nhận *</label>
                  <input className="form-input tabular-nums" required value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} />
                </div>
              </div>

              {phoneRisk && (
                <div style={{ padding: '8px 12px', borderRadius: 10, background: '#FEE2E2', color: '#B91C1C', fontSize: 12.5, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertTriangle size={16} />
                  CẢNH BÁO BOM HÀNG: SĐT này từng hoàn/bom {phoneRisk} lần! Nên thu cọc trước khi gửi.
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Địa chỉ chi tiết</label>
                <input className="form-input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Số nhà, đường, phường/xã..." />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Tỉnh / Thành nhận</label>
                  <input className="form-input" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Quận / Huyện nhận</label>
                  <input className="form-input" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Sản phẩm</label>
                  <input className="form-input" value={form.itemsSummary} onChange={(e) => setForm({ ...form, itemsSummary: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Nặng (g)</label>
                  <input type="number" className="form-input tabular-nums" value={form.weightGram} onChange={(e) => setForm({ ...form, weightGram: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tuyến</label>
                  <select className="form-select" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })}>
                    <option value="local">Nội thành</option>
                    <option value="inter">Liên tỉnh</option>
                  </select>
                </div>
              </div>

              <div style={{ background: 'var(--bg-canvas)', padding: 10, borderRadius: 10, marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 6, flexWrap: 'wrap' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>So sánh giá cước (Rẻ nhất xếp đầu):</div>
                  <button type="button" className="btn btn-secondary btn-sm" style={{ padding: '4px 8px', fontSize: 11.5 }} disabled={quoteLoading} onClick={handleFetchLiveQuotes}>
                    <RefreshCw size={12} /> {quoteLoading ? 'Đang lấy...' : 'Lấy cước API thật'}
                  </button>
                </div>
                {quoteMsg && <div style={{ fontSize: 11.5, color: 'var(--brand-primary)', marginBottom: 6 }}>{quoteMsg}</div>}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: 6 }}>
                  {quotes.slice(0, 6).map((q, idx) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setForm({ ...form, carrier: q.id, shippingFee: formatDots(q.fee) })}
                      style={{
                        textAlign: 'left',
                        padding: '6px 8px',
                        borderRadius: 8,
                        border: form.carrier === q.id ? '2px solid var(--brand-primary)' : '1px solid var(--border-hairline)',
                        background: '#fff',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 12 }}>
                        {q.id} {idx === 0 && <span style={{ color: 'var(--success)' }}>★ Rẻ</span>}
                      </div>
                      <div className="tabular-nums" style={{ fontSize: 12.5, color: 'var(--brand-primary)', fontWeight: 700 }}>
                        {formatVND(q.fee)}
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{q.eta}</div>
                    </button>
                  ))}
                </div>
                {customShippers.length > 0 && (
                  <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {customShippers.map((cs) => (
                      <button
                        key={cs.id}
                        type="button"
                        className={`btn btn-sm ${form.carrier === cs.name ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ fontSize: 11.5 }}
                        onClick={() => setForm({ ...form, carrier: cs.name, shippingFee: formatDots(cs.fee) })}
                      >
                        {cs.name} ({formatVND(cs.fee)})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Tiền thu hộ COD</label>
                  <input className="form-input tabular-nums" value={form.codAmount} onChange={(e) => setForm({ ...form, codAmount: formatMoneyInputValue(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phí ship</label>
                  <input className="form-input tabular-nums" value={form.shippingFee} onChange={(e) => setForm({ ...form, shippingFee: formatMoneyInputValue(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phí sàn / QC</label>
                  <input className="form-input tabular-nums" value={form.platformFee} onChange={(e) => setForm({ ...form, platformFee: formatMoneyInputValue(e.target.value) })} />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                <PackageCheck size={16} /> Tạo vận đơn
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Batch Print Preview */}
      {previewBatchOpen && (
        <div className="modal-backdrop" onClick={() => setPreviewBatchOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 680 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Xem trước {selectedIds.length} phiếu gửi hàng</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setPreviewBatchOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10, maxHeight: '60vh', overflowY: 'auto' }}>
              {shipments.filter((s) => selectedIds.includes(s.id)).map((s) => (
                <div key={s.id} style={{ border: '1.5px solid #333', borderRadius: 8, padding: 10, fontSize: 12, background: '#fff' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #999', paddingBottom: 4, marginBottom: 6 }}>
                    <strong>{settings.shopName || 'Quản lý bán hàng thông minh'}</strong>
                    <span>{s.carrier || 'GHTK'} • {s.trackingCode}</span>
                  </div>
                  <div><strong>Người nhận:</strong> {s.customerName} — {s.customerPhone}</div>
                  <div><strong>Địa chỉ:</strong> {s.address || 'Nhận tại quầy'}</div>
                  <div><strong>Hàng:</strong> {s.itemsSummary} ({s.weightGram || 500}g)</div>
                  <div style={{ marginTop: 6, padding: 5, background: '#F3F4F6', textAlign: 'center', fontWeight: 700 }}>
                    THU HỘ (COD): {formatVND(s.codAmount || 0)}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setPreviewBatchOpen(false)}>
                Đóng
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => printBatchShippingLabels(shipments.filter((s) => selectedIds.includes(s.id)), settings.shopName)}
              >
                <Printer size={15} /> In tất cả ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Per-Carrier Clean Slide-Over Connection Drawer (Sapo-style!) */}
      {drawerCarrier && (
        <div className="modal-backdrop" onClick={() => setDrawerCarrier(null)} style={{ justifyContent: 'flex-end', padding: 0 }}>
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: 460,
              width: '100%',
              height: '100dvh',
              maxHeight: '100dvh',
              borderRadius: '16px 0 0 16px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ overflowY: 'auto', paddingRight: 2 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingBottom: 10, borderBottom: '1px solid var(--border-hairline)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <CarrierLogo carrierId={drawerCarrier.id} />
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDrawerCarrier(null)}>
                  <X size={18} />
                </button>
              </div>
              <h3 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 700 }}>Kết nối {drawerCarrier.name}</h3>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: 1.45 }}>
                {drawerCarrier.desc}
              </p>

              {/* Sapo-style Login vs API Token tab switch */}
              <div style={{ display: 'flex', gap: 6, marginBottom: 14, background: 'var(--bg-subtle)', padding: 4, borderRadius: 10 }}>
                <button
                  type="button"
                  onClick={() => { setDrawerMode('login'); setDrawerMsg(''); }}
                  style={{
                    flex: 1,
                    padding: '7px 10px',
                    borderRadius: 8,
                    border: 'none',
                    fontWeight: 700,
                    fontSize: 12.5,
                    cursor: 'pointer',
                    background: drawerMode === 'login' ? '#FFFFFF' : 'transparent',
                    color: drawerMode === 'login' ? 'var(--brand-primary)' : 'var(--text-secondary)',
                    boxShadow: drawerMode === 'login' ? 'var(--shadow-xs)' : 'none',
                  }}
                >
                  Đăng nhập tài khoản (Nhập tay)
                </button>
                <button
                  type="button"
                  onClick={() => { setDrawerMode('token'); setDrawerMsg(''); }}
                  style={{
                    flex: 1,
                    padding: '7px 10px',
                    borderRadius: 8,
                    border: 'none',
                    fontWeight: 700,
                    fontSize: 12.5,
                    cursor: 'pointer',
                    background: drawerMode === 'token' ? '#FFFFFF' : 'transparent',
                    color: drawerMode === 'token' ? 'var(--brand-primary)' : 'var(--text-secondary)',
                    boxShadow: drawerMode === 'token' ? 'var(--shadow-xs)' : 'none',
                  }}
                >
                  Kết nối bằng API Token
                </button>
              </div>

              {drawerMsg && (
                <div style={{ padding: '8px 10px', borderRadius: 8, background: 'var(--danger-soft)', color: 'var(--danger)', fontSize: 12.5, fontWeight: 600, marginBottom: 12 }}>
                  {drawerMsg}
                </div>
              )}

              <form id="carrier-drawer-form" onSubmit={handleSaveDrawerCarrier}>
                {(drawerMode === 'login' ? (drawerCarrier.loginFields || drawerCarrier.fields) : drawerCarrier.fields).map((f) => {
                  const isPw = f.type === 'password';
                  return (
                    <div key={f.key} className="form-group">
                      <label className="form-label">{f.label}</label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type={isPw && !drawerShowPw ? 'password' : 'text'}
                          required={Boolean(f.required)}
                          className="form-input"
                          style={isPw ? { paddingRight: 38 } : undefined}
                          placeholder={f.placeholder}
                          value={tokenForm[f.key] || ''}
                          onChange={(e) => setTokenForm({ ...tokenForm, [f.key]: e.target.value })}
                        />
                        {isPw && (
                          <button
                            type="button"
                            onClick={() => setDrawerShowPw((v) => !v)}
                            style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }}
                            title={drawerShowPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          >
                            {drawerShowPw ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12, cursor: 'pointer' }}>
                  <input type="checkbox" checked={drawerConsent} onChange={(e) => setDrawerConsent(e.target.checked)} style={{ marginTop: 2 }} />
                  <span>Tôi đã đọc và đồng ý chia sẻ thông tin đơn hàng giữa cửa hàng và <strong>{drawerCarrier.name}</strong> để đẩy đơn &amp; đối soát COD.</span>
                </label>

                {drawerCarrier.portal && (
                  <a
                    href={drawerCarrier.portal}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, color: 'var(--brand-primary)', fontWeight: 600, marginBottom: 14 }}
                  >
                    <ExternalLink size={13} /> Chưa có tài khoản? Mở trang {drawerCarrier.short}
                  </a>
                )}
              </form>
            </div>

            <div style={{ display: 'flex', gap: 8, paddingTop: 12, borderTop: '1px solid var(--border-hairline)' }}>
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setDrawerCarrier(null)}>
                Quay lại
              </button>
              <button type="submit" form="carrier-drawer-form" className="btn btn-primary" style={{ flex: 1 }} disabled={!drawerConsent || drawerSaving}>
                {drawerSaving ? 'Đang đăng nhập...' : `Kết nối ${drawerCarrier.short}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
