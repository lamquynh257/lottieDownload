# Hướng Dẫn Sử Dụng Lottie Downloader

## Vấn Đề: Lỗi 403 Access Denied

Khi mở trực tiếp link `https://lottie.host/VNMY2Tu4UQ.json` trong trình duyệt, bạn sẽ gặp lỗi **Access Denied** do:
- Lottie.host chặn truy cập trực tiếp
- CORS policy của trình duyệt

## Giải Pháp: Sử Dụng Công Cụ Web

### Cách 1: Chạy từ Web Server (Khuyến nghị)

1. **Cài đặt Live Server** (nếu dùng VS Code):
   ```
   - Mở VS Code
   - Cài extension "Live Server"
   - Click chuột phải vào index.html
   - Chọn "Open with Live Server"
   ```

2. **Hoặc dùng Python**:
   ```bash
   # Mở terminal tại thư mục d:\dev\JS\lottieDownload
   python -m http.server 8000
   # Sau đó mở: http://localhost:8000
   ```

3. **Hoặc dùng Node.js**:
   ```bash
   npx http-server -p 8000
   # Sau đó mở: http://localhost:8000
   ```

### Cách 2: Sử Dụng Trực Tiếp (Có thể không hoạt động)

Nếu chạy từ `file:///`, một số trình duyệt có thể chặn fetch do CORS.

## Cách Lấy File JSON

### Bước 1: Mở Công Cụ
- Mở `index.html` qua web server (xem cách 1 ở trên)

### Bước 2: Nhập URL hoặc Slug
- Dán URL: `https://lottiefiles.com/free-animation/loading-animation-blue-VNMY2Tu4UQ`
- Hoặc chỉ nhập slug: `VNMY2Tu4UQ`

### Bước 3: Click "Lấy Link"
- Công cụ sẽ tự động fetch JSON
- Hiển thị preview animation
- Tạo link download

### Bước 4: Download JSON
- **Nếu fetch thành công**: Click "Tải xuống JSON" sẽ download file trực tiếp (qua Blob URL)
- **Nếu fetch thất bại**: Copy link và dùng công cụ khác (curl, wget, Postman)

## Lưu Ý

- ✅ Công cụ hoạt động tốt nhất khi chạy từ web server
- ✅ Hỗ trợ cả slug mới và ID số cũ
- ⚠️ **Lottie.host chặn CORS** - không thể fetch trực tiếp qua JavaScript
- ⚠️ Nếu không download được, xem file `alternative-methods.html`

## Giải Pháp Khi Không Download Được

### 🎯 Phương Pháp Khuyến Nghị: Sử Dụng DevTools

1. Mở trang animation trên LottieFiles.com
2. Nhấn `F12` → tab `Network`
3. Reload trang (`Ctrl+R`)
4. Tìm file `.json` trong requests
5. Click chuột phải → `Copy response`
6. Paste vào file mới và save

### 🔧 Phương Pháp Khác

- **Download trực tiếp**: Nhiều animation cho phép download miễn phí
- **Dùng Postman/curl**: Bypass CORS bằng command-line tools
- **Xem chi tiết**: Mở file `alternative-methods.html` để xem hướng dẫn đầy đủ

## Tại Sao Không Fetch Được?

Lottie.host đã cấu hình CORS để chặn fetch từ JavaScript:
- Header `Access-Control-Allow-Origin` không được set
- Ngay cả từ Live Server vẫn bị chặn
- Chỉ có thể access qua browser hoặc command-line tools

## Ví Dụ URL Hợp Lệ

```
https://lottiefiles.com/free-animation/loading-animation-blue-VNMY2Tu4UQ
https://lottiefiles.com/animations/cat-animation-107608
https://app.lottiefiles.com/animation/95028
95028
VNMY2Tu4UQ
```
