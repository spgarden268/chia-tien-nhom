# Spec: Chia Tiền Nhóm (bản cho người Việt)

> Phiên bản 0.2 · 16/12/2026 (cập nhật theo bản cài đặt đầu tiên) · Dựa trên khảo sát Billzer (xem `phan-tich-billzer.md`).
> Mục tiêu: giữ sự đơn giản "không đăng nhập, có link là dùng" của Billzer, sửa các điểm yếu của nó, và thêm những thứ người Việt cần: VNĐ, nhập nhanh "150k", số tài khoản và mã VietQR khi chốt sổ.

---

## 1. Mục tiêu & phạm vi

**Mục tiêu**

1. Tạo một chuyến đi và nhập khoản chi đầu tiên trong **dưới 30 giây**, trên điện thoại.
2. Bấm **Chốt sổ & Chuyển khoản** là thấy ngay danh sách "ai chuyển cho ai bao nhiêu", với **ít lần chuyển nhất có thể**, kèm nút copy STK và mã VietQR.
3. Gửi link qua Zalo/Messenger; người nhận mở là xem và sửa tiếp được. **Không backend, không database, không tài khoản.**

**Ngoài phạm vi v1:** đồng bộ thời gian thực, nhiều loại tiền trong cùng chuyến, đăng nhập, thông báo đẩy, chụp hoá đơn OCR.

---

## 2. Thuật ngữ

| Billzer | Bản Việt (hiển thị) | Tên trong code |
|---|---|---|
| Calculation | **Quỹ nhóm / Chuyến đi** | `trip` |
| Person | **Thành viên** | `member` |
| Expense "What?" | **Khoản chi** (Chi cho gì?) | `expense.title` |
| Person who paid | **Người chi** | `expense.payerId` |
| Who shares this expense? | **Chia cho ai** | `expense.splitAmong` |
| Who pays whom how much | **Chốt sổ & Chuyển khoản** | `settlement` |
| Total | **Đã chi** | `paid` |
| — | **Phải góp** (phần của mình) | `share` |
| — | **Còn nhận / Còn trả** | `balance` (>0 / <0) |

Giọng văn: thân mật, ngắn ("Thêm khoản chi", "Ai trả tiền?", "Chia cho ai?", "Xong rồi, chốt sổ!").

---

## 3. Những điểm cải tiến so với Billzer

| Vấn đề ở Billzer | Cách làm ở bản Việt |
|---|---|
| Số người cố định lúc tạo | Thêm/sửa/xoá thành viên bất kỳ lúc nào (xoá bị chặn nếu người đó còn khoản chi) |
| Khoản chi gắn theo từng người | **Một danh sách khoản chi chung** theo thời gian; mỗi khoản chọn *Người chi* |
| Chỉ chia đều | Chia đều (mặc định) + **chia theo số tiền cụ thể** + **chia theo phần (suất)** |
| Không tối ưu số giao dịch | Thuật toán tối thiểu giao dịch (DP trên tập con) cho nhóm ≤ 15 người |
| Lưu trên server, xung đột làm mất dữ liệu | Lưu `localStorage` + link `#data=…`; khi mở link khác phiên bản thì hỏi "Thay thế / Giữ bản của tôi" |
| Không đánh dấu đã trả | Nút **"Đã chuyển ✓"** cho từng giao dịch |
| Không có thông tin ngân hàng | Ngân hàng + STK mỗi người → nút copy + VietQR |
| Định dạng số kiểu Anh, alert lỗi | `150.000 đ`, nhập `150k`, báo lỗi ngay dưới ô |
| Quảng cáo dày đặc | Không quảng cáo |

---

## 4. Màn hình & luồng

### 4.1. Trang chủ `/`

- Tiêu đề: "Chia tiền nhóm — đi chơi xong, chốt sổ trong 1 phút".
- Nút chính **＋ Tạo chuyến đi mới**.
- Nút phụ **Xem ví dụ** (chuyến "Đà Lạt 3N2Đ" có sẵn dữ liệu, sửa thoải mái, không lưu).
- **Chuyến đi gần đây**: danh sách lấy từ `localStorage` (tên, số người, tổng chi, sửa lần cuối), vuốt/bấm ⋯ để xoá khỏi máy.

### 4.2. Tạo chuyến đi (1 màn hình, không có bước "số người")

- **Tên chuyến đi** (placeholder "VD: Đà Lạt 3N2Đ", tối đa 60 ký tự).
- **Thành viên**: ô nhập tên + Enter để thêm thành chip; gợi ý tối thiểu 2 người. Có thể dán "An, Bình, Chi" để thêm nhiều người một lúc (tách theo dấu phẩy hoặc xuống dòng).
- Nút **Bắt đầu** → vào trang chuyến đi.

### 4.3. Trang chuyến đi `/#data=…` (màn hình chính)

Trên mobile là 3 tab dưới đáy; trên desktop là 2 cột (trái: Khoản chi, phải: Chốt sổ).

**Tab 1 — Khoản chi**

- Header: tên chuyến (sửa trực tiếp), tổng chi `Tổng: 3.450.000 đ`, nút **Chia sẻ link**.
- Danh sách khoản chi, mới nhất ở trên, nhóm theo ngày:
  ```
  🍲 Lẩu gà lá é                  900.000 đ
     An chi · chia 4 người
  ☕ Cafe Túi Mơ To               180.000 đ
     Bình chi · chia cho Bình, Chi   ← có badge cam "không chia đều cả nhóm"
  ```
- Nút nổi **＋ Thêm khoản chi**.

**Form khoản chi (bottom sheet)**

| Trường | Mô tả |
|---|---|
| Số tiền | Ô lớn, bàn phím số (`inputmode="decimal"`), hiển thị trực tiếp `150.000 đ` khi gõ `150`. Nút nhanh `+50k`, `+100k`, `+500k`. |
| Chi cho gì? | Text, gợi ý nhanh: Ăn uống, Khách sạn, Di chuyển, Vé, Cafe, Khác (kèm emoji). |
| Người chi | Chọn 1 chip thành viên. Mặc định là người chi gần nhất trên máy này. |
| Chia cho ai | Chip tất cả thành viên, mặc định chọn hết. Nút "Tất cả / Bỏ hết". |
| Cách chia | `Chia đều` (mặc định) · `Theo số tiền` · `Theo suất`. Hai kiểu sau hiện ô nhập cạnh mỗi người; hiện dòng "Còn lại: 20.000 đ" cho đến khi khớp. |
| Ngày | Mặc định hôm nay. |
| Ghi chú | Tuỳ chọn. |

Nút **Lưu**; khi sửa thì có thêm **Xoá** (xác nhận) và **Nhân bản**.

**Tab 2 — Thành viên**

- Mỗi thẻ: tên, **Đã chi**, **Phải góp**, **Còn nhận / Còn trả** (xanh/đỏ).
- Bấm vào thẻ để sửa tên và **thông tin nhận tiền (tuỳ chọn)**:
  - Ngân hàng: ô tìm kiếm trong danh sách ngân hàng VietQR (tìm theo tên ngắn, mã, BIN; ví dụ gõ "vcb", "vietcom", "970436").
  - Số tài khoản: chỉ chữ và số, tối đa 19 ký tự.
  - Tên chủ tài khoản: tự viết hoa không dấu (`NGUYEN VAN AN`).
- ＋ Thêm thành viên. Xoá thành viên bị chặn nếu còn khoản chi liên quan (hiện lý do).

**Tab 3 — Chốt sổ & Chuyển khoản**

- Tóm tắt: "4 người · 12 khoản · Tổng 6.840.000 đ · Bình quân 1.710.000 đ/người".
- Danh sách giao dịch (đã tối thiểu số lần chuyển):
  ```
  ┌──────────────────────────────────────────┐
  │ Chi  ➜  An                   1.250.000 đ │
  │ Vietcombank · 0123456789 · NGUYEN VAN AN │
  │ [Copy STK] [Copy nội dung] [Mã QR] [☐ Đã chuyển] │
  └──────────────────────────────────────────┘
  ```
  - **Copy STK**: copy số tài khoản.
  - **Copy nội dung**: copy khối văn bản đầy đủ:
    ```
    Vietcombank
    STK: 0123456789
    Chủ TK: NGUYEN VAN AN
    Số tiền: 1.250.000 đ
    Nội dung: Chi tra An Da Lat 3N2D
    ```
  - **Mã QR**: mở modal ảnh VietQR (xem mục 7) có sẵn số tiền và nội dung; nút "Lưu ảnh".
  - Người nhận chưa có thông tin ngân hàng → hiện "An chưa nhập STK" + nút **Nhập giúp**.
  - **Đã chuyển ✓**: gạch mờ dòng, lưu vào dữ liệu (đi theo link).
- Nút **Copy tổng kết** để dán vào nhóm Zalo:
  ```
  💰 Chốt sổ "Đà Lạt 3N2Đ" — tổng 6.840.000 đ
  • Chi chuyển An: 1.250.000 đ (VCB 0123456789)
  • Dũng chuyển Bình: 430.000 đ (MB 999888777)
  Xem chi tiết: https://…/#data=…
  ```
- Nếu mọi người đều cân bằng: "Không ai nợ ai 🎉".

### 4.4. Chia sẻ

Nút **Chia sẻ link** mở sheet:
- Link đầy đủ + **Copy link**.
- Nút **Chia sẻ** dùng `navigator.share` (trên điện thoại hiện Zalo, Messenger…), fallback copy.
- Cảnh báo nhỏ: "Ai có link đều xem và sửa được. Sửa xong nhớ gửi lại link mới."
- Hiện độ dài link; nếu > 4.000 ký tự hiện gợi ý "Link khá dài, Zalo vẫn gửi được nhưng nên xoá bớt ghi chú".

---

## 5. Tiền tệ & số học Việt Nam

### 5.1. Lưu trữ

- Mọi số tiền lưu dưới dạng **số nguyên đồng** (`integer`, VNĐ không có xu). Không dùng số thực trong dữ liệu.
- Tiền tệ mặc định `VND`; trường `currency` để dành cho sau này.

### 5.2. Hiển thị

```ts
const fmt = (n: number) => new Intl.NumberFormat('vi-VN').format(n) + ' đ';
fmt(150000)  // "150.000 đ"
fmt(1250000) // "1.250.000 đ"
```
Số âm hiển thị `−150.000 đ` (màu đỏ). Rút gọn tuỳ chỗ: `1,25tr` trên biểu đồ/huy hiệu nhỏ.

### 5.3. Quy tắc nhập nhanh — `parseVnd(input): number | null`

Chuẩn hoá: bỏ khoảng trắng, chuyển chữ thường, bỏ `đ`, `d`, `vnd`, `vnđ` ở cuối.

| Gõ | Hiểu là | Quy tắc |
|---|---|---|
| `150` | 150.000 đ | Số trần **< 1.000** → nhân 1.000 |
| `150k`, `150K`, `150 nghìn`, `150n` | 150.000 đ | hậu tố k/nghìn/ngàn/n → ×1.000 |
| `1.5tr`, `1,5tr`, `1tr5`, `1.5m`, `1 triệu 5` | 1.500.000 đ | hậu tố tr/triệu/m → ×1.000.000; `1tr5` = 1,5 triệu; `1tr250` = 1.250.000 |
| `2tr300k` / `2tr300` / `2tr3` | 2.300.000 đ | ghép triệu + nghìn (`2tr3k` hiểu đúng nghĩa đen là 2.003.000 đ) |
| `150.000`, `150,000`, `150000` | 150.000 đ | dấu `.`/`,` theo nhóm 3 chữ số là phân cách nghìn |
| `1500` | 1.500 đ | số trần ≥ 1.000 giữ nguyên |
| `0` hoặc rỗng | lỗi "Nhập số tiền" | |
| `abc`, `-5` | lỗi "Số tiền không hợp lệ" | |

Phân biệt dấu thập phân: `1.5` hoặc `1,5` (không đủ 3 chữ số sau dấu) **có hậu tố** thì là thập phân (`1.5tr`); **không hậu tố** thì coi như `1,5` nghìn → 1.500 đ.

Ô nhập luôn hiển thị dòng xem trước bên dưới: `= 150.000 đ`, để người dùng thấy ngay app hiểu đúng chưa. Có cài đặt chuyến đi "Gõ 150 = 150 đồng" cho ai không muốn tự nhân nghìn (mặc định tắt).

Kiểm thử đơn vị bắt buộc cho toàn bộ bảng trên.

### 5.4. Làm tròn

- **Chia đều**: chia nguyên, phần dư phân bổ từng đồng cho những người đầu danh sách (largest remainder), để tổng phần chia **luôn bằng đúng** số tiền khoản chi. Ví dụ 100.000 đ chia 3 → 33.334 / 33.333 / 33.333.
- **Chia theo suất**: tương tự largest remainder theo tỉ lệ.
- **Số tiền chuyển khoản khi chốt sổ**: mặc định **làm tròn đến 1.000 đ** (cài đặt: 1 đ / 1.000 đ / 5.000 đ / 10.000 đ).
  - Làm tròn số dư từng người, sau đó sửa sai lệch tổng (do làm tròn) bằng cách cộng/trừ vào người có phần lẻ lớn nhất, để tổng còn nhận = tổng còn trả.
  - Ghi chú dưới bảng: "Đã làm tròn đến 1.000 đ, chênh lệch tối đa ±500 đ mỗi người."
- Số dư |x| < đơn vị làm tròn coi như 0.

---

## 6. Thuật toán chốt sổ

### 6.1. Số dư

```
paid[m]    = Σ expense.amount   (payerId = m)
share[m]   = Σ phần chia của m trong từng khoản (đã phân bổ dư, số nguyên)
balance[m] = paid[m] − share[m]          // > 0 còn nhận, < 0 còn trả
```

### 6.2. Tối thiểu số giao dịch

Billzer dùng tham lam tuần tự, có thể thừa giao dịch (A+6, B+4, C−4, D−3, E−3 → Billzer 4 giao dịch, tối ưu 3). Bản Việt:

```ts
function settle(balances: Record<Id, number>): Transfer[] {
  // 1. bỏ người balance = 0
  // 2. ghép cặp bằng nhau tuyệt đối (+x, −x) → 1 giao dịch/cặp
  // 3. phần còn lại n người:
  //    n ≤ 15: DP trên bitmask
  //       sum[mask] = tổng balance của mask
  //       dp[mask]  = số nhóm con tổng 0 nhiều nhất phủ được mask
  //       dp[mask] = max over submask s ⊂ mask chứa bit thấp nhất, sum[s]=0: dp[mask^s]+1
  //       → truy vết lấy các nhóm con; số giao dịch = n − dp[full]
  //    n > 15: bỏ DP
  // 4. trong mỗi nhóm con: greedy — lấy người nợ nhiều nhất trả người được nhận nhiều nhất,
  //    sắp lại sau mỗi bước (heap)
}
```

- Đảm bảo số giao dịch ≤ n − 1, và tối ưu tuyệt đối khi n ≤ 15.
- Kết quả phải **ổn định** (cùng dữ liệu → cùng kết quả): khi hoà, sắp theo thứ tự thành viên.
- Cài đặt thực tế dùng DP O(n·2^n) (dp[mask] = max dp[mask bỏ 1 phần tử] + 1 nếu tổng mask = 0), nhanh tới 18 người, không cần Web Worker.

### 6.3. Kiểm thử bắt buộc

- Ví dụ Billzer (Tom/Jill/Maria) đổi sang VNĐ ×100.000 (Hotel 2.000.000, Quà 2.200.000 chỉ Tom + Maria, Shopping 3.040.000, Vé 3.455.000), làm tròn 1 đ: Maria → Tom 268.333 đ, Maria → Jill 208.333 đ (±1 đ do phân bổ dư).
- A+6, B+4, C−4, D−3, E−3 → đúng 3 giao dịch.
- Tổng tiền chuyển = tổng số dư dương; mọi số dư sau khi áp giao dịch = 0.
- Property test ngẫu nhiên (fast-check): 1.000 bộ số dư, kiểm tra tất toán đúng và số giao dịch ≤ n − 1.

---

## 7. VietQR

URL ảnh (API miễn phí, không cần khoá):

```
https://img.vietqr.io/image/<BANK_ID>-<ACCOUNT_NO>-<TEMPLATE>.png
    ?amount=<AMOUNT>&addInfo=<DESCRIPTION>&accountName=<ACCOUNT_NAME>
```

| Tham số | Giá trị dùng |
|---|---|
| `BANK_ID` | Mã BIN (vd `970436`) hoặc mã NAPAS (`VCB`). Lưu **BIN** trong dữ liệu. |
| `ACCOUNT_NO` | Chữ/số, tối đa 19 ký tự. |
| `TEMPLATE` | `compact2` (540×640, có QR + logo + thông tin) cho modal; `qr_only` cho chỗ nhỏ. |
| `amount` | Số nguyên dương, tối đa 13 chữ số. |
| `addInfo` | Tối đa 50 ký tự, **không ký tự đặc biệt** → bỏ dấu tiếng Việt, chỉ giữ chữ/số/khoảng trắng. Mẫu: `<Người trả> tra <Người nhận> <Tên chuyến>` rồi cắt 50 ký tự. |
| `accountName` | Tên chủ TK in hoa không dấu (chỉ để hiển thị trên ảnh). |

```ts
const vietQrUrl = (bin, acc, amount, info, name) =>
  `https://img.vietqr.io/image/${bin}-${acc}-compact2.png?` +
  new URLSearchParams({ amount: String(amount), addInfo: toAscii(info).slice(0, 50), accountName: toAscii(name).toUpperCase() });
```

- **Giới hạn của dịch vụ:** 10 QR / 10 giây mỗi IP → chỉ tải ảnh khi người dùng bấm **Mã QR** (lazy), không tải hàng loạt.
- Lỗi tải ảnh → hiện "Không tạo được mã QR, hãy dùng Copy STK" (vẫn dùng được khi mất mạng nhờ nút copy).
- **Danh sách ngân hàng**: đóng gói sẵn file `banks.json` (BIN, mã, tên ngắn, logo URL) lấy từ API danh sách ngân hàng của VietQR tại thời điểm build, để app chạy offline và không phụ thuộc mạng khi chọn ngân hàng. Script `npm run update-banks` để cập nhật.
- Nguồn: https://www.vietqr.io/qr-dong (Quick Link).

---

## 8. Mô hình dữ liệu

```ts
type Id = string;            // 6 ký tự base36 ngẫu nhiên, đủ cho trong một chuyến

interface Trip {
  v: 1;                      // phiên bản schema
  id: string;                // nanoid 10 ký tự, nhận diện chuyến trong localStorage
  name: string;
  currency: 'VND';
  rounding: 1 | 1000 | 5000 | 10000;   // mặc định 1000
  members: Member[];
  expenses: Expense[];
  paidTransfers: string[];   // khoá "fromId>toId:amount" đã đánh dấu Đã chuyển
  updatedAt: number;         // epoch ms
  rev: number;               // tăng mỗi lần sửa
}

interface Member {
  id: Id;
  name: string;
  bank?: { bin: string; acc: string; holder?: string };
}

interface Expense {
  id: Id;
  title: string;
  amount: number;            // số nguyên đồng
  payerId: Id;
  splitAmong: Id[];          // ai chịu phần
  splitMode: 'equal' | 'exact' | 'shares';
  splitValues?: Record<Id, number>;   // exact: số đồng; shares: số suất
  date: string;              // YYYY-MM-DD
  category?: 'food' | 'stay' | 'move' | 'ticket' | 'coffee' | 'other';
  note?: string;
}
```

Bất biến: `splitAmong` không rỗng; với `exact`, tổng `splitValues` = `amount`; `payerId` và mọi id trong `splitAmong` tồn tại trong `members`.

---

## 9. Lưu trữ & chia sẻ không cần backend

### 9.1. localStorage

- `ctn:trips` → mảng tóm tắt `{id, name, memberCount, total, updatedAt}` cho màn hình "Chuyến đi gần đây".
- `ctn:trip:<id>` → JSON đầy đủ của `Trip`.
- `ctn:prefs` → cài đặt chung (người chi mặc định…).
- Ghi tự động (debounce 300 ms) sau mỗi thay đổi.

### 9.2. URL hash `#data=…`

- Mã hoá: `JSON` gọn (khoá ngắn, bỏ trường rỗng) → nén **lz-string** `compressToEncodedURIComponent` → `#data=<chuỗi>`.
  - Dùng **hash**, không dùng query: hash không gửi lên server hosting nên dữ liệu không nằm trong log máy chủ.
  - Tuỳ chọn tốt hơn: `CompressionStream('deflate-raw')` + base64url (nhỏ hơn ~20%), fallback lz-string cho trình duyệt cũ. v1 dùng lz-string cho đơn giản.
- Cập nhật hash bằng `history.replaceState` sau mỗi thay đổi (không tạo lịch sử trình duyệt mới cho mỗi lần gõ).
- Ước lượng: 6 người, 30 khoản chi ≈ 1.500–2.500 ký tự sau nén — Zalo/Messenger gửi bình thường. Giới hạn mềm 8.000 ký tự: vượt thì cảnh báo.

### 9.3. Mở link

```
Mở /#data=…
 ├─ giải nén + kiểm tra schema (zod). Lỗi → "Link bị hỏng hoặc thiếu", nút về trang chủ.
 ├─ chưa có trip.id trong máy → lưu vào localStorage, mở.
 ├─ đã có, bản trên máy cũ hơn (rev/updatedAt nhỏ hơn) → cập nhật, toast "Đã cập nhật bản mới nhất".
 └─ đã có, bản trên máy mới hơn hoặc khác nhánh → hộp thoại:
       "Link này khác với bản trên máy bạn"
       [Dùng bản trong link]  [Giữ bản của tôi]  [Gộp]
       Gộp v1: hợp các khoản chi theo id; trùng id thì lấy bản có updatedAt mới hơn.
```

### 9.4. Bảo mật & quyền riêng tư

- Ai có link là có toàn bộ dữ liệu, kể cả STK → hiện nhắc nhở khi thêm STK lần đầu: "STK sẽ nằm trong link chia sẻ".
- Không dùng analytics bên thứ ba đọc URL (hash không bị gửi đi theo mặc định, nhưng không thêm script nào đọc `location.hash`).
- Tuỳ chọn v2: mã hoá link bằng mật khẩu (AES-GCM qua Web Crypto).

---

## 10. Kỹ thuật

| Hạng mục | Lựa chọn |
|---|---|
| Khung | React 19 + Vite + TypeScript |
| Giao diện | Tailwind CSS, mobile-first, hỗ trợ dark mode |
| Trạng thái | Zustand (store `trip`) + middleware lưu localStorage và đồng bộ hash |
| Nén | `lz-string` |
| Kiểm tra dữ liệu | `zod` |
| Định tuyến | Không cần router: `/` (trang chủ) và `/#data=…` (chuyến đi); `#example` cho ví dụ |
| Kiểm thử | Vitest (parseVnd, chia, làm tròn, settle) + fast-check; Playwright cho luồng chính |
| PWA | `vite-plugin-pwa`: cài lên màn hình chính, chạy offline |
| Triển khai | Static hosting miễn phí (GitHub Pages / Cloudflare Pages / Netlify) |

Cấu trúc thư mục đề xuất:

```
src/
  lib/money.ts        // parseVnd, fmtVnd, roundTo
  lib/split.ts        // tính share theo equal/exact/shares
  lib/settle.ts       // balances + tối thiểu giao dịch
  lib/share.ts        // encode/decode hash, merge
  lib/vietqr.ts       // build URL, toAscii
  data/banks.json
  store/trip.ts
  components/         // MoneyInput, MemberChips, ExpenseSheet, TransferCard, QrModal…
  pages/Home.tsx, pages/Trip.tsx
```

Phương án thay thế (nếu muốn không build): một file `index.html` + JS thuần + Tailwind CDN, cùng mô hình dữ liệu và thuật toán. Spec này mặc định chọn React + Vite.

---

## 11. Hiệu năng & trải nghiệm

- Tải trang đầu < 150 KB gzip (không gồm ảnh QR).
- Tất cả thao tác dùng được bằng một tay trên điện thoại; nút ≥ 44 px.
- Phím tắt desktop: `N` thêm khoản chi, `Enter` lưu.
- Không có `alert()`; lỗi hiện ngay dưới ô nhập.
- Hoàn tác (Undo) 5 giây sau khi xoá khoản chi/thành viên.

---

## 12. Tiêu chí nghiệm thu v1

1. Tạo chuyến 3 người, nhập `150k`, `1tr5`, `200` → hiển thị đúng `150.000 đ`, `1.500.000 đ`, `200.000 đ`.
2. Khoản chi bỏ 1 người khỏi "Chia cho ai" → người đó không phải góp; badge cam hiện.
3. Bộ số dư A+6, B+4, C−4, D−3, E−3 (×1.000 đ) cho đúng 3 giao dịch.
4. Tổng mỗi khoản chia đều luôn bằng đúng số tiền (không lệch 1 đ).
5. Người nhận có ngân hàng + STK → bấm **Mã QR** ra ảnh VietQR đúng số tiền và nội dung không dấu ≤ 50 ký tự; **Copy STK** và **Copy nội dung** hoạt động.
6. Copy link, mở ở trình duyệt ẩn danh → thấy đủ dữ liệu, sửa được, link mới phản ánh thay đổi.
7. Mở link cũ trên máy có bản mới hơn → hiện hộp thoại chọn, không mất dữ liệu.
8. Tắt mạng → vẫn thêm/sửa khoản chi và chốt sổ được (trừ ảnh QR).
9. Đánh dấu **Đã chuyển** được giữ lại sau khi tải lại trang và khi gửi link.

---

## 13. Lộ trình gợi ý

- **v1 (MVP):** mục 4–12.
- **v1.1:** chia theo số tiền/suất, gộp khi xung đột, PWA offline.
- **v2:** mã hoá link bằng mật khẩu, xuất ảnh tổng kết để gửi Zalo, nhiều tiền tệ (VND/THB/USD có tỉ giá nhập tay), chế độ "Quỹ chung" (mọi người góp trước vào một người giữ quỹ).
