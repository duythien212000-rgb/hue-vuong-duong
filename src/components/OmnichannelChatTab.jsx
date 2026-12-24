import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Copy,
  Link2,
  MessageSquare,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { formatVND } from '../data/store';
import { localApi } from '../firebase';

const PLATFORM_META = {
  facebook: { label: 'Facebook', color: '#1877F2', bg: '#EFF6FF', badge: 'f' },
  zalo: { label: 'Zalo OA', color: '#0068FF', bg: '#EFF6FF', badge: 'Z' },
  shopee: { label: 'Shopee', color: '#EE4D2D', bg: '#FFF7ED', badge: 'S' },
  instagram: { label: 'Instagram', color: '#E1306C', bg: '#FDF2F8', badge: 'IG' },
};

function PlatformBadgeIcon({ platform, size = 18 }) {
  const pm = PLATFORM_META[platform] || PLATFORM_META.facebook;
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: 6,
        background: pm.color,
        color: '#fff',
        fontSize: Math.max(9, Math.floor(size * 0.56)),
        fontWeight: 900,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {pm.badge}
    </span>
  );
}

export default function OmnichannelChatTab({
  user,
  settings,
  services = [],
  onOrderCreated,
  onShowToast,
  onCopy,
}) {
  const [channels, setChannels] = useState([]);
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [platformFilter, setPlatformFilter] = useState('all');
  const [selectedId, setSelectedId] = useState('');
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [aiSuggesting, setAiSuggesting] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [connectForm, setConnectForm] = useState({
    platform: 'facebook',
    pageName: '',
    pageId: '',
    accessToken: '',
    aiAutoReply: true,
  });

  // In-chat quick order state
  const [orderItems, setOrderItems] = useState([]);
  const [customItemName, setCustomItemName] = useState('');
  const [customItemPrice, setCustomItemPrice] = useState('');
  const [orderCustomerName, setOrderCustomerName] = useState('');
  const [orderCustomerPhone, setOrderCustomerPhone] = useState('');
  const [orderAddress, setOrderAddress] = useState('');
  const [orderPayMethod, setOrderPayMethod] = useState('COD');
  const [creatingOrder, setCreatingOrder] = useState(false);

  const isDemo = !user || user.uid === 'demo-local';
  const webhookUrl = typeof window !== 'undefined' && user?.uid
    ? `${window.location.origin}/api/webhook/omnichannel/${user.uid}`
    : '';

  const loadData = async () => {
    if (isDemo) {
      setChannels([
        { id: 'demo_fb', platform: 'facebook', pageName: `${settings?.shopName || 'Shop'} Fanpage`, connected: true, aiAutoReply: true },
        { id: 'demo_zalo', platform: 'zalo', pageName: `${settings?.shopName || 'Shop'} Zalo OA`, connected: true, aiAutoReply: true },
        { id: 'demo_sp', platform: 'shopee', pageName: `${settings?.shopName || 'Shop'} Shopee`, connected: true, aiAutoReply: true },
      ]);
      setThreads([
        {
          id: 'demo_t1',
          platform: 'facebook',
          channelName: `${settings?.shopName || 'Shop'} Fanpage`,
          customerName: 'Chị Lan Anh',
          customerPhone: '0986660679',
          unread: 1,
          messages: [
            { id: 'm1', sender: 'customer', text: 'Shop ơi mẫu này còn hàng không ạ? Giá bao nhiêu vậy?', createdAt: new Date().toISOString() },
            { id: 'm2', sender: 'ai', text: `Dạ chào chị Lan Anh! Sản phẩm hiện đang có sẵn hàng ạ. Chị cho shop xin SĐT & địa chỉ để lên đơn ngay trong khung chat nha!`, createdAt: new Date().toISOString() },
          ],
          updatedAt: new Date().toISOString(),
        },
      ]);
      setSelectedId('demo_t1');
      setLoading(false);
      return;
    }
    try {
      const data = await localApi('/api/local/omnichannel', 'GET');
      if (data?.ok) {
        setChannels(data.channels || []);
        setThreads(data.threads || []);
        if (!selectedId && (data.threads || []).length > 0) {
          setSelectedId(data.threads[0].id);
        }
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  const filteredThreads = useMemo(() => {
    if (platformFilter === 'all') return threads;
    return threads.filter((t) => t.platform === platformFilter);
  }, [threads, platformFilter]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === selectedId) || filteredThreads[0] || null,
    [threads, filteredThreads, selectedId]
  );

  useEffect(() => {
    if (activeThread) {
      setOrderCustomerName(activeThread.customerName || '');
      setOrderCustomerPhone(activeThread.customerPhone || '');
    }
  }, [activeThread?.id]);

  const handleSimulateIncoming = async () => {
    if (isDemo) {
      onShowToast?.('Đăng ký / đăng nhập để dùng Chat đa kênh thật!');
      return;
    }
    try {
      const res = await localApi('/api/local/omnichannel/simulate', 'POST', {});
      if (res?.ok && res.thread) {
        setThreads((prev) => [res.thread, ...prev]);
        setSelectedId(res.thread.id);
        onShowToast?.('Đã nhận tin nhắn mới & AI đã tự động trả lời!');
      }
    } catch (err) {
      onShowToast?.(err?.message || 'Không thể tạo tin nhắn mẫu');
    }
  };

  const handleConnectChannel = async (e) => {
    e.preventDefault();
    if (isDemo) {
      onShowToast?.('Vui lòng đăng nhập để lưu kết nối kênh.');
      return;
    }
    try {
      const res = await localApi('/api/local/omnichannel/channels', 'POST', connectForm);
      if (res?.ok && res.channel) {
        setChannels((prev) => [...prev.filter((c) => c.id !== res.channel.id), res.channel]);
        setShowConnectModal(false);
        setConnectForm({ platform: 'facebook', pageName: '', pageId: '', accessToken: '', aiAutoReply: true });
        onShowToast?.(`Đã kết nối ${res.channel.pageName}!`);
      }
    } catch (err) {
      onShowToast?.(err?.message || 'Lỗi kết nối kênh');
    }
  };

  const handleAiSuggest = async () => {
    if (!activeThread) return;
    const lastCustomerMsg = [...(activeThread.messages || [])].reverse().find((m) => m.sender === 'customer')?.text || '';
    if (isDemo) {
      setReplyText(`Dạ ${settings?.shopName || 'shop'} chào ${activeThread.customerName}! Sản phẩm hiện có sẵn ạ, mình gửi chị thông tin lên đơn ngay nhé!`);
      return;
    }
    setAiSuggesting(true);
    try {
      const res = await localApi('/api/local/omnichannel/ai-suggest', 'POST', {
        customerMessage: lastCustomerMsg,
        customerName: activeThread.customerName,
        recentMessages: (activeThread.messages || []).slice(-6),
      });
      if (res?.ok && res.suggestion) {
        setReplyText(res.suggestion);
      }
    } catch (err) {
      onShowToast?.(err?.message || 'Không lấy được gợi ý AI');
    } finally {
      setAiSuggesting(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim() || sending) return;
    if (isDemo) {
      const msg = { id: `m_${Date.now()}`, sender: 'staff', text: replyText.trim(), createdAt: new Date().toISOString() };
      setThreads((prev) => prev.map((t) => (t.id === activeThread.id ? { ...t, messages: [...t.messages, msg] } : t)));
      setReplyText('');
      return;
    }
    setSending(true);
    try {
      const res = await localApi('/api/local/omnichannel/reply', 'POST', {
        threadId: activeThread.id,
        text: replyText.trim(),
        sender: 'staff',
      });
      if (res?.ok && res.thread) {
        setThreads((prev) => prev.map((t) => (t.id === res.thread.id ? res.thread : t)));
        setReplyText('');
      }
    } catch (err) {
      onShowToast?.(err?.message || 'Không gửi được tin nhắn');
    } finally {
      setSending(false);
    }
  };

  const addProductToChatOrder = (srvId) => {
    const srv = services.find((s) => s.id === srvId);
    if (!srv) return;
    setOrderItems((prev) => {
      const ex = prev.find((i) => i.id === srv.id);
      if (ex) return prev.map((i) => (i.id === srv.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { id: srv.id, name: srv.name, price: Number(srv.price) || 0, qty: 1 }];
    });
  };

  const addCustomToChatOrder = () => {
    const p = Number(String(customItemPrice).replace(/\D/g, '')) || 0;
    if (!customItemName.trim() || p <= 0) return;
    setOrderItems((prev) => [...prev, { id: `c_${Date.now()}`, name: customItemName.trim(), price: p, qty: 1 }]);
    setCustomItemName('');
    setCustomItemPrice('');
  };

  const orderTotal = orderItems.reduce((s, i) => s + i.price * i.qty, 0);

  const handleCreateOrderInChat = async (e) => {
    e.preventDefault();
    if (!activeThread || orderTotal <= 0 || creatingOrder) return;
    if (isDemo) {
      onShowToast?.('Đăng ký / đăng nhập để chốt đơn thật vào sổ & giao hàng!');
      return;
    }
    setCreatingOrder(true);
    try {
      const res = await localApi('/api/local/omnichannel/create-order', 'POST', {
        threadId: activeThread.id,
        customerName: orderCustomerName.trim() || activeThread.customerName,
        customerPhone: orderCustomerPhone.trim() || activeThread.customerPhone,
        address: orderAddress.trim(),
        paymentMethod: orderPayMethod,
        items: orderItems,
        totalAmount: orderTotal,
      });
      if (res?.ok) {
        if (res.thread) {
          setThreads((prev) => prev.map((t) => (t.id === res.thread.id ? res.thread : t)));
        }
        setOrderItems([]);
        setOrderAddress('');
        onShowToast?.(`Đã chốt đơn ${formatVND(orderTotal)} ngay trong khung chat!`);
        await onOrderCreated?.();
      }
    } catch (err) {
      onShowToast?.(err?.message || 'Không tạo được đơn hàng');
    } finally {
      setCreatingOrder(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MessageSquare size={22} color="var(--brand-primary)" /> Chat đa kênh &amp; AI Chốt đơn
          </h2>
          <p className="page-subtitle">
            Gom tin nhắn Facebook, Zalo OA, Shopee, Instagram về 1 nơi • Chatbot AI tư vấn • Tạo đơn ngay trong khung chat
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowConnectModal(true)}>
            <Link2 size={15} /> Kết nối Fanpage / Zalo / Shopee ({channels.length})
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleSimulateIncoming}>
            <Zap size={15} /> Nhận tin nhắn mẫu
          </button>
        </div>
      </div>

      {/* Channel filter chips */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {[
          { id: 'all', label: `Tất cả (${threads.length})` },
          { id: 'facebook', label: 'Facebook' },
          { id: 'zalo', label: 'Zalo OA' },
          { id: 'shopee', label: 'Shopee' },
          { id: 'instagram', label: 'Instagram' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            className={`btn btn-sm ${platformFilter === f.id ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setPlatformFilter(f.id)}
          >
            {f.id !== 'all' ? <PlatformBadgeIcon platform={f.id} size={16} /> : <MessageSquare size={14} />}
            {f.label}
          </button>
        ))}
      </div>

      {/* 3-pane Omnichannel Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 14, alignItems: 'start' }}>
        {/* 1. Thread List */}
        <div className="card" style={{ padding: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 10 }}>
            Hộp thư tập trung ({filteredThreads.length})
          </div>
          {loading ? (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>Đang tải tin nhắn...</div>
          ) : filteredThreads.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              Chưa có tin nhắn nào. Bấm <strong>Nhận tin nhắn mẫu</strong> ở trên để trải nghiệm ngay!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 460, overflowY: 'auto' }}>
              {filteredThreads.map((t) => {
                const pm = PLATFORM_META[t.platform] || PLATFORM_META.facebook;
                const lastMsg = t.messages?.[t.messages.length - 1]?.text || '';
                const isSel = activeThread?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: isSel ? '2px solid var(--brand-primary)' : '1px solid var(--border-hairline)',
                      background: isSel ? 'var(--brand-primary-soft)' : '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>{t.customerName}</strong>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: pm.bg, color: pm.color, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <PlatformBadgeIcon platform={t.platform} size={14} /> {pm.label}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {lastMsg}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Chat Stream & AI Auto-Reply */}
        <div className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', minHeight: 440 }}>
          {activeThread ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid var(--border-hairline)', marginBottom: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{activeThread.customerName}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {activeThread.channelName} {activeThread.customerPhone ? `• ${activeThread.customerPhone}` : ''}
                  </div>
                </div>
                <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Bot size={13} /> AI Đang bật
                </span>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', maxHeight: 300, display: 'flex', flexDirection: 'column', gap: 8, padding: '4px 2px', marginBottom: 10 }}>
                {(activeThread.messages || []).map((m) => {
                  const isCustomer = m.sender === 'customer';
                  return (
                    <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isCustomer ? 'flex-start' : 'flex-end' }}>
                      {!isCustomer && (
                        <span style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 2 }}>
                          {m.sender === 'ai' ? '🤖 Chatbot AI trả lời' : '👤 Nhân viên'}
                        </span>
                      )}
                      <div
                        style={{
                          maxWidth: '88%',
                          padding: '8px 12px',
                          borderRadius: 12,
                          fontSize: 13,
                          lineHeight: 1.45,
                          whiteSpace: 'pre-line',
                          background: isCustomer ? 'var(--bg-canvas)' : 'var(--brand-primary)',
                          color: isCustomer ? 'var(--text-primary)' : '#fff',
                          border: isCustomer ? '1px solid var(--border-hairline)' : 'none',
                        }}
                      >
                        {m.text}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleAiSuggest} disabled={aiSuggesting}>
                  <Sparkles size={14} /> {aiSuggesting ? 'AI đang soạn...' : 'AI Gợi ý trả lời'}
                </button>
              </div>

              <form onSubmit={handleSendReply} style={{ display: 'flex', gap: 6 }}>
                <input
                  className="form-input"
                  style={{ flex: 1 }}
                  placeholder="Nhập tin nhắn trả lời khách..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={sending || !replyText.trim()}>
                  <Send size={15} />
                </button>
              </form>
            </>
          ) : (
            <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              Chọn một hội thoại bên trái để bắt đầu chat &amp; chốt đơn
            </div>
          )}
        </div>

        {/* 3. Create Order Directly Inside Chat */}
        <div className="card" style={{ padding: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, color: 'var(--brand-primary)' }}>
            <ShoppingBag size={17} /> Tạo đơn ngay trong khung chat
          </div>
          <form onSubmit={handleCreateOrderInChat}>
            <div className="form-group" style={{ marginBottom: 8 }}>
              <label className="form-label">Tên khách hàng *</label>
              <input className="form-input" required value={orderCustomerName} onChange={(e) => setOrderCustomerName(e.target.value)} placeholder="VD: Chị Lan Anh" />
            </div>
            <div className="form-group" style={{ marginBottom: 8 }}>
              <label className="form-label">Số điện thoại</label>
              <input className="form-input tabular-nums" value={orderCustomerPhone} onChange={(e) => setOrderCustomerPhone(e.target.value)} placeholder="0986660679" />
            </div>
            <div className="form-group" style={{ marginBottom: 8 }}>
              <label className="form-label">Địa chỉ giao hàng (nếu ship)</label>
              <input className="form-input" value={orderAddress} onChange={(e) => setOrderAddress(e.target.value)} placeholder="VD: 128 Nguyễn Trãi, Q.1" />
            </div>

            {services.length > 0 && (
              <div className="form-group" style={{ marginBottom: 8 }}>
                <label className="form-label">Chọn sản phẩm của shop</label>
                <select className="form-select" value="" onChange={(e) => e.target.value && addProductToChatOrder(e.target.value)}>
                  <option value="">+ Chọn sản phẩm thêm vào đơn...</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {formatVND(s.price)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              <input className="form-input" style={{ flex: 1 }} placeholder="Hoặc nhập tên SP..." value={customItemName} onChange={(e) => setCustomItemName(e.target.value)} />
              <input className="form-input tabular-nums" style={{ width: 92 }} placeholder="Giá" value={customItemPrice} onChange={(e) => setCustomItemPrice(e.target.value)} />
              <button type="button" className="btn btn-secondary btn-sm" onClick={addCustomToChatOrder}>
                <Plus size={14} />
              </button>
            </div>

            {orderItems.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 8, background: 'var(--bg-canvas)', padding: 8, borderRadius: 8 }}>
                {orderItems.map((it, idx) => (
                  <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                    <span style={{ flex: 1 }}>{it.name} x{it.qty}</span>
                    <strong className="tabular-nums">{formatVND(it.price * it.qty)}</strong>
                    <button type="button" className="btn btn-ghost btn-sm" style={{ padding: '2px 4px', color: 'var(--danger)' }} onClick={() => setOrderItems((p) => p.filter((_, i) => i !== idx))}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="form-group" style={{ marginBottom: 10 }}>
              <label className="form-label">Hình thức thanh toán</label>
              <select className="form-select" value={orderPayMethod} onChange={(e) => setOrderPayMethod(e.target.value)}>
                <option value="COD">Thu hộ COD (Tạo đơn Giao hàng)</option>
                <option value="VietQR">Chuyển khoản VietQR</option>
                <option value="Tiền mặt">Tiền mặt</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, padding: '8px 10px', background: 'var(--brand-primary-soft)', borderRadius: 8 }}>
              <span style={{ fontWeight: 600, fontSize: 13 }}>Tổng tiền đơn:</span>
              <strong className="tabular-nums" style={{ fontSize: 16, color: 'var(--brand-primary)' }}>{formatVND(orderTotal)}</strong>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={orderTotal <= 0 || creatingOrder}>
              <CheckCircle2 size={16} /> {creatingOrder ? 'Đang chốt đơn...' : 'Chốt đơn & Gửi xác nhận'}
            </button>
          </form>
        </div>
      </div>

      {/* Connect Channel Modal */}
      {showConnectModal && (
        <div className="modal-backdrop" onClick={() => setShowConnectModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Kết nối Chat đa kênh</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowConnectModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleConnectChannel}>
              <div className="form-group">
                <label className="form-label">Kênh bán hàng</label>
                <select className="form-select" value={connectForm.platform} onChange={(e) => setConnectForm({ ...connectForm, platform: e.target.value })}>
                  <option value="facebook">Facebook Fanpage / Messenger</option>
                  <option value="zalo">Zalo OA (Official Account)</option>
                  <option value="shopee">Shopee Chat</option>
                  <option value="instagram">Instagram Direct</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Tên Fanpage / Shop / Zalo OA *</label>
                <input className="form-input" required placeholder="VD: LUNA BOUTIQUE Official" value={connectForm.pageName} onChange={(e) => setConnectForm({ ...connectForm, pageName: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Page ID / Shop ID</label>
                <input className="form-input" placeholder="VD: 537510649451175" value={connectForm.pageId} onChange={(e) => setConnectForm({ ...connectForm, pageId: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Access Token (nếu đồng bộ trực tiếp)</label>
                <input className="form-input" placeholder="Dán token hoặc dùng Webhook bên dưới" value={connectForm.accessToken} onChange={(e) => setConnectForm({ ...connectForm, accessToken: e.target.value })} />
              </div>

              {webhookUrl && (
                <div style={{ background: 'var(--bg-canvas)', padding: 10, borderRadius: 8, marginBottom: 12, fontSize: 12 }}>
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>Link Webhook nhận tin nhắn tự động:</div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <code style={{ flex: 1, wordBreak: 'break-all' }}>{webhookUrl}</code>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => onCopy?.(webhookUrl, 'Đã sao chép Webhook Chat đa kênh')}>
                      <Copy size={13} />
                    </button>
                  </div>
                </div>
              )}

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Lưu kết nối kênh
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
