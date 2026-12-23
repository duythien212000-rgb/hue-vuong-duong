import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Crown,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { formatDateTime, formatDots, formatVND } from '../data/store';

export default function SuperAdminTab({ localApi, onCopy }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState({ stats: {}, stores: [], payments: [], saasWebhookSecret: '' });
  const [search, setSearch] = useState('');
  const [busyUid, setBusyUid] = useState('');

  const loadOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await localApi('/api/admin/overview', 'GET');
      setData(res);
    } catch (err) {
      setError(err.message || 'Không thể tải dữ liệu Super Admin.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const filteredStores = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.stores || [];
    return (data.stores || []).filter((s) =>
      `${s.shopName} ${s.displayName} ${s.email} ${s.phoneNumber} ${s.shortCode}`.toLowerCase().includes(q)
    );
  }, [data.stores, search]);

  const handleUpdateSub = async (targetUid, payload) => {
    setBusyUid(targetUid);
    try {
      await localApi('/api/admin/update-subscription', 'POST', { targetUid, ...payload });
      await loadOverview();
    } catch (err) {
      alert(err.message || 'Không thể cập nhật gói cước.');
    } finally {
      setBusyUid('');
    }
  };

  const saasWebhookUrl = `${window.location.origin}/api/webhook/saas-billing`;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Crown size={22} color="#B45309" /> Quản trị Hệ thống (Super Admin)
          </h2>
          <p className="page-subtitle">
            Quản lý toàn bộ các nhà thuốc/cửa hàng sử dụng phần mềm, gia hạn gói cước &amp; theo dõi doanh thu SaaS
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadOverview} disabled={loading}>
          <RefreshCw size={15} /> {loading ? 'Đang tải...' : 'Làm mới'}
        </button>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: 16, background: '#FEF2F2', borderColor: '#FCA5A5', color: '#B91C1C' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: 10, marginBottom: 16 }}>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Tổng nhà thuốc đăng ký</div>
          <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>
            {formatDots(data.stats?.totalStores || 0)}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Đang trả phí</div>
          <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 700, color: 'var(--success)', marginTop: 4 }}>
            {formatDots(data.stats?.paidStores || 0)}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Đang dùng thử</div>
          <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 700, color: '#0369A1', marginTop: 4 }}>
            {formatDots(data.stats?.trialStores || 0)}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Doanh thu bán phần mềm</div>
          <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 700, color: 'var(--brand-primary)', marginTop: 4 }}>
            {formatVND(data.stats?.saasRevenue || 0)}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16, background: '#F6FBF7', borderColor: 'var(--brand-primary)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <ShieldCheck size={18} color="var(--brand-primary)" />
          <strong style={{ color: 'var(--brand-primary)' }}>Link Webhook Tự động Gia hạn khi khách chuyển khoản VietQR</strong>
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 8 }}>
          Gắn link này vào SePay / App Android nhận tiền của bạn: khi khách chuyển đúng nội dung <code>HVDG &lt;MÃ SHOP&gt;</code> (199k / 399k / 3.990k), hệ thống tự động gia hạn gói cho khách ngay lập tức!
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
          <div style={{ background: '#fff', padding: 8, borderRadius: 6, border: '1px solid var(--border-hairline)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <code style={{ fontSize: 11.5, wordBreak: 'break-all', overflowWrap: 'anywhere', minWidth: 0 }}>{saasWebhookUrl}</code>
            <button type="button" className="btn btn-secondary btn-sm" style={{ flexShrink: 0 }} onClick={() => onCopy(saasWebhookUrl, 'Đã sao chép Link Webhook SaaS')}>
              <Copy size={13} />
            </button>
          </div>
          <div style={{ background: '#fff', padding: 8, borderRadius: 6, border: '1px solid var(--border-hairline)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <code style={{ fontSize: 11.5, wordBreak: 'break-all', overflowWrap: 'anywhere', minWidth: 0 }}>Secret: {data.saasWebhookSecret || '...'}</code>
            <button type="button" className="btn btn-secondary btn-sm" style={{ flexShrink: 0 }} onClick={() => onCopy(data.saasWebhookSecret || '', 'Đã sao chép Secret SaaS')}>
              <Copy size={13} />
            </button>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Danh sách Nhà thuốc / Khách hàng ({filteredStores.length})</h3>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: '100%', minWidth: 0 }}>
            <Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-muted)' }} />
            <input
              className="form-input"
              style={{ paddingLeft: 32, width: '100%', boxSizing: 'border-box' }}
              placeholder="Tìm tên shop, email, SĐT, mã..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filteredStores.map((st) => {
            const sub = st.subscription || {};
            const isSuspended = sub.status === 'suspended';
            const isExpired = sub.status === 'expired';
            return (
              <div
                key={st.uid}
                style={{
                  padding: 12,
                  borderRadius: 10,
                  border: '1px solid var(--border-hairline)',
                  background: isSuspended || isExpired ? '#FEF2F2' : '#fff',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <strong>{st.shopName}</strong>
                    <span className="badge badge-neutral">Mã: {st.shortCode}</span>
                    <span className={`badge ${sub.isSuperAdmin ? 'badge-warning' : sub.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                      {sub.planName} {sub.isSuperAdmin ? '' : `• Còn ${sub.daysLeft} ngày`}
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                    {st.email} {st.phoneNumber && `• ${st.phoneNumber}`} • {st.ordersCount} đơn (GMV: {formatVND(st.gmv)})
                  </div>
                </div>

                {!sub.isSuperAdmin && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={busyUid === st.uid}
                      onClick={() => handleUpdateSub(st.uid, { plan: 'basic', status: 'active', addDays: 30, paidAmount: 199000 })}
                    >
                      +30đ Cơ bản
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busyUid === st.uid}
                      onClick={() => handleUpdateSub(st.uid, { plan: 'pro', status: 'active', addDays: 30, paidAmount: 399000 })}
                    >
                      +30đ Pro
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={busyUid === st.uid}
                      onClick={() => handleUpdateSub(st.uid, { plan: 'pro_yearly', status: 'active', addDays: 365, paidAmount: 3990000 })}
                    >
                      +1 năm Pro
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ color: isSuspended ? 'var(--success)' : 'var(--danger)' }}
                      disabled={busyUid === st.uid}
                      onClick={() => handleUpdateSub(st.uid, { status: isSuspended ? 'active' : 'suspended' })}
                    >
                      {isSuspended ? <><Unlock size={14} /> Mở khóa</> : <><Lock size={14} /> Khóa</>}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {Array.isArray(data.payments) && data.payments.length > 0 && (
        <div className="card">
          <h3 style={{ margin: '0 0 10px', fontSize: 15.5, fontWeight: 700 }}>Lịch sử thu tiền bản quyền gần đây</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {data.payments.map((p) => (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '6px 8px', background: 'var(--bg-subtle)', borderRadius: 6 }}>
                <span>
                  <CheckCircle2 size={13} color="var(--success)" style={{ display: 'inline', marginRight: 4 }} />
                  <strong>{p.shopName}</strong> ({p.plan}, +{p.daysAdded} ngày) • {formatDateTime(p.createdAt)}
                </span>
                <strong className="tabular-nums" style={{ color: 'var(--brand-primary)' }}>{formatVND(p.amount)}</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
