# Lottie Scraper - Hot Reload Setup

## 🔥 Hot Reload đã được cài đặt!

Server giờ sử dụng **nodemon** để tự động reload khi có thay đổi file.

## Cách Sử Dụng

### Chạy Server với Hot Reload

```bash
npm run dev
```

Server sẽ tự động restart khi bạn chỉnh sửa:
- `server.js`
- `scraper-api.js`
- Bất kỳ file nào trong `public/` (HTML, CSS, JS)

### Các Scripts Khác

```bash
# Chạy server bình thường (không hot reload)
npm start

# Chạy scrape script
npm run scrape <URL>

# Chạy extract script
npm run extract
```

## Nodemon Configuration

File `package.json` đã được cấu hình:

```json
{
  "nodemonConfig": {
    "watch": ["server.js", "scraper-api.js", "public/**/*"],
    "ext": "js,html,css",
    "ignore": ["data/*", "node_modules/*"],
    "delay": "1000"
  }
}
```

**Watch**: Files/folders được theo dõi  
**Ext**: Extensions được theo dõi  
**Ignore**: Files/folders bị bỏ qua  
**Delay**: Thời gian chờ trước khi restart (1 giây)

## Lưu Ý

- Nodemon chỉ restart **backend server**, không reload browser
- Để reload browser, bạn cần refresh trang thủ công (F5)
- Hoặc cài thêm **browser-sync** hoặc **live-reload** cho auto browser refresh

## Dependencies

```bash
npm install --save-dev nodemon
```

Đã được cài đặt trong `devDependencies`.
