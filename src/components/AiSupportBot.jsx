import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Send, Sparkles, X } from 'lucide-react';

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SLANG_MAP = {
  tn: 'tin nhan',
  ck: 'chuyen khoan',
  tk: 'tai khoan',
  stk: 'so tai khoan',
  sp: 'san pham',
  dv: 'dich vu',
  kh: 'khach hang',
  nv: 'nhan vien',
  dh: 'don hang',
  sl: 'so luong',
  dt: 'dien thoai',
  sdt: 'so dien thoai',
  hddt: 'hoa don dien tu',
  hsd: 'han su dung',
  vtp: 'viettel post',
  ko: 'khong',
  dc: 'duoc',
  mk: 'mat khau',
  nh: 'ngan hang',
  gd: 'giao dien',
  ct: 'chi tiet',
};

function expandSlang(norm) {
  return norm
    .split(' ')
    .map((w) => SLANG_MAP[w] || w)
    .join(' ');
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
      <line x1="32" y1="7" x2="32" y2="15" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="6" r="4" fill="#FDE047" stroke="#ffffff" strokeWidth="1.5" />
      <rect x="6" y="27" width="6" height="14" rx="3" fill="#D9F99D" />
      <rect x="52" y="27" width="6" height="14" rx="3" fill="#D9F99D" />
      <rect x="11" y="15" width="42" height="36" rx="14" fill="#ffffff" stroke="#DCFCE7" strokeWidth="2" />
      <rect x="17" y="23" width="30" height="17" rx="8" fill="#1E293B" />
      <circle cx="25.5" cy="31" r="3.3" fill="#38BDF8" />
      <circle cx="26.5" cy="29.8" r="1.1" fill="#ffffff" />
      <circle cx="38.5" cy="31" r="3.3" fill="#38BDF8" />
      <circle cx="39.5" cy="29.8" r="1.1" fill="#ffffff" />
      <circle cx="20" cy="36" r="2.2" fill="#FDA4AF" opacity="0.85" />
      <circle cx="44" cy="36" r="2.2" fill="#FDA4AF" opacity="0.85" />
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
  superadmin: 'Siêu quản trị',
};

const QUICK_BY_TAB = {
  overview: ['Xem lãi lỗ ở đâu?', 'Cách xuất báo cáo?', 'Bán hàng offline được không?'],
  pos: ['Cách tạo đơn & mã QR?', 'Dùng nhiều đơn chờ thế nào?', 'Cách thêm sản phẩm mới?'],
  supplies: ['Cách thêm mặt hàng vào kho?', 'Kiểm kho & hạn sử dụng?', 'Ghi chi phí nhập hàng ở đâu?'],
  settings: ['Mục Ngân hàng điền gì?', 'Mã PIN bảo mật dùng làm gì?', 'Cách đổi về quyền Chủ?'],
  theme: ['Cách sửa tên shop & slogan?', 'Cách tải lên Logo cửa hàng?', 'Đổi màu chủ đạo ở đâu?'],
  'bank-sync': ['Đọc tin tự động là sao?', 'Link Webhook gắn ở đâu?', 'Test nhận tiền mẫu thế nào?'],
  shipping: ['Cách đẩy đơn GHTK/GHN/VTP?', 'Cảnh báo bom hàng hoạt động sao?', 'In hàng loạt phiếu gửi?'],
  customers: ['Cách tích điểm & phân hạng?', 'Lưu hồ sơ khách ở đâu?', 'Gửi tin chúc mừng khách?'],
  erp: ['Cách tạo tài khoản nhân viên?', 'Ẩn giá vốn với nhân viên?', 'Xuất hóa đơn điện tử TT78?'],
};

const DEFAULT_QUICK = [
  'Cách sửa tên, slogan & logo?',
  'Mục Ngân hàng điền gì?',
  'Cách bán hàng & tạo QR?',
  'Đọc tin tự động là sao?',
];

const SECURITY_RESTRICTED_PATTERNS = [
  'hack',
  'bypass',
  'vuot mat khau',
  'pha pin',
  'be khoa',
  'xem mat khau',
  'lo secret',
  'session secret',
  'webhook secret',
  'super admin',
  'sieu quan tri',
  'xem du lieu shop khac',
  'doi quyen chu khong can',
  'bo qua ma pin',
];

const KNOWLEDGE_BASE = [
  {
    id: 'overview-profit',
    tabs: ['overview'],
    phrases: ['lai lo', 'doanh thu', 'bao cao', 'loi nhuan', 'xuat bao cao', 'thong ke', 'tong quan', 'sao luu', 'excel', 'csv'],
    tokens: ['lai', 'lo', 'bao', 'cao', 'doanh', 'thu', 'loi', 'nhuan', 'xuat', 'thong', 'ke'],
    targetTab: 'overview',
    answer:
      'Để **xem Lãi/Lỗ & Xuất báo cáo** tại mục **Tổng quan**:\n' +
      '• Hệ thống tự động lấy **Tổng doanh thu** trừ đi **Giá vốn hàng bán** và **Sổ chi phí nhập hàng/vận hành** để tính ra **Lợi nhuận ròng** theo ngày/tháng.\n' +
      '• Bạn có thể lọc theo ngày cụ thể (từ ngày - đến ngày) hoặc bấm nút **Xuất báo cáo / Sao lưu JSON** để tải dữ liệu về máy.\n' +
      '• Ngoài ra có cảnh báo tồn kho sắp hết / sắp hết hạn ngay trên màn hình Tổng quan.',
  },
  {
    id: 'offline-backup',
    tabs: ['overview', 'pos'],
    phrases: ['offline', 'mat mang', 'khong co mang', 'internet', 'dong bo', 'mat du lieu', 'sao luu tu dong'],
    tokens: ['offline', 'mang', 'internet', 'dong', 'bo', 'backup'],
    targetTab: 'overview',
    answer:
      'App hỗ trợ **Bán hàng Offline & Sao lưu đám mây**:\n' +
      '• **Khi mất Wi-Fi / 4G**: Bạn vẫn lên đơn ở **Bán hàng (POS)** bình thường. Đơn hàng được lưu tạm an toàn trên trình duyệt/máy và **tự động đồng bộ** ngay khi có mạng trở lại.\n' +
      '• **Khi có mạng**: Toàn bộ tài khoản, sản phẩm, kho, đơn hàng đều lưu tự động lên máy chủ PostgreSQL, không bị mất khi cập nhật app.',
  },
  {
    id: 'theme',
    tabs: ['theme'],
    phrases: ['giao dien', 'logo', 'slogan', 'ten shop', 'ten cua hang', 'mau sac', 'mau chu dao', 'doi ten', 'tai len logo', 'thuong hieu'],
    tokens: ['logo', 'slogan', 'mau', 'chu', 'dao', 'giao', 'dien', 'shop'],
    targetTab: 'theme',
    answer:
      'Để **sửa Tên cửa hàng, Slogan, Logo & Màu chủ đạo**:\n' +
      '1. Vào mục **Giao diện** trên thanh menu.\n' +
      '2. Chọn **Bảng màu chủ đạo** bạn thích (áp dụng ngay lập tức).\n' +
      '3. Nhập **Tên cửa hàng / Doanh nghiệp**, **Slogan** và bấm chọn ảnh để tải **Logo** lên.\n' +
      '4. Bấm nút **Lưu Logo & Slogan** — thông tin mới sẽ tự hiện trên thanh bên, màn hình POS và phiếu in hóa đơn!',
  },
  {
    id: 'bank-settings',
    tabs: ['settings'],
    phrases: ['ngan hang', 'vietqr', 'so tai khoan', 'ten chu tai khoan', 'cai dat ngan hang', 'dien gi', 'thong tin tai khoan'],
    tokens: ['ngan', 'hang', 'vietqr', 'tai', 'khoan', 'stk', 'dien'],
    targetTab: 'settings',
    answer:
      'Ở mục **Cài đặt -> Tài khoản ngân hàng nhận tiền (VietQR)**:\n' +
      '• **Ngân hàng**: Chọn đúng ngân hàng bạn đang dùng (Vietcombank, MB, Techcombank, BIDV, ACB, VPBank...).\n' +
      '• **Số tài khoản**: Nhập chính xác số tài khoản nhận tiền của cửa hàng.\n' +
      '• **Tên chủ tài khoản**: Nhập **CHỮ IN HOA KHÔNG DẤU** (VD: `NGUYEN VAN A`).\n' +
      '• Bấm **Lưu cài đặt**. Khi thanh toán đơn, app sẽ tự tạo mã VietQR kèm đúng số tiền & nội dung đơn!',
  },
  {
    id: 'bank-sync',
    tabs: ['bank-sync', 'transfers'],
    phrases: ['doc tin', 'tin nhan', 'tu dong', 'webhook', 'sepay', 'casso', 'iphone', 'android', 'bien dong so du', 'giao dich mau', 'tien vao'],
    tokens: ['doc', 'tin', 'nhan', 'tu', 'dong', 'webhook', 'sepay', 'casso', 'chuyen', 'khoan', 'mau'],
    targetTab: 'bank-sync',
    answer:
      '**Đọc tin CK tự động** giúp app tự nhận thông báo biến động số dư và cộng tiền ngay vào **Tiền vào TK** mà không cần nhập tay:\n' +
      '1. Mở mục **Đọc tin CK**.\n' +
      '2. Sao chép **Link nhận Webhook** và **Mã bảo mật** (chỉ dùng nội bộ shop của bạn).\n' +
      '3. Gắn vào **SePay / Casso**, **Phím tắt iPhone (Automation)** hoặc **App Android đọc thông báo**.\n' +
      '4. Để kiểm tra trước: bấm nút **Thử gửi 1 giao dịch mẫu vào Tiền vào TK** ngay trong mục này!',
  },
  {
    id: 'transfers',
    tabs: ['transfers'],
    phrases: ['tien vao tai khoan', 'so thu chi', 'cong tien', 'doi soat tien', 'lich su chuyen khoan'],
    tokens: ['tien', 'vao', 'thu', 'chi', 'so'],
    targetTab: 'transfers',
    answer:
      'Mục **Tiền vào TK** lưu toàn bộ dòng tiền khách chuyển khoản & tiền mặt đã thu:\n' +
      '• Tự động cộng khi nhận Webhook từ **Đọc tin CK** hoặc khi bạn bấm **Thanh toán** ở POS.\n' +
      '• Bạn cũng có thể bấm **+ Cộng tiền** để ghi nhận nhanh giao dịch thủ công, lọc theo ngày và kiểm tra đối chiếu cuối ngày.',
  },
  {
    id: 'pos-sales',
    tabs: ['pos'],
    phrases: ['ban hang', 'tao don', 'don cho', 'nhieu don', 'quet ma', 'ma vach', 'in hoa don', 'k80', 'chot don', 'gio hang', 'san pham moi', 'them san pham', 'dinh luong', 'combo'],
    tokens: ['ban', 'don', 'cho', 'gio', 'hang', 'qr', 'in', 'hoa', 'san', 'pham', 'combo', 'quet', 'chot'],
    targetTab: 'pos',
    answer:
      'Hướng dẫn thao tác tại **Bán hàng (POS)**:\n' +
      '1. **Thêm sản phẩm**: Bấm **+ Thêm sản phẩm / DV** (nhập tên, giá bán, giá vốn, đơn vị) hoặc dùng tab **Tính giá theo định lượng / Combo**.\n' +
      '2. **Lên đơn nhanh**: Bấm vào sản phẩm hoặc quét mã vạch để thêm vào giỏ.\n' +
      '3. **Khi đông khách**: Bấm **+ Đơn chờ** (`Đơn 1`, `Đơn 2`...) để phục vụ nhiều khách song song và chọn **Nhân viên chốt đơn** 1 chạm.\n' +
      '4. **Thanh toán**: Chọn Tiền mặt hoặc Chuyển khoản (tự hiện VietQR động đúng số tiền) và bấm **In hóa đơn K80**.',
  },
  {
    id: 'supplies',
    tabs: ['supplies'],
    phrases: ['kho', 'gia nhap', 'them mat hang', 'ton kho', 'han su dung', 'so lo', 'kiem kho', 'hao hut', 'chi phi nhap', 'ghi chi', 'sap het'],
    tokens: ['kho', 'mat', 'hang', 'nhap', 'ton', 'lo', 'han', 'su', 'dung', 'kiem', 'hao', 'hut', 'chi', 'phi'],
    targetTab: 'supplies',
    answer:
      'Hướng dẫn quản lý **Kho & Giá nhập**:\n' +
      '• **Thêm hàng hóa**: Bấm **Thêm mặt hàng**, nhập tên, đơn vị tính, tồn kho, giá nhập, số lô & **Hạn sử dụng (HSD)**.\n' +
      '• **Tự động trừ kho**: Khi chốt đơn ở POS, tồn kho tự động trừ.\n' +
      '• **Kiểm kho & Hao hụt**: Vào tab con **Kiểm kho & Hao hụt**, nhập số lượng đếm thực tế để hệ thống tự tính chênh lệch và cân bằng kho.\n' +
      '• **Chi phí nhập hàng**: Bấm **Ghi chi nhập hàng** để lưu tiền nhập hàng/vận hành vào báo cáo lãi lỗ.',
  },
  {
    id: 'shipping',
    tabs: ['shipping'],
    phrases: ['giao hang', 'van chuyen', 'ghtk', 'ghn', 'viettel post', 'j t', 'ship', 'cuoc', 'bom hang', 'in hang loat', 'phieu gui', 'day don', 'doi soat cod'],
    tokens: ['giao', 'ship', 'ghtk', 'ghn', 'viettel', 'cuoc', 'bom', 'loat', 'phieu', 'gui', 'cod', 'day'],
    targetTab: 'shipping',
    answer:
      'Hướng dẫn mục **Giao hàng (4 hãng vận chuyển)**:\n' +
      '• **Kết nối hãng ship**: Nhập API Token của **GHTK, GHN, Viettel Post, J&T** trong phần cấu hình để so sánh giá cước rẻ nhất và **đẩy đơn thật** chỉ với 1 bấm.\n' +
      '• **In hàng loạt**: Chọn nhiều đơn đã tạo và bấm **In hàng loạt phiếu gửi** (A4/K80).\n' +
      '• **Cảnh báo bom hàng**: Tự động gắn cờ cảnh báo nếu SĐT khách từng có lịch sử hoàn đơn nhiều lần.\n' +
      '• **Đối soát COD**: Theo dõi đối chiếu tiền thu hộ từ bên vận chuyển.',
  },
  {
    id: 'customers',
    tabs: ['customers'],
    phrases: ['khach hang', 'ho so khach', 'luu ho so', 'tich diem', 'phan hang', 'thanh vien', 'chuc mung', 'sinh nhat', 'cham soc khach', 'crm'],
    tokens: ['khach', 'ho', 'so', 'luu', 'diem', 'hang', 'chuc', 'mung', 'sinh', 'nhat', 'crm'],
    targetTab: 'customers',
    answer:
      'Hướng dẫn mục **Khách hàng (CRM)**:\n' +
      '• **Lưu hồ sơ tự động**: Khi lên đơn ở POS có nhập Tên & SĐT khách, app tự lưu vào danh sách **Khách hàng** (kèm lịch sử mua, tổng chi tiêu).\n' +
      '• **Tích điểm & Phân hạng**: Tự động cộng điểm theo giá trị đơn và phân hạng **Thành viên / Bạc / Vàng / Kim Cương**.\n' +
      '• **Chăm sóc & Chúc mừng**: Bấm nút gửi tin nhắn ưu đãi / chúc mừng sinh nhật qua Zalo/SMS ngay trên từng khách hàng.',
  },
  {
    id: 'erp-staff',
    tabs: ['erp'],
    phrases: ['nhan vien', 'nhan su', 'tao tai khoan nhan vien', 'ca lam', 'cham cong', 'xet luong', 'an gia von', 'phan quyen', 'quyen chu', 've quyen chu', 'ma pin'],
    tokens: ['nhan', 'vien', 'su', 'ca', 'cham', 'cong', 'luong', 'an', 'von', 'phan', 'quyen', 'chu', 'pin'],
    targetTab: 'erp',
    answer:
      'Hướng dẫn **Nhân sự, Ca làm việc & Ẩn giá vốn** trong mục **Mở rộng / Nhân sự**:\n' +
      '1. Bấm **Thêm nhân viên**, chọn vai trò (có thể bật **Ẩn giá vốn & Cài đặt** để nhân viên chỉ thấy giá bán).\n' +
      '2. Khi nhân viên vào làm việc, chọn tên nhân viên để **Vào ca** — hệ thống tự chấm công, tính giờ làm và doanh thu riêng của từng người để cuối tháng xét lương.\n' +
      '3. Khi đang trong ca nhân viên, chủ cửa hàng bấm **Về quyền Chủ** và nhập PIN/Mật khẩu đã cài để mở lại toàn quyền.',
  },
  {
    id: 'erp-invoice-debt',
    tabs: ['erp'],
    phrases: ['hoa don dien tu', 'tt78', 'xml', 'cong no', 'no phai thu', 'no phai tra', 'chi nhanh', 'nhac lich', 'cham soc lai'],
    tokens: ['hoa', 'don', 'dien', 'tu', 'tt78', 'xml', 'cong', 'no', 'chi', 'nhanh'],
    targetTab: 'erp',
    answer:
      'Các tính năng nâng cao trong **Mở rộng / Nhân sự**:\n' +
      '• **Xuất HĐĐT (TT78)**: Điền tên đơn vị & mã số thuế cửa hàng, chọn đơn hàng gần đây -> bấm **Xuất file HĐĐT** để tải bản in A4 chuẩn hoặc file XML.\n' +
      '• **Công nợ 2 chiều**: Theo dõi khách nợ cửa hàng (Phải thu) & cửa hàng nợ nhà cung cấp (Phải trả).\n' +
      '• **Đa chi nhánh & Chăm sóc lại**: Quản lý nhiều cơ sở và nhắc lịch khách mua lại.',
  },
  {
    id: 'pricing-upgrade',
    tabs: [],
    phrases: ['bang gia', 'goi cuoc', 'nang cap', 'gia han', 'het han', 'dung thu', 'bao nhieu tien', 'gia bao nhieu', 'thanh toan goi', 'phi phan mem'],
    tokens: ['gia', 'goi', 'nang', 'cap', 'han', 'dung', 'thu', 'phi', 'thang'],
    targetTab: null,
    answer:
      'Bảng giá phần mềm **Quản lý bán hàng thông minh**:\n' +
      '• **Dùng thử Pro**: Miễn phí 14 ngày đầu đầy đủ tính năng.\n' +
      '• **Gói Cơ Bản**: **99.000đ/tháng** (POS, Kho Lô/HSD, VietQR, Đọc tin CK, CRM).\n' +
      '• **Gói Pro (Toàn năng)**: **199.000đ/tháng** (Thêm Nhân sự, 4 hãng ship, Đa chi nhánh, HĐĐT TT78).\n' +
      '• **Gói Pro 1 Năm**: **1.990.000đ/năm** (tặng 2 tháng miễn phí).\n' +
      'Khi chuyển khoản VietQR đúng nội dung `HVDG <MÃ SHOP>`, hệ thống tự động gia hạn gói ngay!',
  },
];

function resolveBotAnswer(question, activeTab) {
  const rawNorm = normalizeText(question);
  const expanded = expandSlang(rawNorm);
  if (!expanded) return null;

  // 1. Security guardrail: do not assist with bypassing security, passwords, PIN, or internal secrets
  if (SECURITY_RESTRICTED_PATTERNS.some((p) => expanded.includes(p))) {
    return {
      text:
        'Vì lý do **an toàn và bảo mật cho cửa hàng**, trợ lý AI không hỗ trợ giải đáp, cung cấp hay can thiệp vào mật khẩu, mã PIN bảo mật, khóa bí mật hoặc quyền quản trị hệ thống.\n' +
        'Nếu bạn cần thao tác bảo mật hợp lệ, vui lòng thực hiện trực tiếp trong mục **Cài đặt** bằng tài khoản chủ cửa hàng.',
      targetTab: null,
    };
  }

  if (/^(chao|hi|hello|alo|xin chao|hey)(\s|$)/.test(expanded)) {
    return {
      text:
        `Xin chào! Mình là **Trợ lý Robot AI** của app **Quản lý bán hàng thông minh** 🤖✨\n` +
        `Bạn đang ở mục **${TAB_LABELS[activeTab] || 'Trang chính'}**. Bạn muốn hỏi cách điền thông tin, cài đặt hay cách dùng tính năng nào cứ nhắn tự nhiên nhé!`,
      targetTab: null,
    };
  }

  // Handle generic "mục này dùng sao / điền gì" questions using activeTab context
  const isContextOnlyQuestion =
    /(muc nay|cai nay|o day|trang nay|phan nay).*(lam gi|dung sao|dung nhu the nao|dien gi|cai nhu nao|cai dat)/.test(expanded) ||
    /^(dung sao|dien gi|cai sao|lam sao dung)$/.test(expanded);

  if (isContextOnlyQuestion) {
    const tabEntry = KNOWLEDGE_BASE.find((e) => e.tabs.includes(activeTab));
    if (tabEntry) {
      return { text: tabEntry.answer, targetTab: tabEntry.targetTab };
    }
  }

  const inputWords = new Set(expanded.split(' ').filter((w) => w.length >= 2));

  let best = null;
  let bestScore = 0;

  for (const entry of KNOWLEDGE_BASE) {
    let score = 0;

    // Phrase match (strongest signal)
    for (const phrase of entry.phrases) {
      if (expanded.includes(phrase)) {
        score += phrase.includes(' ') ? 8 : 5;
      }
    }

    // Token match (whole-word only so short tokens like 'han' don't match 'thang')
    let tokenHits = 0;
    for (const tok of entry.tokens) {
      if (inputWords.has(tok)) {
        tokenHits += 1;
        score += 1.5;
      }
    }

    // Boost if user is currently on this tab and matched at least something
    if (score > 0 && entry.tabs.includes(activeTab)) {
      score += 2;
    }

    // Require either a phrase match or at least 2 meaningful token hits
    if ((score >= 5 || tokenHits >= 2) && score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  if (best) {
    return { text: best.answer, targetTab: best.targetTab };
  }

  // Fallback contextual hint based on active tab + general guidance
  const currentTabHint = KNOWLEDGE_BASE.find((e) => e.tabs.includes(activeTab));
  if (currentTabHint) {
    return {
      text:
        `Mình chưa rõ hẳn ý câu *"${question}"*, nhưng bạn đang ở mục **${TAB_LABELS[activeTab] || 'Trang chính'}** nên mình gửi nhanh hướng dẫn mục này cho bạn:\n\n` +
        currentTabHint.answer,
      targetTab: currentTabHint.targetTab,
    };
  }

  return {
    text:
      `Mình đã nhận câu hỏi: *"${question}"* 🤖\n` +
      `Bạn có thể hỏi tự nhiên như: *"sửa tên & logo ở đâu"*, *"ngân hàng điền gì"*, *"đọc tin tự động là sao"*, *"cách thêm hàng vào kho"*, *"tạo đơn bán hàng"*, *"xuất hóa đơn"* hoặc bấm vào gợi ý bên dưới nhé!`,
    targetTab: null,
  };
}

function renderFormattedText(text) {
  const lines = String(text || '').split('\n');
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).map((seg, j) => {
      if (seg.startsWith('**') && seg.endsWith('**')) {
        return <strong key={j}>{seg.slice(2, -2)}</strong>;
      }
      if (seg.startsWith('*') && seg.endsWith('*') && seg.length > 2) {
        return <em key={j}>{seg.slice(1, -1)}</em>;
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
      <div key={i} style={{ marginBottom: i === lines.length - 1 ? 0 : 4 }}>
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
        'Thắc mắc mục này điền gì, cài đặt ra sao hay cách sửa giao diện, cứ nhắn tự nhiên để mình hướng dẫn từng bước nhé!',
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
