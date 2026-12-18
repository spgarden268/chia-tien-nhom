# Phân tích Billzer (billzer.com)

> Ngày khảo sát: 16/12/2026. Khảo sát bằng trình duyệt thật: mở **Show example**, đi hết quick tour, thử loại người khỏi khoản chi, tạo 2 nhóm thử (3 người và 5 người), đọc mã JavaScript phía client và bắt request/response của API.
>
> Quy ước: **[Quan sát]** = thấy trực tiếp trên trang/trong mã/trong response. **[Suy luận]** = kết luận rút ra từ hành vi, vì phần xử lý nằm trên server và không xem được mã.

---

## 1. Tổng quan

Billzer là web tính chia tiền nhóm, cực kỳ tối giản:

- Miễn phí, không đăng ký, không cài app (khẩu hiệu trang chủ: *It's free · It's easy · No Sign-up · No download · Share the result · Edit later*).
- Một "phép tính" (calculation) = một nhóm + danh sách khoản chi của từng người.
- Kết quả: bảng **"Who pays whom how much"** — ai trả cho ai bao nhiêu để tất toán.
- Chia sẻ bằng link dạng `billzer.com/my/<id>/`; ai có link đều xem **và sửa** được.
- Công nghệ [Quan sát]: jQuery 1.11 + Bootstrap/Flat UI, jQuery Joyride (tour), Tooltipster, Shariff (nút share). Trang chèn rất nhiều quảng cáo (Ezoic, AdSense, quảng cáo toàn màn hình "vignette" khi chuyển trang).

---

## 2. Danh sách màn hình

### 2.1. Trang chủ `/`

| Thành phần | Mô tả |
|---|---|
| Tiêu đề | "Split bills for shared group expenses. We tell you who owes whom and how to settle debts in groups." |
| Nút **Show example** | Link tới `/my/example/` (nhóm mẫu Tom, Jill, Maria). |
| Nút **Start new calculation** | Cuộn tới form tạo nhóm. |
| Form tạo nhóm | **How many people are in your group?** — ô số (min 2, max 40, mặc định 3) với nút `−` / `+`. Gợi ý: *"People can be excluded from single expenses later"*. **Give it a name!** — ô text tối đa 40 ký tự, placeholder `e.g. Roadtrip`. Nút **Go!** |
| Phần giới thiệu | Giải thích lợi ích, các tình huống dùng (du lịch, tiệc, quà chung, nhà ở ghép…). |
| Footer | About, Terms of Use & Privacy Policy, Imprint; banner cookie. |

[Quan sát] Form gửi `POST https://billzer.com/go.php` với `p` (số người), `name` (tên nhóm), `o=none`. Server tạo bản ghi mới và chuyển hướng tới `/my/<id>/`, ví dụ `/my/b5deb7f6e55189dff93bbd8fe948e319/` (id 32 ký tự hex).

**Lưu ý:** số người được chốt ngay từ đầu. Trên trang tính không có nút thêm/xoá người (chỉ thêm/xoá khoản chi).

### 2.2. Trang tính `/my/<id>/`

Bố cục 2 cột (desktop):

**Header:** nút **New** (về trang chủ), logo + tên nhóm, nút **Save**. Dòng trên cùng: *"Need help? Show the quick tour."*

**Cột trái — mỗi thành viên là một thẻ:**

```
┌───────────────────────────────────┐
│ [👤] [ Tom            ]  🏷 42     │  ← tên (sửa trực tiếp) + tổng đã chi
│ [Hotel all     ] [ 20  ] ⊖  👥    │  ← khoản chi: "What?" + "How much?"
│ [Present for J.] [ 22  ] ⊖  👥(cam)│     ⊖ xoá dòng, 👥 chọn người chia
│ [        ⊕ more                 ] │  ← thêm khoản chi
└───────────────────────────────────┘
```

- Tên mặc định khi tạo mới: `Name 1`, `Name 2`, … (tự xoá khi focus, tự điền lại nếu để trống).
- Ô **How much?** là `input type=number`, `min=0`, `step=0.01`.
- Tổng (🏷) tự cập nhật khi gõ.
- Nút 👥 (checktoggle) mở popup **"Who shares this expense?"** với checkbox cho từng thành viên, mặc định tất cả được tick. Khi có ít nhất một người bị bỏ tick, icon chuyển **màu cam** để báo khoản này không chia đều cho cả nhóm.
- Không thể xoá dòng chi cuối cùng của một người (alert: *"If that person had no expenses for the group, leave it to 0"*).

**Cột phải:**

- Khi mới tạo: hộp hướng dẫn *"Who paid what? Enter the names and how much everyone spent for the group…"*.
- Nút **Calculate & Save!** (xanh dương) khi có thay đổi chưa lưu; sau khi lưu đổi thành tiêu đề xanh lá **"Who pays whom how much:"**.
- Danh sách kết quả, mỗi dòng: `Người nợ  [ số tiền ➜ ]  Người nhận`.
- Hộp chia sẻ: *"Use this link to share or edit with your friends:"* + ô link + nút **Copy!** + nút Facebook, WhatsApp.
- Cột phải "dính" (sticky) khi cuộn.

**Trạng thái "chưa lưu":** mỗi khi sửa tên/khoản chi/checkbox, kết quả cũ bị xoá, hiện banner *"Unsaved changes. Hit the calculate button below or click here."* và trình duyệt cảnh báo khi rời trang.

### 2.3. Quick tour (Joyride, 7 bước)

1. Giới thiệu ví dụ: Tom, Jill, Maria đi chơi; Tom mua quà cho Jill nên khoản quà chỉ chia giữa Tom và Maria.
2. Nhập tên người ở đây.
3. Nhập một khoản chi người đó đã trả cho nhóm.
4. Bấm 👥 để loại người khỏi khoản chi; người bị loại không phải góp phần khoản đó; icon đổi màu cam.
5. Bấm ⊕ để thêm khoản chi.
6. Đây là kết quả ai trả ai bao nhiêu (đã tính việc quà chỉ chia 2 người).
7. Tự do thử (thay đổi trong ví dụ **không được lưu**) hoặc bấm New để tạo phép tính riêng.

---

## 3. Luồng thao tác

```
Trang chủ ──(Show example)──────────────▶ /my/example/ (sửa thử, không lưu)
    │
    └─(Start new) nhập số người + tên ─Go!─▶ POST /go.php ─▶ redirect /my/<id>/
                                                              │
     ┌────────────────────────────────────────────────────────┘
     ▼
  Đặt tên từng người → Nhập khoản chi (What? / How much?) → ⊕ more nếu thêm
     → 👥 bỏ tick người không tham gia (nếu cần)
     → Calculate & Save!  ── POST /ajax.php (action=calc) ──▶ kết quả + link chia sẻ
     → Copy link / Share Facebook / WhatsApp
  Bạn bè mở link → thấy dữ liệu + kết quả → sửa → Calculate & Save! (ghi đè chung)
```

Ví dụ mẫu (đã kiểm chứng):

| Người | Khoản chi | Số tiền | Người chia |
|---|---|---|---|
| Tom | Hotel all | 20 | cả 3 |
| Tom | Present for Jill | 22 | Tom, Maria (Jill bị loại) |
| Jill | Shopping | 30.4 | cả 3 |
| Maria | Tickets for all | 34.55 | cả 3 |

Kết quả: **Maria → Tom 2.68**, **Maria → Jill 2.08**.

Tự tính lại: phần phải chịu Tom = 20/3 + 22/2 + 30.4/3 + 34.55/3 = 39.317; Jill = 28.317; Maria = 39.317. Số dư (đã trả − phải chịu): Tom +2.683, Jill +2.083, Maria −4.767 → khớp kết quả.

Thử bỏ Maria khỏi khoản quà (quà chỉ tính cho Tom): kết quả đổi thành Tom → Jill 2.08, Tom → Maria 6.23 (khớp tính tay).

Nhóm thử 3 người (An, Bình, Chi): An trả khách sạn 300 + ăn tối 150 (cả 3), Bình trả cafe 90 (loại Chi), Chi không trả gì → Bình → An 105, Chi → An 150 (khớp tính tay).

---

## 4. Thuật toán

### 4.1. Bước 1 — Tính số dư từng người

Với mỗi khoản chi `e` (người trả `payer(e)`, số tiền `amount(e)`, tập người chia `S(e)`):

```
paid[p]  = Σ amount(e)            với mọi e mà payer(e) = p
share[p] = Σ amount(e) / |S(e)|   với mọi e mà p ∈ S(e)
balance[p] = paid[p] − share[p]
```

- `balance > 0`: người được nhận lại (creditor).
- `balance < 0`: người phải trả (debtor).
- Tổng mọi `balance` = 0.

Chi tiết từ mã client [Quan sát]: số tiền được chuẩn hoá trước khi gửi: đổi `,` thành `.`, bỏ ký tự không phải số, `toFixed(2)`. Kết quả server trả về đã làm tròn 2 chữ số thập phân.

### 4.2. Bước 2 — Sinh danh sách chuyển khoản

[Quan sát] Phép tính chạy **trên server** (`ajax.php`), client chỉ hiển thị. Response có dạng:

```json
{"h":2,
 "0":{"deb":"Maria","cred":"Tom","zb":2.68},
 "1":{"deb":"Maria","cred":"Jill","zb":2.08},
 "error":"none","id":"example","rev":"17-2ee76…"}
```
(`h` = số giao dịch, `deb` = người nợ, `cred` = người nhận, `zb` = số tiền.)

[Quan sát + Suy luận] Thử nghiệm phân biệt thuật toán, nhóm 5 người với số dư **A +6, B +4, C −4, D −3, E −3**:

- Billzer trả về **4 giao dịch**: C→A 4, D→A 2, D→B 1, E→B 3.
- Lời giải tối ưu chỉ cần **3 giao dịch**: C→B 4, D→A 3, E→A 3.

Kết luận: Billzer dùng **thuật toán tham lam ghép cặp tuần tự** (two-pointer), *không* tìm lời giải tối thiểu tuyệt đối:

```
creditors = những người balance > 0   (sắp giảm dần)
debtors   = những người balance < 0   (sắp giảm dần theo |balance|)
i = j = 0
while i < len(debtors) and j < len(creditors):
    x = min(|debtors[i].bal|, creditors[j].bal)
    ghi giao dịch: debtors[i] → creditors[j] : x
    debtors[i].bal += x ; creditors[j].bal −= x
    if debtors[i].bal ≈ 0: i++
    if creditors[j].bal ≈ 0: j++
```

Thuật toán này đảm bảo **tối đa n − 1 giao dịch** (n = số người có số dư khác 0), độ phức tạp O(n log n), nhưng có thể thừa giao dịch khi trong nhóm tồn tại các nhóm con có tổng số dư bằng 0.

### 4.3. Cách làm tối ưu hơn (đề xuất cho bản Việt)

Số giao dịch tối thiểu = `n − k`, trong đó `k` là số **nhóm con rời nhau có tổng số dư = 0** lớn nhất có thể chia được. Bài toán tổng quát là NP-khó, nhưng nhóm bạn đi du lịch thường ≤ 15 người nên làm được:

1. Bỏ người có số dư 0.
2. Tìm và tách các cặp `(+x, −x)` bằng nhau → 1 giao dịch mỗi cặp.
3. Với phần còn lại, nếu ≤ ~15 người: duyệt bitmask/DP để tìm số nhóm con tổng 0 nhiều nhất (`dp[mask]`), rồi chạy greedy trong từng nhóm con.
4. Nếu nhiều hơn: dùng greedy max-creditor/max-debtor (sắp lại sau mỗi bước).

---

## 5. Lưu trữ và chia sẻ không cần đăng nhập

[Quan sát]

- Dữ liệu **lưu trên server**, không phải trong trình duyệt. Mỗi phép tính là một document có `_id` (32 hex) và `_rev` dạng `17-2ee7…` — đúng định dạng của **CouchDB** (`<số lần sửa>-<hash>`).
- `localStorage` chỉ chứa dữ liệu của quảng cáo/analytics, không chứa dữ liệu nhóm.
- **"Không đăng nhập"** = bảo mật bằng **URL khó đoán** (capability URL): ai có link `/my/<id>/` là có toàn quyền xem/sửa. Không có quyền chỉ-xem, không có mật khẩu.
- Lưu: nút *Calculate & Save!* gửi toàn bộ form (`application/x-www-form-urlencoded`) lên `ajax.php`. Tên trường mã hoá vị trí: `n{i}` tên người, `w{k}user{i}` mô tả, `p{k}user{i}` số tiền, `c{k}v{j}user{i}` = người j có chia khoản k của người i không (`true/false`), kèm `_id`, `_rev`, `name`, `p` (số người), `created`, `changed`, `lang`.
- **Chống ghi đè đồng thời (optimistic locking):** request gửi kèm `_rev` hiện tại. Nếu người khác đã lưu trước, server từ chối và client hiện lỗi: *"…somebody else made changes to the calculation in the meantime… simply reload the page… your changes are lost"*. Người dùng mất phần đang sửa.
- Ví dụ `/my/example/` được bảo vệ: tính được nhưng `_rev` không đổi (không lưu).
- Chia sẻ: nút Copy (copy ô link), Facebook sharer, WhatsApp (`whatsapp://send?text=billzer <tên> <link>`).

---

## 6. Điểm mạnh / điểm yếu (làm đầu vào cho bản Việt)

| Điểm mạnh | Điểm yếu |
|---|---|
| Rất nhanh: 2 bước là có trang tính | Số người cố định lúc tạo, không thêm/bớt được |
| Không cần tài khoản | Khoản chi gắn với người trả → khó nhìn theo dòng thời gian |
| Loại người khỏi từng khoản trực quan (icon cam) | Chỉ chia đều; không chia theo số tiền/tỉ lệ/phần riêng |
| Link chia sẻ sửa chung được | Bất kỳ ai có link đều sửa/xoá được, không có lịch sử |
| Kết quả có kiểm chứng đúng | Không tối ưu số giao dịch (thí dụ 4 thay vì 3) |
| | Cần mạng + phụ thuộc server; xung đột khi sửa đồng thời làm mất dữ liệu |
| | Một tiền tệ, định dạng số kiểu Anh (dấu chấm thập phân), alert lỗi khó chịu |
| | Không đánh dấu "đã trả", không có thông tin ngân hàng/QR |
| | Quảng cáo dày đặc, popup toàn màn hình |

---

## 7. Phụ lục: dữ liệu thử để tái hiện

- Nhóm mẫu: https://billzer.com/my/example/
- Nhóm thử 3 người (đã tạo khi khảo sát): `billzer.com/my/b5deb7f6e55189dff93bbd8fe948e319/`
- Nhóm thử thuật toán 5 người: `billzer.com/my/78c03afe634ba77b9041c9d6b389d9af/`
