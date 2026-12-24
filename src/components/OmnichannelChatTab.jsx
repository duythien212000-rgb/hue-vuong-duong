import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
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

import BrandIcon from './BrandIcon';

const PLATFORM_META = {
  facebook: { label: 'Facebook', color: '#1877F2', bg: '#EFF6FF', signupUrl: 'https://business.facebook.com', userPlaceholder: 'Email / SĐT đăng nhập Facebook' },
  zalo: { label: 'Zalo OA', color: '#0068FF', bg: '#EFF6FF', signupUrl: 'https://oa.zalo.me', userPlaceholder: 'SĐT tài khoản quản trị Zalo OA' },
  shopee: { label: 'Shopee', color: '#EE4D2D', bg: '#FFF7ED', signupUrl: 'https://banhang.shopee.vn', userPlaceholder: 'Tên đăng nhập / SĐT Kênh Người Bán Shopee' },
  tiktok: { label: 'TikTok Shop', color: '#111827', bg: '#F8FAFC', signupUrl: 'https://seller-vn.tiktok.com', userPlaceholder: 'Email / SĐT Seller Center TikTok Shop' },
  lazada: { label: 'Lazada', color: '#0F146D', bg: '#EEF2FF', signupUrl: 'https://sellercenter.lazada.vn', userPlaceholder: 'Email / SĐT Lazada Seller Center' },
  tiki: { label: 'Tiki', color: '#1A94FF', bg: '#EFF6FF', signupUrl: 'https://sellercenter.tiki.vn', userPlaceholder: 'Email quản trị Tiki Seller Center' },
  instagram: { label: 'Instagram', color: '#E1306C', bg: '#FDF2F8', signupUrl: 'https://www.instagram.com', userPlaceholder: 'Tên tài khoản (@username) / Email IG' },
};

function PlatformBadgeIcon({ platform, size = 20 }) {
  return <BrandIcon brand={platform} size={size} />;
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
  const [connectStep, setConnectStep] = useState('pick'); // 'pick' | 'confirm'
  const [connectTab, setConnectTab] = useState('manual'); // 'manual' | 'oauth'
  const [showPass, setShowPass] = useState(false);
  const [consentChecked, setConsentChecked] = useState(true);
  const [oauthProviders, setOauthProviders] = useState({});
  const [oauthLoading, setOauthLoading] = useState(false);
  const [connectForm, setConnectForm] = useState({
    platform: 'facebook',
    pageName: '',
    loginAccount: '',
    loginPassword: '',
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
    if (!isDemo) {
      localApi('/api/local/omnichannel/oauth/status', 'GET')
        .then((res) => { if (res?.ok && res.providers) setOauthProviders(res.providers); })
        .catch(() => {});
    }
    const onOAuthMsg = (ev) => {
      if (ev?.data?.type === 'hvd-oauth-connected') {
        loadData();
        setShowConnectModal(false);
        onShowToast?.(`Đã đăng nhập & kết nối ${String(ev.data.platform || '').toUpperCase()} thành công!`);
      }
    };
    window.addEventListener('message', onOAuthMsg);
    return () => window.removeEventListener('message', onOAuthMsg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  const openOneClickConnect = (platformId = null) => {
    if (platformId) {
      setConnectForm((prev) => ({ ...prev, platform: platformId, pageName: prev.pageName || '' }));
      setConnectTab(oauthProviders[platformId] ? 'oauth' : 'manual');
      setShowPass(false);
      setConnectStep('confirm');
    } else {
      setConnectStep('pick');
    }
    setConsentChecked(true);
    setShowConnectModal(true);
  };

  const handleOAuthPopup = async (platform) => {
    if (isDemo) {
      onShowToast?.('Vui lòng đăng nhập tài khoản shop trước khi kết nối nền tảng.');
      return;
    }
    setOauthLoading(true);
    try {
      const res = await localApi(`/api/local/omnichannel/oauth/start?platform=${encodeURIComponent(platform)}`, 'GET');
      if (res?.ok && res.authUrl) {
        window.open(res.authUrl, 'hvd_oauth', 'width=640,height=720,menubar=no,toolbar=no');
        onShowToast?.(`Đang mở cửa sổ đăng nhập ${(PLATFORM_META[platform] || {}).label || platform}...`);
        return;
      }
      onShowToast?.('Chưa cấu hình OAuth Partner trên máy chủ — bạn có thể nhập nhanh Link/Tên Shop bên dưới để kết nối ngay!');
    } catch {
      onShowToast?.('Không mở được cửa sổ OAuth — hãy nhập tên Shop bên dưới để kích hoạt nhanh.');
    } finally {
      setOauthLoading(false);
    }
  };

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
        setConnectForm({ platform: 'facebook', pageName: '', loginAccount: '', loginPassword: '', pageId: '', accessToken: '', aiAutoReply: true });
        onShowToast?.(`Đã đăng nhập & kết nối ${res.channel.pageName}!`);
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
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openOneClickConnect(null)}>
            <Link2 size={15} /> Kết nối nền tảng ({channels.length})
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleSimulateIncoming}>
            <Zap size={15} /> Nhận tin nhắn mẫu
          </button>
        </div>
      </div>

      {/* Quick 1-click platform bar like Sapo */}
      <div className="card" style={{ padding: '10px 14px', marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
          Kết nối trực tiếp 1 chạm:
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['facebook', 'tiktok', 'shopee', 'lazada', 'tiki', 'zalo', 'instagram'].map((pf) => {
            const pm = PLATFORM_META[pf] || { label: pf };
            const isConn = channels.some((c) => c.platform === pf);
            return (
              <button
                key={pf}
                type="button"
                className="btn btn-secondary btn-sm"
                style={{
                  borderColor: isConn ? 'var(--success)' : 'var(--border-hairline)',
                  background: isConn ? 'var(--success-soft)' : '#fff',
                  padding: '5px 10px',
                }}
                onClick={() => openOneClickConnect(pf)}
              >
                <BrandIcon brand={pf} size={18} />
                <span>{pm.label}</span>
                {isConn && <CheckCircle2 size={13} color="var(--success)" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Channel filter chips */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {[
          { id: 'all', label: `Tất cả (${threads.length})` },
          { id: 'facebook', label: 'Facebook' },
          { id: 'tiktok', label: 'TikTok Shop' },
          { id: 'shopee', label: 'Shopee' },
          { id: 'lazada', label: 'Lazada' },
          { id: 'tiki', label: 'Tiki' },
          { id: 'zalo', label: 'Zalo OA' },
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

      {/* Sapo-style 1-Click Direct Platform Connect Modal */}
      {showConnectModal && (() => {
        const pf = connectForm.platform || 'facebook';
        const pm = PLATFORM_META[pf] || PLATFORM_META.facebook;
        const hasLiveOAuth = Boolean(oauthProviders[pf]);
        return (
          <div className="modal-backdrop" onClick={() => setShowConnectModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480, padding: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
                  {connectStep === 'pick' ? 'Chọn nền tảng cần kết nối' : `Kết nối ${pm.label}`}
                </h3>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowConnectModal(false)}>
                  <X size={18} />
                </button>
              </div>

              {connectStep === 'pick' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {['facebook', 'tiktok', 'shopee', 'lazada', 'tiki', 'zalo', 'instagram'].map((id) => {
                    const meta = PLATFORM_META[id];
                    const linkedCount = channels.filter((c) => c.platform === id).length;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => openOneClickConnect(id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          padding: '12px 12px',
                          borderRadius: 10,
                          border: '1px solid var(--border-hairline)',
                          background: '#fff',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 13.5, color: 'var(--text-primary)' }}>
                          <BrandIcon brand={id} size={26} />
                          {meta.label}
                        </span>
                        {linkedCount > 0 && <span className="badge badge-success">{linkedCount}</span>}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <form onSubmit={handleConnectChannel}>
                  {/* Sapo visual lockup [App] <-> [Platform] */}
                  <div style={{ textAlign: 'center', padding: '8px 0 12px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14 }}>
                      <BrandIcon brand="pos" size={42} />
                      <Link2 size={20} color="#64748B" />
                      <BrandIcon brand={pf} size={42} />
                    </div>
                    <h4 style={{ margin: '10px 0 4px', fontSize: 17.5, fontWeight: 800, color: 'var(--text-primary)' }}>
                      Kết nối trực tiếp với {pm.label}
                    </h4>
                    <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      Đồng bộ tin nhắn, danh mục sản phẩm &amp; chốt đơn {pm.label} trong 1 màn hình duy nhất.
                    </p>
                  </div>

                  {/* 2-tab switch: Nhập tay tài khoản đăng nhập vs OAuth tự động */}
                  <div style={{ display: 'flex', gap: 6, marginBottom: 12, background: 'var(--bg-subtle)', padding: 4, borderRadius: 10 }}>
                    <button
                      type="button"
                      onClick={() => setConnectTab('manual')}
                      style={{
                        flex: 1,
                        padding: '7px 10px',
                        borderRadius: 8,
                        border: 'none',
                        fontWeight: 700,
                        fontSize: 12.5,
                        cursor: 'pointer',
                        background: connectTab === 'manual' ? '#FFFFFF' : 'transparent',
                        color: connectTab === 'manual' ? 'var(--brand-primary)' : 'var(--text-secondary)',
                        boxShadow: connectTab === 'manual' ? 'var(--shadow-xs)' : 'none',
                      }}
                    >
                      Đăng nhập nhập tay
                    </button>
                    <button
                      type="button"
                      onClick={() => setConnectTab('oauth')}
                      style={{
                        flex: 1,
                        padding: '7px 10px',
                        borderRadius: 8,
                        border: 'none',
                        fontWeight: 700,
                        fontSize: 12.5,
                        cursor: 'pointer',
                        background: connectTab === 'oauth' ? '#FFFFFF' : 'transparent',
                        color: connectTab === 'oauth' ? 'var(--brand-primary)' : 'var(--text-secondary)',
                        boxShadow: connectTab === 'oauth' ? 'var(--shadow-xs)' : 'none',
                      }}
                    >
                      Ủy quyền tự động (OAuth)
                    </button>
                  </div>

                  {connectTab === 'oauth' ? (
                    <div style={{ marginBottom: 12 }}>
                      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 12, cursor: 'pointer' }}>
                        <input type="checkbox" checked={consentChecked} onChange={(e) => setConsentChecked(e.target.checked)} style={{ marginTop: 2 }} />
                        <span>Tôi đồng ý với Chính sách bảo vệ dữ liệu &amp; cho phép đồng bộ tin nhắn, sản phẩm, đơn hàng từ <strong>{pm.label}</strong>.</span>
                      </label>
                      {!hasLiveOAuth && (
                        <div style={{ padding: '8px 10px', borderRadius: 8, background: 'var(--warning-soft)', color: '#92400E', fontSize: 12, marginBottom: 12 }}>
                          Cổng OAuth tự động cần gắn khóa Partner của {pm.label} trên máy chủ. Bạn có thể chuyển sang tab <strong>Đăng nhập nhập tay</strong> để điền tài khoản kết nối ngay lập tức!
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setConnectStep('pick')}>
                          Quay lại
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ flex: 1 }}
                          disabled={!consentChecked || oauthLoading}
                          onClick={() => hasLiveOAuth ? handleOAuthPopup(pf) : setConnectTab('manual')}
                        >
                          <BrandIcon brand={pf} size={18} />
                          {oauthLoading ? 'Đang mở đăng nhập...' : hasLiveOAuth ? `Kết nối với ${pm.label}` : 'Chuyển sang Nhập tay'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="form-group">
                        <label className="form-label">Tên Fanpage / Gian hàng / Zalo OA *</label>
                        <input
                          className="form-input"
                          required
                          placeholder={pf === 'facebook' ? 'VD: Huệ Vương Đường Official' : `VD: Gian hàng ${pm.label} của bạn`}
                          value={connectForm.pageName}
                          onChange={(e) => setConnectForm({ ...connectForm, pageName: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Tài khoản đăng nhập ({pm.label}) *</label>
                        <input
                          className="form-input"
                          required
                          placeholder={pm.userPlaceholder || 'Email / SĐT quản trị'}
                          value={connectForm.loginAccount}
                          onChange={(e) => setConnectForm({ ...connectForm, loginAccount: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Mật khẩu / Mã xác thực tài khoản *</label>
                        <div style={{ position: 'relative' }}>
                          <input
                            type={showPass ? 'text' : 'password'}
                            className="form-input"
                            style={{ paddingRight: 38 }}
                            required
                            placeholder={`Nhập mật khẩu tài khoản ${pm.label}`}
                            value={connectForm.loginPassword}
                            onChange={(e) => setConnectForm({ ...connectForm, loginPassword: e.target.value })}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPass((v) => !v)}
                            style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }}
                            title={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          >
                            {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Link trang / Page ID / Shop ID (nếu có)</label>
                        <input
                          className="form-input"
                          placeholder={pf === 'facebook' ? 'VD: facebook.com/myshop hoặc 537510649451175' : 'VD: Mã gian hàng / Link shop'}
                          value={connectForm.pageId}
                          onChange={(e) => setConnectForm({ ...connectForm, pageId: e.target.value })}
                        />
                      </div>

                      <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12, cursor: 'pointer' }}>
                        <input type="checkbox" checked={consentChecked} onChange={(e) => setConsentChecked(e.target.checked)} style={{ marginTop: 2 }} />
                        <span>Tôi đã đọc và đồng ý chia sẻ dữ liệu tin nhắn, sản phẩm &amp; đơn hàng với <strong>{pm.label}</strong>.</span>
                      </label>

                      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setConnectStep('pick')}>
                          Quay lại
                        </button>
                        <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={!consentChecked}>
                          <BrandIcon brand={pf} size={18} /> Đăng nhập &amp; Kết nối {pm.label}
                        </button>
                      </div>

                      {pm.signupUrl && (
                        <div style={{ textAlign: 'center', marginBottom: 8 }}>
                          <a
                            href={pm.signupUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--brand-primary)', fontWeight: 600 }}
                          >
                            <ExternalLink size={12} /> Chưa có gian hàng {pm.label}? Đăng ký ngay
                          </a>
                        </div>
                      )}
                    </>
                  )}

                  <details style={{ marginTop: 8, fontSize: 12, color: 'var(--text-muted)', background: 'var(--bg-canvas)', padding: '8px 10px', borderRadius: 8 }}>
                    <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      Tùy chọn nâng cao (OAuth Partner / Webhook URL)
                    </summary>
                    <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        • Để bật nút đăng nhập OAuth popup tự động (không cần dán token) cho tất cả khách hàng, điền <code>FACEBOOK_APP_ID</code> / <code>SHOPEE_PARTNER_ID</code> / <code>TIKTOK_APP_KEY</code> / <code>ZALO_APP_ID</code> trong Render Environment.
                      </div>
                      <input
                        className="form-input"
                        style={{ padding: '7px 10px', fontSize: 12.5 }}
                        placeholder="Page ID / Shop ID (không bắt buộc)"
                        value={connectForm.pageId}
                        onChange={(e) => setConnectForm({ ...connectForm, pageId: e.target.value })}
                      />
                      <input
                        className="form-input"
                        style={{ padding: '7px 10px', fontSize: 12.5 }}
                        placeholder="Access Token API (nếu có)"
                        value={connectForm.accessToken}
                        onChange={(e) => setConnectForm({ ...connectForm, accessToken: e.target.value })}
                      />
                      {webhookUrl && (
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <code style={{ flex: 1, wordBreak: 'break-all', fontSize: 11 }}>{webhookUrl}</code>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onCopy?.(webhookUrl, 'Đã sao chép Webhook')}>
                            <Copy size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  </details>
                </form>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
