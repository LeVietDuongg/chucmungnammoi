# Web chúc mừng năm mới

- `index.html`: trang người nhận mở xem
- `admin.html`: trang soạn thư (nhập tên, lá thư, 5 ảnh)
- `data/`: nội dung và ảnh của từng người, trang soạn thư tự ghi vào đây
- `assets/nhac.mp3`: nhạc nền, muốn đổi bài thì chép đè tệp mới cùng tên

Xem thử trên máy: bấm đúp vào `index.html`. 

## 1. Đưa code lên GitHub

Trên Windows: bấm đúp `day-len-github.bat`. File này tự đẩy code lên https://github.com/LeVietDuongg/chucmungnammoi và không xóa các lá thư đã đăng.

## 2. Bật web

1. Trong repo: **Settings**, rồi **Pages**.
2. Mục **Source** chọn **Deploy from a branch**. Mục **Branch** chọn `main` và `/ (root)`, bấm **Save**.
3. Đợi khoảng 1 đến 2 phút rồi mở `https://levietduongg.github.io/chucmungnammoi/`.

## 3. Tạo token để trang soạn thư được phép lưu

1. Mở https://github.com/settings/personal-access-tokens/new
2. Đặt tên và chọn ngày hết hạn.
3. **Repository access**: chọn **Only select repositories**, rồi chọn đúng repo `chucmungnammoi`.
4. **Permissions**: thêm **Contents**, đặt thành **Read and write**.
5. Bấm **Generate token** rồi chép lại. Token chỉ hiện một lần.

Token giống như mật khẩu: đừng gửi cho ai, đừng dán vào code.

## 4. Viết thư cho người khác

1. Mở `https://levietduongg.github.io/chucmungnammoi/admin.html`, dán token, bấm **Kết nối**.
2. Bấm **Viết cho người mới**, điền tên, lá thư, chọn 5 ảnh. Chạm vào gương mặt trong từng ảnh để web canh khung.
3. Bấm **Đăng lên web**, đợi khoảng 1 phút rồi chép link gửi đi.

Mỗi người có link riêng dạng `.../chucmungnammoi/?gui=thuy-trang`. Link gốc (không có `?gui=`) hiện thư của người được tích "Mở link gốc của web là thấy thư của người này".

## Cần biết

Repo Public thì ai tìm ra repo cũng xem được ảnh và thư. Hỏi người trong ảnh trước khi đăng. Xóa thư trong trang soạn thì web hết hiện, nhưng ảnh cũ vẫn còn trong lịch sử của repo; muốn xóa sạch thì xóa cả repo.
