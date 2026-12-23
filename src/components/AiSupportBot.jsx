import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Send, Sparkles, X } from 'lucide-react';

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function CuteRobotAvatar({ size = 40 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Antenna */}
      <line x1="32" y1="7" x2="32" y2="15" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="6" r="4" fill="#FDE047" stroke="#ffffff" strokeWidth="1.5" />
      {/* Ears */}
      <rect x="6" y="27" width="6" height="14" rx="3" fill="#D9F99D" />
      <rect x="52" y="27" width="6" height="14" rx="3" fill="#D9F99D" />
      {/* Head */}
      <rect x="11" y="15" width="42" height="36" rx="14" fill="#ffffff" stroke="#DCFCE7" strokeWidth="2" />
      {/* Visor */}
      <rect x="17" y="23" width="30" height="17" rx="8" fill="#1E293B" />
      {/* Eyes */}
      <circle cx="25.5" cy="31" r="3.3" fill="#38BDF8" />
      <circle cx="26.5" cy="29.8" r="1.1" fill="#ffffff" />
      <circle cx="38.5" cy="31" r="3.3" fill="#38BDF8" />
      <circle cx="39.5" cy="29.8" r="1.1" fill="#ffffff" />
      {/* Rosy cheeks */}
      <circle cx="20" cy="36" r="2.2" fill="#FDA4AF" opacity="0.85" />
      <circle cx="44" cy="36" r="2.2" fill="#FDA4AF" opacity="0.85" />
      {/* Smile */}
      <path d="M27 44C28.8 46 35.2 46 37 44" stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

const TAB_LABELS = {
  overview: 'Tổng quan',
  pos: 'Bán hàng (POS)',
  transfers: 'Tiền vào TK',
  supplies: 'Kho & Giá nhập',
  customers: 'Khách hàng',
  shipping: 'Giao hàng',
  erp: 'Mở rộng / Nhân sự',
  'bank-sync': 'Đọc tin CK',
  theme: 'Giao diện',
  settings: 'Cài đặt',
  admin: 'Siêu quản trị',
};

const QUICK_BY_TAB = {
  overview: ['Xem lãi lỗ ở đâu?', 'Cách xuất báo cáo?', 'Bán hàng offline được không?'],
  pos: ['Cách tạo đơn & mã QR?', 'Dùng nhiều đơn chờ thế nào?', 'Cách thêm sản phẩm mới?'],
  supplies: ['Cách thêm mặt hàng vào kho?', 'Kiểm kho & hạn sử dụng?', 'Ghi chi phí nhập hàng ở đâu?'],
  settings: ['Mục Ngân hàng điền gì?', 'Mã PIN bảo mật dùng làm gì?', 'Cách đổi về quyền Chủ?'],
  theme: ['Cách sửa tên shop & slogan?', 'Cách tải lên Logo cửa hàng?', 'Đổi màu chủ đạo ở đâu?'],
  'bank-sync': ['Cài đọc tin CK iPhone/Android?', 'Link Webhook gắn ở đâu?', 'Test nhận tiền mẫu thế nào?'],
  shipping: ['Cách đẩy đơn GHTK/GHN/VTP?', 'Cảnh báo bom hàng hoạt động sao?', 'In hàng loạt phiếu gửi?'],
  customers: ['Cách tích điểm & phân hạng?', 'Lưu hồ sơ khách ở đâu?', 'Gửi tin chúc mừng khách?'],
  erp: ['Cách tạo tài khoản nhân viên?', 'Ẩn giá vốn với nhân viên?', 'Xuất hóa đơn điện tử TT78?'],
};

const DEFAULT_QUICK = [
  'Cách sửa tên, slogan & logo?',
  'Mục Ngân hàng điền gì?',
  'Cách bán hàng & tạo QR?',
  'Cài đọc tin CK tự động?',
];

const KNOWLEDGE_BASE = [
  {
    id: 'theme',
    keywords: ['giao dien', 'logo', 'slogan', 'ten shop', 'ten cua hang', 'mau sac', 'doi ten', 'anh dai dien', 'thuong hieu'],
    targetTab: 'theme',
    answer:
      'Để sửa **Tên cửa hàng, Slogan, Logo** hoặc **Màu sắc**:\n' +
      '1. Mở mục **Giao diện** trên thanh menu.\n' +
      '2. Chọn bảng màu chủ đạo bạn thích.\n' +
      '3. Nhập **Tên cửa hàng / Doanh nghiệp**, **Slogan** và bấm **Tải ảnh Logo lên**.\n' +
      '4. Bấm nút **Lưu Logo & Slogan** là hệ thống cập nhật ngay cho cả hóa đơn và thanh bên!',
  },
  {
    id: 'bank-settings',
    keywords: ['ngan hang', 'vietqr', 'so tai khoan', 'stk', 'ten chu tai khoan', 'qr', 'cai dat', 'dien gi', 'chuyen khoan'],
    targetTab: 'settings',
    answer:
      'Ở mục **Cài đặt -> Tài khoản ngân hàng nhận tiền (VietQR)**:\n' +
      '• **Ngân hàng**: Chọn đúng ngân hàng bạn dùng (VD: Vietcombank, MB, Techcombank, ACB...).\n' +
      '• **Số tài khoản**: Nhập chính xác số tài khoản nhận tiền.\n' +
      '• **Tên chủ tài khoản**: Nhập **chữ in hoa không dấu** (VD: `NGUYEN VAN A`).\n' +
      '• Xong bấm **Lưu cài đặt**. Từ đó khi bán hàng, app tự tạo mã VietQR kèm đúng số tiền cho từng đơn!',
  },
  {
    id: 'pos',
    keywords: ['ban hang', 'pos', 'tao don', 'don cho', 'quet ma', 'ma vach', 'in hoa don', 'k80', 'chot don', 'gio hang', 'san pham', 'combo', 'dinh luong'],
    targetTab: 'pos',
    answer:
      'Cách bán hàng nhanh tại quầy (**Bán hàng (POS)**):\n' +
      '1. Bấm **+ Thêm sản phẩm / DV** để tạo danh mục sản phẩm (hoặc dùng tab **Tính giá theo định lượng / Combo** nếu bán theo gram/kg/combo).\n' +
      '2. Khi bán: bấm chọn sản phẩm hoặc quét mã vạch để đưa vào giỏ.\n' +
      '3. Khách đông? Bấm **+ Đơn chờ** (`Đơn 1`, `Đơn 2`...) và chọn nhanh **Nhân viên chốt đơn** 1 chạm.\n' +
      '4. Bấm **Tạo mã QR / Thanh toán** để hiện VietQR động và in hóa đơn K80.',
  },
  {
    id: 'supplies',
    keywords: ['kho', 'gia nhap', 'them mat hang', 'ton kho', 'han su dung', 'hsd', 'so lo', 'kiem kho', 'hao hut', 'chi phi', 'nhap hang', 'sap het'],
    targetTab: 'supplies',
    answer:
      'Hướng dẫn quản lý **Kho & Giá nhập**:\n' +
      '• **Thêm hàng hóa**: Bấm **Thêm mặt hàng**, điền tên, đơn vị tính, số lượng tồn, giá nhập, số lô & **Hạn sử dụng (HSD)**.\n' +
      '• **Tự động trừ kho**: Mỗi khi chốt đơn ở POS, hệ thống tự trừ tồn kho và cảnh báo hàng sắp hết hoặc cận date.\n' +
      '• **Kiểm kho & Hao hụt**: Vào tab con **Kiểm kho & Hao hụt**, nhập số lượng đếm thực tế để cân bằng kho.\n' +
      '• **Sổ chi phí**: Bấm **Ghi chi nhập hàng** để lưu tiền nhập hàng/vận hành vào báo cáo lãi lỗ.',
  },
  {
    id: 'bank-sync',
    keywords: ['doc tin', 'tin nhan', 'webhook', 'sepay', 'casso', 'iphone', 'android', 'tu dong cong tien', 'bien dong so du'],
    targetTab: 'bank-sync',
    answer:
      'Để app **tự động đọc tin nhắn chuyển khoản** và cộng tiền vào **Tiền vào TK**:\n' +
      '1. Vào mục **Đọc tin CK**.\n' +
      '2. Sao chép **Link nhận Webhook** và **Mã bảo mật (x-webhook-secret)**.\n' +
      '3. Gắn vào **SePay / Casso**, **Phím tắt iPhone** (iOS Automation) hoặc **App Android đọc thông báo**.\n' +
      '4. Có thể bấm nút **Thử gửi 1 giao dịch mẫu** ngay trong mục này để kiểm tra kết nối trước!',
  },
  {
    id: 'shipping',
    keywords: ['giao hang', 'van chuyen', 'ghtk', 'ghn', 'viettel', 'j&t', 'ship', 'cuoc', 'bom hang', 'in hang loat', 'cod'],
    targetTab: 'shipping',
    answer:
      'Mục **Giao hàng** giúp bạn xử lý đơn ship cực nhanh:\n' +
      '• Kết nối token API của **GHTK, GHN, Viettel Post, J&T** để so sánh giá cước và đẩy đơn thật chỉ với 1 chạm.\n' +
      '• **In hàng loạt**: Chọn nhiều đơn cùng lúc và in phiếu gửi hàng A4/K80.\n' +
      '• **Cảnh báo bom hàng**: Hệ thống tự gắn cờ nếu SĐT khách từng có lịch sử hoàn đơn nhiều lần.\n' +
      '• **Đối soát COD**: Theo dõi tiền thu hộ từ hãng vận chuyển tránh thất thoát.',
  },
  {
    id: 'staff-security',
    keywords: ['nhan vien', 'nhan su', 'ca lam', 'cham cong', 'an gia von', 'phan quyen', 'quyen chu', 'ma pin', 'pin', 'bao mat', 'doi tai khoan'],
    targetTab: 'erp',
    answer:
      'Quản lý **Nhân sự & Phân quyền bảo mật**:\n' +
      '• Vào **Mở rộng / Nhân sự** -> **Thêm nhân viên** và chọn quyền (có thể bật **Ẩn giá vốn & Cài đặt** để nhân viên chỉ bán hàng).\n' +
      '• Nhân viên bấm **Vào ca / Ra ca** để hệ thống tự lưu bảng chấm công, doanh thu từng người cuối tháng tính lương.\n' +
      '• Khi đang ở ca nhân viên muốn quay về **Quyền Chủ cửa hàng**, hệ thống yêu cầu **Mã PIN** hoặc **Mật khẩu tài khoản** để bảo mật tuyệt đối.',
  },
  {
    id: 'crm',
    keywords: ['khach hang', 'crm', 'tich diem', 'hang thanh vien', 'sinh nhat', 'cham soc', 'cong no', 'no'],
    targetTab: 'customers',
    answer:
      'Tính năng **Khách hàng (CRM) & Công nợ**:\n' +
      '• Khi tạo đơn có nhập SĐT, app tự lưu hồ sơ khách, lịch sử mua hàng, tích điểm và phân hạng (**Bạc, Vàng, Kim Cương**).\n' +
      '• Có nút gửi tin nhắn chăm sóc / chúc mừng / ưu đãi qua Zalo/SMS cực nhanh.\n' +
      '• Trong **Mở rộng / Nhân sự** còn có mục **Công nợ 2 chiều** (khách nợ mình & mình nợ nhà cung cấp) và **Chăm sóc lại**.',
  },
  {
    id: 'invoice',
    keywords: ['hoa don dien tu', 'hddt', 'tt78', 'xml', 'xuat hoa don', 'thue'],
    targetTab: 'erp',
    answer:
      'Để **Xuất Hóa đơn điện tử (chuẩn TT78)**:\n' +
      '1. Vào **Mở rộng / Nhân sự** -> mục **Xuất HĐĐT (TT78)**.\n' +
      '2. Điền thông tin doanh nghiệp / mã số thuế cửa hàng.\n' +
      '3. Chọn đơn hàng gần đây -> bấm **Xuất file HĐĐT** để tải bản in A4 chuẩn hoặc file XML TT78.',
  },
  {
    id: 'offline-backup',
    keywords: ['offline', 'mat mang', 'internet', 'sao luu', 'backup', 'mat du lieu', 'dong bo'],
    targetTab: 'overview',
    answer:
      'Dữ liệu của bạn được bảo vệ 2 lớp:\n' +
      '• **Bán hàng Offline**: Khi mất Wi-Fi/4G, đơn hàng vẫn được lưu tạm ngay trên máy và tự động đồng bộ lên máy chủ khi có mạng trở lại.\n' +
      '• **Sao lưu PostgreSQL tự động**: Mọi tài khoản, sản phẩm, đơn hàng đều lưu trên cơ sở dữ liệu đám mây, không mất khi cập nhật bản mới.',
  },
  {
    id: 'pricing-upgrade',
    keywords: ['gia', 'goi', 'nang cap', 'gia han', 'het han', 'dung thu', 'bao nhieu tien', 'thanh toan goi'],
    targetTab: null,
    answer:
      'Bảng giá phần mềm **Quản lý bán hàng thông minh**:\n' +
      '• **Dùng thử Pro**: Miễn phí 14 ngày đầu.\n' +
      '• **Gói Cơ Bản**: **99.000đ/tháng** (POS, Kho Lô/HSD, VietQR, Đọc tin CK, CRM).\n' +
      '• **Gói Pro (Toàn năng)**: **199.000đ/tháng** (Thêm Nhân sự, 4 hãng ship, Đa chi nhánh, HĐĐT TT78).\n' +
      '• **Gói Pro 1 Năm**: **1.990.000đ/năm** (tặng 2 tháng miễn phí).\n' +
      'Khi chuyển khoản VietQR theo cú pháp `HVDG <MÃ SHOP>`, hệ thống tự động gia hạn ngay!',
  },
];

function resolveBotAnswer(question, activeTab) {
  const norm = normalizeText(question);
  if (!norm) return null;

  if (/^(chao|hi|hello|alo|xin chao|hey)/.test(norm)) {
    return {
      text:
        `Xin chào! Mình là **Trợ lý Robot AI** của app **Quản lý bán hàng thông minh** 🤖✨\n` +
        `Bạn đang ở mục **${TAB_LABELS[activeTab] || 'Trang chính'}**. Bạn cần mình hướng dẫn điền thông tin hay cách dùng mục nào cứ hỏi mình nhé!`,
      targetTab: null,
    };
  }

  let best = null;
  let bestScore = 0;
  for (const entry of KNOWLEDGE_BASE) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (norm.includes(kw)) {
        score += kw.length >= 6 ? 3 : 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  if (best && bestScore > 0) {
    return { text: best.answer, targetTab: best.targetTab };
  }

  return {
    text:
      `Mình đã nhận câu hỏi: *"${question}"* 🤖\n` +
      `Để mình hướng dẫn chuẩn nhất, bạn có thể hỏi cụ thể hơn về:\n` +
      `• **Sửa giao diện** (tên shop, slogan, logo, màu sắc)\n` +
      `• **Cài đặt ngân hàng VietQR** & **Đọc tin CK tự động**\n` +
      `• **Bán hàng (POS)**, **Kho & Giá nhập**, **Giao hàng**, **Nhân sự / Ẩn giá vốn** hoặc **Bảng giá gia hạn**.\n` +
      `Hoặc bấm vào các gợi ý nhanh bên dưới nhé!`,
    targetTab: null,
  };
}

function renderFormattedText(text) {
  return String(text || '')
    .split('\n')
    .map((line, i) => {
      const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((seg, j) => {
        if (seg.startsWith('**') && seg.endsWith('**')) {
          return <strong key={j}>{seg.slice(2, -2)}</strong>;
        }
        if (seg.startsWith('`') && seg.endsWith('`')) {
          return (
            <code
              key={j}
              style={{
                background: 'rgba(15, 23, 42, 0.07)',
                padding: '1px 5px',
                borderRadius: 4,
                fontSize: '0.9em',
              }}
            >
              {seg.slice(1, -1)}
            </code>
          );
        }
        return seg;
      });
      return (
        <div key={i} style={{ marginBottom: i === text.split('\n').length - 1 ? 0 : 4 }}>
          {parts}
        </div>
      );
    });
}

export default function AiSupportBot({ activeTab = 'overview', onNavigateTab }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [mobileBottomOffset, setMobileBottomOffset] = useState(null);
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      role: 'bot',
      text:
        'Chào bạn! Mình là **Trợ lý AI** 🤖\n' +
        'Thắc mắc mục này điền gì, cài đặt ra sao hay cách sửa giao diện, cứ nhắn mình hướng dẫn ngay từng bước nhé!',
      targetTab: null,
    },
  ]);
  const listRef = useRef(null);

  const quickQuestions = useMemo(
    () => QUICK_BY_TAB[activeTab] || DEFAULT_QUICK,
    [activeTab]
  );

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [open, messages]);

  useEffect(() => {
    const updateOffset = () => {
      if (typeof window === 'undefined' || window.innerWidth >= 900) {
        setMobileBottomOffset(null);
        return;
      }
      const nav = document.querySelector('.mobile-bottom-nav');
      if (nav) {
        const rect = nav.getBoundingClientRect();
        if (rect.height > 0) {
          setMobileBottomOffset(`${Math.ceil(rect.height) + 12}px`);
          return;
        }
      }
      setMobileBottomOffset(null);
    };
    updateOffset();
    window.addEventListener('resize', updateOffset);
    const navEl = typeof document !== 'undefined' ? document.querySelector('.mobile-bottom-nav') : null;
    let ro = null;
    if (navEl && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateOffset);
      ro.observe(navEl);
    }
    return () => {
      window.removeEventListener('resize', updateOffset);
      if (ro) ro.disconnect();
    };
  }, [activeTab]);

  const askBot = (text) => {
    const q = String(text || '').trim();
    if (!q) return;
    const reply = resolveBotAnswer(q, activeTab);
    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, role: 'user', text: q },
      { id: `b_${Date.now() + 1}`, role: 'bot', text: reply.text, targetTab: reply.targetTab },
    ]);
    setInput('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    askBot(input);
  };

  const handleReset = () => {
    setMessages([
      {
        id: `welcome_${Date.now()}`,
        role: 'bot',
        text:
          `Mình sẵn sàng hỗ trợ lại từ đầu! 🤖\nBạn đang ở mục **${TAB_LABELS[activeTab] || 'Trang chính'}**, hãy chọn gợi ý hoặc gõ câu hỏi bên dưới nhé.`,
        targetTab: null,
      },
    ]);
  };

  return (
    <>
      {open && (
        <div
          className="ai-bot-window"
          style={mobileBottomOffset ? { bottom: mobileBottomOffset, maxHeight: `calc(100dvh - ${mobileBottomOffset} - 20px)` } : undefined}
          role="dialog"
          aria-label="Trợ lý AI hỗ trợ khách hàng"
        >
          <div className="ai-bot-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <div className="ai-bot-avatar-badge">
                <CuteRobotAvatar size={36} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 5 }}>
                  Trợ lý Robot AI <Sparkles size={13} />
                </div>
                <div style={{ fontSize: 11.5, opacity: 0.9, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Giải đáp tự động 24/7 • Mục: {TAB_LABELS[activeTab] || 'Trang chính'}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                onClick={handleReset}
                title="Làm mới hội thoại"
                className="ai-bot-icon-btn"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Đóng trợ lý AI"
                className="ai-bot-icon-btn"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          <div ref={listRef} className="ai-bot-messages">
            {messages.map((m) => (
              <div key={m.id} className={`ai-bot-msg-row ${m.role === 'user' ? 'user' : 'bot'}`}>
                {m.role === 'bot' && (
                  <div className="ai-bot-mini-avatar">
                    <CuteRobotAvatar size={26} />
                  </div>
                )}
                <div className={`ai-bot-bubble ${m.role}`}>
                  {renderFormattedText(m.text)}
                  {m.role === 'bot' && m.targetTab && m.targetTab !== activeTab && onNavigateTab && (
                    <button
                      type="button"
                      className="ai-bot-nav-pill"
                      onClick={() => {
                        onNavigateTab(m.targetTab);
                        setOpen(false);
                      }}
                    >
                      Đi tới mục {TAB_LABELS[m.targetTab] || m.targetTab} <ArrowRight size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="ai-bot-quick">
            {quickQuestions.map((q) => (
              <button key={q} type="button" className="ai-bot-chip" onClick={() => askBot(q)}>
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="ai-bot-input-row">
            <input
              type="text"
              className="ai-bot-input"
              placeholder="Hỏi cách điền, cài đặt, sửa giao diện..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="ai-bot-send-btn" disabled={!input.trim()} aria-label="Gửi câu hỏi">
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      {!open && (
        <button
          type="button"
          className="ai-bot-launcher"
          style={mobileBottomOffset ? { bottom: mobileBottomOffset } : undefined}
          onClick={() => setOpen(true)}
          aria-label="Mở Trợ lý AI hỗ trợ"
          title="Hỏi Trợ lý AI cách sử dụng app"
        >
          <span className="ai-bot-pulse" />
          <CuteRobotAvatar size={40} />
          <span className="ai-bot-launcher-label">Hỏi AI</span>
        </button>
      )}
    </>
  );
}
