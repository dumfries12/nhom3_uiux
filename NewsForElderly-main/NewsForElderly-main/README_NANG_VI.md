# NẮNG – Website đọc báo cho người cao tuổi

## Nội dung đã bổ sung

- 50 bài biên soạn từ các nguồn được gắn liên kết trong từng bài.
- 5 chuyên mục, mỗi chuyên mục 10 bài: Tin tức, Sức khỏe, Văn hóa, Công nghệ, Truyện lịch sử.
- Thumbnail minh họa cục bộ tại `frontend/public/images/articles/` (50 file SVG), không phụ thuộc link ảnh bên ngoài.
- Trang Truyện lịch sử hiển thị danh sách 10 bài.
- Bài viết liên quan ưu tiên các bài cùng chuyên mục.
- Tìm kiếm bằng giọng nói tiếng Việt (`vi-VN`) trên trình duyệt có hỗ trợ Web Speech API.
- TTS gửi riêng tiêu đề, mô tả và nội dung bài báo đến Backend; không gửi menu, nút bấm, thanh bên hoặc bài đề xuất.
- 6 lựa chọn giọng đọc: Nam/Nữ × Bắc/Trung/Nam.

## Chạy Frontend

Yêu cầu Node.js `20.19+` hoặc `22.12+` theo tài liệu Vite 8.

Mở Terminal tại thư mục `frontend`:

```bash
npm install
npm run dev
```

Mở địa chỉ Vite in trong Terminal (thường là `http://localhost:5173`).

## Cấu hình và chạy Text-to-Speech

TTS sử dụng Viettel AI. ZIP gốc không có API token hợp lệ, vì vậy cần tự đăng ký/được cấp token từ nhà cung cấp. Không đưa token vào mã nguồn Frontend hoặc gửi token lên GitHub.

1. Mở Terminal thứ hai tại thư mục `tts-server`.
2. Cài dependencies:

```bash
npm install
```

3. Sao chép `.env.example` thành `.env`.
4. Điền token được cấp vào `VIETTEL_TTS_TOKEN` trong file `.env`.
5. Khởi động Backend:

```bash
npm start
```

Backend mặc định chạy tại `http://127.0.0.1:3001`. Có thể kiểm tra trạng thái tại `http://127.0.0.1:3001/api/health`.

Tài liệu nhà cung cấp: https://viettelai.vn/en/tai-lieu

## Voice-to-Text

Nút micro trên ô tìm kiếm sử dụng Web Speech API với locale `vi-VN`. Tính năng phụ thuộc trình duyệt, quyền truy cập micro và kết nối mạng. Nên dùng Chrome hoặc trình duyệt Chromium tương thích, chạy website trên localhost/HTTPS và cấp quyền micro khi trình duyệt hỏi. Không phải mọi trình duyệt đều hỗ trợ SpeechRecognition.

## Ghi chú về nội dung

Các bài trong website là nội dung tiếng Việt được NẮNG biên soạn/tóm lược từ nguồn tham khảo gắn ngay trong từng bài; không phải bản sao nguyên văn toàn bộ bài của cơ quan báo chí/tổ chức. Bài tin tức có ngày nguồn; các bài kiến thức/văn hóa/lịch sử dẫn đến tài liệu nền tương ứng. Người đọc nên mở nguồn gốc để kiểm tra chi tiết, đặc biệt với chính sách và thông tin có thể thay đổi.

Bài thuộc chủ đề sức khỏe nhằm mục đích thông tin chung, không thay thế chẩn đoán hoặc hướng dẫn điều trị từ nhân viên y tế.


## Cập nhật tiếp theo từ bản demo 50 bài

- Thay emoji biểu tượng thao tác bằng bộ icon SVG thống nhất trong `frontend/src/components/Icon.jsx`.
- Ảnh thumbnail ưu tiên dùng ảnh gốc tìm thấy trên chính trang nguồn; nếu ảnh nguồn không có hoặc không phản hồi, component `ArticleImage.jsx` tự chuyển về SVG dự phòng trong `frontend/public/images/articles`.
- Các nguồn WHO và UNESCO trong bộ dữ liệu hiện tại là trang thông tin dạng văn bản / bị chặn xác minh ảnh, vì vậy những bài đó vẫn giữ ảnh dự phòng thay vì gắn ảnh không đúng nguồn.
- Đã khai báo `@lichta/core` phiên bản `^3.0.1` trong dependencies để sửa lỗi import `LichTa` khi cài mới.
- Không hiển thị dòng ghi nguồn ảnh hoặc liên kết nguồn bài viết trên trang đọc; metadata nguồn vẫn được giữ trong dữ liệu dự án.

Chạy frontend từ thư mục `frontend` bằng `npm install` rồi `npm run dev`.


## Cập nhật giao diện icon và thumbnail

- Các biểu tượng chức năng dùng bộ SVG nội bộ thống nhất, không dùng emoji làm icon.
- Ảnh bài liên quan cũng đi qua `ArticleImage` để có xử lý ảnh dự phòng.
- 27/50 bài hiện có URL ảnh gốc xác định được từ trang nguồn. 23 bài còn lại giữ ảnh dự phòng vì trang nguồn dạng fact sheet không có thumbnail bài riêng hoặc trang nguồn chặn truy cập tự động; không tự gán ảnh của bài khác.
- Liên kết nguồn ảnh/bài gốc không hiển thị trên trang đọc; thông tin nguồn vẫn lưu trong dữ liệu bài viết để quản trị và đối chiếu.
- `@lichta/core` đã khai báo trong dependencies để tránh lỗi thiếu module lịch âm.
