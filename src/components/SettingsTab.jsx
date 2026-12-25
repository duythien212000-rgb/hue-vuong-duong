import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Hash,
  LogOut,
  MessageSquareText,
  Printer,
  Save,
  Share2,
  ShieldCheck,
  Smartphone,
  Store,
  Upload,
} from 'lucide-react';
import {
  PRINT_DESIGN_STYLES,
  PRINT_DOC_TYPES,
  PRINT_PAPER_SIZES,
  VIETQR_BANKS,
  formatDateTime,
  formatOrderCode,
  formatVND,
  getVietQRUrl,
  hasSecurityPin,
  printReceiptWindow,
  saveSecurityPin,
  verifySecurityPin,
} from '../data/store';

const SETTINGS_MENU = [
  { id: 'general', label: 'Cấu hình chung & Mã đơn', icon: Store },
  { id: 'payment', label: 'Thanh toán & Ngân hàng VietQR', icon: Building2 },
  { id: 'sync', label: 'Tự động nhận tiền CK', icon: MessageSquareText },
  { id: 'prints', label: 'Mẫu in & Hóa đơn', icon: Printer },
  { id: 'activity', label: 'Nhật ký hoạt động (Audit Log)', icon: Clock },
  { id: 'backup', label: 'Sao lưu, Tài khoản & Thiết bị', icon: ShieldCheck },
];

const BUSINESS_FIELDS = [
  'Thời trang & Phụ kiện',
  'Mỹ phẩm & Làm đẹp',
  'Thực phẩm & Đồ uống (F&B)',
  'Tạp hóa & Siêu thị mini',
  'Sức khỏe & Nhà thuốc',
  'Điện thoại, Điện máy & Phụ kiện',
  'Mẹ & Bé',
  'Dịch vụ / Spa / Salon',
  'Bán buôn / Ngành hàng khác',
];

export default function SettingsTab({
  user,
  settings,
  auditLogs = [],
  currentDeviceId,
  onRemoveDevice,
  onTransferPrimary,
  onSaveSettings,
  onSwitchAccount,
  onSignOut,
  onSaveSecurityPin,
  onNavigate,
  onDownloadBackup,
  onRestoreBackup,
}) {
  const [section, setSection] = useState('general');
  const [logSearch, setLogSearch] = useState('');
  const [form, setForm] = useState({
    ...settings,
    businessField: settings.businessField || 'Thời trang & Phụ kiện',
    businessType: settings.businessType || 'Hộ kinh doanh (HKD)',
    ownerPhone: settings.ownerPhone || '',
    address: settings.address || '',
    defaultWeightUnit: settings.defaultWeightUnit || 'g',
    orderPrefix: settings.orderPrefix ?? '#',
    orderSuffix: settings.orderSuffix || '',
    receiptFooter: settings.receiptFooter || 'Cảm ơn quý khách & hẹn gặp lại!',
    printLogoOnReceipt: settings.printLogoOnReceipt !== false,
    printDocType: settings.printDocType || 'pos',
    printPaperSize: settings.printPaperSize || 'K80',
    printStyle: settings.printStyle || 'modern',
    receiptTitle: settings.receiptTitle || 'HÓA ĐƠN BÁN HÀNG',
    receiptNote: settings.receiptNote || 'Quý khách vui lòng kiểm tra hóa đơn trước khi rời quầy.',
    printShowAddress: settings.printShowAddress !== false,
    printShowStaff: settings.printShowStaff !== false,
    printShowCustomer: settings.printShowCustomer !== false,
    printShowSku: Boolean(settings.printShowSku),
    printShowQr: settings.printShowQr !== false,
    defaultTaxPct: settings.defaultTaxPct ?? 0,
    priceIncludesTax: Boolean(settings.priceIncludesTax),
    fefoEnabled: settings.fefoEnabled !== false,
    allowNegativeStock: Boolean(settings.allowNegativeStock),
  });
  const [savingGeneral, setSavingGeneral] = useState(false);

  const [pinConfigured, setPinConfigured] = useState(() => hasSecurityPin(user?.uid, settings.securityPinHash));
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinMsg, setPinMsg] = useState('');

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      ...settings,
      businessField: settings.businessField || prev.businessField || 'Thời trang & Phụ kiện',
      businessType: settings.businessType || prev.businessType || 'Hộ kinh doanh (HKD)',
      defaultWeightUnit: settings.defaultWeightUnit || prev.defaultWeightUnit || 'g',
      orderPrefix: settings.orderPrefix ?? prev.orderPrefix ?? '#',
      orderSuffix: settings.orderSuffix ?? prev.orderSuffix ?? '',
      receiptFooter: settings.receiptFooter || prev.receiptFooter || 'Cảm ơn quý khách & hẹn gặp lại!',
      printLogoOnReceipt: settings.printLogoOnReceipt !== false,
      printDocType: settings.printDocType || prev.printDocType || 'pos',
      printPaperSize: settings.printPaperSize || prev.printPaperSize || 'K80',
      printStyle: settings.printStyle || prev.printStyle || 'modern',
      receiptTitle: settings.receiptTitle || prev.receiptTitle || 'HÓA ĐƠN BÁN HÀNG',
      receiptNote: settings.receiptNote ?? prev.receiptNote ?? 'Quý khách vui lòng kiểm tra hóa đơn trước khi rời quầy.',
      printShowAddress: settings.printShowAddress ?? prev.printShowAddress ?? true,
      printShowStaff: settings.printShowStaff ?? prev.printShowStaff ?? true,
      printShowCustomer: settings.printShowCustomer ?? prev.printShowCustomer ?? true,
      printShowSku: settings.printShowSku ?? prev.printShowSku ?? false,
      printShowQr: settings.printShowQr ?? prev.printShowQr ?? true,
      defaultTaxPct: settings.defaultTaxPct ?? prev.defaultTaxPct ?? 0,
      priceIncludesTax: settings.priceIncludesTax ?? prev.priceIncludesTax ?? false,
      fefoEnabled: settings.fefoEnabled ?? prev.fefoEnabled ?? true,
      allowNegativeStock: settings.allowNegativeStock ?? prev.allowNegativeStock ?? false,
    }));
  }, [settings]);

  const handleUpdatePin = async () => {
    setPinMsg('');
    if (pinConfigured) {
      const ok = await verifySecurityPin(oldPin, user?.uid, settings.securityPinHash);
      if (!ok) {
        setPinMsg('Mã PIN cũ không đúng.');
        return;
      }
    }
    if (!/^\d{6}$/.test(newPin)) {
      setPinMsg('Mã PIN mới phải gồm đúng 6 chữ số.');
      return;
    }
    if (onSaveSecurityPin) {
      await onSaveSecurityPin(newPin);
    } else {
      await saveSecurityPin(newPin, user?.uid);
    }
    setPinConfigured(true);
    setOldPin('');
    setNewPin('');
    setPinMsg('Đã lưu & đồng bộ Mã PIN bảo mật 2 lớp!');
  };

  const handleSaveGeneral = async (e) => {
    e.preventDefault();
    setSavingGeneral(true);
    try {
      await onSaveSettings?.({
        businessField: form.businessField,
        businessType: form.businessType,
        ownerPhone: form.ownerPhone,
        address: form.address,
        defaultWeightUnit: form.defaultWeightUnit,
        orderPrefix: form.orderPrefix,
        orderSuffix: form.orderSuffix,
        receiptFooter: form.receiptFooter,
        printLogoOnReceipt: form.printLogoOnReceipt,
        printDocType: form.printDocType,
        printPaperSize: form.printPaperSize,
        printStyle: form.printStyle,
        receiptTitle: form.receiptTitle,
        receiptNote: form.receiptNote,
        printShowAddress: Boolean(form.printShowAddress),
        printShowStaff: Boolean(form.printShowStaff),
        printShowCustomer: Boolean(form.printShowCustomer),
        printShowSku: Boolean(form.printShowSku),
        printShowQr: Boolean(form.printShowQr),
        defaultTaxPct: Number(form.defaultTaxPct) || 0,
        priceIncludesTax: Boolean(form.priceIncludesTax),
        fefoEnabled: Boolean(form.fefoEnabled),
        allowNegativeStock: Boolean(form.allowNegativeStock),
      });
    } finally {
      setSavingGeneral(false);
    }
  };

  const previewQR =
    settings.customQrImage ||
    (form.bankId && form.accountNumber
      ? getVietQRUrl({
          bankId: form.bankId,
          accountNumber: form.accountNumber,
          accountName: form.accountName,
          amount: 0,
          addInfo: 'THANH TOAN DON HANG',
        })
      : '');

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Trung tâm Cấu hình Cửa hàng</h2>
          <p className="page-subtitle">
            Cấu hình chung, định dạng mã đơn hàng, tài khoản ngân hàng VietQR, mẫu in &amp; sao lưu bảo mật
          </p>
        </div>
      </div>

      {/* Responsive 2-column Sapo-style Settings Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, alignItems: 'start' }}>
        {/* Left Settings Sub-Sidebar */}
        <div className="card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {SETTINGS_MENU.map((m) => {
            const Icon = m.icon;
            const active = section === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSection(m.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: 'none',
                  background: active ? 'var(--brand-primary-soft)' : 'transparent',
                  color: active ? 'var(--brand-primary)' : 'var(--text-primary)',
                  fontWeight: active ? 700 : 500,
                  fontSize: 13.5,
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <Icon size={17} />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Detail Panel */}
        <div style={{ gridColumn: 'span 2', minWidth: 0 }}>
          {section === 'general' && (
            <form onSubmit={handleSaveGeneral} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="card">
                <h3 style={{ margin: '0 0 12px', fontSize: 16.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Store size={18} color="var(--brand-primary)" /> Thông tin &amp; Lĩnh vực Kinh doanh
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                  <div className="form-group">
                    <label className="form-label">Lĩnh vực kinh doanh</label>
                    <select className="form-select" value={form.businessField} onChange={(e) => setForm({ ...form, businessField: e.target.value })}>
                      {BUSINESS_FIELDS.map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Loại hình kinh doanh</label>
                    <select className="form-select" value={form.businessType} onChange={(e) => setForm({ ...form, businessType: e.target.value })}>
                      <option value="Hộ kinh doanh (HKD)">Hộ kinh doanh (HKD)</option>
                      <option value="Doanh nghiệp / Công ty">Doanh nghiệp / Công ty</option>
                      <option value="Bán hàng cá nhân / Online">Bán hàng cá nhân / Online</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">SĐT cửa hàng / Hotline</label>
                    <input className="form-input tabular-nums" placeholder="0986660679" value={form.ownerPhone} onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Đơn vị trọng lượng mặc định</label>
                    <select className="form-select" value={form.defaultWeightUnit} onChange={(e) => setForm({ ...form, defaultWeightUnit: e.target.value })}>
                      <option value="g">Gram (g)</option>
                      <option value="kg">Kilogram (kg)</option>
                      <option value="cái">Cái / Chiếc / Hộp</option>
                    </select>
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Địa chỉ cửa hàng (in trên hóa đơn &amp; phiếu gửi)</label>
                  <input className="form-input" placeholder="VD: 128 Nguyễn Trãi, Q.1, TP.HCM" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
              </div>

              <div className="card">
                <h3 style={{ margin: '0 0 8px', fontSize: 16.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Hash size={18} color="var(--brand-primary)" /> Định dạng Mã đơn hàng tự động
                </h3>
                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '0 0 10px' }}>
                  Tùy chỉnh tiền tố hoặc hậu tố cho mã đơn hàng của shop (VD: <code>#1001</code>, <code>LUNA-1001</code>).
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div className="form-group">
                    <label className="form-label">Tiền tố (Prefix)</label>
                    <input className="form-input" placeholder="#" value={form.orderPrefix} onChange={(e) => setForm({ ...form, orderPrefix: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Hậu tố (Suffix)</label>
                    <input className="form-input" placeholder="VD: -VN" value={form.orderSuffix} onChange={(e) => setForm({ ...form, orderSuffix: e.target.value })} />
                  </div>
                </div>
                <div style={{ padding: '8px 12px', background: 'var(--brand-primary-soft)', borderRadius: 8, fontSize: 13, color: 'var(--brand-primary)', marginBottom: 12 }}>
                  Xem trước mã đơn hàng: <strong>{formatOrderCode(form, 1001)}</strong>, <strong>{formatOrderCode(form, 1002)}</strong>...
                </div>

                {/* Thuế VAT mặc định & Chính sách kho FEFO (vượt Sapo) */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, marginTop: 8, marginBottom: 12, paddingTop: 12, borderTop: '1px solid var(--border-hairline)' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Thuế VAT mặc định trên đơn POS (%)</label>
                    <select
                      className="form-select"
                      value={Number(form.defaultTaxPct) || 0}
                      onChange={(e) => setForm({ ...form, defaultTaxPct: Number(e.target.value) })}
                    >
                      <option value={0}>0% (Không tính thêm VAT)</option>
                      <option value={5}>5% (Nông sản / Y tế ưu đãi)</option>
                      <option value={8}>8% (Thuế GTGT giảm 8%)</option>
                      <option value={10}>10% (Thuế GTGT chuẩn)</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 6 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(form.priceIncludesTax)}
                        onChange={(e) => setForm({ ...form, priceIncludesTax: e.target.checked })}
                      />
                      Giá bán niêm yết đã bao gồm VAT
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={form.fefoEnabled !== false}
                        onChange={(e) => setForm({ ...form, fefoEnabled: e.target.checked })}
                      />
                      Ưu tiên xuất lô cận hạn trước (FEFO)
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(form.allowNegativeStock)}
                        onChange={(e) => setForm({ ...form, allowNegativeStock: e.target.checked })}
                      />
                      Cho phép bán vượt tồn kho (Xuất âm tạm)
                    </label>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" disabled={savingGeneral}>
                  <Save size={15} /> {savingGeneral ? 'Đang lưu...' : 'Lưu Cấu hình chung'}
                </button>
              </div>
            </form>
          )}

          {section === 'payment' && (
            <div className="card">
              <h3 style={{ margin: '0 0 14px', fontSize: 16.5, fontWeight: 700 }}>
                Tài khoản ngân hàng nhận CK (VietQR)
              </h3>
              <div className="form-group">
                <label className="form-label">Ngân hàng nhận tiền (VietQR)</label>
                <select className="form-select" disabled style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)', cursor: 'not-allowed' }} value={form.bankId}>
                  {!form.bankId && <option value="">Chưa cấu hình — bấm Đổi tài khoản bên dưới</option>}
                  {VIETQR_BANKS.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Số tài khoản (khóa bảo mật 2 lớp)</label>
                <input className="form-input tabular-nums" readOnly disabled style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)', cursor: 'not-allowed' }} value={form.accountNumber || ''} placeholder="Chưa thiết lập" />
              </div>
              <div className="form-group">
                <label className="form-label">Tên chủ tài khoản (khóa bảo mật 2 lớp)</label>
                <input className="form-input" readOnly disabled style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)', cursor: 'not-allowed' }} value={form.accountName || ''} placeholder="Chưa thiết lập" />
              </div>

              <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={onSwitchAccount}>
                <ShieldCheck size={16} /> Đổi / Cài tài khoản ngân hàng (Bảo mật 2 lớp)
              </button>

              <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-hairline)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ShieldCheck size={17} color="var(--brand-primary)" /> Mã PIN bảo mật 2 lớp (Đổi TK)
                  </h4>
                  <span className={`badge ${pinConfigured ? 'badge-success' : 'badge-neutral'}`}>
                    {pinConfigured ? 'Đã bật PIN' : 'Chưa đặt PIN'}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: pinConfigured ? '1fr 1fr' : '1fr', gap: 8, marginBottom: 8 }}>
                  {pinConfigured && (
                    <input type="password" inputMode="numeric" maxLength={6} className="form-input tabular-nums" placeholder="PIN cũ (6 số)" value={oldPin} onChange={(e) => setOldPin(e.target.value.replace(/\D/g, '').slice(0, 6))} />
                  )}
                  <input type="password" inputMode="numeric" maxLength={6} className="form-input tabular-nums" placeholder="PIN mới (6 số)" value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))} />
                </div>
                {pinMsg && (
                  <div style={{ fontSize: 12.5, marginBottom: 8, color: pinMsg.includes('Đã lưu') ? 'var(--success)' : 'var(--danger)' }}>
                    {pinMsg}
                  </div>
                )}
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleUpdatePin}>
                  {pinConfigured ? 'Đổi Mã PIN 6 số' : 'Thiết lập Mã PIN 6 số'}
                </button>
              </div>

              {previewQR && (
                <div style={{ marginTop: 18, textAlign: 'center', padding: 14, background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 8 }}>Mã QR tại quầy</div>
                  <img src={previewQR} alt="Preview VietQR" style={{ width: 170, borderRadius: 10, background: '#fff', padding: 6 }} />
                </div>
              )}
            </div>
          )}

          {section === 'sync' && (
            <div className="card" style={{ borderColor: '#C9DDD1', background: 'var(--brand-primary-soft)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <MessageSquareText size={20} color="var(--brand-primary)" />
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, color: 'var(--brand-primary)' }}>
                  Đọc tin nhắn Chuyển khoản tự động (iPhone &amp; Android)
                </h3>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 12px' }}>
                Hệ thống tự bắt thông báo biến động số dư từ iPhone (Phím tắt), App Android hoặc SePay/Casso, tự khớp đơn và cộng ngay vào sổ <strong>Tiền vào TK</strong>.
              </p>
              <button type="button" className="btn btn-primary" onClick={() => onNavigate && onNavigate('bank-sync')}>
                <MessageSquareText size={16} /> Mở mục Đọc tin CK ngay
              </button>
            </div>
          )}

          {section === 'prints' && (() => {
            const pSize = form.printPaperSize || 'K80';
            const pStyle = form.printStyle || 'modern';
            const docLabel = (PRINT_DOC_TYPES.find((d) => d.id === (form.printDocType || 'pos')) || PRINT_DOC_TYPES[0]).label;
            const previewMaxW = pSize === 'K58' ? 230 : pSize === 'K80' ? 300 : pSize === 'LABEL' ? 230 : 420;
            const isClassic = pStyle === 'classic';
            return (
              <form onSubmit={handleSaveGeneral} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                    <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Printer size={18} color="var(--brand-primary)" /> Thiết lập Mẫu in &amp; Kích thước Hóa đơn
                    </h3>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        printReceiptWindow({
                          shopName: settings.shopName,
                          slogan: settings.slogan,
                          address: form.address,
                          phone: form.ownerPhone,
                          customerName: 'Nguyễn Minh Anh',
                          customerPhone: '0909 123 456',
                          staffName: 'Thu ngân Ca sáng',
                          orderCode: formatOrderCode(form, 1026),
                          items: [
                            { name: 'Sản phẩm mẫu 01', sku: 'SP01', qty: 2, amount: 300000 },
                            { name: 'Combo chăm sóc đặc biệt', sku: 'CB02', qty: 1, amount: 250000 },
                          ],
                          totalAmount: 550000,
                          taxPct: Number(form.defaultTaxPct) || 0,
                          taxAmount: Math.round(550000 * (Number(form.defaultTaxPct) || 0) / 100),
                          qrUrl: previewQR,
                          transferContent: `${formatOrderCode(form, 1026)}`,
                          bankInfo: form.accountNumber ? `${form.bankId} ${form.accountNumber} - ${form.accountName}` : '',
                          paperSize: pSize,
                          printStyle: pStyle,
                          receiptTitle: form.receiptTitle || 'HÓA ĐƠN BÁN HÀNG',
                          receiptNote: form.receiptNote,
                          receiptFooter: form.receiptFooter,
                          showLogo: form.printLogoOnReceipt,
                          showAddress: form.printShowAddress,
                          showStaff: form.printShowStaff,
                          showCustomer: form.printShowCustomer,
                          showQr: form.printShowQr,
                        })
                      }
                    >
                      <Printer size={14} /> In thử mẫu này
                    </button>
                  </div>

                  {/* 6 loại mẫu phiếu in */}
                  <div className="form-group">
                    <label className="form-label">1. Loại mẫu phiếu in</label>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {PRINT_DOC_TYPES.map((dt) => (
                        <button
                          key={dt.id}
                          type="button"
                          className={`chip ${form.printDocType === dt.id ? 'active' : ''}`}
                          onClick={() => setForm({ ...form, printDocType: dt.id })}
                        >
                          {dt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 5 Khổ giấy chuẩn Sapo */}
                  <div className="form-group">
                    <label className="form-label">2. Chọn khổ giấy / Kích thước in mặc định</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8 }}>
                      {PRINT_PAPER_SIZES.map((sz) => {
                        const active = pSize === sz.id;
                        return (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => setForm({ ...form, printPaperSize: sz.id })}
                            style={{
                              padding: '8px 10px',
                              borderRadius: 8,
                              border: active ? '2px solid var(--brand-primary)' : '1px solid var(--border-hairline)',
                              background: active ? 'var(--brand-primary-soft)' : '#fff',
                              color: active ? 'var(--brand-primary)' : 'var(--text-primary)',
                              textAlign: 'left',
                              cursor: 'pointer',
                            }}
                          >
                            <div style={{ fontWeight: 700, fontSize: 13 }}>{sz.label}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{sz.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3 Phong cách thiết kế */}
                  <div className="form-group">
                    <label className="form-label">3. Mẫu thiết kế giao diện hóa đơn</label>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {PRINT_DESIGN_STYLES.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          className={`chip ${pStyle === st.id ? 'active' : ''}`}
                          onClick={() => setForm({ ...form, printStyle: st.id })}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tùy biến nội dung & bật/tắt */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Tiêu đề phiếu in</label>
                      <input className="form-input" value={form.receiptTitle} onChange={(e) => setForm({ ...form, receiptTitle: e.target.value })} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Lời chào chân hóa đơn</label>
                      <input className="form-input" value={form.receiptFooter} onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginTop: 10 }}>
                    <label className="form-label">Lưu ý cửa hàng (chính sách đổi trả / kiểm tra hàng)</label>
                    <input className="form-input" value={form.receiptNote} onChange={(e) => setForm({ ...form, receiptNote: e.target.value })} />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 8, marginBottom: 14 }}>
                    {[
                      { key: 'printLogoOnReceipt', label: 'Hiện Logo, Tên shop & Slogan' },
                      { key: 'printShowAddress', label: 'Hiện Địa chỉ & SĐT cửa hàng' },
                      { key: 'printShowStaff', label: 'Hiện Nhân viên / Thu ngân' },
                      { key: 'printShowCustomer', label: 'Hiện Tên & SĐT khách hàng' },
                      { key: 'printShowSku', label: 'Hiện Mã SKU cạnh tên hàng' },
                      { key: 'printShowQr', label: 'Hiện Mã VietQR thanh toán' },
                    ].map((tog) => (
                      <label key={tog.key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(form[tog.key])}
                          onChange={(e) => setForm({ ...form, [tog.key]: e.target.checked })}
                        />
                        {tog.label}
                      </label>
                    ))}
                  </div>

                  <button type="submit" className="btn btn-primary" disabled={savingGeneral}>
                    <CheckCircle2 size={15} /> {savingGeneral ? 'Đang lưu...' : 'Lưu cấu hình Mẫu in'}
                  </button>
                </div>

                {/* Live Preview trực tiếp theo đúng Khổ giấy & Mẫu */}
                <div className="card" style={{ background: '#F1F5F9' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>
                      Xem trước trực tiếp ({docLabel} • Khổ {pSize})
                    </strong>
                    <span className="badge badge-neutral">Live Preview</span>
                  </div>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: previewMaxW,
                      margin: '0 auto',
                      background: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      borderRadius: 6,
                      padding: pSize === 'K58' ? 12 : 18,
                      color: '#0F172A',
                      fontSize: pSize === 'K58' ? 11 : 12.5,
                      boxShadow: '0 4px 14px rgba(15, 23, 42, 0.08)',
                    }}
                  >
                    {form.printLogoOnReceipt && (
                      <div style={{ textAlign: 'center', marginBottom: 6 }}>
                        <div style={{ fontWeight: 800, fontSize: pSize === 'K58' ? 13 : 15 }}>{settings.shopName || 'Cửa hàng của bạn'}</div>
                        {settings.slogan && <div style={{ fontSize: 11, color: '#475569' }}>{settings.slogan}</div>}
                      </div>
                    )}
                    {form.printShowAddress && (form.address || form.ownerPhone) && (
                      <div style={{ textAlign: 'center', fontSize: 11, color: '#475569', marginBottom: 6 }}>
                        {[form.address, form.ownerPhone].filter(Boolean).join(' • ')}
                      </div>
                    )}
                    <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 13.5, letterSpacing: '0.03em', margin: '6px 0' }}>
                      {form.receiptTitle || 'HÓA ĐƠN BÁN HÀNG'}
                    </div>
                    <div style={{ borderTop: '1px dashed #CBD5E1', borderBottom: '1px dashed #CBD5E1', padding: '5px 0', margin: '6px 0', fontSize: 11.5 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Số phiếu: <strong>{formatOrderCode(form, 1026)}</strong></span>
                        <span>{new Date().toLocaleDateString('vi-VN')}</span>
                      </div>
                      {form.printShowStaff && <div>Thu ngân: Ca sáng</div>}
                      {form.printShowCustomer && <div>Khách: <strong>Nguyễn Minh Anh</strong> (0909 123 456)</div>}
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', margin: '8px 0', fontSize: 11.5 }}>
                      <thead>
                        <tr style={{ background: isClassic ? '#F1F5F9' : 'transparent' }}>
                          {isClassic && <th style={{ border: '1px solid #334155', padding: 4 }}>STT</th>}
                          <th style={{ border: isClassic ? '1px solid #334155' : 'none', borderBottom: '1px solid #94A3B8', padding: 4, textAlign: 'left' }}>Sản phẩm</th>
                          <th style={{ border: isClassic ? '1px solid #334155' : 'none', borderBottom: '1px solid #94A3B8', padding: 4, textAlign: 'right' }}>SL</th>
                          <th style={{ border: isClassic ? '1px solid #334155' : 'none', borderBottom: '1px solid #94A3B8', padding: 4, textAlign: 'right' }}>Thành tiền</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { name: 'Sản phẩm mẫu 01', sku: 'SP01', qty: 2, amt: 300000 },
                          { name: 'Combo cao cấp 02', sku: 'CB02', qty: 1, amt: 250000 },
                        ].map((row, idx) => (
                          <tr key={row.sku}>
                            {isClassic && <td style={{ border: '1px solid #334155', padding: 4, textAlign: 'center' }}>{idx + 1}</td>}
                            <td style={{ border: isClassic ? '1px solid #334155' : 'none', borderBottom: '1px dashed #E2E8F0', padding: 4 }}>
                              {row.name} {form.printShowSku && <span style={{ color: '#64748B' }}>[{row.sku}]</span>}
                            </td>
                            <td style={{ border: isClassic ? '1px solid #334155' : 'none', borderBottom: '1px dashed #E2E8F0', padding: 4, textAlign: 'right' }}>{row.qty}</td>
                            <td style={{ border: isClassic ? '1px solid #334155' : 'none', borderBottom: '1px dashed #E2E8F0', padding: 4, textAlign: 'right' }}>{formatVND(row.amt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div style={{ textAlign: 'right', fontWeight: 800, fontSize: 14 }}>
                      TỔNG CỘNG: {formatVND(550000)}
                    </div>
                    {form.printShowQr && previewQR && (
                      <div style={{ textAlign: 'center', marginTop: 8, paddingTop: 8, borderTop: '1px dashed #CBD5E1' }}>
                        <img src={previewQR} alt="VietQR" style={{ width: 96, height: 96, borderRadius: 6 }} />
                      </div>
                    )}
                    {form.receiptNote && (
                      <div style={{ textAlign: 'center', fontSize: 10.5, fontStyle: 'italic', color: '#475569', marginTop: 6 }}>
                        {form.receiptNote}
                      </div>
                    )}
                    <div style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 700, marginTop: 4 }}>
                      {form.receiptFooter || 'Cảm ơn quý khách & hẹn gặp lại!'}
                    </div>
                  </div>
                </div>
              </form>
            );
          })()}

          {section === 'activity' && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Clock size={18} color="var(--brand-primary)" /> Nhật ký hoạt động cửa hàng (Audit Log)
                  </h3>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                    Theo dõi lịch sử thao tác bán hàng, kiểm kho, chuyển ca &amp; thu chi của chủ shop và nhân viên
                  </div>
                </div>
                <input
                  className="form-input"
                  style={{ width: 220, padding: '6px 10px', fontSize: 13 }}
                  placeholder="Tìm theo tên hoặc hành động..."
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                />
              </div>
              {(() => {
                const q = logSearch.trim().toLowerCase();
                const list = (auditLogs || []).filter((l) => !q || `${l.action || ''} ${l.actor || ''}`.toLowerCase().includes(q));
                if (list.length === 0) {
                  return (
                    <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                      Chưa có nhật ký hoạt động nào phù hợp.
                    </div>
                  );
                }
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 480, overflowY: 'auto' }}>
                    {list.slice(0, 60).map((log, i) => (
                      <div key={log.id || i} style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-hairline)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>{log.action}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                            Người thực hiện: <strong>{log.actor || 'Hệ thống'}</strong>
                          </div>
                        </div>
                        <span style={{ fontSize: 11.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {log.createdAt ? formatDateTime(log.createdAt) : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}

          {section === 'backup' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {user && (
                <div className="card">
                  <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700 }}>Tài khoản đang đăng nhập</h3>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--brand-primary)' }}>{user.displayName || 'Chủ cửa hàng'}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>{user.email}</div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onSwitchAccount}>Đổi tài khoản</button>
                    <button type="button" className="btn btn-danger-soft" style={{ flex: 1 }} onClick={onSignOut}><LogOut size={16} /> Đăng xuất</button>
                  </div>
                </div>
              )}

              {user && (
                <div className="card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Thiết bị đang đăng nhập</h3>
                    <span className="badge badge-info">{(settings.authorizedDevices || []).length}/2 máy</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(settings.authorizedDevices || []).map((dev, idx) => {
                      const isCurrent = dev.id === currentDeviceId;
                      const isPrimary = dev.id === settings.primaryDeviceId;
                      const viewerIsPrimary = currentDeviceId === settings.primaryDeviceId;
                      return (
                        <div key={dev.id || idx} style={{ padding: '10px 12px', borderRadius: 'var(--radius-sm)', background: isPrimary ? 'var(--brand-primary-soft)' : 'var(--surface-muted)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                          <div>
                            <div style={{ fontSize: 13.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span>{dev.name || `Thiết bị ${idx + 1}`}</span>
                              <span className={isPrimary ? 'badge badge-warning' : 'badge badge-info'}>{isPrimary ? 'Máy chính' : 'Máy phụ'}</span>
                              {isCurrent && <span style={{ fontSize: 11.5, color: 'var(--brand-primary)' }}>(Máy này)</span>}
                            </div>
                            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                              Đăng nhập: {dev.lastActiveAt ? new Date(dev.lastActiveAt).toLocaleString('vi-VN') : 'Đang hoạt động'}
                            </div>
                          </div>
                          {viewerIsPrimary && !isPrimary && (
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onTransferPrimary?.(dev.id)}>Đặt làm Máy chính</button>
                              <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => onRemoveDevice?.(dev.id)}>Gỡ máy</button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="card">
                <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700 }}>Sao lưu &amp; Khôi phục Dữ liệu</h3>
                <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '0 0 10px' }}>
                  Mọi tài khoản và dữ liệu được sao lưu PostgreSQL đám mây và hỗ trợ xuất tệp <code>.json</code> dự phòng.
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={onDownloadBackup}><Download size={14} /> Tải bản sao lưu (.JSON)</button>
                  <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={14} /> Khôi phục từ tệp (.JSON)
                    <input type="file" accept=".json,application/json" hidden onChange={(e) => { const file = e.target.files?.[0]; if (file && onRestoreBackup) onRestoreBackup(file); e.target.value = ''; }} />
                  </label>
                </div>
              </div>

              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <Smartphone size={18} color="var(--brand-primary)" />
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Cài đặt ra màn hình chính điện thoại</h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
                  <div><strong>iPhone (Safari):</strong> Bấm <strong>Chia sẻ</strong> <Share2 size={12} style={{ display: 'inline' }} /> → <strong>Thêm vào MH chính</strong>.</div>
                  <div><strong>Android (Chrome):</strong> Bấm <strong>⋮</strong> → <strong>Cài đặt ứng dụng / Thêm vào màn hình chính</strong>.</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
