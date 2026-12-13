import type { Metadata } from "next";
import { TrackingToggle } from "@/components/dashboard/TrackingToggle";
import "../dashboard.css";

/**
 * /dashboard/guide — what every part of the dashboard shows and what its
 * terms mean, in Vietnamese, for reading the numbers back later. Behind the
 * same password as the dashboard. The definitions here mirror the ones in
 * lib/analytics/aggregate.ts and components/Tracker.tsx; change them together.
 */

export const metadata: Metadata = {
  title: "Hướng dẫn — Dashboard",
  robots: { index: false, follow: false },
};

type Term = { term: string; en?: string; body: React.ReactNode };

const TABS: { name: string; what: string; parts: [string, string][] }[] = [
  {
    name: "Tổng quan",
    what: "Bức tranh chung: có bao nhiêu người ghé, họ ở lại thế nào, bao nhiêu người liên hệ, và những vấn đề cần xử lý trước.",
    parts: [
      ["12 ô chỉ số", "Mỗi ô là một chỉ số chính, kèm mũi tên so với kỳ trước có cùng độ dài (ví dụ 30 ngày này so với 30 ngày trước đó). Xanh là tốt lên, đỏ là xấu đi — với Tỉ lệ thoát, Thời gian đến thao tác đầu và Lượt gặp khó chịu thì giảm mới là tốt."],
      ["Phát hiện", "Những vấn đề được tính tự động từ số liệu, xếp theo mức độ: Nghiêm trọng (✕) → Cảnh báo (!) → Ghi chú (i) → Tốt (✓). Chỉ xuất hiện khi có từ 5 lượt truy cập trở lên."],
      ["Phễu đến liên hệ", "6 bước: Vào trang → Có tương tác → Xem Work → Mở case study → Đọc case study → Liên hệ. Mỗi bước chỉ đếm những lượt đã qua tất cả các bước phía trên, nên con số chỉ giảm dần. “−x% so với bước trên” là số người rơi rụng."],
      ["Mục tiêu", "Tỉ lệ lượt đã làm từng việc quan trọng ít nhất một lần: mở case study, đọc case study, bấm Book a call, email, mở mạng xã hội, mở resume."],
      ["Lượt truy cập mỗi ngày", "Xanh là người xem mới, cam là người xem quay lại. Rê chuột lên cột để xem số cụ thể."],
      ["Thời gian trên site", "Phân bố thời gian hoạt động của mỗi lượt, từ dưới 10 giây đến trên 10 phút."],
    ],
  },
  {
    name: "Sự chú ý",
    what: "Người xem nhìn vào đâu, rê chuột ở đâu, bấm vào đâu và đọc tới đâu — trên chính trang thật.",
    parts: [
      ["Bản đồ chú ý", "Trang thật của portfolio trong một khung, ở kích thước cửa sổ phổ biến nhất của người xem. Lăn chuột trên khung để cuộn trang. Chọn trang ở ô bên trên, và Máy tính hoặc Điện thoại."],
      ["Lớp Ánh mắt (ước lượng)", "Bản đồ nhiệt màu xanh: nơi ánh mắt nhiều khả năng đã dừng lại. Càng đậm càng được nhìn nhiều, so với chỗ được nhìn nhiều nhất của trang."],
      ["Lớp Con trỏ", "Bản đồ nhiệt màu cam: nơi con trỏ chuột đã đi qua. Chỉ có trên máy tính."],
      ["Click", "Chấm hồng là click thường, đỏ là rage click, vàng là dead click."],
      ["Dải chú ý (bên trái)", "Toàn bộ chiều dài trang, mỗi đoạn tô đậm theo thời gian nó nằm trên màn hình. Khung viền đen là phần đang hiển thị. Bấm vào dải để nhảy tới đoạn đó."],
      ["Độ phủ khi cuộn", "Tỉ lệ lượt xem cuộn tới từng độ sâu của trang. Chỗ đường dốc xuống mạnh là nơi nhiều người dừng đọc."],
      ["Vùng quan tâm (AOI)", "Bảng các phần tử mà ánh mắt đã dừng lại, với Được nhìn, Thời gian nhìn TB, Đến lần nhìn đầu và số click."],
      ["Được bấm nhiều nhất", "Những phần tử được bấm nhiều nhất trên trang đang chọn."],
    ],
  },
  {
    name: "Hành trình",
    what: "Người xem đi qua site như thế nào: vào từ đâu, đi tiếp đi đâu, và rời đi ở đâu.",
    parts: [
      ["Các trang", "Mỗi trang với lượt xem, thời gian TB, độ sâu cuộn, tỉ lệ đọc hết, thời gian đến thao tác đầu, số lần đọc lại và tỉ lệ rời."],
      ["Trang đích", "Trang mà lượt truy cập bắt đầu, kèm tỉ lệ thoát, thời gian TB và tỉ lệ liên hệ của những lượt bắt đầu ở đó."],
      ["Luồng giữa các trang", "Các bước chuyển trang phổ biến nhất. “rời khỏi site” nghĩa là rời đi từ trang đó."],
      ["Độ sâu khi rời", "Khi rời đi, người xem đang ở độ sâu nào của trang cuối cùng."],
      ["Tiêu đề cuối trên màn hình", "Tiêu đề cuối cùng đang hiển thị lúc họ rời đi — gợi ý nội dung nào khiến họ dừng lại."],
    ],
  },
  {
    name: "Điểm vướng",
    what: "Những chỗ người xem gặp khó: bấm mãi không được, bấm vào thứ không bấm được, vào rồi quay ra ngay, lỗi, trang chậm.",
    parts: [
      ["4 ô đầu", "Tổng số rage click, dead click, lần quay đầu và lượt có lỗi script trong khoảng thời gian đang xem."],
      ["Phần tử gây khó chịu", "Phần tử nào bị rage click hay dead click, ở trang nào. Xem vị trí của chúng trên Bản đồ chú ý."],
      ["Lỗi script", "Những thông báo lỗi JavaScript gặp nhiều nhất."],
      ["Tốc độ (Core Web Vitals)", "Tốc độ từng trang theo bộ chỉ số của Google, lấy ở mức p75. Mỗi số có nhãn Tốt / Cảnh báo / Nghiêm trọng theo ngưỡng chuẩn (xem bảng ngưỡng bên dưới)."],
    ],
  },
  {
    name: "Người xem",
    what: "Người xem là ai: đến lúc nào, từ đâu, dùng thiết bị gì.",
    parts: [
      ["Thời điểm truy cập", "Lưới thứ × giờ (theo giờ Hồ Chí Minh): ô càng đậm càng nhiều lượt. Dùng để biết nên đăng bài hay gửi portfolio vào lúc nào."],
      ["Nguồn giới thiệu", "Trang web đã dẫn người xem tới (LinkedIn, Behance, Google…). “Trực tiếp” là gõ thẳng địa chỉ hoặc mở từ app/tin nhắn không gửi kèm nguồn."],
      ["Quốc gia / Thành phố", "Vị trí lấy từ địa chỉ IP do Vercel cung cấp. Dấu ~ nghĩa là thành phố được đoán từ múi giờ của trình duyệt, khi không có thông tin IP."],
      ["Chiến dịch (UTM)", "Lượt đến từ link có gắn UTM. Xem mục UTM bên dưới."],
      ["Thiết bị, Trình duyệt, Hệ điều hành, Bề rộng cửa sổ, Ngôn ngữ", "Loại thiết bị, trình duyệt, hệ điều hành, bề rộng cửa sổ (px) và ngôn ngữ trình duyệt."],
    ],
  },
  {
    name: "Lượt truy cập",
    what: "Từng lượt truy cập riêng lẻ, mới nhất trước — để xem lại hành vi cụ thể của một người.",
    parts: [
      ["Tên", "Bấm vào ô để đặt tên, chọn “cho IP” hoặc “cho trình duyệt”, rồi Enter hoặc Lưu. Tên theo IP áp dụng cho mọi lượt từ cùng mạng đó (hợp với wifi nhà, công ty); tên theo trình duyệt đi theo một thiết bị kể cả khi đổi mạng (hợp với điện thoại, vì IP di động đổi liên tục). Để trống rồi Lưu để xoá tên. Dòng nhỏ “IP #…” cho biết những lượt nào dùng chung một IP."],
      ["Bảng lượt truy cập", "Thời điểm, vị trí, thiết bị, nguồn, thời gian, các trang đã xem, việc đã làm, dấu hiệu vướng và nơi rời đi. “mới” là lần đầu, “lần n” là lần thứ n."],
      ["Phát lại", "Phát lại một lượt xem: trang được cuộn đúng như người xem đã cuộn, chấm cam là con trỏ, vòng xanh là ánh mắt ước lượng (viền liền: đang theo con trỏ; viền đứt: dự đoán theo vị trí đọc). Gợn đỏ là rage click, vàng là dead click. Những quãng đứng yên dài được tự bỏ qua."],
    ],
  },
];

const TERMS: { group: string; items: Term[] }[] = [
  {
    group: "Lượt truy cập & người xem",
    items: [
      { term: "Lượt truy cập", en: "visit", body: "Một chuỗi hoạt động liên tục trên site. Nếu người xem rời đi hơn 30 phút rồi quay lại, đó là một visit mới." },
      { term: "Người xem", en: "visitor", body: "Một trình duyệt, nhận diện bằng một mã ngẫu nhiên lưu trong trình duyệt đó. Cùng một người dùng điện thoại và laptop sẽ được tính là 2 visitor; xoá dữ liệu trình duyệt cũng tạo visitor mới." },
      { term: "Lượt xem", en: "page view", body: "Mỗi lần một trang được mở trong một visit." },
      { term: "Mới / Quay lại", en: "new / returning", body: "New là visit đầu tiên của trình duyệt đó; Returning là visit thứ 2 trở đi." },
      { term: "Thời gian hoạt động", en: "active time", body: "Thời gian tab đang hiển thị và người xem có thao tác (chuột, cuộn, phím, chạm) trong vòng 2 phút gần nhất. Không tính lúc tab bị ẩn hay bỏ máy đó." },
    ],
  },
  {
    group: "Chỉ số chính (KPI)",
    items: [
      { term: "Lượt có tương tác", en: "engaged visits", body: "Tỉ lệ visit có ít nhất 10 giây hoạt động, hoặc xem từ 2 trang trở lên." },
      { term: "Tỉ lệ thoát", en: "bounce rate", body: "Tỉ lệ visit chỉ xem 1 trang và ở lại dưới 10 giây. Càng thấp càng tốt." },
      { term: "Tỉ lệ quay lại", en: "return rate", body: "Tỉ lệ visitor đã quay lại (có ít nhất một visit thứ 2) trong khoảng thời gian đang xem." },
      { term: "Đã liên hệ", en: "reached out", body: "Tỉ lệ visit có hành động liên hệ: bấm Book a call (Calendly), bấm hoặc copy email, hoặc mở một trang mạng xã hội." },
      { term: "Trang mỗi lượt", en: "pages per visit", body: "Số lượt xem trang chia cho số visit." },
      { term: "Độ sâu cuộn TB", en: "avg scroll depth", body: "Trung bình điểm sâu nhất mà đáy màn hình đã chạm tới trên mỗi trang, tính theo % chiều dài trang." },
      { term: "Đọc hết trang", en: "read to the end", body: "Tỉ lệ lượt xem trang cuộn tới ít nhất 90% chiều dài trang." },
      { term: "Thời gian đến thao tác đầu", en: "time to first action", body: "Trung vị thời gian từ lúc mở trang đến thao tác đầu tiên (click, phím, cuộn). Quá lâu có thể nghĩa là trang tải chậm hoặc người xem chưa biết làm gì tiếp." },
      { term: "Lượt gặp khó chịu", en: "frustrated visits", body: "Tỉ lệ visit có ít nhất một dấu hiệu khó chịu: rage click, dead click, U-turn hoặc lỗi script." },
    ],
  },
  {
    group: "Phễu & mục tiêu",
    items: [
      { term: "Phễu", en: "funnel", body: "Landed (mọi visit) → Engaged → Browsed work (mở /work hoặc một project) → Opened a case study (mở /work/<tên-project>) → Read a case study → Reached out." },
      { term: "Mục tiêu", en: "goal", body: "Một hành động có giá trị: Opened a case study, Read a case study, Clicked Book a call, Email (clicked or copied), Opened a social profile, Opened the resume." },
      { term: "Đọc case study", en: "case study read", body: "Một case study được tính là đã đọc khi người xem cuộn tới 75% trang hoặc ở lại từ 60 giây." },
      { term: "Chuyển đổi", en: "conversion", body: "Tỉ lệ visit hoàn thành một mục tiêu. Trong dashboard, “Reached out” là chuyển đổi quan trọng nhất." },
    ],
  },
  {
    group: "Sự chú ý & ánh mắt",
    items: [
      { term: "Ánh mắt (ước lượng)", en: "estimated gaze", body: "Vị trí mắt nhiều khả năng đang nhìn, được tính mỗi 0,5 giây khi màn hình đứng yên. Không dùng camera. Xem mục “Ánh mắt được ước lượng thế nào”." },
      { term: "Điểm dừng mắt", en: "fixation", body: "Một lần ánh mắt dừng lại ở một chỗ. Ở đây mỗi mẫu gaze 0,5 giây được xem là một fixation; lúc cuộn nhanh thì không có fixation." },
      { term: "Vùng quan tâm (AOI)", en: "area of interest", body: "Một phần tử trên trang được theo dõi riêng: tiêu đề, đoạn văn, ảnh, video, nút, link, hoặc cả một khu vực (section) khi ánh mắt không rơi vào phần tử nào cụ thể. Có thể tự đặt tên cho một vùng bằng thuộc tính data-aoi=\"Tên\" trong code." },
      { term: "Được nhìn", en: "seen by", body: "Tỉ lệ lượt xem trang mà ánh mắt đã dừng ở AOI đó ít nhất một lần." },
      { term: "Thời gian nhìn TB", en: "dwell time", body: "Tổng thời gian ánh mắt nằm trên AOI, trung bình trên những lượt đã nhìn thấy nó." },
      { term: "Đến lần nhìn đầu", en: "time to first fixation, TTFF", body: "Trung vị thời gian từ lúc mở trang đến lần đầu nhìn vào AOI. Càng thấp nghĩa là càng dễ được tìm thấy — quan trọng với nút Book a call." },
      { term: "Dải chú ý", en: "attention strip", body: "Mỗi đoạn của trang đã nằm trên màn hình bao lâu (trung bình mỗi lượt xem)." },
      { term: "Độ phủ khi cuộn", en: "scroll reach", body: "Tỉ lệ lượt xem đã cuộn tới mỗi độ sâu. Một “scroll cliff” là chỗ tỉ lệ này tụt mạnh (từ 20% trở lên giữa hai đoạn liền nhau)." },
      { term: "Bản đồ nhiệt", en: "heatmap", body: "Màu càng đậm là càng nhiều điểm dồn lại ở đó, tính tương đối so với chỗ đậm nhất của cả trang." },
      { term: "Đọc lại", en: "scroll back", body: "Số lần người xem cuộn ngược lên hơn 300px để đọc lại, tính trung bình mỗi lượt xem. Cao có thể nghĩa là nội dung hấp dẫn — hoặc khó hiểu, hoặc khó tìm." },
    ],
  },
  {
    group: "Hành trình",
    items: [
      { term: "Trang đích", en: "landing page", body: "Trang đầu tiên của một visit." },
      { term: "Trang cuối / Tỉ lệ rời", en: "exit page / exit rate", body: "Trang cuối cùng của một visit. Exit rate của một trang = số lần nó là trang cuối ÷ số lượt xem nó." },
      { term: "Độ sâu khi rời", en: "exit depth", body: "Độ sâu cuộn trên trang cuối, tại thời điểm rời đi." },
      { term: "Luồng", en: "path", body: "Một bước chuyển từ trang này sang trang khác trong cùng visit." },
      { term: "Nguồn giới thiệu", en: "referrer", body: "Trang web chứa link mà người xem đã bấm để tới portfolio." },
      { term: "UTM", body: "Tham số gắn vào link để biết lượt đến từ đâu, ví dụ …/?utm_source=linkedin&utm_medium=post&utm_campaign=klever. Nên gắn UTM khi gửi portfolio cho từng công ty hoặc đăng ở từng nơi." },
    ],
  },
  {
    group: "Dấu hiệu khó chịu",
    items: [
      { term: "Rage click", body: "Từ 3 click trở lên trong vòng 0,8 giây, cách nhau không quá 40px. Thường do phần tử phản hồi chậm hoặc không làm điều người xem mong đợi. Một chuỗi như vậy tính là 1 rage click." },
      { term: "Dead click", body: "Click vào chữ, ảnh hoặc tiêu đề không phải là nút hay link (và con trỏ không thành hình bàn tay). Nghĩa là người xem tưởng nó bấm được. Bôi đen chữ để copy không bị tính." },
      { term: "Quay đầu", en: "U-turn", body: "Mở một trang rồi chuyển sang trang khác trong vòng 5 giây hoạt động. Thường là trang không đúng như link hứa hẹn." },
      { term: "Lỗi script", en: "script error", body: "Lỗi JavaScript xảy ra trên trình duyệt người xem — có thể làm hỏng một phần trang." },
    ],
  },
  {
    group: "Tốc độ (Core Web Vitals)",
    items: [
      { term: "LCP — Largest Contentful Paint", body: "Thời gian đến khi nội dung lớn nhất (ảnh hero, tiêu đề lớn) hiện ra. Chỉ đo ở trang đầu tiên của visit, và dừng đo khi người xem bắt đầu thao tác." },
      { term: "INP — Interaction to Next Paint", body: "Thời gian phản hồi chậm nhất khi người xem click hoặc gõ phím trên trang." },
      { term: "CLS — Cumulative Layout Shift", body: "Mức độ bố cục bị nhảy (ví dụ ảnh tải xong đẩy chữ xuống). Không có đơn vị; càng gần 0 càng tốt." },
      { term: "TTFB — Time to First Byte", body: "Thời gian server trả về byte đầu tiên. Chỉ đo ở trang đầu tiên của visit." },
      { term: "p75", en: "phân vị 75", body: "Giá trị mà 75% lượt xem tốt bằng hoặc hơn. Google dùng mức này để đánh giá trang: nếu p75 tốt thì đa số người xem có trải nghiệm tốt." },
    ],
  },
  {
    group: "Đọc số liệu",
    items: [
      { term: "Phân khúc", en: "segment", body: "Bộ lọc thiết bị (Desktop / Phone / Tablet) và loại người xem (New / Returning) ở thanh trên. Bộ lọc nằm trong địa chỉ trang nên có thể gửi link cho người khác xem đúng góc nhìn đó." },
      { term: "So với kỳ trước", body: "Mỗi KPI được so với khoảng thời gian liền trước có cùng độ dài, cùng bộ lọc. “No earlier data” là kỳ trước chưa có số liệu." },
      { term: "Trung bình vs trung vị", body: "Trung bình bị kéo lệch bởi vài lượt rất dài; trung vị (median) là giá trị ở giữa, phản ánh lượt “điển hình” tốt hơn." },
      { term: "Cỡ mẫu (n)", body: "Với dưới 5 visit, Findings tạm ẩn vì tỉ lệ chưa có ý nghĩa. Muốn kết luận chắc chắn về một trang hay một thay đổi, nên chờ ít nhất khoảng 30 lượt cho mỗi nhóm so sánh." },
    ],
  },
];

const THRESHOLDS: [string, string, string, string][] = [
  ["LCP", "≤ 2,5 s", "2,5 – 4 s", "> 4 s"],
  ["INP", "≤ 200 ms", "200 – 500 ms", "> 500 ms"],
  ["CLS", "≤ 0,1", "0,1 – 0,25", "> 0,25"],
  ["TTFB", "≤ 800 ms", "0,8 – 1,8 s", "> 1,8 s"],
];

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const TOC: [string, string][] = [
  ["Cách dùng dashboard", "cach-dung"],
  ["Các tab", "cac-tab"],
  ["Thuật ngữ", "thuat-ngu"],
  ["Bot được loại thế nào", "bot"],
  ["Ánh mắt được ước lượng thế nào", "anh-mat"],
  ["Ngưỡng tham khảo", "nguong"],
  ["Quy trình gợi ý", "quy-trinh"],
  ["Lưu trữ & quyền riêng tư", "luu-tru"],
];

export default function GuidePage() {
  return (
    <main className="dash guide">
      <div className="guide-layout">
        <aside className="guide-toc" aria-label="Mục lục">
          <a href="/dashboard" className="guide-back">
            ← Về dashboard
          </a>
          <nav>
            {TOC.map(([label, id]) => (
              <a key={id} href={`#${id}`}>
                {label}
              </a>
            ))}
          </nav>
        </aside>

        <article className="guide-body">
          <header>
            <h1>Hướng dẫn đọc dashboard</h1>
            <p className="lead">
              Giải thích từng phần và từng thuật ngữ trong dashboard theo dõi lượt truy cập portfolio — để xem lại
              mỗi khi cần đọc số liệu.
            </p>
          </header>

          <section id="cach-dung">
            <h2>Cách dùng dashboard</h2>
            <ul>
              <li>
                <b>Khoảng thời gian:</b> 7, 30 hoặc 90 ngày ở góc trên bên phải. Mọi chỉ số được so với khoảng liền
                trước có cùng độ dài.
              </li>
              <li>
                <b>Tab:</b> Tổng quan, Sự chú ý, Hành trình, Điểm vướng, Người xem, Lượt truy cập — mỗi tab trả lời một
                câu hỏi.
              </li>
              <li>
                <b>Tooltip:</b> mọi thuật ngữ có gạch chân chấm đều giải thích được — rê chuột (hoặc Tab bàn phím) vào để
                đọc.
              </li>
              <li>
                <b>Bộ lọc:</b> chọn thiết bị và loại người xem để so sánh các nhóm (ví dụ chỉ xem người dùng điện thoại).
                Chọn “Bot (đã loại)” để xem riêng các lượt bị coi là bot.
              </li>
              <li>
                <b>Xuất CSV / JSON:</b> tải dữ liệu thô theo bộ lọc hiện tại. CSV có một dòng cho mỗi lượt xem trang,
                mở được bằng Google Sheets hay Excel; JSON chứa toàn bộ từng lượt truy cập.
              </li>
              <li>
                <b>Rê chuột</b> lên biểu đồ để xem số cụ thể; <b>lăn chuột</b> trên khung xem trước để cuộn trang.
              </li>
            </ul>
          </section>

          <section id="cac-tab">
            <h2>Các tab</h2>
            {TABS.map((tab) => (
              <div className="guide-card" key={tab.name}>
                <h3>{tab.name}</h3>
                <p className="muted">{tab.what}</p>
                <dl>
                  {tab.parts.map(([name, body]) => (
                    <div key={name}>
                      <dt>{name}</dt>
                      <dd>{body}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </section>

          <section id="thuat-ngu">
            <h2>Thuật ngữ</h2>
            {TERMS.map((group) => (
              <div className="guide-card" key={group.group} id={slug(group.group)}>
                <h3>{group.group}</h3>
                <dl>
                  {group.items.map((item) => (
                    <div key={item.term}>
                      <dt>
                        {item.term}
                        {item.en ? <span className="muted"> · {item.en}</span> : null}
                      </dt>
                      <dd>{item.body}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </section>

          <section id="bot">
            <h2>Bot được loại thế nào</h2>
            <p>
              Nhiều lượt “từ khắp thế giới” thực ra là máy: Facebook mở mọi link được chia sẻ để tạo ảnh xem trước và
              quét link độc hại, cùng với crawler, công cụ SEO, trình quét bảo mật. Những bot tự xưng tên bị chặn ngay khi
              gửi dữ liệu; những bot giả làm trình duyệt thật được nhận ra khi đọc số liệu, theo các dấu hiệu:
            </p>
            <ul>
              <li>
                <b>Từ data center:</b> “thành phố” là thị trấn nổi tiếng vì data center của Meta, Google, Amazon,
                Microsoft (Prineville, Altoona, Luleå, Council Bluffs, Ashburn, Boardman…), trừ khi có thao tác rõ ràng
                của người.
              </li>
              <li>
                <b>Kiểm tra link của Facebook:</b> mở từ facebook.com nhưng không phải trong app Facebook, và không ai
                dùng trang.
              </li>
              <li>
                <b>Hàng loạt từ máy chủ Linux:</b> nhiều lượt Chrome trên Linux từ cùng nơi trong cùng 2 phút.
              </li>
              <li>
                <b>Hàng loạt cùng thiết bị, lướt qua:</b> từ 3 lượt trở lên trong 3 phút cùng loại thiết bị, trình
                duyệt, hệ điều hành và nguồn, mỗi lượt chỉ 1 trang, dưới 5 giây, không có thao tác rõ ràng — dù “thành
                phố” mỗi lượt một khác. Máy quét hay đổi proxy qua nhiều thành phố (ví dụ 4 lượt iPhone Chrome ở 4 thành
                phố Mỹ, mỗi lượt 1 giây); người thật không đến đồng loạt như vậy.
              </li>
              <li>
                <b>Không có thao tác nào:</b> không rê chuột, không chạm, không lăn chuột, không phím — và thêm một dấu
                hiệu máy (Linux, đến hàng loạt, hoặc ở lại dưới 3 giây). Trang tự cuộn mà không có cú chạm hay lăn chuột
                nào thì không tính là thao tác, vì đó là script cuộn để chụp ảnh trang.
              </li>
              <li>
                <b>Trình duyệt tự động:</b> trình duyệt tự để lộ là được điều khiển bằng script.
              </li>
            </ul>
            <p>
              Bot không tính vào bất kỳ số liệu nào. Đầu dashboard ghi số bot đã loại; chọn “Bot (đã loại)” trong bộ lọc
              để kiểm tra lại. Vì phân loại diễn ra lúc đọc số liệu, quy tắc mới áp dụng cho cả dữ liệu cũ. Lưu ý: một
              người thật mở trang rồi đóng ngay trong vòng 3 giây mà không chạm gì cũng bị coi là bot — lượt như vậy
              không cho biết gì về trải nghiệm.
            </p>
          </section>

          <section id="anh-mat">
            <h2>Ánh mắt được ước lượng thế nào</h2>
            <p>
              Không có camera thì không thể đo chuyển động mắt thật. Thay vào đó, cứ mỗi 0,5 giây khi màn hình đứng
              yên, hệ thống đặt điểm nhìn ở nơi các nghiên cứu eye-tracking cho thấy mắt có khả năng cao nhất đang nhìn:
            </p>
            <ol>
              <li>
                <b>Theo con trỏ chuột</b> nếu chuột vừa di chuyển trong 2 giây gần nhất — mắt và chuột đi cùng nhau phần
                lớn thời gian.
              </li>
              <li>
                <b>Theo ngón tay</b> trên điện thoại, trong 1 giây sau khi chạm.
              </li>
              <li>
                <b>Theo vị trí đọc</b> trong các trường hợp còn lại: hơi trên giữa màn hình (40% chiều cao), đúng vào nội
                dung ở đó; với đoạn chữ thì lệch về phía đầu dòng, nơi mắt bắt đầu đọc.
              </li>
            </ol>
            <p>
              Khi cuộn nhanh (hơn 600px mỗi nửa giây), người xem đang lướt chứ không đọc, nên không ghi điểm nhìn.
              Dashboard cho biết bao nhiêu % điểm nhìn đến từ con trỏ, bao nhiêu % là dự đoán.
            </p>
            <p className="guide-callout">
              Nên hiểu gaze là <b>nơi sự chú ý nhiều khả năng đã đến</b>: rất hữu ích để so sánh các phần trong một trang
              (phần nào được nhìn nhiều, phần nào bị bỏ qua, nút nào được tìm thấy muộn), nhưng không chính xác tới
              từng pixel như eye-tracker thật.
            </p>
          </section>

          <section id="nguong">
            <h2>Ngưỡng tham khảo</h2>
            <h3>Core Web Vitals (theo Google, mức p75)</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Chỉ số</th>
                    <th>✓ Tốt</th>
                    <th>! Cảnh báo</th>
                    <th>✕ Nghiêm trọng</th>
                  </tr>
                </thead>
                <tbody>
                  {THRESHOLDS.map(([name, good, mid, poor]) => (
                    <tr key={name}>
                      <td>{name}</td>
                      <td>{good}</td>
                      <td>{mid}</td>
                      <td>{poor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3>Gợi ý cho một portfolio</h3>
            <ul>
              <li>
                <b>Bounce rate</b> dưới 40% là tốt; trên 60% nên xem lại phần đầu trang chủ.
              </li>
              <li>
                <b>Thời gian trên case study</b> từ 1 phút trở lên cho thấy người xem thật sự đọc.
              </li>
              <li>
                <b>Scroll cliff</b> trên 20% ở một đoạn là dấu hiệu nội dung ở đó trông như đã hết trang, hoặc kém hấp dẫn.
              </li>
              <li>
                <b>Time to first look</b> của nút Book a call càng thấp càng tốt — nếu trên 10 giây hoặc Seen by thấp,
                nút đang bị khuất.
              </li>
              <li>Mọi rage click và dead click lặp lại trên cùng một phần tử đều đáng sửa.</li>
            </ul>
            <p className="muted">
              Đây là mức tham khảo chung, không phải chuẩn tuyệt đối — so sánh với chính số liệu các kỳ trước của bạn là
              cách đọc đáng tin nhất.
            </p>
          </section>

          <section id="quy-trinh">
            <h2>Quy trình gợi ý</h2>
            <ol>
              <li>
                <b>Tổng quan → Phát hiện:</b> chọn vấn đề nghiêm trọng nhất.
              </li>
              <li>
                <b>Sự chú ý / Điểm vướng:</b> xem vấn đề nằm ở đâu trên trang (bản đồ nhiệt, AOI, phần tử gây khó chịu).
              </li>
              <li>
                <b>Lượt truy cập → Phát lại:</b> xem lại vài lượt cụ thể để hiểu vì sao.
              </li>
              <li>
                <b>Đặt giả thuyết</b> (ví dụ: “Nút Book a call bị khuất nên ít người bấm”) và sửa trang.
              </li>
              <li>
                <b>So sánh</b> chỉ số trước và sau thay đổi bằng khoảng thời gian và bộ lọc tương ứng.
              </li>
            </ol>
          </section>

          <section id="luu-tru">
            <h2>Lưu trữ & quyền riêng tư</h2>
            <ul>
              <li>
                Khi chạy ở máy local, dữ liệu được lưu trong <code>.analytics/visits.json</code> (không đưa lên git). Trên
                Vercel, dữ liệu được lưu trong Upstash Redis (biến <code>KV_REST_API_URL</code> /{" "}
                <code>KV_REST_API_TOKEN</code>) và giữ 180 ngày.
              </li>
              <li>
                Địa chỉ IP gốc không được lưu. Chỉ lưu quốc gia và thành phố suy ra từ nó, và một mã băm có khoá bí mật
                (hiện ra như “IP #a3f9c2”) để nhận ra các lượt cùng IP và đặt tên — từ mã này không đọc ngược ra IP được.
              </li>
              <li>Tên bạn đặt cho IP hoặc trình duyệt chỉ hiện trong dashboard, sau mật khẩu.</li>
              <li>
                Trình duyệt đã mở dashboard sẽ tự được bỏ ra khỏi số liệu, để lượt xem của chính bạn không làm sai số.
                Bạn có thể bật lại ở đây:
              </li>
            </ul>
            <TrackingToggle />
          </section>
        </article>
      </div>
    </main>
  );
}
