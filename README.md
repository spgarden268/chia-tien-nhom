# Chia Tiền Nhóm

Web app chia tiền cho nhóm bạn đi chơi, dành cho người Việt. Không cần đăng nhập, không có máy chủ: dữ liệu nằm trong trình duyệt (`localStorage`) và trong link chia sẻ (`#data=…`).

Thiết kế chi tiết: [`spec-chiatien-vn.md`](spec-chiatien-vn.md). Khảo sát Billzer: [`phan-tich-billzer.md`](phan-tich-billzer.md).

## Chạy thử

Cần Node.js 20 trở lên.

```bash
npm install
npm run dev        # mở http://localhost:5173
npm test           # chạy kiểm thử
npm run build      # tạo bản tĩnh trong thư mục dist/
npm run preview    # xem thử bản build
```

Thư mục `dist/` là web tĩnh, đưa lên GitHub Pages, Cloudflare Pages hoặc Netlify là dùng được (đường dẫn tương đối, chạy được cả trong thư mục con).

## Tính năng

- Tạo chuyến đi, thêm/bớt thành viên bất kỳ lúc nào.
- Nhập tiền kiểu Việt: `150` hoặc `150k` = 150.000 đ, `1tr5` = 1.500.000 đ, `2tr300k` = 2.300.000 đ.
- Chia đều, chia theo số tiền cụ thể, hoặc theo suất. Bỏ người không tham gia khỏi từng khoản.
- Chốt sổ với **số lần chuyển khoản ít nhất** (tối ưu tuyệt đối khi nhóm ≤ 18 người).
- Làm tròn số tiền chuyển đến 1.000 đ (đổi được: 1 / 1.000 / 5.000 / 10.000 đ).
- Mỗi người nhập ngân hàng + STK (tuỳ chọn) → nút Copy STK, Copy nội dung và mã **VietQR** (qua `img.vietqr.io`).
- Đánh dấu "Đã chuyển" cho từng giao dịch.
- Link chia sẻ: mở ở máy khác là xem và sửa tiếp. Nếu máy bạn có bản mới hơn link, app hỏi: gộp / dùng bản trong link / giữ bản của tôi.
- Hoàn tác khi xoá, phím tắt `N` để thêm khoản chi, cài lên màn hình chính (PWA) và chạy offline.

## Cấu trúc

```
src/
  lib/money.ts      parseVnd, fmtVnd, roundTo
  lib/split.ts      chia đều / theo số tiền / theo suất (không lệch đồng nào)
  lib/settle.ts     số dư, làm tròn, tối thiểu giao dịch (DP trên bitmask)
  lib/share.ts      nén dữ liệu vào link, gộp hai bản
  lib/vietqr.ts     URL VietQR, bỏ dấu, tìm ngân hàng
  lib/types.ts      kiểu dữ liệu + kiểm tra bằng zod
  data/banks.json   danh sách ngân hàng (cập nhật: npm run update-banks)
  store/trip.ts     trạng thái (Zustand), tự lưu localStorage + cập nhật link
  components/, pages/
```

## Lưu ý

- Ai có link là xem và sửa được, kể cả số tài khoản. Không có mật khẩu.
- Mã QR cần mạng (ảnh tạo bởi img.vietqr.io, giới hạn 10 mã / 10 giây mỗi IP). Mất mạng thì vẫn dùng được nút Copy.
