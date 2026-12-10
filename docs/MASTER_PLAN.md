# MASTER PLAN DỰ ÁN - 2026 (Bản chốt chính thức)
**Đề tài:** Hệ thống Gọi món qua mã QR tại bàn cho Quán Cà phê / Nhà hàng  
**Nguồn:** Sheet `TỔNG THỂ DỰ ÁN` — `HKT - MASTER PLAN DỰ ÁN - 2026.xlsx`  
**Thành viên nhóm:** Châu Tuấn Kiệt, Trần Nhật Tân, Nguyễn Văn Hiếu  
**Tổng khối lượng:** 14 đầu việc | 204 giờ | Timeline: `9/12 - 30/12`

---

## Ghi chú Công nghệ & Môi trường phát triển

- **Ngôn ngữ lập trình:** JavaScript (ES6+), HTML5, CSS3 (không sử dụng TypeScript).
- **Framework & Thư viện:** ReactJS (khởi tạo bằng Vite), Tailwind CSS v4, React Router DOM (định tuyến & phân quyền), Zustand (quản lý trạng thái), Lucide React (biểu tượng), `qrcode.react` (sinh mã QR bàn), Recharts (biểu đồ doanh thu), `react-hot-toast` (thông báo & cơ chế Undo 5s).
- **Đồng bộ Real-time:** Sử dụng `BroadcastChannel` mô phỏng đồng bộ đa tab tức thời (thiết kế sẵn lớp service để nâng cấp lên `Socket.io`/Firebase).
- **Môi trường & Công cụ:** Node.js (LTS) + npm, ESLint kiểm soát lỗi code, trình duyệt Chrome/Edge (DevTools kiểm thử giao diện Mobile-first).
- **Quản lý mã nguồn:** Git & GitHub ([github.com/CD-PY/UDW](https://github.com/CD-PY/UDW)) theo quy trình nhánh `main` → `dev` → `feat/*`.

---

## Giai đoạn 1 (1.0): Khởi Tạo

| STT | Chức năng | Chi tiết | Mô tả | Thành viên | Thời gian (giờ) | Timeline | Tiến độ - Trạng thái |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | Quản lý tài khoản & Phân quyền | Đăng nhập (Email/SĐT/Google), quên mật khẩu, quản lý hồ sơ, tạo tài khoản nhân viên, phân quyền (Khách hàng / Quản lý / Admin). | Cho phép chủ quán tạo tài khoản nhân viên, phân tách quyền truy cập giữa khách đặt món với bộ phận vận hành. | Châu Tuấn Kiệt | 12 | 9/12 - 9/12 | Đang xử lý |
| 2 | Trang chủ & Khám phá thực đơn | Danh mục món ăn, bộ lọc (giá, loại món, bán chạy), thanh tìm kiếm theo từ khóa, danh sách món nổi bật / combo ưu đãi. | Giúp khách hàng duyệt thực đơn trực quan, tìm nhanh món ăn theo nhu cầu hoặc ngân sách. | Châu Tuấn Kiệt | 12 | 9/12 - 10/12 | Chờ Xác nhận |
| 3 | Chi tiết món & Tùy chỉnh (Topping) | Hình ảnh, giá, mô tả nguyên liệu, chọn kích cỡ (Size), mức đường/đá, chọn thêm topping, ô ghi chú riêng cho bếp. | Cho phép cá nhân hóa từng món ăn trong cùng một đơn hàng và tự động cộng dồn giá theo tùy chọn đi kèm. | Trần Nhật Tân | 12 | 9/12 - 30/12 | Đang xử lý |
| 4 | Đặt hàng & Thanh toán | Thanh toán đa phương thức. | Xử lý giao dịch thanh toán an toàn. | Nguyễn Văn Hiếu | 24 | 9/12 - 13/12 | Đã xử lý |
| 5 | Theo dõi & Lịch sử đơn hàng | Xem lại đơn cũ. | Hỗ trợ hủy đơn khi chưa chế biến và tái đặt món chỉ với một thao tác. | Châu Tuấn Kiệt | 12 | 11/12 - 11/12 | Đang xử lý |
| 6 | Quét QR & Phiên bàn (Table Session) | Kiểm tra bàn hợp lệ, tự động mở phiên mới hoặc tham gia chung phiên bàn đang có mà không cần đăng nhập. | Cho phép nhiều khách ngồi cùng một bàn quét QR đặt chung một hóa đơn và tự khóa phiên sau khi thanh toán xong. | Châu Tuấn Kiệt | 12 | 12/12 - 20/12 | Đang xử lý |

---

## Giai đoạn 2 (2.0): Bổ sung

| STT | Chức năng | Chi tiết | Mô tả | Thành viên | Thời gian (giờ) | Timeline | Tiến độ - Trạng thái |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| 7 | Đánh giá, Hỏi đáp & Hỗ trợ khách hàng | Chấm điểm 1–5 sao, nút liên hệ nhanh. | Thu thập phản hồi chất lượng món ăn, hiển thị độ uy tín cho khách mới và hỗ trợ xử lý sự cố phục vụ tại bàn kịp thời. | Trần Nhật Tân | 12 | 14/12 - 20/12 | Chờ Xác nhận |
| 8 | Điều phối bếp (KDS) & Báo cáo doanh thu | Màn hình hiển thị phiếu món cho bếp theo thứ tự ưu tiên, thống kê doanh thu theo ngày/tháng, top món bán chạy, tỷ lệ hủy đơn. | Tối ưu tốc độ ra món tại bếp giờ cao điểm và cung cấp biểu đồ trực quan giúp chủ quán theo dõi hiệu quả kinh doanh. | Nguyễn Văn Hiếu | 12 | 14/12 - 20/12 | Chờ Xác nhận |
| 9 | Khuyến mãi, Voucher & Combo | Tạo mã giảm giá (% hoặc tiền mặt), điều kiện đơn tối thiểu, thiết lập Combo tiết kiệm và gợi ý món ăn kèm (Upsell). | Kích thích khách đặt thêm món theo nhóm/combo và tự động kiểm tra điều kiện áp dụng mã ưu đãi tại giỏ hàng. | Trần Nhật Tân | 12 | 14/12 - 20/12 | Chờ Xác nhận |
| 10 | Đồng bộ Real-time | Tích hợp `BroadcastChannel` (hoặc `Socket.io`/Firebase) để bắn sự kiện tức thời khi có đơn mới, bếp đổi trạng thái món, báo hết hàng hoặc khách gọi tính tiền. | Đảm bảo màn hình Khách, Bếp (KDS) và Thu ngân tự động cập nhật dữ liệu ngay lập tức mà không cần tải lại trang. | Nguyễn Văn Hiếu | 12 | 14/12 - 17/12 | Chờ Xác nhận |
| 11 | Sơ đồ bàn (Table Map) & Tạo mã QR | Hiển thị sơ đồ bàn theo màu trạng thái (Trống, Đang phục vụ, Gọi hỗ trợ, Chờ thanh toán), chuyển/gộp bàn, tự động tạo và tải mã QR cho từng bàn (`qrcode.react`), quản lý thực đơn (thêm/sửa/xóa món, cập nhật hết hàng). | Giúp nhân viên nắm bắt tình trạng quán trực quan và giúp chủ quán dễ dàng in mã QR đặt tại bàn. | Châu Tuấn Kiệt | 12 | 14/12 - 18/12 | Chờ Xác nhận |

---

## Giai đoạn 3 (3.0): Hoàn thiện

| STT | Chức năng | Chi tiết | Mô tả | Thành viên | Thời gian (giờ) | Timeline | Tiến độ - Trạng thái |
| :---: | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| 12 | Khách hàng thân thiết & Tích điểm | Tích điểm theo giá trị đơn hàng, phân hạng thành viên (Bạc/Vàng/Kim cương), đổi điểm lấy món miễn phí hoặc voucher. | Tăng tỷ lệ khách hàng quay lại đặt món định kỳ thông qua cơ chế tích lũy và đổi thưởng. | Châu Tuấn Kiệt | 12 | 21/12 - 30/12 | Chờ Xác nhận |
| 13 | AI hỗ trợ gộp đơn thông minh | AI tạo link đặt đơn nhóm tại bàn tự động tách hóa đơn từng người; AI gợi ý gom các món giống nhau từ nhiều bàn để bếp nấu gộp mẻ giờ cao điểm. | Giảm chi phí giao hàng nhờ gom đơn trùng khu vực/thời gian, hỗ trợ nhóm văn phòng đặt chung nhanh chóng và giúp bếp nấu gộp mẻ hiệu quả. | Cả nhóm | 12 | 21/12 - 30/12 | Chờ Xác nhận |
| 14 | Kiểm thử luồng & Xử lý ngoại lệ | Test thực tế các ca: nhiều người cùng quét 1 bàn, gọi thêm món nhiều đợt, bếp báo hết món đột ngột, hủy món khi chưa làm, hiển thị mobile. | Đảm bảo hệ thống chạy ổn định, không phát sinh lỗi nghiệp vụ khi demo và bảo vệ đồ án. | Cả nhóm | 36 | 26/12 - 30/12 | Chờ Xác nhận |
