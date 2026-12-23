import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Building,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  History,
  Plus,
  Shield,
  Tag,
  Trash2,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  formatDateTime,
  formatDots,
  formatMoneyInputValue,
  formatVND,
  parseMoney,
} from '../data/store';

const ROLE_OPTIONS = [
  { id: 'owner', label: 'Chủ nhà thuốc (Toàn quyền)', hideCost: false },
  { id: 'manager', label: 'Quản lý cơ sở', hideCost: false },
  { id: 'pharmacist', label: 'Dược sĩ bốc thuốc (Ẩn giá vốn)', hideCost: true },
  { id: 'cashier', label: 'Thu ngân (Ẩn giá vốn & Lãi lỗ)', hideCost: true },
];

export default function ErpProTab({
  settings,
  activeStaff,
  hideCost = false,
  onSelectActiveStaff,
  onRequestOwnerUnlock,
  staff = [],
  debts = [],
  promos = [],
  branches = [],
  auditLogs = [],
  attendance = [],
  transfers = [],
  customers = [],
  onSaveStaff,
  onDeleteStaff,
  onSaveAttendance,
  onSaveDebt,
  onDeleteDebt,
  onSavePromo,
  onDeletePromo,
  onSaveBranch,
  onDeleteBranch,
  onSaveSettings,
  onAddAuditLog,
  onCopy,
}) {
  const [subTab, setSubTab] = useState('staff');
  const [remindedIds, setRemindedIds] = useState({});
  const [attMonth, setAttMonth] = useState(() => new Date().toISOString().slice(0, 7));

  // Staff form
  const [staffForm, setStaffForm] = useState({ name: '', role: 'pharmacist', pin: '1234' });
  const [pinPrompt, setPinPrompt] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const roleOptions = useMemo(
    () => (Array.isArray(settings?.customRoles) && settings.customRoles.length ? settings.customRoles : ROLE_OPTIONS),
    [settings?.customRoles]
  );
  const [newRoleLabel, setNewRoleLabel] = useState('');
  const [newRoleHideCost, setNewRoleHideCost] = useState(true);
  const [editingRoles, setEditingRoles] = useState(false);

  // Promo form
  const [promoForm, setPromoForm] = useState({ code: '', title: '', type: 'percent', value: '10' });

  // Debt form
  const [debtForm, setDebtForm] = useState({ kind: 'receivable', partyName: '', phone: '', totalAmount: '', paidAmount: '', dueDate: '', note: '' });
  const [payAmountMap, setPayAmountMap] = useState({});

  // Branch & transfer form
  const [branchForm, setBranchForm] = useState({ name: '', address: '', phone: '' });
  const [stockMove, setStockMove] = useState({ fromBranch: 'Cơ sở chính', toBranch: '', itemNote: '' });

  // E-Invoice config
  const eInv = settings?.eInvoice || {};
  const [eInvForm, setEInvForm] = useState({
    provider: eInv.provider || 'Viettel S-Invoice',
    taxCode: eInv.taxCode || '',
    templateCode: eInv.templateCode || '1/001',
    serial: eInv.serial || 'C26THV',
    apiUrl: eInv.apiUrl || '',
  });

  const totalRevenue = useMemo(
    () => transfers.reduce((s, t) => s + (Number(t.amount) || 0), 0),
    [transfers]
  );

  // Refill reminders from recent transfers
  const refillReminders = useMemo(() => {
    const map = new Map();
    for (const t of transfers) {
      const name = (t.customerName || '').trim();
      if (!name || name === 'Khách chuyển khoản' || name === 'Khách lẻ') continue;
      const key = (t.customerPhone || name).toLowerCase();
      if (map.has(key)) continue;
      const matchedCust = !t.customerPhone
        ? customers.find((c) => (c.name || '').trim().toLowerCase() === name.toLowerCase())
        : null;
      const phone = t.customerPhone || matchedCust?.phone || '';
      const courseDays = Number(t.courseDays) || 7;
      const boughtAt = new Date(t.createdAt || Date.now());
      const dueAt = new Date(boughtAt.getTime() + courseDays * 86400000);
      const daysLeft = Math.ceil((dueAt.getTime() - Date.now()) / 86400000);
      map.set(key, {
        id: t.id,
        name,
        phone,
        serviceName: t.serviceName || 'Thuốc thang Đông y',
        courseDays,
        daysLeft,
        dueDateStr: dueAt.toLocaleDateString('vi-VN'),
        amount: t.amount,
      });
    }
    return Array.from(map.values()).sort((a, b) => a.daysLeft - b.daysLeft);
  }, [transfers]);

  const debtTotals = useMemo(() => {
    const receivable = debts
      .filter((d) => d.kind === 'receivable')
      .reduce((s, d) => s + Math.max(0, (Number(d.totalAmount) || 0) - (Number(d.paidAmount) || 0)), 0);
    const payable = debts
      .filter((d) => d.kind === 'payable')
      .reduce((s, d) => s + Math.max(0, (Number(d.totalAmount) || 0) - (Number(d.paidAmount) || 0)), 0);
    return { receivable, payable };
  }, [debts]);

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    if (!staffForm.name.trim()) return;
    await onSaveStaff(null, {
      name: staffForm.name.trim(),
      role: staffForm.role,
      pin: staffForm.pin.trim() || '1234',
      checkedIn: false,
      checkInsCount: 0,
      lastCheckIn: '',
    });
    await onAddAuditLog?.(`Thêm nhân viên ${staffForm.name.trim()} (${staffForm.role})`);
    setStaffForm({ name: '', role: roleOptions[1]?.id || 'pharmacist', pin: '1234' });
  };

  const handleToggleCheckIn = async (st) => {
    const nextChecked = !st.checkedIn;
    const nowIso = new Date().toISOString();
    await onSaveStaff(st.id, {
      checkedIn: nextChecked,
      checkInsCount: (Number(st.checkInsCount) || 0) + (nextChecked ? 1 : 0),
      lastCheckIn: nowIso,
    });
    if (onSaveAttendance) {
      if (nextChecked) {
        await onSaveAttendance(null, {
          staffId: st.id,
          staffName: st.name,
          role: st.role,
          checkInAt: nowIso,
          checkOutAt: '',
          hours: 0,
          monthKey: nowIso.slice(0, 7),
        });
      } else {
        const openRec = attendance.find((a) => a.staffId === st.id && !a.checkOutAt);
        if (openRec) {
          const hrs = Math.max(0, Math.round(((Date.now() - new Date(openRec.checkInAt).getTime()) / 3600000) * 100) / 100);
          await onSaveAttendance(openRec.id, { checkOutAt: nowIso, hours: hrs });
        }
      }
    }
    await onAddAuditLog?.(`${st.name} ${nextChecked ? 'Check-in vào ca' : 'Check-out tan ca'}`);
  };

  const monthlyAttendance = useMemo(() => {
    const rows = attendance.filter((a) => (a.monthKey || (a.checkInAt || '').slice(0, 7)) === attMonth);
    const map = new Map();
    for (const s of staff) {
      map.set(s.id, { staffId: s.id, name: s.name, shifts: 0, hours: 0, orders: 0, revenue: 0, customers: new Set() });
    }
    for (const r of rows) {
      const cur = map.get(r.staffId) || { staffId: r.staffId, name: r.staffName || 'Nhân viên', shifts: 0, hours: 0, orders: 0, revenue: 0, customers: new Set() };
      cur.shifts += 1;
      cur.hours += Number(r.hours) || 0;
      map.set(r.staffId, cur);
    }
    for (const t of transfers) {
      const tMonth = (t.createdAt || '').slice(0, 7);
      if (tMonth !== attMonth) continue;
      const sid = t.staffId || 'owner';
      const cur = map.get(sid) || {
        staffId: sid,
        name: t.staffName || (sid === 'owner' ? 'Chủ nhà thuốc' : 'Nhân viên'),
        shifts: 0,
        hours: 0,
        orders: 0,
        revenue: 0,
        customers: new Set(),
      };
      cur.orders += 1;
      cur.revenue += Number(t.amount) || 0;
      const custKey = (t.customerPhone || t.customerName || '').trim().toLowerCase();
      if (custKey && custKey !== 'khách lẻ' && custKey !== 'khách chuyển khoản') {
        cur.customers.add(custKey);
      }
      map.set(sid, cur);
    }
    const summary = Array.from(map.values())
      .map((x) => ({ ...x, customerCount: x.customers.size }))
      .sort((a, b) => b.revenue - a.revenue);
    return {
      summary,
      logs: rows,
    };
  }, [attendance, staff, transfers, attMonth]);

  const handleExportAttendanceCSV = () => {
    const headers = ['Nhân viên', 'Tháng', 'Số ca', 'Tổng giờ làm'];
    const rows = monthlyAttendance.summary.map((r) => [r.name, attMonth, r.shifts, r.hours.toFixed(2)]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bang-cong-${attMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const requestCheckIn = (st) => {
    if (!activeStaff || activeStaff.id === st.id) {
      handleToggleCheckIn(st);
      return;
    }
    setPinPrompt({ target: st, mode: 'checkin' });
    setPinInput('');
  };

  const handleSwitchRole = (targetStaff) => {
    if (!targetStaff) {
      setPinPrompt({ target: null, mode: 'switch' });
      setPinInput('');
      return;
    }
    if (targetStaff.pin) {
      setPinPrompt({ target: targetStaff, mode: 'switch' });
      setPinInput('');
    } else {
      onSelectActiveStaff(targetStaff);
    }
  };

  const confirmSwitchRole = (e) => {
    e.preventDefault();
    if (!pinPrompt) return;
    const expected = pinPrompt.target ? pinPrompt.target.pin : (settings?.ownerSwitchPin || '0000');
    if (pinPrompt.target && pinInput !== expected) {
      alert('Mã PIN nhân viên chưa đúng!');
      return;
    }
    if (pinPrompt.mode === 'checkin' && pinPrompt.target) {
      handleToggleCheckIn(pinPrompt.target);
    } else {
      onSelectActiveStaff(pinPrompt.target || null);
      onAddAuditLog?.(`Chuyển ca làm việc sang: ${pinPrompt.target ? pinPrompt.target.name : 'Chủ nhà thuốc'}`);
    }
    setPinPrompt(null);
    setPinInput('');
  };

  const handleCreatePromo = async (e) => {
    e.preventDefault();
    if (!promoForm.code.trim()) return;
    await onSavePromo(null, {
      code: promoForm.code.trim().toUpperCase(),
      title: promoForm.title.trim() || `Ưu đãi ${promoForm.code.trim().toUpperCase()}`,
      type: promoForm.type,
      value: Number(promoForm.value) || 0,
      active: true,
    });
    setPromoForm({ code: '', title: '', type: 'percent', value: '10' });
  };

  const handleCreateDebt = async (e) => {
    e.preventDefault();
    if (!debtForm.partyName.trim()) return;
    await onSaveDebt(null, {
      kind: debtForm.kind,
      partyName: debtForm.partyName.trim(),
      phone: debtForm.phone.trim(),
      totalAmount: parseMoney(debtForm.totalAmount),
      paidAmount: parseMoney(debtForm.paidAmount),
      dueDate: debtForm.dueDate || '',
      note: debtForm.note.trim(),
    });
    await onAddAuditLog?.(`Ghi sổ công nợ ${debtForm.kind === 'receivable' ? 'Khách nợ' : 'Nợ NCC'}: ${debtForm.partyName.trim()}`);
    setDebtForm({ kind: 'receivable', partyName: '', phone: '', totalAmount: '', paidAmount: '', dueDate: '', note: '' });
  };

  const handlePayMoreDebt = async (d) => {
    const addAmt = parseMoney(payAmountMap[d.id] || '');
    if (addAmt <= 0) return;
    const nextPaid = Math.min(Number(d.totalAmount) || 0, (Number(d.paidAmount) || 0) + addAmt);
    await onSaveDebt(d.id, { paidAmount: nextPaid });
    await onAddAuditLog?.(`Thanh toán công nợ ${d.partyName}: +${formatVND(addAmt)}`);
    setPayAmountMap((prev) => ({ ...prev, [d.id]: '' }));
  };

  const handleExportSampleEInvoice = (tr) => {
    const payload = {
      provider: eInvForm.provider,
      taxCode: eInvForm.taxCode || '0109999999',
      templateCode: eInvForm.templateCode,
      serial: eInvForm.serial,
      invoiceDate: new Date().toISOString(),
      buyerName: tr?.customerName || 'Khách lẻ',
      itemName: tr?.serviceName || 'Thuốc thang Đông y',
      totalAmount: tr?.amount || 0,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `HDDT-${eInvForm.serial}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onAddAuditLog?.(`Xuất nháp HĐĐT (${eInvForm.provider}) cho ${payload.buyerName}`);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Quản trị Pro — Nhân sự, Công nợ, Chi nhánh &amp; HĐĐT</h2>
          <p className="page-subtitle">
            Phân quyền nhân viên ẩn giá vốn, chấm công, nhắc lịch tái mua, công nợ 2 chiều, đa chi nhánh &amp; hóa đơn điện tử
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="badge badge-info">
            <UserCheck size={13} /> Ca hiện tại: {activeStaff ? `${activeStaff.name} (${(roleOptions.find((r) => r.id === activeStaff.role)?.label || '').split(' ')[0]})` : 'Chủ nhà thuốc (Toàn quyền)'}
          </span>
          {activeStaff && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onRequestOwnerUnlock?.()}>
              <Shield size={14} /> Về quyền Chủ (Cần MK)
            </button>
          )}
        </div>
      </div>

      <div className="chip-row" style={{ marginBottom: 16 }}>
        {[
          { id: 'staff', label: `Nhân sự & Log (${staff.length})` },
          { id: 'crm-auto', label: `Nhắc thuốc (${refillReminders.length}) & KM (${promos.length})` },
          { id: 'debts', label: `Công nợ (${debts.length})` },
          { id: 'branches', label: 'Chi nhánh & HĐĐT' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`chip ${subTab === t.id ? 'active' : ''}`}
            onClick={() => setSubTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'staff' && (
        <div className="two-col-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {!hideCost && (
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Users size={18} color="var(--brand-primary)" /> Thêm Nhân viên &amp; Phân quyền
                  </h3>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditingRoles((v) => !v)}
                  >
                    <Shield size={14} /> {editingRoles ? 'Đóng chỉnh sửa quyền' : 'Thêm / Sửa quyền'}
                  </button>
                </div>

              {editingRoles && (
                <div style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: 'var(--bg-subtle)', border: '1px solid var(--border-hairline)' }}>
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Danh sách quyền hiện có (Bấm để sửa tên hoặc bật/tắt Ẩn giá vốn):</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
                    {roleOptions.map((r) => (
                      <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <input
                          className="form-input"
                          style={{ flex: 1, minWidth: 160, padding: '5px 8px', fontSize: 12.5 }}
                          value={r.label}
                          onChange={(e) => {
                            const next = roleOptions.map((x) => (x.id === r.id ? { ...x, label: e.target.value } : x));
                            onSaveSettings({ customRoles: next });
                          }}
                        />
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={Boolean(r.hideCost)}
                            disabled={r.id === 'owner'}
                            onChange={(e) => {
                              const next = roleOptions.map((x) => (x.id === r.id ? { ...x, hideCost: e.target.checked } : x));
                              onSaveSettings({ customRoles: next });
                            }}
                          />
                          Ẩn giá vốn
                        </label>
                        {r.id !== 'owner' && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ color: 'var(--danger)', padding: '2px 6px' }}
                            onClick={() => {
                              const next = roleOptions.filter((x) => x.id !== r.id);
                              onSaveSettings({ customRoles: next });
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                      className="form-input"
                      style={{ flex: 1, minWidth: 150, padding: '5px 8px', fontSize: 12.5 }}
                      placeholder="Tên quyền mới (VD: Kế toán / CTV)"
                      value={newRoleLabel}
                      onChange={(e) => setNewRoleLabel(e.target.value)}
                    />
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, cursor: 'pointer' }}>
                      <input type="checkbox" checked={newRoleHideCost} onChange={(e) => setNewRoleHideCost(e.target.checked)} />
                      Ẩn giá vốn
                    </label>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        if (!newRoleLabel.trim()) return;
                        const next = [...roleOptions, { id: `role_${Date.now()}`, label: newRoleLabel.trim(), hideCost: newRoleHideCost }];
                        onSaveSettings({ customRoles: next });
                        setNewRoleLabel('');
                      }}
                    >
                      <Plus size={14} /> Thêm quyền
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handleCreateStaff} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                <div>
                  <label style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Tên nhân viên *</label>
                  <input className="form-input" placeholder="VD: Dược sĩ An" required value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} />
                </div>
                <div>
                  <label style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Vai trò / Quyền</label>
                  <select className="form-select" value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}>
                    {roleOptions.map((r) => (
                      <option key={r.id} value={r.id}>{r.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'block', marginBottom: 2 }}>Mã PIN vào ca (4 số)</label>
                  <input className="form-input" placeholder="VD: 1234" maxLength={6} value={staffForm.pin} onChange={(e) => setStaffForm({ ...staffForm, pin: e.target.value })} />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" style={{ gridColumn: '1 / -1' }}>
                  <Plus size={15} /> Thêm nhân viên
                </button>
              </form>
              </div>
            )}

            <div className="card">
              <h3 style={{ margin: '0 0 10px', fontSize: 15.5, fontWeight: 700 }}>
                Chấm công &amp; Chuyển ca
              </h3>
              {staff.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                  Chưa có nhân viên nào. Thêm nhân viên ở trên để bật phân quyền ẩn giá vốn và chấm công.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {staff.map((st) => {
                    return (
                      <div key={st.id} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-hairline)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                        <div>
                          <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span>{st.name}</span>
                            {!activeStaff ? (
                              <select
                                className="form-select"
                                style={{ padding: '2px 8px', fontSize: 12, width: 'auto' }}
                                value={st.role}
                                onChange={(e) => onSaveStaff(st.id, { role: e.target.value })}
                              >
                                {roleOptions.map((r) => (
                                  <option key={r.id} value={r.id}>{r.label}</option>
                                ))}
                              </select>
                            ) : (
                              <span className="badge badge-neutral">
                                {(roleOptions.find((r) => r.id === st.role)?.label || st.role).replace(/\s*\([^)]*\)/g, '').trim()}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                            Chấm công: <strong>{st.checkInsCount || 0} ca</strong>
                            {st.lastCheckIn && ` • Gần nhất: ${formatDateTime(st.lastCheckIn)}`}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                          {activeStaff?.id === st.id ? (
                            <button type="button" className={`btn btn-sm ${st.checkedIn ? 'btn-primary' : 'btn-secondary'}`} onClick={() => handleToggleCheckIn(st)}>
                              <Clock size={14} /> {st.checkedIn ? 'Đang trong ca (Ra ca)' : 'Chấm công Vào ca'}
                            </button>
                          ) : (
                            st.checkedIn && (
                              <span className="badge badge-success" style={{ padding: '6px 10px' }}>
                                <Clock size={13} /> Đang trong ca
                              </span>
                            )
                          )}
                          {activeStaff?.id !== st.id && (
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleSwitchRole(st)}>
                              <Shield size={14} /> Vào ca này
                            </button>
                          )}
                          {!activeStaff && (
                            <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => onDeleteStaff(st.id)}>
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
                  Bảng công &amp; So sánh Năng lực Nhân viên
                </h3>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5 }}>
                    <span>Tháng</span>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      className="form-input tabular-nums"
                      style={{ width: 54, padding: '4px 6px', fontSize: 12.5, textAlign: 'center' }}
                      value={Number(attMonth.split('-')[1] || 12)}
                      onChange={(e) => {
                        const m = Math.min(12, Math.max(1, Number(e.target.value) || 1));
                        const y = attMonth.split('-')[0] || String(new Date().getFullYear());
                        setAttMonth(`${y}-${String(m).padStart(2, '0')}`);
                      }}
                    />
                    <span>/ Năm</span>
                    <input
                      type="number"
                      min={2020}
                      max={2099}
                      className="form-input tabular-nums"
                      style={{ width: 72, padding: '4px 6px', fontSize: 12.5, textAlign: 'center' }}
                      value={Number(attMonth.split('-')[0] || new Date().getFullYear())}
                      onChange={(e) => {
                        const y = Math.min(2099, Math.max(2020, Number(e.target.value) || new Date().getFullYear()));
                        const m = attMonth.split('-')[1] || '12';
                        setAttMonth(`${y}-${m}`);
                      }}
                    />
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportAttendanceCSV}>
                    Xuất Excel
                  </button>
                </div>
              </div>
              {monthlyAttendance.summary.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Chưa có dữ liệu chấm công trong tháng {attMonth}.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {monthlyAttendance.summary.map((row, idx) => (
                    <div key={row.staffId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '8px 10px', borderRadius: 6, background: 'var(--bg-subtle)', fontSize: 13 }}>
                      <div>
                        <strong>#{idx + 1} {row.name}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                          {row.shifts} ca ({row.hours.toFixed(1)}h) • {row.orders} đơn • {row.customerCount} khách hàng
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <strong className="tabular-nums" style={{ color: 'var(--brand-primary)' }}>{formatVND(row.revenue)}</strong>
                        {row.orders > 0 && (
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            TB: {formatVND(Math.round(row.revenue / row.orders))}/đơn
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card" style={{ height: 'fit-content' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <History size={17} color="var(--brand-primary)" /> Nhật ký thao tác (Audit Log)
            </h3>
            {auditLogs.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Chưa có thao tác nào được ghi lại.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 420, overflowY: 'auto' }}>
                {auditLogs.slice(0, 30).map((log) => (
                  <div key={log.id} style={{ fontSize: 12.5, paddingBottom: 6, borderBottom: '1px dashed var(--border-hairline)' }}>
                    <div style={{ fontWeight: 600 }}>{log.action}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {log.actor || 'Chủ nhà thuốc'} • {formatDateTime(log.createdAt)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'crm-auto' && (
        <div className="two-col-grid">
          <div className="card">
            <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <BellRing size={18} color="var(--brand-primary)" /> Khách sắp hết thuốc / Cần nhắc tái mua
            </h3>
            {refillReminders.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Chưa có đơn hàng nào có thông tin khách hàng để nhắc lịch uống hết thuốc.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {refillReminders.map((r) => {
                  const msg = `Dạ nhà thuốc Đông y Huệ Vương Đường xin chào anh/chị ${r.name}. Hôm nay anh/chị dùng gần hết liệu trình ${r.serviceName} rồi ạ, anh/chị có cần nhà thuốc cắt thêm thang mới không ạ?`;
                  return (
                    <div key={r.id} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-hairline)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>
                          {r.name} {r.phone && <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>({r.phone})</span>}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {r.serviceName} • Liệu trình {r.courseDays} ngày (Hết khoảng: {r.dueDateStr})
                        </div>
                        <span className={`badge ${r.daysLeft <= 1 ? 'badge-danger' : 'badge-success'}`} style={{ marginTop: 4 }}>
                          {r.daysLeft <= 0 ? 'Đã đến ngày tái mua' : `Còn ${r.daysLeft} ngày`}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onCopy(msg, 'Đã sao chép lời nhắn nhắc khách')}>
                          <Copy size={14} /> Copy tin nhắn
                        </button>
                        {r.phone && (
                          <>
                            <a href={`https://zalo.me/${r.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm" style={{ textDecoration: 'none' }}>
                              Nhắn Zalo
                            </a>
                            <a href={`sms:${r.phone.replace(/\D/g, '')}?body=${encodeURIComponent(msg)}`} className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>
                              Gửi SMS
                            </a>
                            <a href={`tel:${r.phone.replace(/\D/g, '')}`} className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>
                              Gọi điện
                            </a>
                          </>
                        )}
                        <button
                          type="button"
                          className={`btn btn-sm ${remindedIds[r.id] ? 'btn-primary' : 'btn-ghost'}`}
                          onClick={() => {
                            setRemindedIds((prev) => ({ ...prev, [r.id]: !prev[r.id] }));
                            onAddAuditLog?.(`Đã nhắc tái mua khách ${r.name}`);
                          }}
                        >
                          <CheckCircle2 size={14} /> {remindedIds[r.id] ? 'Đã nhắc' : 'Đánh dấu đã nhắc'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card" style={{ height: 'fit-content' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Tag size={18} color="var(--brand-primary)" /> Mã giảm giá &amp; Combo khuyến mãi
            </h3>
            <form onSubmit={handleCreatePromo} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
              <input className="form-input" placeholder="Mã (VD: GIAM10)" required value={promoForm.code} onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value })} />
              <input className="form-input" placeholder="Mô tả (VD: Giảm 10%)" value={promoForm.title} onChange={(e) => setPromoForm({ ...promoForm, title: e.target.value })} />
              <select className="form-select" value={promoForm.type} onChange={(e) => setPromoForm({ ...promoForm, type: e.target.value })}>
                <option value="percent">Giảm theo %</option>
                <option value="fixed">Giảm tiền mặt (VNĐ)</option>
              </select>
              <input type="number" className="form-input" placeholder="Giá trị" value={promoForm.value} onChange={(e) => setPromoForm({ ...promoForm, value: e.target.value })} />
              <button type="submit" className="btn btn-primary btn-sm" style={{ gridColumn: '1 / -1' }}>
                <Plus size={14} /> Tạo mã khuyến mãi
              </button>
            </form>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {promos.map((p) => (
                <div key={p.id} style={{ padding: 8, borderRadius: 8, border: '1px solid var(--border-hairline)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>{p.code}</strong> — {p.title} ({p.type === 'percent' ? `${p.value}%` : formatVND(p.value)})
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => onDeletePromo(p.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'debts' && (
        <div>
          <div className="stats-grid" style={{ marginBottom: 14 }}>
            <div className="card">
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Khách hàng còn nợ (Phải thu)</div>
              <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: 'var(--brand-primary)', marginTop: 4 }}>
                {formatVND(debtTotals.receivable)}
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Nợ Nhà cung cấp (Phải trả)</div>
              <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: 'var(--danger)', marginTop: 4 }}>
                {formatVND(debtTotals.payable)}
              </div>
            </div>
          </div>

          <div className="two-col-grid">
            <div className="card" style={{ height: 'fit-content' }}>
              <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Wallet size={18} color="var(--brand-primary)" /> Ghi sổ Công nợ mới
              </h3>
              <form onSubmit={handleCreateDebt} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <select className="form-select" value={debtForm.kind} onChange={(e) => setDebtForm({ ...debtForm, kind: e.target.value })}>
                  <option value="receivable">Khách hàng còn nợ (Phải thu)</option>
                  <option value="payable">Nợ Nhà cung cấp dược liệu (Phải trả)</option>
                </select>
                <input className="form-input" placeholder="Tên khách / Nhà cung cấp *" required value={debtForm.partyName} onChange={(e) => setDebtForm({ ...debtForm, partyName: e.target.value })} />
                <input className="form-input" placeholder="Số điện thoại" value={debtForm.phone} onChange={(e) => setDebtForm({ ...debtForm, phone: e.target.value })} />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input className="form-input tabular-nums" placeholder="Tổng nợ *" required value={debtForm.totalAmount} onChange={(e) => setDebtForm({ ...debtForm, totalAmount: formatMoneyInputValue(e.target.value) })} />
                  <input className="form-input tabular-nums" placeholder="Đã trả trước" value={debtForm.paidAmount} onChange={(e) => setDebtForm({ ...debtForm, paidAmount: formatMoneyInputValue(e.target.value) })} />
                </div>
                <input type="date" className="form-input" value={debtForm.dueDate} onChange={(e) => setDebtForm({ ...debtForm, dueDate: e.target.value })} />
                <input className="form-input" placeholder="Ghi chú (VD: Lô Đương quy 20kg)" value={debtForm.note} onChange={(e) => setDebtForm({ ...debtForm, note: e.target.value })} />
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={15} /> Lưu công nợ
                </button>
              </form>
            </div>

            <div className="card">
              <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700 }}>Danh sách Công nợ</h3>
              {debts.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Chưa có khoản công nợ nào.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {debts.map((d) => {
                    const remain = Math.max(0, (Number(d.totalAmount) || 0) - (Number(d.paidAmount) || 0));
                    return (
                      <div key={d.id} style={{ padding: 10, borderRadius: 8, border: '1px solid var(--border-hairline)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                          <div>
                            <span className={`badge ${d.kind === 'receivable' ? 'badge-info' : 'badge-danger'}`} style={{ marginRight: 6 }}>
                              {d.kind === 'receivable' ? 'Khách nợ' : 'Nợ NCC'}
                            </span>
                            <strong>{d.partyName}</strong> {d.phone && <span style={{ fontSize: 12 }}>({d.phone})</span>}
                          </div>
                          <strong className="tabular-nums" style={{ color: remain === 0 ? 'var(--success)' : 'var(--danger)' }}>
                            {remain === 0 ? 'Đã tất toán' : `Còn: ${formatVND(remain)}`}
                          </strong>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                          Tổng: {formatVND(d.totalAmount)} • Đã trả: {formatVND(d.paidAmount || 0)} {d.dueDate && `• Hạn: ${d.dueDate}`} {d.note && `• ${d.note}`}
                        </div>
                        {remain > 0 && (
                          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                            <input
                              className="form-input tabular-nums"
                              style={{ padding: '4px 8px', fontSize: 12.5, maxWidth: 150 }}
                              placeholder="Số tiền trả thêm"
                              value={payAmountMap[d.id] || ''}
                              onChange={(e) => setPayAmountMap((prev) => ({ ...prev, [d.id]: formatMoneyInputValue(e.target.value) }))}
                            />
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => handlePayMoreDebt(d)}>
                              <CheckCircle2 size={14} /> Ghi thanh toán
                            </button>
                            <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => onDeleteDebt(d.id)}>
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
                  Bảng công &amp; So sánh Năng lực Nhân viên
                </h3>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12.5 }}>
                    <span>Tháng</span>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      className="form-input tabular-nums"
                      style={{ width: 54, padding: '4px 6px', fontSize: 12.5, textAlign: 'center' }}
                      value={Number(attMonth.split('-')[1] || 12)}
                      onChange={(e) => {
                        const m = Math.min(12, Math.max(1, Number(e.target.value) || 1));
                        const y = attMonth.split('-')[0] || String(new Date().getFullYear());
                        setAttMonth(`${y}-${String(m).padStart(2, '0')}`);
                      }}
                    />
                    <span>/ Năm</span>
                    <input
                      type="number"
                      min={2020}
                      max={2099}
                      className="form-input tabular-nums"
                      style={{ width: 72, padding: '4px 6px', fontSize: 12.5, textAlign: 'center' }}
                      value={Number(attMonth.split('-')[0] || new Date().getFullYear())}
                      onChange={(e) => {
                        const y = Math.min(2099, Math.max(2020, Number(e.target.value) || new Date().getFullYear()));
                        const m = attMonth.split('-')[1] || '12';
                        setAttMonth(`${y}-${m}`);
                      }}
                    />
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportAttendanceCSV}>
                    Xuất Excel
                  </button>
                </div>
              </div>
              {monthlyAttendance.summary.length === 0 ? (
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Chưa có dữ liệu chấm công trong tháng {attMonth}.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {monthlyAttendance.summary.map((row, idx) => (
                    <div key={row.staffId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: '8px 10px', borderRadius: 6, background: 'var(--bg-subtle)', fontSize: 13 }}>
                      <div>
                        <strong>#{idx + 1} {row.name}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                          {row.shifts} ca ({row.hours.toFixed(1)}h) • {row.orders} đơn • {row.customerCount} khách hàng
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <strong className="tabular-nums" style={{ color: 'var(--brand-primary)' }}>{formatVND(row.revenue)}</strong>
                        {row.orders > 0 && (
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            TB: {formatVND(Math.round(row.revenue / row.orders))}/đơn
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'branches' && (
        <div className="two-col-grid">
          <div className="card">
            <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Building size={18} color="var(--brand-primary)" /> Đa chi nhánh &amp; Điều chuyển kho
            </h3>
            <div style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: 'var(--bg-subtle)', fontSize: 13 }}>
              Chi nhánh đang hoạt động: <strong>{settings?.activeBranch || 'Cơ sở chính'}</strong>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!branchForm.name.trim()) return;
                await onSaveBranch(null, branchForm);
                await onAddAuditLog?.(`Thêm chi nhánh mới: ${branchForm.name.trim()}`);
                setBranchForm({ name: '', address: '', phone: '' });
              }}
              style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}
            >
              <input className="form-input" placeholder="Tên chi nhánh / Kho *" required value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} />
              <input className="form-input" placeholder="Số điện thoại" value={branchForm.phone} onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })} />
              <input className="form-input" style={{ gridColumn: '1 / -1' }} placeholder="Địa chỉ chi nhánh" value={branchForm.address} onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })} />
              <button type="submit" className="btn btn-primary btn-sm" style={{ gridColumn: '1 / -1' }}>
                <Plus size={14} /> Thêm chi nhánh
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
              {[{ id: 'main', name: 'Cơ sở chính', address: 'Mặc định' }, ...branches].map((b) => (
                <div key={b.id} style={{ padding: 8, borderRadius: 8, border: '1px solid var(--border-hairline)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>{b.name}</strong> <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{b.address}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSaveSettings({ activeBranch: b.name })}>
                      Chọn
                    </button>
                    {b.id !== 'main' && (
                      <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => onDeleteBranch(b.id)}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ borderTop: '1px dashed var(--border-strong)', paddingTop: 10 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 6 }}>Phiếu điều chuyển kho nội bộ</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input className="form-input" placeholder="Từ kho" value={stockMove.fromBranch} onChange={(e) => setStockMove({ ...stockMove, fromBranch: e.target.value })} />
                <input className="form-input" placeholder="Đến chi nhánh" value={stockMove.toBranch} onChange={(e) => setStockMove({ ...stockMove, toBranch: e.target.value })} />
                <input className="form-input" style={{ gridColumn: '1 / -1' }} placeholder="Nội dung chuyển (VD: 5kg Đương quy, 3kg Hoàng kỳ)" value={stockMove.itemNote} onChange={(e) => setStockMove({ ...stockMove, itemNote: e.target.value })} />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ gridColumn: '1 / -1' }}
                  onClick={() => {
                    if (!stockMove.toBranch.trim() || !stockMove.itemNote.trim()) return;
                    onAddAuditLog?.(`Chuyển kho từ ${stockMove.fromBranch} → ${stockMove.toBranch}: ${stockMove.itemNote}`);
                    setStockMove({ fromBranch: 'Cơ sở chính', toBranch: '', itemNote: '' });
                    alert('Đã ghi nhận phiếu chuyển kho vào Nhật ký thao tác!');
                  }}
                >
                  Xác nhận phiếu chuyển kho
                </button>
              </div>
            </div>
          </div>

          <div className="card" style={{ height: 'fit-content' }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={18} color="var(--brand-primary)" /> Hóa đơn điện tử (HĐĐT)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
              <select className="form-select" value={eInvForm.provider} onChange={(e) => setEInvForm({ ...eInvForm, provider: e.target.value })}>
                <option value="Viettel S-Invoice">Viettel S-Invoice</option>
                <option value="MISA meInvoice">MISA meInvoice</option>
                <option value="VNPT Invoice">VNPT Invoice</option>
              </select>
              <input className="form-input" placeholder="Mã số thuế nhà thuốc" value={eInvForm.taxCode} onChange={(e) => setEInvForm({ ...eInvForm, taxCode: e.target.value })} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input className="form-input" placeholder="Mẫu số (VD: 1/001)" value={eInvForm.templateCode} onChange={(e) => setEInvForm({ ...eInvForm, templateCode: e.target.value })} />
                <input className="form-input" placeholder="Ký hiệu (VD: C26THV)" value={eInvForm.serial} onChange={(e) => setEInvForm({ ...eInvForm, serial: e.target.value })} />
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onSaveSettings({ eInvoice: eInvForm })}>
                Lưu cấu hình HĐĐT
              </button>
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>Xuất nhanh file HĐĐT từ đơn gần đây:</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {transfers.slice(0, 4).map((t) => (
                <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, padding: '6px 8px', background: 'var(--bg-subtle)', borderRadius: 6 }}>
                  <span>{t.customerName || 'Khách lẻ'} — <strong>{formatVND(t.amount)}</strong></span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleExportSampleEInvoice(t)}>
                    Xuất file HĐĐT
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {pinPrompt && (
        <div className="modal-backdrop" onClick={() => setPinPrompt(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 360 }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700 }}>
              {pinPrompt.mode === 'checkin' ? 'Nhập mã PIN để chấm công hộ' : 'Nhập mã PIN chuyển ca'}
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 10px' }}>
              {pinPrompt.mode === 'checkin' ? 'Xác nhận chấm công cho:' : 'Vào ca:'} <strong>{pinPrompt.target?.name}</strong>
            </p>
            <form onSubmit={confirmSwitchRole}>
              <input
                type="password"
                className="form-input"
                placeholder="Nhập mã PIN nhân viên"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                autoFocus
                style={{ marginBottom: 10 }}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setPinPrompt(null)}>Hủy</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Xác nhận</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
