import React, { useEffect, useState } from 'react';
import { Check, Copy, Crown, RefreshCw, X } from 'lucide-react';
import { formatVND, getVietQRUrl } from '../data/store';

const FALLBACK_PLANS = [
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

export default function SaasUpgradeModal({
  open,
  locked = false,
  user,
  subscription,
  onClose,
  onRefreshState,
  onSignOut,
  onCopy,
}) {
  const [plans, setPlans] = useState(FALLBACK_PLANS);
  const [bank, setBank] = useState({ bankId: 'VCB', accountNumber: '9866606791', accountName: 'NGUYEN DUY THIEN' });
  const [selectedPlanId, setSelectedPlanId] = useState('pro');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch('/api/saas/plans')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.plans)) setPlans(d.plans);
        if (d.paymentBank) setBank(d.paymentBank);
      })
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const shortCode = (user?.uid || 'SHOP').replace(/^shop_/, '').slice(0, 6).toUpperCase();
  const activePlan = plans.find((p) => p.id === selectedPlanId) || plans[1] || plans[0];
  const transferContent = `HVDG ${shortCode}`;
  const qrUrl = getVietQRUrl({
    bankId: bank.bankId,
    accountNumber: bank.accountNumber,
    accountName: bank.accountName,
    amount: activePlan.price,
    addInfo: transferContent,
  });

  const handleCheckStatus = async () => {
    setChecking(true);
    try {
      await onRefreshState?.();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={() => !locked && onClose?.()}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 760, maxHeight: '92vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Crown size={20} color="#B45309" />
            {locked ? 'Tài khoản đã hết hạn dùng thử / Tạm khóa' : 'Nâng cấp & Gia hạn Gói phần mềm'}
          </h3>
          {!locked && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              <X size={18} />
            </button>
          )}
        </div>

        <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 14px' }}>
          Gói hiện tại: <strong>{subscription?.planName || 'Dùng thử'}</strong> • Mã cửa hàng của bạn: <strong>{shortCode}</strong>.
          Chọn gói bên dưới và quét mã QR chuyển khoản đúng nội dung để hệ thống <strong>tự động kích hoạt ngay sau 5 giây</strong>.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10, marginBottom: 16 }}>
          {plans.map((p) => {
            const isSel = p.id === selectedPlanId;
            return (
              <div
                key={p.id}
                onClick={() => setSelectedPlanId(p.id)}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  border: isSel ? '2px solid var(--brand-primary)' : '1px solid var(--border-hairline)',
                  background: isSel ? '#F6FBF7' : '#fff',
                  cursor: 'pointer',
                }}
              >
                <span className="badge badge-warning" style={{ marginBottom: 6 }}>{p.badge}</span>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{p.name}</div>
                <div className="tabular-nums" style={{ fontSize: 20, fontWeight: 800, color: 'var(--brand-primary)', margin: '4px 0 8px' }}>
                  {formatVND(p.price)} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)' }}>/ {p.days} ngày</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, color: 'var(--text-secondary)' }}>
                  {p.features.map((f) => (
                    <div key={f} style={{ display: 'flex', gap: 5, alignItems: 'flex-start' }}>
                      <Check size={13} color="var(--success)" style={{ flexShrink: 0, marginTop: 2 }} />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', padding: 14, borderRadius: 10, background: 'var(--bg-subtle)', border: '1px solid var(--border-hairline)' }}>
          <img src={qrUrl} alt="VietQR Gia hạn" style={{ width: 170, height: 170, borderRadius: 8, background: '#fff', padding: 4 }} />
          <div style={{ flex: 1, minWidth: 220, fontSize: 13 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--brand-primary)', marginBottom: 6 }}>
              Thanh toán {activePlan.name} — {formatVND(activePlan.price)}
            </div>
            <div>Ngân hàng: <strong>{bank.bankId}</strong> • STK: <strong>{bank.accountNumber}</strong></div>
            <div>Chủ TK: <strong>{bank.accountName}</strong></div>
            <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span>Nội dung CK bắt buộc: <code style={{ fontWeight: 700, color: '#B91C1C', fontSize: 14 }}>{transferContent}</code></span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onCopy?.(transferContent, 'Đã sao chép nội dung CK')}>
                <Copy size={13} /> Sao chép
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleCheckStatus} disabled={checking}>
                <RefreshCw size={14} /> {checking ? 'Đang kiểm tra...' : 'Tôi đã chuyển khoản — Kiểm tra ngay'}
              </button>
              {locked && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={onSignOut}>
                  Đăng xuất
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
