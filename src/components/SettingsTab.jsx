import React, { useEffect, useState } from 'react';
import {
  Copy,
  Download,
  LogOut,
  MessageSquareText,
  Save,
  Share2,
  ShieldCheck,
  Smartphone,
  Upload,
} from 'lucide-react';
import {
  VIETQR_BANKS,
  getVietQRUrl,
  hasSecurityPin,
  saveSecurityPin,
  verifySecurityPin,
} from '../data/store';

export default function SettingsTab({
  user,
  settings,
  currentDeviceId,
  onRemoveDevice,
  onTransferPrimary,
  onSaveSettings,
  onRegenerateWebhookToken,
  onTestWebhook,
  onSwitchAccount,
  onSignOut,
  onSaveSecurityPin,
  onCopy,
  onNavigate,
  onDownloadBackup,
  onRestoreBackup,
}) {
  const [form, setForm] = useState(settings);
  const [pinConfigured, setPinConfigured] = useState(() => hasSecurityPin(user?.uid, settings.securityPinHash));
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [pinMsg, setPinMsg] = useState('');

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

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const previewQR =
    settings.customQrImage ||
    getVietQRUrl({
      bankId: form.bankId,
      accountNumber: form.accountNumber,
      accountName: form.accountName,
      amount: 0,
      addInfo: 'HUE VUONG DUONG',
    });

  const webhookUrl = user
    ? `${window.location.origin}/api/webhook/bank/${user.uid}`
    : '';

  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveSettings(form);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Cài đặt &amp; Tự động nhận tiền</h2>
          <p className="page-subtitle">
            Cấu hình tài khoản Vietcombank (VietQR), kết nối tự động từ ngân hàng &amp; cài app lên điện thoại
          </p>
        </div>
      </div>

      <div className="two-col-grid">
        {/* Bank Settings (2FA Protected) */}
        <div className="card">
          <h3 style={{ margin: '0 0 14px', fontSize: 16.5, fontWeight: 700 }}>
            Tài khoản ngân hàng nhận CK (VietQR)
          </h3>

          <div className="form-group">
            <label className="form-label">Ngân hàng nhận tiền (VietQR)</label>
            <select
              className="form-select"
              disabled
              style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)', cursor: 'not-allowed' }}
              value={form.bankId}
            >
              {VIETQR_BANKS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Số tài khoản (khóa bảo mật 2 lớp)</label>
            <input
              className="form-input tabular-nums"
              readOnly
              disabled
              style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)', cursor: 'not-allowed' }}
              value={form.accountNumber}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Tên chủ tài khoản (khóa bảo mật 2 lớp)</label>
            <input
              className="form-input"
              readOnly
              disabled
              style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)', cursor: 'not-allowed' }}
              value={form.accountName}
            />
          </div>

          <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={onSwitchAccount}>
            <ShieldCheck size={16} /> Đổi tài khoản ngân hàng (Bảo mật 2 lớp)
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
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  className="form-input tabular-nums"
                  placeholder="PIN cũ (6 số)"
                  value={oldPin}
                  onChange={(e) => setOldPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              )}
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                className="form-input tabular-nums"
                placeholder="PIN mới (6 số)"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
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
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 8 }}>
                Mã QR tại quầy
              </div>
              <img
                src={previewQR}
                alt="Preview VietQR"
                style={{ width: 170, borderRadius: 10, background: '#fff', padding: 6 }}
              />
            </div>
          )}
        </div>

        {/* Automatic Bank Sync + Google Account + Phone Install */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ borderColor: '#C9DDD1', background: 'var(--brand-primary-soft)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <MessageSquareText size={20} color="var(--brand-primary)" />
              <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, color: 'var(--brand-primary)' }}>
                Đọc tin nhắn Chuyển khoản (Thay thế MacroDroid)
              </h3>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 12px' }}>
              Không cần cài app MacroDroid phức tạp nữa! Hệ thống đã tách riêng mục <strong>Đọc tin CK</strong> ngay trong ứng dụng: chỉ cần 1 chạm dán tin nhắn biến động số dư từ ngân hàng, app sẽ tự bóc tách số tiền, người chuyển và cộng thẳng vào <strong>Tiền vào TK</strong>.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigate && onNavigate('bank-sync')}
            >
              <MessageSquareText size={16} /> Mở mục Đọc tin CK ngay
            </button>
          </div>

          {user && (
            <div className="card">
              <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700 }}>
                Tài khoản đang đăng nhập
              </h3>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--brand-primary)' }}>
                {user.displayName || 'Chủ Nhà thuốc Huệ Vương Đường'}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
                {user.email}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={onSwitchAccount}
                >
                  Đổi tài khoản
                </button>
                <button
                  type="button"
                  className="btn btn-danger-soft"
                  style={{ flex: 1 }}
                  onClick={onSignOut}
                >
                  <LogOut size={16} /> Đăng xuất
                </button>
              </div>
            </div>
          )}

          {user && (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={18} color="var(--brand-primary)" />
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                    Thiết bị đang đăng nhập
                  </h3>
                </div>
                <span className="badge badge-info">
                  {(settings.authorizedDevices || []).length}/2 máy
                </span>
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '0 0 10px' }}>
                {currentDeviceId === settings.primaryDeviceId
                  ? 'Bạn đang dùng Máy chính (quyền quản lý cao nhất: có thể gỡ Máy phụ hoặc chuyển quyền Máy chính).'
                  : 'Bạn đang dùng Máy phụ. Chỉ Máy chính (iPhone chứa mail gốc) mới có quyền gỡ hoặc quản lý thiết bị.'}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(settings.authorizedDevices || []).map((dev, idx) => {
                  const isCurrent = dev.id === currentDeviceId;
                  const isPrimary = dev.id === settings.primaryDeviceId;
                  const viewerIsPrimary = currentDeviceId === settings.primaryDeviceId;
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
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span>{dev.name || `Thiết bị ${idx + 1}`}</span>
                          <span className={isPrimary ? 'badge badge-warning' : 'badge badge-info'}>
                            {isPrimary ? 'Máy chính' : 'Máy phụ'}
                          </span>
                          {isCurrent && (
                            <span style={{ fontSize: 11.5, color: 'var(--brand-primary)', fontWeight: 600 }}>
                              (Máy này)
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                          Đăng nhập: {dev.lastActiveAt ? new Date(dev.lastActiveAt).toLocaleString('vi-VN') : 'Đang hoạt động'}
                        </div>
                      </div>
                      {viewerIsPrimary && !isPrimary && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onTransferPrimary?.(dev.id)}
                          >
                            Đặt làm Máy chính
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-soft btn-sm"
                            onClick={() => onRemoveDevice?.(dev.id)}
                          >
                            Gỡ máy
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="card">
            <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={18} color="var(--brand-primary)" /> Sao lưu &amp; Khôi phục Dữ liệu
            </h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '0 0 10px' }}>
              Hệ thống tự động lưu bản dự phòng trên trình duyệt và hỗ trợ tải về tệp <code>.json</code> để không bao giờ mất dữ liệu khi đổi máy hoặc bảo trì server.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={onDownloadBackup}>
                <Download size={14} /> Tải bản sao lưu (.JSON)
              </button>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> Khôi phục từ tệp (.JSON)
                <input
                  type="file"
                  accept=".json,application/json"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && onRestoreBackup) onRestoreBackup(file);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Smartphone size={18} color="var(--brand-primary)" />
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                Cài đặt ra màn hình chính điện thoại
              </h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
              <div>
                <strong>iPhone (Safari):</strong> Bấm <strong>Chia sẻ</strong> <Share2 size={12} style={{ display: 'inline' }} /> → <strong>Thêm vào MH chính</strong>.
              </div>
              <div>
                <strong>Android (Chrome):</strong> Bấm <strong>⋮</strong> → <strong>Cài đặt ứng dụng / Thêm vào màn hình chính</strong>.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
