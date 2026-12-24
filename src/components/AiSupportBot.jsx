import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ImagePlus, RotateCcw, Send, Sparkles, X } from 'lucide-react';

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
  jt: 'j t',
  ko: 'khong',
  k: 'khong',
  dc: 'duoc',
  mk: 'mat khau',
  nh: 'ngan hang',
  gd: 'giao dien',
  ct: 'chi tiet',
  bill: 'hoa don',
  shop: 'cua hang',
  app: 'phan mem',
  bung: 'bom',
  huy: 'hoan',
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
  omnichannel: 'Chat đa kênh',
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
  shipping: ['COD là sao?', 'Cách đẩy đơn GHTK/GHN/VTP?', 'Cảnh báo bom hàng hoạt động sao?'],
  customers: ['Cách tích điểm & phân hạng?', 'Lưu hồ sơ khách ở đâu?', 'Gửi tin chúc mừng khách?'],
  omnichannel: ['Kết nối Facebook/Zalo/Shopee?', 'Chatbot AI trả lời khách sao?', 'Tạo đơn trong chat thế nào?'],
  erp: ['Cách tạo tài khoản nhân viên?', 'Ẩn giá vốn với nhân viên?', 'Xuất hóa đơn điện tử TT78?'],
};

const DEFAULT_QUICK = [
  'Cách sửa tên, slogan & logo?',
  'Mục Ngân hàng điền gì?',
  'COD là sao?',
  'Đọc tin tự động là sao?',
];

const STAFF_SAFE_QUICK = [
  'Cách tạo đơn & mã QR?',
  'Dùng nhiều đơn chờ thế nào?',
  'Cách tích điểm & phân hạng?',
  'COD là sao?',
];

const STAFF_RESTRICTED_PATTERNS = [
  'gia von',
  'gia nhap',
  'lai lo',
  'loi nhuan',
  'ma pin',
  'pin',
  'mat khau',
  'quyen chu',
  've quyen chu',
  'an gia von',
  'phan quyen',
  'tao tai khoan nhan vien',
  'them nhan vien',
  'cai dat ngan hang',
  'so tai khoan',
  'webhook',
  'secret',
];

const STAFF_RESTRICTED_TOPICS = new Set([
  'overview-profit',
  'vietqr-bank',
  'pin-2fa',
  'bank-sync',
  'supplies',
  'supplies-expiry',
  'erp-staff',
  'pricing-upgrade',
]);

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
    id: 'cod',
    tabs: ['shipping'],
    phrases: ['cod', 'thu ho', 'doi soat cod', 'tien thu ho', 'hang van chuyen tra tien'],
    tokens: ['cod', 'thu', 'ho', 'doi', 'soat', 'shipper'],
    targetTab: 'shipping',
    answer:
      '**COD (Cash On Delivery)** là **tiền thu hộ** khi giao hàng qua GHTK, GHN, Viettel Post, J&T (shipper thu tiền của khách rồi chuyển trả lại cho cửa hàng).\n' +
      'Trong mục **Giao hàng**, app giúp bạn:\n' +
      '• Theo dõi từng đơn đang giao, đã giao hay hoàn hàng.\n' +
      '• **Đối soát COD**: Kiểm tra xem hãng vận chuyển đã trả đủ tiền thu hộ sau khi trừ cước ship chưa, tránh thất thoát tiền.',
  },
  {
    id: 'bom-hang',
    tabs: ['shipping'],
    phrases: ['bom hang', 'hoan don', 'khach bom', 'canh bao bom'],
    tokens: ['bom', 'hoan', 'don'],
    targetTab: 'shipping',
    answer:
      '**Cảnh báo bom hàng** giúp bạn tránh gửi nhầm khách hay hoàn đơn:\n' +
      '• Khi lên đơn ở mục **Giao hàng**, hệ thống tự kiểm tra SĐT khách đặt.\n' +
      '• Nếu SĐT đó từng có lịch sử hoàn đơn/bom hàng nhiều lần, app sẽ **gắn cờ cảnh báo đỏ** ngay để bạn cân nhắc thu cọc trước khi gửi!',
  },
  {
    id: 'shipping-push',
    tabs: ['shipping'],
    phrases: ['giao hang', 'van chuyen', 'ghtk', 'ghn', 'viettel post', 'j t', 'day don', 'in hang loat', 'phieu gui', 'so sanh cuoc'],
    tokens: ['giao', 'ship', 'ghtk', 'ghn', 'viettel', 'cuoc', 'loat', 'phieu', 'gui', 'day'],
    targetTab: 'shipping',
    answer:
      'Để **đẩy đơn & in phiếu gửi hàng loạt** tại mục **Giao hàng**:\n' +
      '1. Nhập API Token của hãng bạn dùng (**GHTK, GHN, Viettel Post, J&T**).\n' +
      '2. Hệ thống tự **so sánh giá cước** rẻ nhất giữa các hãng theo địa chỉ khách.\n' +
      '3. Bấm **Đẩy đơn** để lấy mã vận đơn thật, hoặc tích chọn nhiều đơn -> bấm **In hàng loạt phiếu gửi**!',
  },
  {
    id: 'pin-2fa',
    tabs: ['settings'],
    phrases: ['ma pin bao mat', 'pin bao mat', 'pin cu', 'pin moi', 'doi ma pin', 'doi tk', '6 so', 'da bat pin', 'pin dung lam gi'],
    tokens: ['pin', 'bao', 'mat', 'lop', 'doi', 'cu', 'moi'],
    targetTab: 'settings',
    answer:
      '**Mã PIN bảo mật 2 lớp (6 số)** dùng để bảo vệ cửa hàng khi thực hiện **Đổi tài khoản ngân hàng nhận tiền (Đổi TK)** hoặc khi **Chuyển từ ca nhân viên về quyền Chủ cửa hàng**:\n' +
      '• **Cách cài / đổi trên màn hình này**:\n' +
      '  - Nếu chưa bật PIN: Nhập 6 chữ số vào ô Mã PIN mới và lưu lại.\n' +
      '  - Nếu đã bật PIN (như trong ảnh): Nhập **PIN cũ (6 số)** vào ô bên trái, nhập **PIN mới (6 số)** vào ô bên phải -> bấm **Đổi Mã PIN 6 số**.\n' +
      '• *Lưu ý*: Hãy giữ bí mật mã PIN này, không chia sẻ cho nhân viên.',
  },
  {
    id: 'vietqr-bank',
    tabs: ['settings', 'pos'],
    phrases: ['vietqr', 'ngan hang', 'so tai khoan', 'ten chu tai khoan', 'cai dat ngan hang', 'dien gi', 'quet ma tra tien', 'ma qr chuyen khoan'],
    tokens: ['vietqr', 'ngan', 'hang', 'tai', 'khoan', 'stk', 'qr', 'quet'],
    targetTab: 'settings',
    answer:
      'Để cài **Tài khoản ngân hàng & VietQR tự động**:\n' +
      '1. Vào mục **Cài đặt -> Tài khoản ngân hàng nhận tiền**.\n' +
      '2. Chọn đúng **Ngân hàng**, nhập **Số tài khoản** và **Tên chủ tài khoản (IN HOA KHÔNG DẤU, VD: `NGUYEN VAN A`)**.\n' +
      '3. Bấm **Lưu cài đặt**. Khi thanh toán đơn ở POS, app tự tạo mã **VietQR động** kèm sẵn đúng số tiền để khách quét trả ngay!',
  },
  {
    id: 'bank-sync',
    tabs: ['bank-sync', 'transfers'],
    phrases: ['doc tin', 'tin nhan', 'tu dong', 'webhook', 'sepay', 'casso', 'bien dong so du', 'giao dich mau', 'tien vao', 'iphone', 'android'],
    tokens: ['doc', 'tin', 'nhan', 'tu', 'dong', 'webhook', 'sepay', 'casso', 'mau'],
    targetTab: 'bank-sync',
    answer:
      '**Đọc tin CK tự động** giúp app tự bắt thông báo tiền vào ngân hàng và cộng ngay vào **Tiền vào TK**:\n' +
      '1. Vào mục **Đọc tin CK**, sao chép **Link nhận Webhook** và **Mã bảo mật**.\n' +
      '2. Gắn vào **SePay / Casso**, **Phím tắt iPhone** hoặc **App Android đọc thông báo**.\n' +
      '3. Bạn có thể bấm **Thử gửi 1 giao dịch mẫu vào Tiền vào TK** ngay trong mục này để test kết nối!',
  },
  {
    id: 'transfers',
    tabs: ['transfers'],
    phrases: ['tien vao tai khoan', 'so thu chi', 'cong tien', 'lich su chuyen khoan'],
    tokens: ['tien', 'vao', 'thu', 'chi'],
    targetTab: 'transfers',
    answer:
      'Mục **Tiền vào TK** là sổ ghi nhận toàn bộ tiền khách chuyển khoản & tiền mặt đã thu:\n' +
      '• Tự động cộng khi nhận Webhook từ **Đọc tin CK** hoặc khi chốt đơn ở POS.\n' +
      '• Có thể bấm **+ Cộng tiền** để thêm thủ công và lọc theo từng ngày để đối chiếu cuối ca.',
  },
  {
    id: 'theme',
    tabs: ['theme'],
    phrases: ['giao dien', 'logo', 'slogan', 'ten cua hang', 'mau chu dao', 'mau sac', 'doi ten', 'sua chu tren dau'],
    tokens: ['logo', 'slogan', 'mau', 'chu', 'dao', 'giao', 'dien'],
    targetTab: 'theme',
    answer:
      'Để **sửa Tên cửa hàng, Slogan, Logo & Màu chủ đạo**:\n' +
      '1. Mở mục **Giao diện** trên thanh menu.\n' +
      '2. Chọn bảng màu chủ đạo bạn thích.\n' +
      '3. Nhập **Tên cửa hàng / Doanh nghiệp**, **Slogan** và bấm tải **Logo** lên.\n' +
      '4. Bấm **Lưu Logo & Slogan** — toàn bộ thanh bên và phiếu in hóa đơn sẽ cập nhật ngay!',
  },
  {
    id: 'pos-multi-order',
    tabs: ['pos'],
    phrases: ['don cho', 'nhieu don', 'dong khach', 'nhan vien chot don', 'giu don'],
    tokens: ['don', 'cho', 'nhieu', 'dong', 'chot'],
    targetTab: 'pos',
    answer:
      'Khi cửa hàng đông khách cùng lúc, bạn dùng tính năng **Đơn chờ** tại **Bán hàng (POS)**:\n' +
      '• Bấm **+ Đơn chờ** để mở song song `Đơn 1`, `Đơn 2`, `Đơn 3`... mà không bị mất giỏ hàng của khách trước.\n' +
      '• Chọn nhanh **Nhân viên chốt đơn (1 chạm)** ngay trên đơn để tính đúng doanh số cho từng nhân viên!',
  },
  {
    id: 'pos-sales',
    tabs: ['pos'],
    phrases: ['pos', 'ban hang', 'tao don', 'quet ma', 'ma vach', 'in hoa don', 'k80', 'gio hang', 'san pham moi', 'them san pham', 'dinh luong', 'combo'],
    tokens: ['pos', 'ban', 'don', 'gio', 'hang', 'in', 'hoa', 'san', 'pham', 'combo', 'quet'],
    targetTab: 'pos',
    answer:
      'Hướng dẫn bán hàng tại **Bán hàng (POS)**:\n' +
      '1. Bấm **+ Thêm sản phẩm / DV** để tạo danh mục sản phẩm (hoặc dùng tab **Tính giá theo định lượng / Combo** nếu bán theo gram/kg/combo).\n' +
      '2. Bấm chọn sản phẩm hoặc quét mã vạch để đưa vào giỏ.\n' +
      '3. Chọn Tiền mặt hoặc Chuyển khoản (tự hiện mã VietQR đúng số tiền) và bấm **In hóa đơn K80**.',
  },
  {
    id: 'supplies-expiry',
    tabs: ['supplies'],
    phrases: ['han su dung', 'so lo', 'can date', 'sap het han', 'kiem kho', 'hao hut'],
    tokens: ['han', 'su', 'dung', 'lo', 'date', 'kiem', 'hao', 'hut'],
    targetTab: 'supplies',
    answer:
      'Quản lý **Số lô, Hạn sử dụng & Kiểm kho** tại mục **Kho & Giá nhập**:\n' +
      '• Khi thêm/sửa mặt hàng, bạn nhập **Số lô** và **Hạn sử dụng (HSD)** để app tự cảnh báo hàng sắp hết hạn hoặc sắp hết tồn.\n' +
      '• Vào tab con **Kiểm kho & Hao hụt**, nhập số lượng đếm thực tế trên kệ để hệ thống tự tính chênh lệch và cân bằng lại kho.',
  },
  {
    id: 'supplies',
    tabs: ['supplies'],
    phrases: ['kho', 'gia nhap', 'them mat hang', 'ton kho', 'chi phi nhap', 'ghi chi', 'sap het', 'nhap hang'],
    tokens: ['kho', 'mat', 'hang', 'nhap', 'ton', 'chi', 'phi'],
    targetTab: 'supplies',
    answer:
      'Hướng dẫn mục **Kho & Giá nhập**:\n' +
      '• Bấm **Thêm mặt hàng** để nhập tên hàng, đơn vị tính, tồn kho, giá nhập, số lô & HSD.\n' +
      '• Mỗi khi bán ở POS, kho tự động trừ.\n' +
      '• Bấm **Ghi chi nhập hàng** để lưu chi phí nhập hàng/vận hành vào báo cáo Lãi/Lỗ.',
  },
  {
    id: 'omnichannel',
    tabs: ['omnichannel'],
    phrases: ['chat da kenh', 'omnichannel', 'gom tin nhan', 'fanpage', 'zalo oa', 'shopee', 'instagram', 'tao don trong chat', 'chatbot ai tu van'],
    tokens: ['chat', 'kenh', 'fanpage', 'zalo', 'shopee', 'instagram', 'gom'],
    targetTab: 'omnichannel',
    answer:
      'Mục **Chat đa kênh & AI Chốt đơn** giúp bạn:\n' +
      '• **Gom tin nhắn tập trung**: Kết nối Facebook Fanpage, Zalo OA, Shopee, Instagram về 1 màn hình duy nhất.\n' +
      '• **Chatbot AI tư vấn như người thật**: Tự động trả lời giá sản phẩm, ship COD theo đúng danh mục shop của bạn (hoặc bấm **AI Gợi ý trả lời**).\n' +
      '• **Tạo đơn ngay trong khung chat**: Chọn sản phẩm, điền SĐT/địa chỉ ngay cột bên phải -> bấm **Chốt đơn & Gửi xác nhận** là đơn tự lưu vào sổ & Giao hàng!',
  },
  {
    id: 'crm',
    tabs: ['customers'],
    phrases: ['crm', 'khach hang', 'ho so khach', 'luu ho so', 'tich diem', 'phan hang', 'thanh vien', 'chuc mung', 'sinh nhat', 'cham soc khach'],
    tokens: ['crm', 'khach', 'ho', 'so', 'luu', 'diem', 'hang', 'chuc', 'mung', 'sinh', 'nhat'],
    targetTab: 'customers',
    answer:
      'Mục **Khách hàng (CRM)** tự động lưu & chăm sóc khách:\n' +
      '• Khi lên đơn ở POS có nhập Tên & SĐT khách, app **tự lưu hồ sơ khách** (lịch sử mua, tổng chi tiêu).\n' +
      '• Tự động **tích điểm & phân hạng** (Thành viên, Bạc, Vàng, Kim Cương).\n' +
      '• Có nút gửi tin nhắn ưu đãi / chúc mừng sinh nhật qua Zalo/SMS ngay trên từng khách hàng.',
  },
  {
    id: 'erp-staff',
    tabs: ['erp'],
    phrases: ['nhan vien', 'nhan su', 'tao tai khoan nhan vien', 'ca lam', 'cham cong', 'xet luong', 'an gia von', 'phan quyen', 'quyen chu', 've quyen chu', 'ma pin'],
    tokens: ['nhan', 'vien', 'su', 'ca', 'cham', 'cong', 'luong', 'an', 'von', 'phan', 'quyen', 'chu', 'pin'],
    targetTab: 'erp',
    answer:
      'Quản lý **Nhân sự, Ca làm việc & Ẩn giá vốn** trong mục **Mở rộng / Nhân sự**:\n' +
      '1. Bấm **Thêm nhân viên** và có thể bật **Ẩn giá vốn & Cài đặt** để nhân viên chỉ thấy giá bán.\n' +
      '2. Nhân viên bấm **Vào ca / Ra ca** để app tự chấm công và thống kê doanh thu từng người cho bảng lương cuối tháng.\n' +
      '3. Để quay lại **Quyền Chủ cửa hàng**, bấm **Về quyền Chủ** và nhập PIN/Mật khẩu đã cài.',
  },
  {
    id: 'erp-invoice-debt',
    tabs: ['erp'],
    phrases: ['hoa don dien tu', 'tt78', 'xml', 'cong no', 'no phai thu', 'no phai tra', 'chi nhanh', 'cham soc lai'],
    tokens: ['hoa', 'don', 'dien', 'tu', 'tt78', 'xml', 'cong', 'no', 'chi', 'nhanh'],
    targetTab: 'erp',
    answer:
      'Các tính năng nâng cao trong **Mở rộng / Nhân sự**:\n' +
      '• **Xuất HĐĐT (TT78)**: Nhập thông tin & mã số thuế cửa hàng, chọn đơn gần đây -> bấm **Xuất file HĐĐT** để tải bản in A4 chuẩn hoặc file XML.\n' +
      '• **Công nợ 2 chiều**: Theo dõi khách nợ mình & mình nợ nhà cung cấp.\n' +
      '• **Đa chi nhánh & Chăm sóc lại**: Quản lý nhiều cơ sở và nhắc lịch khách quay lại.',
  },
  {
    id: 'overview-profit',
    tabs: ['overview'],
    phrases: ['lai lo', 'doanh thu', 'bao cao', 'loi nhuan', 'xuat bao cao', 'thong ke', 'tong quan', 'excel', 'csv'],
    tokens: ['lai', 'lo', 'bao', 'cao', 'doanh', 'thu', 'loi', 'nhuan', 'xuat', 'thong', 'ke'],
    targetTab: 'overview',
    answer:
      'Xem **Lãi/Lỗ & Báo cáo** tại mục **Tổng quan**:\n' +
      '• App tự động lấy **Doanh thu** trừ **Giá vốn** và **Chi phí nhập hàng/vận hành** để ra **Lợi nhuận ròng**.\n' +
      '• Có bộ lọc ngày cụ thể và nút **Xuất báo cáo / Sao lưu JSON** để tải dữ liệu về máy.',
  },
  {
    id: 'offline-backup',
    tabs: ['overview', 'pos'],
    phrases: ['offline', 'mat mang', 'khong co mang', 'internet', 'dong bo', 'mat du lieu', 'sao luu'],
    tokens: ['offline', 'mang', 'internet', 'dong', 'bo', 'backup', 'sao', 'luu'],
    targetTab: 'overview',
    answer:
      'App hỗ trợ **Bán hàng Offline & Sao lưu đám mây**:\n' +
      '• **Khi mất mạng**: Vẫn bán hàng và tạo đơn ở POS bình thường; đơn được lưu tạm trên máy và **tự động đồng bộ** khi có Internet trở lại.\n' +
      '• **Sao lưu**: Toàn bộ tài khoản, sản phẩm, đơn hàng được lưu trên cơ sở dữ liệu đám mây PostgreSQL, không bị mất khi cập nhật.',
  },
  {
    id: 'mobile-install',
    tabs: ['overview'],
    phrases: ['dien thoai', 'cai ra man hinh', 'iphone', 'ios', 'android', 'pwa', 'tai app'],
    tokens: ['dien', 'thoai', 'man', 'hinh', 'cai'],
    targetTab: null,
    answer:
      'App dùng mượt trên **cả Máy tính lẫn Điện thoại**:\n' +
      '• Trên **iPhone (Safari)**: Bấm nút **Chia sẻ (Share)** -> **Thêm vào MH chính**.\n' +
      '• Trên **Android (Chrome)**: Bấm menu **⋮** -> **Cài đặt ứng dụng / Thêm vào màn hình chính**.\n' +
      'Sau đó app sẽ mở toàn màn hình như ứng dụng riêng!',
  },
  {
    id: 'troubleshoot-save',
    tabs: [],
    phrases: ['khong luu duoc', 'loi luu', 'bam luu khong an', 'khong bam duoc', 'bi loi', 'khong chay', 'bi cat', 'bi che'],
    tokens: ['luu', 'loi', 'bam', 'cat', 'che', 'sua'],
    targetTab: null,
    answer:
      'Nếu bạn gặp tình trạng **không lưu được** hoặc **nút bị che/lỗi hiển thị**:\n' +
      '1. Kiểm tra lại các ô có dấu `*` (bắt buộc) xem đã điền đủ chưa.\n' +
      '2. Nếu tải **Logo/Ảnh** quá nặng, hãy chọn ảnh nhẹ hơn (dưới 3MB) rồi bấm **Lưu** và chờ thông báo xanh hiện lên.\n' +
      '3. Bấm tải lại trang (**F5** / kéo xuống tải lại trên điện thoại) để cập nhật phiên bản mới nhất.',
  },
  {
    id: 'pricing-upgrade',
    tabs: [],
    phrases: ['bang gia', 'goi cuoc', 'nang cap', 'gia han', 'het han', 'dung thu', 'bao nhieu tien', 'gia bao nhieu', 'thanh toan goi', 'phi phan mem'],
    tokens: ['gia', 'goi', 'nang', 'cap', 'han', 'dung', 'thu', 'phi', 'thang'],
    targetTab: null,
    answer:
      'Bảng giá phần mềm **Quản lý bán hàng thông minh**:\n' +
      '• **Dùng thử Pro**: Miễn phí 14 ngày đầu.\n' +
      '• **Gói Cơ Bản**: **99.000đ/tháng** (POS, Kho Lô/HSD, VietQR, Đọc tin CK, CRM).\n' +
      '• **Gói Pro (Toàn năng)**: **199.000đ/tháng** (Thêm Nhân sự, 4 hãng ship, Đa chi nhánh, HĐĐT TT78).\n' +
      '• **Gói Pro 1 Năm**: **1.990.000đ/năm** (tặng 2 tháng miễn phí).\n' +
      'Chuyển khoản VietQR đúng cú pháp `HVDG <MÃ SHOP>` là hệ thống tự gia hạn ngay!',
  },
];

function resolveBotAnswer(question, activeTab, lastBotTopicId = null, isStaffShift = false) {
  const rawNorm = normalizeText(question);
  const expanded = expandSlang(rawNorm);
  if (!expanded) return null;

  // 0. Staff shift guardrail: do not mention cost price, profit, PIN, bank settings, or owner controls
  if (isStaffShift && STAFF_RESTRICTED_PATTERNS.some((p) => expanded.includes(p))) {
    return {
      topicId: 'staff-restricted',
      text:
        'Hiện đang trong **ca làm việc của nhân viên**, các thông tin nội bộ như giá vốn, lãi/lỗ, cài đặt ngân hàng, mã PIN hay phân quyền chủ cửa hàng được ẩn để bảo mật.\n' +
        'Mình có thể hỗ trợ bạn cách **bán hàng (POS)**, **dùng nhiều đơn chờ**, **tạo mã QR thanh toán**, **lưu khách hàng** hoặc **đẩy đơn giao hàng** nhé!',
      targetTab: null,
    };
  }

  // 1. Security guardrail
  if (SECURITY_RESTRICTED_PATTERNS.some((p) => expanded.includes(p))) {
    return {
      topicId: 'security',
      text:
        'Vì lý do **an toàn và bảo mật cho cửa hàng**, trợ lý AI không hỗ trợ giải đáp, cung cấp hay can thiệp vào mật khẩu, mã PIN bảo mật, khóa bí mật hoặc quyền quản trị hệ thống.\n' +
        'Nếu bạn cần thao tác bảo mật hợp lệ, vui lòng thực hiện trực tiếp trong mục **Cài đặt** bằng tài khoản chủ cửa hàng.',
      targetTab: null,
    };
  }

  // 2. Greeting
  if (/^(chao|hi|hello|alo|xin chao|hey)(\s|$)/.test(expanded)) {
    return {
      topicId: null,
      text:
        `Xin chào! Mình là **Trợ lý Robot AI** của app **Quản lý bán hàng thông minh** 🤖✨\n` +
        `Bạn đang ở mục **${TAB_LABELS[activeTab] || 'Trang chính'}**. Bạn muốn hỏi cách điền thông tin, cài đặt hay thuật ngữ nào (VD: *COD là sao*, *đọc tn tự động*, *sửa logo*...) cứ nhắn mình nhé!`,
      targetTab: null,
    };
  }

  // 3. Follow-up ("cụ thể hơn / chi tiết hơn / làm thế nào") referencing previous bot topic
  if (
    lastBotTopicId &&
    /^(cu the hon|chi tiet hon|lam sao|lam the nao|o dau|muc nao|huong dan them)/.test(expanded)
  ) {
    const prev = KNOWLEDGE_BASE.find((e) => e.id === lastBotTopicId);
    if (prev) {
      return {
        topicId: prev.id,
        text: `Hướng dẫn chi tiết hơn cho phần bạn vừa hỏi:\n\n${prev.answer}`,
        targetTab: prev.targetTab,
      };
    }
  }

  // 4. Generic "mục này dùng sao / điền gì" based on activeTab
  const isContextOnlyQuestion =
    /(muc nay|cai nay|o day|trang nay|phan nay).*(lam gi|dung sao|dung nhu the nao|dien gi|cai nhu nao|cai dat)/.test(expanded) ||
    /^(dung sao|dien gi|cai sao|lam sao dung)$/.test(expanded);

  if (isContextOnlyQuestion) {
    const tabEntry = KNOWLEDGE_BASE.find((e) => e.tabs.includes(activeTab));
    if (tabEntry) {
      return { topicId: tabEntry.id, text: tabEntry.answer, targetTab: tabEntry.targetTab };
    }
  }

  const inputWords = new Set(expanded.split(' ').filter((w) => w.length >= 2));

  let best = null;
  let bestScore = 0;

  for (const entry of KNOWLEDGE_BASE) {
    if (isStaffShift && STAFF_RESTRICTED_TOPICS.has(entry.id)) {
      continue;
    }
    let score = 0;
    let phraseHits = 0;

    for (const phrase of entry.phrases) {
      const isSingleWord = !phrase.includes(' ');
      const matched = isSingleWord ? inputWords.has(phrase) : expanded.includes(phrase);
      if (matched) {
        phraseHits += 1;
        score += isSingleWord ? 6 : 9;
      }
    }

    let tokenHits = 0;
    for (const tok of entry.tokens) {
      if (inputWords.has(tok)) {
        tokenHits += 1;
        score += 1.5;
      }
    }

    if (score > 0 && entry.tabs.includes(activeTab)) {
      score += 2;
    }

    // Match if at least 1 strong phrase/domain keyword OR 2+ meaningful tokens
    if ((phraseHits >= 1 || tokenHits >= 2) && score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  if (best) {
    return { topicId: best.id, text: best.answer, targetTab: best.targetTab };
  }

  // 5. Fallback contextual hint based on active tab
  const currentTabHint = KNOWLEDGE_BASE.find(
    (e) => e.tabs.includes(activeTab) && (!isStaffShift || !STAFF_RESTRICTED_TOPICS.has(e.id))
  );
  if (currentTabHint) {
    return {
      topicId: currentTabHint.id,
      text:
        `Mình chưa nhận ra từ khóa cụ thể trong câu *"${question}"*, nhưng bạn đang ở mục **${TAB_LABELS[activeTab] || 'Trang chính'}** nên mình gửi nhanh hướng dẫn mục này:\n\n` +
        currentTabHint.answer,
      targetTab: currentTabHint.targetTab,
    };
  }

  return {
    topicId: null,
    text:
      `Mình đã nhận câu hỏi: *"${question}"* 🤖\n` +
      `Bạn có thể hỏi tự nhiên như: *"COD là sao"*, *"sửa tên & logo ở đâu"*, *"ngân hàng điền gì"*, *"đọc tin tự động là sao"*, *"thêm hàng vào kho"*, *"xuất hóa đơn"* hoặc bấm gợi ý bên dưới nhé!`,
    targetTab: null,
  };
}

const VISUAL_SCREEN_GUIDES = {
  overview:
    '**Trên màn hình Tổng quan**, bạn có thể:\n' +
    '• Xem **Doanh thu, Chi phí & Lợi nhuận ròng** theo khoảng ngày.\n' +
    '• Xem cảnh báo hàng sắp hết tồn / sắp hết hạn.\n' +
    '• Bấm **Xuất báo cáo / Sao lưu** để tải dữ liệu về máy.',
  pos:
    '**Trên màn hình Bán hàng (POS)**, các nút chính gồm:\n' +
    '• **+ Thêm sản phẩm / DV**: Tạo sản phẩm mới hoặc combo.\n' +
    '• **+ Đơn chờ** (`Đơn 1`, `Đơn 2`...): Giữ nhiều giỏ hàng cùng lúc khi đông khách.\n' +
    '• **Nhân viên chốt đơn**: Chọn người bán 1 chạm.\n' +
    '• **Thanh toán / VietQR / In K80**: Hiện QR động đúng số tiền và in hóa đơn.',
  supplies:
    '**Trên màn hình Kho & Giá nhập**, bạn thao tác:\n' +
    '• **Thêm mặt hàng**: Nhập tên, đơn vị, tồn kho, giá nhập, số lô & HSD.\n' +
    '• **Ghi chi nhập hàng**: Lưu các khoản chi nhập hàng/vận hành.\n' +
    '• **Kiểm kho & Hao hụt**: Nhập số lượng thực tế trên kệ để cân bằng kho.',
  settings:
    '**Trên màn hình Cài đặt**, các ô cần điền:\n' +
    '• **Ngân hàng**: Chọn ngân hàng nhận tiền.\n' +
    '• **Số tài khoản**: Nhập chính xác STK của bạn.\n' +
    '• **Tên chủ tài khoản**: Nhập **CHỮ IN HOA KHÔNG DẤU** (VD: `NGUYEN VAN A`).\n' +
    '• Xong bấm **Lưu cài đặt** ở phía dưới.',
  theme:
    '**Trên màn hình Giao diện**, bạn thao tác:\n' +
    '• Chọn **Bảng màu chủ đạo** yêu thích.\n' +
    '• Nhập **Tên cửa hàng**, **Slogan** và bấm tải **Logo** lên.\n' +
    '• Bấm **Lưu Logo & Slogan** để lưu vĩnh viễn.',
  'bank-sync':
    '**Trên màn hình Đọc tin CK**, bạn thao tác:\n' +
    '• Sao chép **Link nhận Webhook** và **Mã bảo mật** để gắn vào SePay/Casso, Phím tắt iPhone hoặc App Android.\n' +
    '• Bấm **Thử gửi 1 giao dịch mẫu** để kiểm tra tiền cộng vào **Tiền vào TK**.',
  shipping:
    '**Trên màn hình Giao hàng**, bạn thao tác:\n' +
    '• Chọn đơn -> so sánh cước **GHTK, GHN, Viettel Post, J&T**.\n' +
    '• Kiểm tra cờ **Cảnh báo bom hàng** theo SĐT khách.\n' +
    '• Bấm **Đẩy đơn**, **In hàng loạt** hoặc theo dõi **Đối soát COD**.',
  customers:
    '**Trên màn hình Khách hàng (CRM)**, bạn thao tác:\n' +
    '• Xem danh sách khách hàng tự động lưu từ POS, điểm tích lũy & hạng thành viên.\n' +
    '• Bấm nút gửi tin nhắn chăm sóc / chúc mừng qua Zalo/SMS.',
  erp:
    '**Trên màn hình Mở rộng / Nhân sự**, bạn thao tác:\n' +
    '• Quản lý **Nhân viên**, **Chấm công vào/ra ca** và xét lương.\n' +
    '• Quản lý **Công nợ 2 chiều**, **Đa chi nhánh** và **Xuất HĐĐT (TT78)**.',
};

const STAFF_VISUAL_POS_GUIDE =
  '**Trong ca nhân viên**, bạn có thể:\n' +
  '• Chọn sản phẩm hoặc quét mã vạch đưa vào giỏ ở **Bán hàng (POS)**.\n' +
  '• Dùng **+ Đơn chờ** (`Đơn 1`, `Đơn 2`...) khi có nhiều khách.\n' +
  '• Tạo mã **VietQR** cho khách quét thanh toán, in hóa đơn K80 và lưu SĐT khách tích điểm.';

async function extractTextFromImage(dataUrl) {
  try {
    const mod = await import('tesseract.js');
    const createWorker = mod.createWorker || mod.default?.createWorker;
    const recognize = mod.recognize || mod.default?.recognize;
    const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(''), 12000));
    const ocrPromise = (async () => {
      if (typeof recognize === 'function') {
        const res = await recognize(dataUrl, 'vie+eng');
        return String(res?.data?.text || '').trim();
      }
      if (typeof createWorker === 'function') {
        const worker = await createWorker('vie+eng');
        try {
          const res = await worker.recognize(dataUrl);
          return String(res?.data?.text || '').trim();
        } finally {
          await worker.terminate();
        }
      }
      return '';
    })();
    return await Promise.race([ocrPromise, timeoutPromise]);
  } catch {
    return '';
  }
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

export default function AiSupportBot({ activeTab = 'overview', onNavigateTab, isStaffShift = false }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [pendingImage, setPendingImage] = useState(null); // { dataUrl, name }
  const [isDragging, setIsDragging] = useState(false);
  const [sending, setSending] = useState(false);
  const [mobileBottomOffset, setMobileBottomOffset] = useState(null);
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      role: 'bot',
      topicId: null,
      text:
        'Chào bạn! Mình là **Trợ lý AI** 🤖\n' +
        'Thắc mắc mục này điền gì, cài đặt ra sao hay thuật ngữ nào (COD, VietQR, TT78...), cứ nhắn hoặc **gửi/dán ảnh chụp màn hình** để mình giải đáp ngay nhé!',
      targetTab: null,
    },
  ]);
  const listRef = useRef(null);
  const fileInputRef = useRef(null);

  const quickQuestions = useMemo(() => {
    if (isStaffShift) return STAFF_SAFE_QUICK;
    return QUICK_BY_TAB[activeTab] || DEFAULT_QUICK;
  }, [activeTab, isStaffShift]);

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

  const readImageAsDataUrl = (file) => {
    if (!file || !file.type?.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 720;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPendingImage({
          dataUrl: canvas.toDataURL('image/jpeg', 0.8),
          name: file.name || 'anh-chup-man-hinh.jpg',
        });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (file) readImageAsDataUrl(file);
    e.target.value = '';
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type?.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          readImageAsDataUrl(file);
          break;
        }
      }
    }
  };

  const askBot = async (text, imageObj = null) => {
    const q = String(text || '').trim();
    if (!q && !imageObj) return;
    if (sending) return;

    const lastBot = [...messages].reverse().find((m) => m.role === 'bot');
    const userMsgId = `u_${Date.now()}`;
    setMessages((prev) => [...prev, { id: userMsgId, role: 'user', text: q, image: imageObj?.dataUrl || '' }]);
    setInput('');
    setPendingImage(null);

    let reply = null;

    // 1. If an image is attached, try /api/ai-support (Gemini Vision if configured on server)
    if (imageObj) {
      setSending(true);
      try {
        const resp = await fetch('/api/ai-support', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: q,
            activeTab,
            isStaffShift,
            image: imageObj.dataUrl,
          }),
        });
        const data = await resp.json().catch(() => null);
        if (data?.ok && data.mode === 'gemini' && data.reply) {
          reply = { topicId: null, text: data.reply, targetTab: null };
        }
      } catch {
        // Fallback smoothly to OCR + local knowledge below
      }

      // 2. If server returned local mode (no Gemini key), run real client-side OCR on the screenshot
      if (!reply) {
        const ocrText = await extractTextFromImage(imageObj.dataUrl);
        const combinedQuery = [q, ocrText].filter(Boolean).join(' ').trim();
        if (combinedQuery) {
          const ocrMatch = resolveBotAnswer(combinedQuery, activeTab, lastBot?.topicId || null, isStaffShift);
          if (ocrMatch && !ocrMatch.text.includes('Mình chưa nhận ra')) {
            reply = {
              ...ocrMatch,
              text: ocrText
                ? `Mình đã đọc nội dung trong ảnh bạn gửi 📸:\n\n${ocrMatch.text}`
                : `Mình đã nhận ảnh và câu hỏi của bạn 📸:\n\n${ocrMatch.text}`,
            };
          }
        }
      }
      setSending(false);
    }

    if (!reply) {
      if (imageObj && !q) {
        if (isStaffShift) {
          reply = {
            topicId: 'pos-sales',
            text: `Mình đã nhận **ảnh chụp màn hình** bạn gửi 📸\n\n${STAFF_VISUAL_POS_GUIDE}\n\nNếu bạn muốn hỏi cụ thể ô/nút nào trong ảnh, hãy gõ thêm 1 câu ngắn (VD: *"lỗi không lưu được"*, *"tạo mã QR"*) nhé!`,
            targetTab: activeTab === 'pos' ? null : 'pos',
          };
        } else {
          const visualGuide = VISUAL_SCREEN_GUIDES[activeTab] || VISUAL_SCREEN_GUIDES.overview;
          const tabEntry = KNOWLEDGE_BASE.find((e) => e.tabs.includes(activeTab));
          reply = {
            topicId: tabEntry?.id || null,
            text:
              `Mình đã nhận **ảnh chụp màn hình** bạn gửi 📸 (mục **${TAB_LABELS[activeTab] || 'Trang chính'}**):\n\n` +
              `${visualGuide}\n\n` +
              `Nếu trong ảnh là một lỗi hoặc ô cụ thể, bạn gõ thêm 1 câu ngắn (VD: *"không lưu được"*, *"ô này điền gì"*, *"nút bị che"*) để mình chỉ chính xác ngay!`,
            targetTab: tabEntry?.targetTab || null,
          };
        }
      } else {
        const rawReply = resolveBotAnswer(q, activeTab, lastBot?.topicId || null, isStaffShift);
        reply = imageObj
          ? { ...rawReply, text: `Mình đã nhận ảnh và câu hỏi của bạn 📸:\n\n${rawReply.text}` }
          : rawReply;
      }
    }

    setMessages((prev) => [
      ...prev,
      { id: `b_${Date.now() + 1}`, role: 'bot', topicId: reply.topicId, text: reply.text, targetTab: reply.targetTab },
    ]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    askBot(input, pendingImage);
  };

  const handleReset = () => {
    setMessages([
      {
        id: `welcome_${Date.now()}`,
        role: 'bot',
        topicId: null,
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
          className={`ai-bot-window ${isDragging ? 'dragging' : ''}`}
          style={mobileBottomOffset ? { bottom: mobileBottomOffset, maxHeight: `calc(100dvh - ${mobileBottomOffset} - 20px)` } : undefined}
          role="dialog"
          aria-label="Trợ lý AI hỗ trợ khách hàng"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer?.files?.[0];
            if (file) readImageAsDataUrl(file);
          }}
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
                  {m.image && (
                    <img
                      src={m.image}
                      alt="Ảnh khách hàng gửi"
                      className="ai-bot-msg-img"
                    />
                  )}
                  {m.text && renderFormattedText(m.text)}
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
            {sending && (
              <div className="ai-bot-msg-row bot">
                <div className="ai-bot-mini-avatar">
                  <CuteRobotAvatar size={26} />
                </div>
                <div className="ai-bot-bubble bot" style={{ fontStyle: 'italic', color: 'var(--text-secondary)' }}>
                  Đang phân tích ảnh &amp; câu hỏi...
                </div>
              </div>
            )}
          </div>

          <div className="ai-bot-quick">
            {quickQuestions.map((q) => (
              <button key={q} type="button" className="ai-bot-chip" onClick={() => askBot(q)}>
                {q}
              </button>
            ))}
          </div>

          {pendingImage && (
            <div className="ai-bot-pending-img-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <img src={pendingImage.dataUrl} alt="Ảnh đính kèm" className="ai-bot-pending-thumb" />
                <span style={{ fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  Đã đính kèm ảnh • Có thể nhập thêm câu hỏi
                </span>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: 4 }}
                onClick={() => setPendingImage(null)}
                aria-label="Xóa ảnh đính kèm"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="ai-bot-input-row">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleImagePick}
            />
            <button
              type="button"
              className="ai-bot-attach-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Gửi ảnh chụp màn hình"
              aria-label="Đính kèm ảnh chụp màn hình"
            >
              <ImagePlus size={18} />
            </button>
            <input
              type="text"
              className="ai-bot-input"
              placeholder="Hỏi hoặc dán ảnh (Ctrl+V)..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPaste={handlePaste}
            />
            <button
              type="submit"
              className="ai-bot-send-btn"
              disabled={!input.trim() && !pendingImage}
              aria-label="Gửi câu hỏi"
            >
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
