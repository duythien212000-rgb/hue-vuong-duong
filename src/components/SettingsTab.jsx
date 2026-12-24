import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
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
  VIETQR_BANKS,
  formatOrderCode,
  getVietQRUrl,
  hasSecurityPin,
  saveSecurityPin,
  verifySecurityPin,
} from '../data/store';

const SETTINGS_MENU = [
  { id: 'general', label: 'Cấu hình chung & Mã đơn', icon: Store },
  { id: 'payment', label: 'Ngân hàng VietQR & PIN', icon: Building2 },
  { id: 'sync', label: 'Tự động nhận tiền CK', icon: MessageSquareText },
  { id: 'prints', label: 'Mẫu in & Hóa đơn', icon: Printer },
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

          {section === 'prints' && (
            <form onSubmit={handleSaveGeneral} className="card">
              <h3 style={{ margin: '0 0 12px', fontSize: 16.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Printer size={18} color="var(--brand-primary)" /> Cấu hình Mẫu in Hóa đơn K80 &amp; Phiếu gửi
              </h3>
              <div className="form-group">
                <label className="form-label">Lời chào chân hóa đơn (In ở cuối bill K80)</label>
                <input className="form-input" value={form.receiptFooter} onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, marginBottom: 14, cursor: 'pointer' }}>
                <input type="checkbox" checked={form.printLogoOnReceipt} onChange={(e) => setForm({ ...form, printLogoOnReceipt: e.target.checked })} />
                Hiển thị Tên cửa hàng &amp; Slogan thương hiệu ở đầu phiếu in
              </label>
              <button type="submit" className="btn btn-primary" disabled={savingGeneral}>
                <CheckCircle2 size={15} /> Lưu cấu hình Mẫu in
              </button>
            </form>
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
