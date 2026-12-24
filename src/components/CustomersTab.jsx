import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Copy,
  Crown,
  Edit3,
  Gift,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  formatDots,
  formatMoneyInputValue,
  formatVND,
  getCustomerTier,
  parseMoney,
} from '../data/store';

export default function CustomersTab({
  customers = [],
  onSaveCustomer,
  onDeleteCustomer,
  onCopy,
  onRequestConfirm,
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'vip' | 'birthday' | 'flagged'
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    birthday: '',
    address: '',
    notes: '',
    totalSpent: '',
    ordersCount: 1,
    returnedCount: 0,
    points: 0,
  });

  const currentMonth = new Date().getMonth() + 1;

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      const tier = getCustomerTier(c.totalSpent);
      if (filter === 'vip' && tier.id !== 'gold' && tier.id !== 'diamond') return false;
      if (filter === 'flagged' && (Number(c.returnedCount) || 0) === 0) return false;
      if (filter === 'birthday') {
        if (!c.birthday) return false;
        const m = Number(String(c.birthday).split('-')[1] || 0);
        if (m !== currentMonth) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${c.name} ${c.phone} ${c.notes || ''} ${c.address || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [customers, filter, search, currentMonth]);

  const openNew = () => {
    setEditingId(null);
    setForm({
      name: '',
      phone: '',
      birthday: '',
      address: '',
      notes: '',
      totalSpent: '',
      ordersCount: 1,
      returnedCount: 0,
      points: 0,
    });
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditingId(c.id);
    setForm({
      name: c.name || '',
      phone: c.phone || '',
      birthday: c.birthday || '',
      address: c.address || '',
      notes: c.notes || '',
      totalSpent: c.totalSpent ? formatDots(c.totalSpent) : '',
      ordersCount: c.ordersCount || 0,
      returnedCount: c.returnedCount || 0,
      points: c.points || Math.floor((Number(c.totalSpent) || 0) / 10000),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const spent = parseMoney(form.totalSpent);
    await onSaveCustomer(editingId, {
      name: form.name.trim(),
      phone: form.phone.trim(),
      birthday: form.birthday || '',
      address: form.address.trim(),
      notes: form.notes.trim(),
      totalSpent: spent,
      ordersCount: Number(form.ordersCount) || 0,
      returnedCount: Number(form.returnedCount) || 0,
      points: Number(form.points) || Math.floor(spent / 10000),
      updatedAt: new Date().toISOString(),
    });
    setModalOpen(false);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={22} color="var(--brand-primary)" /> Khách hàng (CRM) &amp; Hạng thành viên
          </h2>
          <p className="page-subtitle">
            Lưu hồ sơ, lịch sử mua/ghi chú, tích điểm Bạc/Vàng/Kim Cương, chúc sinh nhật &amp; cảnh báo SĐT bom hàng
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={openNew}>
          <Plus size={16} /> Thêm khách hàng
        </button>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
            <input
              className="form-input"
              style={{ paddingLeft: 36 }}
              placeholder="Tìm tên khách, SĐT, ghi chú..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: `Tất cả (${customers.length})`, icon: Users },
              { id: 'vip', label: 'VIP (Vàng / Kim Cương)', icon: Crown },
              { id: 'birthday', label: `Sinh nhật T${currentMonth}`, icon: Gift },
              { id: 'flagged', label: 'Cảnh báo hoàn / bom', icon: AlertTriangle },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <button
                  key={f.id}
                  type="button"
                  className={`btn btn-sm ${filter === f.id ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setFilter(f.id)}
                >
                  <Icon size={14} /> {f.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
          Chưa có hồ sơ khách hàng phù hợp. Khi bạn chốt đơn có SĐT ở quầy POS, khách sẽ tự động được lưu tại đây.
        </div>
      ) : (
        <div className="services-grid">
          {filtered.map((c) => {
            const tier = getCustomerTier(c.totalSpent);
            const isFlagged = (Number(c.returnedCount) || 0) > 0;
            const pts = c.points ?? Math.floor((Number(c.totalSpent) || 0) / 10000);
            const promoMsg = `Quản lý bán hàng thông minh kính chào ${c.name}! Gửi tặng quý khách (Hạng ${tier.label} - ${pts} điểm) ưu đãi giảm ${Math.max(5, tier.discountPct)}% cho đơn thuốc tiếp theo.`;
            return (
              <div
                key={c.id}
                className="card"
                style={{ borderColor: isFlagged ? '#FCA5A5' : 'var(--border-hairline)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <UserCheck size={16} color="var(--brand-primary)" />
                      {c.name}
                    </div>
                    <div className="tabular-nums" style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {c.phone || 'Chưa có SĐT'} {c.birthday ? `• SN: ${c.birthday}` : ''}
                    </div>
                  </div>
                  <span
                    className="badge"
                    style={{ background: tier.bg, color: tier.color, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <Award size={12} /> {tier.label}
                  </span>
                </div>

                {isFlagged && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-sm)',
                      background: '#FEF2F2',
                      color: '#B91C1C',
                      fontSize: 12,
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <AlertTriangle size={14} /> Cảnh báo: Từng hoàn / bom {c.returnedCount} đơn
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 10, fontSize: 12.5 }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: 11 }}>Tổng chi</span>
                    <strong className="tabular-nums" style={{ color: 'var(--brand-primary)' }}>{formatVND(c.totalSpent || 0)}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: 11 }}>Số đơn</span>
                    <strong className="tabular-nums">{c.ordersCount || 0} đơn</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: 11 }}>Điểm tích</span>
                    <strong className="tabular-nums">{formatDots(pts)} đ</strong>
                  </div>
                </div>

                {c.notes && (
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 8, background: 'var(--bg-subtle)', padding: '6px 8px', borderRadius: 6 }}>
                    {c.notes}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onCopy(promoMsg, 'Đã sao chép tin nhắn chăm sóc / chúc mừng')}
                  >
                    <Gift size={13} /> Chép tin ưu đãi
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(c)}>
                    <Edit3 size={13} /> Sửa
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ color: 'var(--danger)' }}
                    onClick={() =>
                      onRequestConfirm({
                        title: 'Xóa hồ sơ khách hàng',
                        message: `Xóa khách hàng "${c.name}"?`,
                        confirmLabel: 'Xóa',
                        onConfirm: () => onDeleteCustomer(c.id),
                      })
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
                {editingId ? 'Sửa hồ sơ khách hàng' : 'Thêm khách hàng mới'}
              </h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Họ tên khách *</label>
                  <input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Số điện thoại</label>
                  <input className="form-input tabular-nums" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Ngày sinh (nhắc ưu đãi)</label>
                  <input type="date" className="form-input" value={form.birthday} onChange={(e) => setForm({ ...form, birthday: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tổng đã chi (VNĐ)</label>
                  <input
                    className="form-input tabular-nums"
                    value={form.totalSpent}
                    onChange={(e) => setForm({ ...form, totalSpent: formatMoneyInputValue(e.target.value) })}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label className="form-label">Số đơn thành công</label>
                  <input type="number" className="form-input" value={form.ordersCount} onChange={(e) => setForm({ ...form, ordersCount: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Số đơn hoàn/bom</label>
                  <input type="number" className="form-input" value={form.returnedCount} onChange={(e) => setForm({ ...form, returnedCount: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Điểm tích lũy</label>
                  <input type="number" className="form-input" value={form.points} onChange={(e) => setForm({ ...form, points: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Địa chỉ giao hàng</label>
                <input className="form-input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Ghi chú bệnh án / Sở thích / Dị ứng</label>
                <textarea className="form-input" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                {editingId ? 'Lưu cập nhật' : 'Thêm khách hàng'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
