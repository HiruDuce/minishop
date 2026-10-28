# MiniShop - Hệ Thống Thương Mại Điện Tử Mini

Hệ thống thương mại điện tử fullstack được xây dựng theo chuẩn kiến trúc phân lớp doanh nghiệp (dựa trên khuôn mẫu ITJobs). Dự án bao gồm Backend phát triển trên nền tảng **NestJS 11 + Prisma 6 + PostgreSQL 17 + Redis 7 + BullMQ 11** và Frontend với **Vite 8 React 19 + Ant Design v5 + ProComponents + Redux Toolkit**, hỗ trợ đầy đủ luồng quản trị viên (Admin) và người mua hàng (Client), tích hợp các giải pháp phòng chống tranh chấp dữ liệu (concurrency) và xử lý giao dịch tin cậy.

---

## 1. Tài Khoản Demo (Dữ Liệu Seed)

Hệ thống được khởi tạo sẵn 3 tài khoản tương ứng với 3 vai trò và phân quyền (RBAC). Mật khẩu mặc định được đồng bộ từ biến môi trường `ADMIN_PASSWORD` (mặc định trong `.env.example` là `admin@123456`), riêng email của Admin lấy từ `ADMIN_EMAIL`:

| Vai trò | Email | Mật khẩu | Quyền hạn |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (ADMIN)** | `admin@minishop.local` | `admin@123456` | Toàn quyền trên mọi module hệ thống (Permissions, Roles, Users, Categories, Products, Orders) |
| **Nhân viên (STAFF)** | `staff@minishop.local` | `admin@123456` | Quản lý Danh mục, Sản phẩm, xem và chuyển trạng thái Đơn hàng |
| **Khách hàng (CUSTOMER)** | `customer@minishop.local` | `admin@123456` | Xem sản phẩm, quản lý giỏ hàng, sổ địa chỉ, đặt hàng và thanh toán |

*(Ghi chú: Tài khoản ADMIN đọc từ cấu hình `ADMIN_EMAIL` và `ADMIN_PASSWORD` trong file `.env` khi hệ thống khởi tạo lần đầu).*

---

## 2. Sơ Đồ Kiến Trúc Hệ Thống

```mermaid
flowchart TD
    subgraph Client["Trình Duyệt Khách Hàng / Quản Trị"]
        UI["React 19 + Ant Design v5\n(Redux Toolkit + Axios)"]
    end

    subgraph Gateway["Cổng Reverse Proxy"]
        Nginx["Nginx Alpine (Cổng 3000 / 80)\nProxy /api/ & /images/ -> Backend"]
    end

    subgraph Application["Tầng Ứng Dụng (NestJS 11)"]
        Guard["JWT / RBAC Guard"]
        Modules["Modules: Auth, Users, Roles,\nCategories, Products, Orders, Addresses"]
        Worker["BullMQ Worker\n(Order Expiration Consumer)"]
    end

    subgraph Storage["Tầng Dữ Liệu & Hàng Đợi"]
        PG[("PostgreSQL 17\n(Prisma ORM + CHECK Constraints + Unique Idempotency)")]
        Redis[("Redis 7\n(Cache-aside Sản Phẩm & BullMQ Queues)")]
        Mail["Mailpit\n(Mock SMTP & Webmail UI)"]
    end

    UI -->|HTTP / SPA Routing| Nginx
    Nginx -->|Proxy HTTP Requests| Application
    Modules --> Guard
    Modules -->|CRUD & Interactive Transactions| PG
    Modules -->|Cache-Aside Sản Phẩm| Redis
    Modules -->|Push Delayed Expiration & Mail Jobs| Redis
    Redis -->|Consume Expiration Jobs| Worker
    Worker -->|Auto Cancel & Restock| PG
    Modules -->|Send Welcome & Order Mails| Mail
```

---

## 3. Bài Toán Khó Và Cách Giải

Hệ thống giải quyết 5 bài toán kinh điển trong thương mại điện tử và xử lý giao dịch đồng thời (concurrency):

### 3.1. Bán Vượt Tồn Kho (Concurrency Overbooking)
- **Vấn đề:** Khi nhiều người dùng cùng bấm đặt hàng mua một sản phẩm vào cùng một thời điểm mà số lượng tồn kho chỉ còn ít hơn tổng nhu cầu, nếu chỉ kiểm tra tồn kho bằng `SELECT` thông thường trước khi trừ (`race condition`), nhiều giao dịch sẽ cùng đọc được số lượng cũ và xác nhận thành công, dẫn đến tồn kho bị âm (`negative stock`).
- **Cách giải:**
  1. **Tránh Deadlock:** Danh sách mặt hàng trong đơn được sắp xếp theo thứ tự `productId` tăng dần trước khi thực hiện giao dịch, đảm bảo mọi giao dịch đồng thời đều khóa tài nguyên theo cùng một trình tự nhất định.
  2. **Trừ kho nguyên tử có điều kiện:** Thao tác trừ tồn kho được thực hiện trong Prisma Interactive Transaction (`$transaction`) qua câu lệnh conditional update:
     `prisma.product.updateMany({ where: { id: item.productId, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } })`.
     Nếu `count === 0` (nghĩa là tồn kho hiện tại nhỏ hơn số lượng yêu cầu), service lập tức ném ngoại lệ `BadRequestException` ("Sản phẩm ... không đủ tồn kho"), transaction tự động ROLLBACK toàn bộ.
  3. **Chốt chặn DB:** Ràng buộc cơ sở dữ liệu `ALTER TABLE "products" ADD CONSTRAINT "products_stock_check" CHECK ("stock" >= 0)` đóng vai trò lớp bảo vệ cuối cùng.
- **Test chứng minh:** Test case 1 trong `backend/src/orders/orders.db-spec.ts`: Mô phỏng 10 đơn hàng khác key cùng gửi đồng thời mua 1 sản phẩm khi tồn kho chỉ còn 5 chiếc. Kết quả kiểm thử: đúng 5 request thành công, 5 request bị từ chối với mã lỗi 400, tồn kho cuối cùng dừng chính xác ở 0 và database chỉ lưu đúng 5 đơn.

### 3.2. Đặt Hàng Trùng Lặp (Idempotent Orders)
- **Vấn đề:** Sự cố gián đoạn mạng, trễ timeout hoặc người dùng click liên tiếp nhiều lần vào nút "Đặt hàng" có thể gửi nhiều request giống hệt nhau lên server, tạo ra nhiều đơn trùng lặp và trừ kho nhiều lần cho cùng một lượt mua.
- **Cách giải:**
  1. Frontend khởi tạo một khóa Idempotency duy nhất bằng `useRef(crypto.randomUUID())` khi người dùng mở trang thanh toán và gửi kèm trong header HTTP `Idempotency-Key`. Nút đặt hàng hiển thị trạng thái `loading` và bị vô hiệu hóa trong khi request đang xử lý; nếu gặp sự cố mạng phải thử lại, key cũ được giữ nguyên.
  2. Bảng `Order` trong database áp dụng ràng buộc duy nhất: `@@unique([userId, idempotencyKey])`.
  3. Khi một request trùng lặp gửi tới, thao tác insert của Prisma vi phạm ràng buộc unique và kích hoạt mã lỗi `P2002`. Backend bắt lỗi này (`err.code === 'P2002'`) và tự động truy vấn trả về đơn hàng đã được tạo thành công trước đó mà không trừ tồn kho thêm lần nào.
- **Test chứng minh:** Test case 2 trong `backend/src/orders/orders.db-spec.ts`: Gửi 5 request đồng thời với cùng một `idempotencyKey`. Kết quả: cả 5 request đều trả về cùng một mã `order.id`, database chỉ tồn tại duy nhất 1 đơn hàng và tồn kho chỉ bị trừ đúng 1 lần.

### 3.3. Máy Trạng Thái Đơn Hàng (Order State Machine)
- **Vấn đề:** Trạng thái đơn hàng có thể bị chuyển đổi sai quy trình (nhảy cóc trạng thái hoặc can thiệp không hợp lệ, ví dụ: đơn đang `PENDING` bị chuyển thành `DELIVERED`, hoặc đơn đã `CANCELLED` lại cho phép thanh toán `PAID`).
- **Cách giải:**
  1. Triển khai máy trạng thái nghiêm ngặt qua ma trận `ORDER_TRANSITIONS`:
     - `PENDING` $\rightarrow$ `PAID`, `CANCELLED`
     - `PAID` $\rightarrow$ `SHIPPING`, `CANCELLED`
     - `SHIPPING` $\rightarrow$ `DELIVERED` *(không cho phép hủy khi đang giao)*
     - `DELIVERED` $\rightarrow$ (trạng thái kết thúc - terminal)
     - `CANCELLED` $\rightarrow$ (trạng thái kết thúc - terminal)
  2. Mọi yêu cầu cập nhật trạng thái nằm ngoài danh sách chuyển dịch hợp lệ đều bị từ chối với mã lỗi `400 Bad Request`.
  3. Khi một đơn hàng chuyển sang `CANCELLED` (do khách hủy, nhân viên hủy, hoặc quá hạn), toàn bộ số lượng sản phẩm trong đơn được tự động hoàn trả lại tồn kho (`restock`) bên trong database transaction và ghi nhận lịch sử vào bảng `OrderStatusHistory`.
- **Test chứng minh:**
  - `backend/src/orders/order-status.spec.ts`: Kiểm tra ma trận chuyển đổi trạng thái hợp lệ và bất hợp lệ.
  - Test case 3 trong `backend/src/orders/orders.db-spec.ts`: Tạo đơn PENDING mua 2 sản phẩm (kho từ 5 giảm còn 3), sau đó hủy đơn; kết quả tồn kho được phục hồi chính xác từ 3 về 5 và bảng `OrderStatusHistory` ghi nhận đúng 2 dòng chuyển trạng thái.

### 3.4. Tự Động Hết Hạn Thanh Toán (Order Expiration via BullMQ)
- **Vấn đề:** Đơn hàng thanh toán trước (trạng thái `PENDING`) giữ chỗ tồn kho trong kho. Nếu người mua không tiến hành thanh toán, tồn kho bị giam vô hạn định, ngăn cản khách hàng khác mua sắm.
- **Cách giải:**
  1. Khi đơn hàng được tạo, hệ thống tính toán thời điểm hết hạn `expiresAt` (mặc định sau 15 phút, cấu hình qua `ORDER_EXPIRE_MINUTES`) và lập tức đưa một job hoãn lại (delayed job) vào hàng đợi BullMQ `orders` với khoảng thời gian delay tương ứng.
  2. BullMQ Worker (`OrdersProcessor`) lắng nghe và xử lý job `expire` khi đến hạn: kiểm tra trạng thái đơn hàng trong DB, nếu vẫn là `PENDING` thì nguyên tử chuyển trạng thái sang `CANCELLED` với ghi chú `'Hết hạn thanh toán'`, đồng thời hoàn trả tồn kho sản phẩm về DB.
  3. Nếu đơn hàng đã được thanh toán (`PAID`), worker nhận thấy trạng thái không còn là `PENDING` nên bỏ qua mà không hủy đơn hay thay đổi kho.
- **Test chứng minh:** Test case 4 trong `backend/src/orders/orders.db-spec.ts`: Tạo đơn hàng rồi thanh toán sang `PAID`, sau đó kích hoạt `OrdersProcessor.process({ name: 'expire' })`. Kết quả: job hoàn thành êm thấm không ném lỗi, đơn hàng vẫn giữ nguyên trạng thái `PAID` và tồn kho không bị hoàn trả sai.

### 3.5. Tranh Chấp Giữa Thanh Toán Và Hết Hạn (Payment vs Expiration Race Condition)
- **Vấn đề:** Xảy ra race condition tại đúng thời khắc đơn hàng vừa hết hạn: Khách hàng ấn nút thanh toán giả lập đồng thời với lúc worker của BullMQ đang thực hiện hủy đơn quá hạn.
- **Cách giải:**
  1. Cả luồng thanh toán (`ordersService.pay`) và luồng hủy tự động của worker (`ordersProcessor.process`) đều thực hiện trong database transaction kiểm tra điều kiện trạng thái:
     `UPDATE "orders" SET "status" = 'PAID' WHERE "id" = :id AND "status" = 'PENDING'`.
  2. Nếu worker hủy trước, lệnh thanh toán của khách hàng nhận lỗi `409 Conflict` ("Đơn hàng vừa được cập nhật bởi thao tác khác, vui lòng tải lại"). Nếu đơn đã quá `expiresAt`, thanh toán bị chặn với lỗi `400 Bad Request` ("Đơn hàng đã hết hạn thanh toán").
  3. Nếu thanh toán hoàn tất trước, worker kiểm tra thấy trạng thái không còn là `PENDING` nên dừng lại (idempotent / no-op).
  4. Phía giao diện (Frontend): Đồng hồ đếm ngược hiển thị thời gian còn lại theo thời gian thực; khi hết giờ đếm ngược, trang tự động làm mới sau 3 giây để cập nhật trạng thái mới nhất từ server; xử lý mã lỗi 409 bằng thông báo thân thiện và tải lại đơn hàng.
- **Test chứng minh:** Test case 5 trong `backend/src/orders/orders.db-spec.ts`: Chạy đồng thời `ordersService.pay` và `ordersProcessor.process` cho cùng một đơn hàng bằng `Promise.allSettled`. Kết quả: Đúng 1 bên thành công, trạng thái cuối cùng chỉ có thể là `PAID` (tồn kho trừ 1) hoặc `CANCELLED` (tồn kho hoàn đủ), và bảng `OrderStatusHistory` có đúng 2 dòng chuyển trạng thái.

---

## 4. Hướng Dẫn Khởi Chạy Bằng Docker (Khuyến Nghị)

Toàn bộ hệ thống (PostgreSQL, Redis, Mailpit, Backend NestJS và Frontend Nginx) đã được đóng gói sẵn sàng trong Docker Compose:

### Bước 1: Chuẩn bị biến môi trường
```bash
cp backend/.env.example backend/.env
```

### Bước 2: Khởi động hệ thống
```bash
docker compose up -d --build
```

### Bước 3: Truy cập các dịch vụ
- **Giao diện người dùng & Admin (Frontend):** [http://localhost:3000](http://localhost:3000)
- **Backend API Server:** [http://localhost:8000](http://localhost:8000)
- **Tài liệu Swagger API:** [http://localhost:8000/swagger](http://localhost:8000/swagger)
- **Mailpit Web UI (Kiểm tra email xác nhận/đơn hàng):** [http://localhost:8025](http://localhost:8025)
- **PostgreSQL Database:** Cổng host `5433` (được chuyển tiếp vào cổng `5432` trong container)

*(Khi khởi động lần đầu, container Backend sẽ tự động chạy `npx prisma migrate deploy` và tự động khởi tạo dữ liệu mẫu nếu biến `SHOULD_INIT=true`).*

---

## 5. Hướng Dẫn Khởi Chạy Cục Bộ (Không Dùng Docker)

### Yêu cầu môi trường:
- Node.js phiên bản 22+
- PostgreSQL 17 (cổng 5433 hoặc 5432 theo cấu hình `.env`)
- Redis 7 (cổng 6379)
- Mailpit (cổng 1025 và 8025)

### 1. Khởi chạy Backend
```bash
cd backend
npm install
cp .env.example .env

# Chạy migration đồng bộ cơ sở dữ liệu
npx prisma migrate dev

# Chạy ứng dụng chế độ phát triển (tự động seed dữ liệu mẫu khi SHOULD_INIT=true và DB còn trống)
npm run start:dev
```

### 2. Khởi chạy Frontend
```bash
cd frontend
npm install
npm run dev
```
Mở trình duyệt tại địa chỉ hiển thị bởi Vite (mặc định là `http://localhost:5173`).

---

## 6. Hướng Dẫn Chạy Kiểm Thử (Testing)

Dự án có bộ test tự động toàn diện bao gồm Unit test và Concurrency Database Integration test:

```bash
cd backend

# Chạy Unit test
npm test

# Chạy Database Integration test & Concurrency test (yêu cầu PostgreSQL test DB đang chạy)
npm run test:db
```

Kiểm tra biên dịch Frontend:
```bash
cd frontend
npm run build
```

---

## 7. Các Hạn Chế Đã Biết (Known Limitations)

1. **Một phiên đăng nhập cho mỗi tài khoản:**
   Hệ thống lưu trữ 1 hash `refreshToken` duy nhất cho mỗi user trong cơ sở dữ liệu để thực hiện xoay vòng token an toàn. Do đó, việc đăng nhập trên một thiết bị hoặc trình duyệt mới sẽ tự động đăng xuất phiên cũ.
2. **Lưu trữ tập tin hình ảnh cục bộ:**
   Tập tin hình ảnh sản phẩm được tải lên và lưu trực tiếp trong thư mục tĩnh của máy chủ (`backend/public/images/`). Trong môi trường phân tán đa máy chủ (multi-instance), cần chuyển sang tích hợp Object Storage đám mây như AWS S3 hoặc Cloudinary.
3. **Độ trễ bộ nhớ đệm sản phẩm (Cache Invalidation):**
   Danh sách sản phẩm phía Client áp dụng cơ chế Cache-Aside trên Redis với TTL tối đa 30 giây (`CACHE_TTL = 30`). Các thao tác cập nhật sản phẩm có thể mất tối đa 30 giây để phản ánh phía client nếu không purge cache chủ động.
4. **Phụ thuộc tính bền vững của Redis đối với BullMQ:**
   Hàng đợi các job hết hạn đơn hàng lưu trữ trên Redis. Nếu Redis gặp sự cố tắt đột ngột mà không cấu hình cơ chế ghi đĩa AOF (Append-Only File) hoặc Snapshot RDB định kỳ, các job hết hạn đang hoãn lại có nguy cơ bị gián đoạn (đơn có thể giữ PENDING, tuy nhiên thao tác thanh toán vẫn được bảo vệ an toàn nhờ kiểm tra `expiresAt <= now` trực tiếp trong database lúc thanh toán).
