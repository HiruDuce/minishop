# Khuôn mẫu dự án (rút ra từ ITJobs)

Tài liệu này ghi lại **tech stack, cấu trúc thư mục và cách tổ chức code** của dự án ITJobs, để dự án mới làm theo đúng khuôn đó: mở bất kỳ dự án nào cũng biết file nào nằm ở đâu, sửa chỗ nào.

- Ghi theo code ngày 27/10/2026. Phần frontend gồm cả phần giao diện đang làm dở chưa commit.
- Ví dụ code dùng một module giả tên **Product** (sản phẩm). Khi làm dự án mới, đổi `Product` / `products` thành tên thật.
- Muốn AI (Claude, Antigravity) làm theo khuôn này: chép file vào gốc dự án mới với tên `ARCHITECTURE.md` và dặn AI đọc trước khi code.

---

## 1. Toàn cảnh

```
Trình duyệt
   │  mọi request đều gọi đường dẫn tương đối /api/v1/...
   ▼
Frontend: React + Vite + Ant Design
   │  /api và /images được chuyển tiếp sang backend:
   │    - lúc dev:      Vite proxy (vite.config.ts)
   │    - chạy Docker:  Nginx (nginx.conf)
   │    - chạy thật:    Vercel rewrites (vercel.json)
   ▼
Backend: NestJS (REST API, tiền tố /api/v1, tài liệu Swagger ở /swagger)
   ├──► MongoDB (Mongoose): dữ liệu chính
   ├──► Redis (ioredis): cache, khóa đăng nhập sai nhiều lần, hàng đợi BullMQ
   └──► SMTP (Nodemailer): gửi email qua hàng đợi
```

**Quyết định quan trọng nhất:** frontend và backend nhìn từ trình duyệt là **cùng một địa chỉ** (nhờ proxy). Nhờ vậy:
- Cookie refresh token (`SameSite=Strict`, `HttpOnly`) hoạt động bình thường.
- Không cần cấu hình CORS.
- Frontend không cần biến môi trường chứa địa chỉ backend.

---

## 2. Tech stack

### Backend (`backend/`)

| Nhóm | Công nghệ | Phiên bản | Dùng để |
|---|---|---|---|
| Nền tảng | Node.js | 22 | Chạy JavaScript phía server |
| Framework | NestJS | 11 | Chia code theo module, controller, service |
| Ngôn ngữ | TypeScript | 5 | Có kiểu dữ liệu, bắt lỗi lúc build |
| Cơ sở dữ liệu | MongoDB + Mongoose (`@nestjs/mongoose`) | Mongo 7, Mongoose 8 | Lưu dữ liệu, định nghĩa schema |
| Kiểm tra dữ liệu vào | `class-validator`, `class-transformer` | 0.15 / 0.5 | Kiểm tra body và query qua DTO |
| Xác thực | `@nestjs/passport`, `passport-local`, `passport-jwt`, `@nestjs/jwt` | 11 | Đăng nhập, JWT access token và refresh token |
| Mã hóa mật khẩu | `bcryptjs` | 3 | Băm mật khẩu |
| Bảo mật HTTP | `helmet`, `cookie-parser` | 8 / 1.4 | Header an toàn, đọc cookie |
| Tài liệu API | `@nestjs/swagger` | 11 | Trang `/swagger` tự sinh từ code |
| Redis | `ioredis` | 6 | Cache, đếm số lần đăng nhập sai |
| Hàng đợi | `bullmq`, `@nestjs/bullmq` | 6 / 12 | Gửi email nền, tự thử lại |
| Email | `nodemailer`, `handlebars` | 10 / 4.7 | Gửi email theo mẫu `.hbs` |
| Biến môi trường | `@nestjs/config` | 4 | Đọc file `.env` |
| Chạy dev nhanh | `@swc/core`, `@swc/cli` | 1.16 | `nest start -b swc -w` |
| Test | Jest + `ts-jest` | 29 | File `*.spec.ts` |
| Định dạng code | ESLint 8 + Prettier 3 | | Nháy đơn, có dấu phẩy cuối |

### Frontend (`frontend/`)

| Nhóm | Công nghệ | Phiên bản | Dùng để |
|---|---|---|---|
| Thư viện giao diện | React | 19 | Dựng giao diện |
| Công cụ build | Vite + `@vitejs/plugin-react-swc` | 8 | Chạy dev, build ra file tĩnh |
| Ngôn ngữ | TypeScript | ~6.0 | Có kiểu dữ liệu |
| Bộ component | Ant Design (`antd`) + `@ant-design/icons` | 5 / 6 | Nút, form, bảng, modal... |
| Component trang quản trị | `@ant-design/pro-components` | 2.8 | `ProTable`, `DrawerForm`, `ProLayout` |
| Vá antd cho React 19 | `@ant-design/v5-patch-for-react-19` | 1 | Import 1 dòng đầu `main.tsx` |
| Điều hướng | `react-router` | 7 | `createBrowserRouter`, layout lồng nhau |
| State toàn cục | Redux Toolkit + `react-redux` | 2 / 9 | Chỉ lưu thông tin đăng nhập |
| Gọi API | `axios` + `async-mutex` | 1.20 / 0.5 | Interceptor gắn token, refresh khi gặp 401 |
| Ngày giờ | `dayjs` | 1.11 | Định dạng ngày, "3 ngày trước" |
| Soạn thảo HTML | `react-quill-new` | 3.8 | Ô mô tả có định dạng |
| Chống XSS | `dompurify` | 3 | Làm sạch HTML trước khi hiển thị |
| CSS | SCSS (`sass-embedded`) + CSS Modules | | `global.scss` và `*.module.scss` |

### Hạ tầng

| Thành phần | Công nghệ |
|---|---|
| Đóng gói | Docker, Docker Compose (mongo, redis, mailpit, backend, frontend) |
| Máy chủ web cho frontend trong Docker | Nginx (alpine) |
| CI | GitHub Actions: `npm ci`, test, build cho cả backend và frontend |
| Chạy thật | Frontend: Vercel · Backend: Render (build từ Dockerfile) · DB: MongoDB Atlas · Redis: Render Key Value · Email: Brevo SMTP cổng 2525 |
| Email khi dev | Mailpit (hộp thư giả, xem ở `http://localhost:8025`) |

---

## 3. Cấu trúc thư mục toàn dự án

```
du-an/
├── backend/                 NestJS API
├── frontend/                React + Vite
├── .github/workflows/ci.yml CI
├── docker-compose.yml       Chạy cả hệ thống bằng 1 lệnh
├── .gitignore
└── README.md
```

- Hai thư mục **độc lập**: mỗi bên có `package.json`, `node_modules`, `Dockerfile` riêng. Gốc dự án không có `package.json`.
- `.gitignore` bỏ qua: `node_modules/`, `dist/`, `.env`, file log, và các thư mục công cụ AI (`.claude/`, `.agent/`, `.handoff/`, `AGENTS.md`...).

---

## 4. Backend

### 4.1. Cấu trúc `backend/`

```
backend/
├── src/
│   ├── main.ts                  Khởi động app, cấu hình toàn cục
│   ├── app.module.ts            Module gốc: nối Config, Mongo, BullMQ và mọi module
│   ├── seed-runner.ts           Script chạy riêng để thêm dữ liệu mẫu
│   │
│   ├── core/                    Đồ dùng chung, không thuộc nghiệp vụ nào
│   │   ├── base.schema.ts           Trường kiểm toán + xóa mềm cho mọi bảng
│   │   ├── soft-delete.plugin.ts    Tự lọc bản ghi đã xóa + hàm softDelete()
│   │   ├── paginate.ts              PaginationQueryDto, paginate(), escapeRegex()
│   │   ├── transform.interceptor.ts Bọc mọi response thành { statusCode, message, data }
│   │   └── redis.ts                 Kết nối Redis dùng chung (null nếu không có)
│   │
│   ├── decorator/
│   │   └── customize.ts         @Public, @SkipPermission, @ResponseMessage, @User, IUser
│   │
│   ├── auth/                    Đăng nhập, đăng ký, refresh, đăng xuất, guard toàn cục
│   │   ├── auth.module.ts / auth.controller.ts / auth.service.ts
│   │   ├── local.strategy.ts        Kiểm tra email + mật khẩu (+ khóa sau 5 lần sai)
│   │   ├── jwt.strategy.ts          Giải mã JWT, nạp danh sách quyền
│   │   ├── local-auth.guard.ts
│   │   ├── jwt-auth.guard.ts        Guard toàn cục: kiểm tra token + quyền
│   │   ├── jwt-auth.guard.spec.ts   Test hàm hasPermission
│   │   └── dto/register.dto.ts
│   │
│   ├── users/  roles/  permissions/     Phân quyền RBAC
│   ├── companies/  jobs/  resumes/      Nghiệp vụ
│   │   └── (mỗi module có đúng 5 file, xem mục 4.5)
│   │
│   ├── files/                   Upload file
│   │   ├── files.controller.ts / files.module.ts
│   │   ├── storage.service.ts       Lớp trừu tượng + bản lưu ổ đĩa
│   │   └── dto/upload-file.dto.ts
│   │
│   ├── mail/                    Email qua hàng đợi
│   │   ├── mail.module.ts
│   │   ├── mail.service.ts          send() đưa vào hàng đợi, deliver() gửi thật
│   │   ├── mail.processor.ts        Worker BullMQ
│   │   └── templates/*.hbs          Mẫu email
│   │
│   └── databases/               Tạo dữ liệu ban đầu
│       ├── databases.module.ts
│       ├── databases.service.ts     Chạy lúc khởi động nếu SHOULD_INIT=true
│       └── seed-data.ts             Danh sách quyền, công ty, job mẫu
│
├── public/images/{company,resume}/  File upload (có .gitkeep để giữ thư mục)
├── .env.example                 Mẫu biến môi trường (commit), .env thật thì KHÔNG commit
├── Dockerfile, .dockerignore
├── nest-cli.json                Copy thư mục mail/templates vào dist khi build
├── tsconfig.json, tsconfig.build.json
├── .eslintrc.js, .prettierrc
└── package.json
```

### 4.2. Quy ước đặt tên

| Thứ | Quy ước | Ví dụ |
|---|---|---|
| Thư mục module | Danh từ số nhiều, chữ thường | `companies/`, `jobs/` |
| Tên file | `ten.loai.ts`, chữ thường, gạch ngang | `companies.service.ts`, `company.schema.ts`, `jwt-auth.guard.ts` |
| Class | PascalCase, có hậu tố loại | `CompaniesService`, `CompaniesController`, `CompaniesModule` |
| Class schema | Số ít | `Company`, `CompanySchema`, `CompanyDocument` |
| DTO | `Create…Dto`, `Update…Dto`, `Query…Dto`, **cả 3 chung 1 file** | `dto/company.dto.ts` |
| Hằng số | `UPPER_SNAKE_CASE` | `ADMIN_ROLE`, `RESUME_STATUS`, `CACHE_TTL` |
| Hàm service CRUD | `create`, `findAll`, `findOne`, `update`, `remove` | Thêm hàm riêng nếu cần: `findPublic`, `findManage`, `findMine` |
| URL | Danh từ số nhiều | `GET /api/v1/companies/:id` |
| Thông báo lỗi, `@ResponseMessage` | Tiếng Việt | `'Tạo mới công ty thành công'` |

### 4.3. `main.ts`: cấu hình toàn cục

Theo thứ tự trong file:

1. `helmet(...)`: thêm header bảo mật (chỉ bật CSP khi `NODE_ENV=production`).
2. `cookieParser()`: đọc được cookie `refresh_token`.
3. `app.setGlobalPrefix('api/v1')`: mọi route có tiền tố `/api/v1`.
4. `ValidationPipe` toàn cục với:
   - `whitelist: true`: **xóa mọi trường không có trong DTO** (người dùng không gửi lén được `role`, `isDeleted`...).
   - `transform: true` + `enableImplicitConversion: true`: tự đổi `"2"` trong query thành số `2`.
5. `TransformInterceptor`: bọc mọi response thành một dạng chung (mục 4.6).
6. `useStaticAssets(public)`: phục vụ file upload ở `/images/...`.
7. Swagger ở `/swagger`, có nút nhập Bearer token.
8. Lắng nghe cổng `PORT` (mặc định 8000).

### 4.4. `app.module.ts`: module gốc

```ts
imports: [
  ConfigModule.forRoot({ isGlobal: true }),           // đọc .env, dùng được ở mọi module
  BullModule.forRoot({ connection: new Redis(..., { maxRetriesPerRequest: null }) }),
  MongooseModule.forRootAsync({                       // lấy MONGODB_URI từ ConfigService
    ...,
    connectionFactory: (conn) => { conn.plugin(softDeletePlugin); return conn; },
  }),
  // rồi liệt kê mọi module nghiệp vụ
  PermissionsModule, RolesModule, UsersModule, AuthModule, DatabasesModule,
  FilesModule, MailModule, CompaniesModule, JobsModule, ResumesModule,
]
```

`softDeletePlugin` gắn **một lần cho toàn bộ kết nối**, nên mọi schema đều tự lọc bản ghi đã xóa.

### 4.5. Khuôn một module CRUD (5 file)

Mỗi module nghiệp vụ luôn có đúng các file này:

```
products/
├── schemas/product.schema.ts   Hình dạng dữ liệu trong MongoDB
├── dto/product.dto.ts          Hình dạng dữ liệu client gửi lên + luật kiểm tra
├── products.service.ts         Logic nghiệp vụ, nói chuyện với DB
├── products.controller.ts      Nhận request, gọi service, không chứa logic
└── products.module.ts          Đăng ký 4 thứ trên với NestJS
```

Luồng: **Controller** (nhận request) → **Service** (xử lý) → **Model** (đọc/ghi DB).

#### `schemas/product.schema.ts`

```ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { BaseSchema } from '../../core/base.schema';

export type ProductDocument = HydratedDocument<Product>;

@Schema({ timestamps: true })
export class Product extends BaseSchema {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, min: 0 })
  price: number;
}

export const ProductSchema = SchemaFactory.createForClass(Product);

// Tên không trùng, nhưng chỉ tính bản ghi chưa xóa
ProductSchema.index(
  { name: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);
```

Quy tắc:
- Luôn `extends BaseSchema` và `@Schema({ timestamps: true })`.
- Danh sách giá trị cố định khai báo **một lần** trong file schema bằng `as const`, rồi DTO import lại dùng chung:
  ```ts
  export const LEVELS = ['INTERN', 'FRESHER', 'JUNIOR', 'MIDDLE', 'SENIOR'] as const;
  @Prop({ required: true, enum: LEVELS }) level: string;
  ```
- Trường nhạy cảm dùng `select: false` (mặc định không trả về): `password`, `refreshToken`. Khi cần thì gọi `.select('+password')`.
- Liên kết sang bảng khác: `type: mongoose.Schema.Types.ObjectId, ref: Company.name`.
- Thêm `index` cho trường hay dùng để lọc.

#### `dto/product.dto.ts`

```ts
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { PaginationQueryDto } from '../../core/paginate';

export class CreateProductDto {
  @ApiProperty({ example: 'Áo thun' })
  @IsNotEmpty({ message: 'Tên sản phẩm không được để trống' })
  @IsString()
  name: string;

  @ApiProperty({ example: 150000 })
  @IsNumber()
  @Min(0, { message: 'Giá phải lớn hơn hoặc bằng 0' })
  price: number;
}

// Mọi trường của Create, nhưng đều không bắt buộc
export class UpdateProductDto extends PartialType(CreateProductDto) {}

// Có sẵn current, pageSize, sort từ PaginationQueryDto
export class QueryProductDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;
}
```

Quy tắc:
- `@ApiProperty({ example })` cho Swagger, `@Is...({ message })` để kiểm tra, thông báo bằng tiếng Việt.
- `PartialType`, `OmitType` lấy từ `@nestjs/swagger` (không lấy từ `@nestjs/mapped-types`) để Swagger hiện đúng.
- Id tham chiếu dùng `@IsMongoId()`. Đường dẫn file dùng `@Matches(/^\/images\/product\//)` để chỉ nhận file đã upload qua hệ thống.
- Chuẩn hóa dữ liệu bằng `@Transform` (ví dụ đổi skills thành chữ hoa, tách chuỗi `"A,B"` thành mảng).

#### `products.service.ts`

```ts
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { Product, ProductDocument } from './schemas/product.schema';
import { CreateProductDto, QueryProductDto, UpdateProductDto } from './dto/product.dto';
import { IUser } from '../decorator/customize';
import { escapeRegex, paginate } from '../core/paginate';
import { softDelete } from '../core/soft-delete.plugin';

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name)
    private productModel: Model<ProductDocument>,
  ) {}

  async create(createProductDto: CreateProductDto, user: IUser) {
    try {
      const created = await this.productModel.create({
        ...createProductDto,
        createdBy: { _id: user?._id, email: user?.email },
      });
      return { _id: created._id, createdAt: created.createdAt };
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new BadRequestException(`Sản phẩm "${createProductDto.name}" đã tồn tại`);
      }
      throw error;
    }
  }

  async findAll(query: QueryProductDto) {
    const filter: FilterQuery<ProductDocument> = {};
    if (query.name) {
      filter.name = { $regex: escapeRegex(query.name), $options: 'i' };
    }
    return paginate(this.productModel, filter, query);
  }

  async findOne(id: string) {
    const product = await this.productModel.findById(id);
    if (!product) {
      throw new NotFoundException(`Không tìm thấy sản phẩm với id: ${id}`);
    }
    return product;
  }

  async update(id: string, updateProductDto: UpdateProductDto, user: IUser) {
    const updated = await this.productModel.findByIdAndUpdate(
      id,
      { ...updateProductDto, updatedBy: { _id: user?._id, email: user?.email } },
      { new: true },
    );
    if (!updated) {
      throw new NotFoundException(`Không tìm thấy sản phẩm với id: ${id}`);
    }
    return updated;
  }

  async remove(id: string, user: IUser) {
    return softDelete(this.productModel, id, user);
  }
}
```

Quy tắc:
- `create` trả về `{ _id, createdAt }`, không trả cả bản ghi.
- Ghi `createdBy` / `updatedBy` = `{ _id, email }` của người đang đăng nhập.
- Lỗi trùng khóa của MongoDB (`code === 11000`) đổi thành `BadRequestException` có thông báo dễ hiểu.
- Không tìm thấy → `NotFoundException`. **Không bao giờ** trả `null` về controller.
- Tìm kiếm chữ luôn qua `escapeRegex()` (chống người dùng gửi regex phá DB).
- Danh sách luôn qua `paginate()`.
- Xóa luôn là **xóa mềm** qua `softDelete()`.
- Muốn giới hạn dữ liệu theo người dùng (ví dụ HR chỉ thấy công ty mình), viết hàm `scope(user)` trả về điều kiện lọc rồi gộp vào mọi truy vấn (xem `jobs.service.ts`, `resumes.service.ts`).

#### `products.controller.ts`

```ts
import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { ProductsService } from './products.service';
import { CreateProductDto, QueryProductDto, UpdateProductDto } from './dto/product.dto';
import { Public, ResponseMessage, User, IUser } from '../decorator/customize';

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @ResponseMessage('Tạo mới sản phẩm thành công')
  create(@Body() createProductDto: CreateProductDto, @User() user: IUser) {
    return this.productsService.create(createProductDto, user);
  }

  @Public()
  @Get()
  @ResponseMessage('Lấy danh sách sản phẩm thành công')
  findAll(@Query() query: QueryProductDto) {
    return this.productsService.findAll(query);
  }

  @Public()
  @Get(':id')
  @ResponseMessage('Lấy thông tin sản phẩm thành công')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  @ResponseMessage('Cập nhật sản phẩm thành công')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() updateProductDto: UpdateProductDto,
    @User() user: IUser,
  ) {
    return this.productsService.update(id, updateProductDto, user);
  }

  @Delete(':id')
  @ResponseMessage('Xóa sản phẩm thành công')
  remove(@Param('id', ParseObjectIdPipe) id: string, @User() user: IUser) {
    return this.productsService.remove(id, user);
  }
}
```

Quy tắc:
- Controller **chỉ** nhận dữ liệu và gọi service, không có `if`, không gọi DB.
- Mỗi hàm có `@ResponseMessage('...')`.
- Tham số `:id` luôn qua `ParseObjectIdPipe` (id sai định dạng bị chặn ngay, trả 400).
- Sửa dùng `PATCH` (sửa một phần), không dùng `PUT`.
- Route riêng như `manage`, `me` phải khai báo **trước** `:id`, nếu không `:id` sẽ "nuốt" mất.

#### `products.module.ts`

```ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { Product, ProductSchema } from './schemas/product.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Product.name, schema: ProductSchema }])],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
```

Service cần dùng model của module khác thì đăng ký thêm model đó vào `forFeature` (ví dụ `ResumesModule` đăng ký cả `Job`), hoặc import module kia nếu cần dùng service của nó (ví dụ `MailModule`).

### 4.6. Dạng response chuẩn

**Thành công** (do `TransformInterceptor` bọc):

```json
{ "statusCode": 200, "message": "Lấy danh sách sản phẩm thành công", "data": ... }
```

**Danh sách có phân trang** (`data` do `paginate()` trả về):

```json
{
  "meta": { "current": 1, "pageSize": 10, "pages": 3, "total": 25 },
  "result": [ ... ]
}
```

Query phân trang: `?current=1&pageSize=10&sort=-createdAt` (`pageSize` tối đa 100, mặc định sắp xếp mới nhất trước).

**Lỗi** (NestJS tự sinh khi `throw`):

```json
{ "statusCode": 400, "message": "Tên sản phẩm không được để trống", "error": "Bad Request" }
```

Lỗi từ `ValidationPipe` có `message` là **mảng** chuỗi. Vì vậy frontend khai báo `message: string | string[]`.

| Mã | Khi nào |
|---|---|
| 400 | Dữ liệu sai, trùng, vi phạm luật nghiệp vụ (`BadRequestException`) |
| 401 | Chưa đăng nhập, token sai hoặc hết hạn (`UnauthorizedException`) |
| 403 | Đã đăng nhập nhưng không có quyền (`ForbiddenException`) |
| 404 | Không tìm thấy (`NotFoundException`) |
| 429 | Đăng nhập sai quá 5 lần (`HttpStatus.TOO_MANY_REQUESTS`) |

### 4.7. `core/` và `decorator/`: đồ dùng chung (chép nguyên sang dự án mới)

| File | Có gì | Dùng thế nào |
|---|---|---|
| `core/base.schema.ts` | `createdBy`, `updatedBy`, `deletedBy` (`{ _id, email }`), `isDeleted` (mặc định false), `deletedAt`, `createdAt`, `updatedAt` | Mọi schema `extends BaseSchema` |
| `core/soft-delete.plugin.ts` | Plugin tự thêm điều kiện `isDeleted ≠ true` vào `find`, `findOne`, `findOneAndUpdate`, `countDocuments`, `updateOne`, `updateMany`. Hàm `softDelete(model, id, user)` | Gắn 1 lần ở `app.module.ts`, gọi `softDelete()` trong `remove()` |
| `core/paginate.ts` | `PaginationQueryDto`, `paginate(model, filter, query, populate?)`, `escapeRegex()` | `Query…Dto extends PaginationQueryDto`, `findAll` gọi `paginate` |
| `core/transform.interceptor.ts` | Bọc response, lấy `message` từ `@ResponseMessage` | Gắn 1 lần ở `main.ts` |
| `core/redis.ts` | Một kết nối Redis dùng chung, `null` nếu không có `REDIS_URL` | `await redis?.get(key).catch(() => null)` |
| `decorator/customize.ts` | `@Public()` bỏ qua đăng nhập · `@SkipPermission()` cần đăng nhập nhưng không cần quyền · `@ResponseMessage(msg)` · `@User()` lấy người đang đăng nhập · `interface IUser` | Dùng trong controller |

### 4.8. Xác thực và phân quyền (RBAC)

**Mô hình:** `User` → có 1 `Role` → Role có nhiều `Permission`. Mỗi permission là một cặp **(HTTP method, apiPath)**, ví dụ `('PATCH', '/api/v1/jobs/:id')`.

**Mọi request đi qua guard toàn cục** `JwtAuthGuard` (đăng ký bằng `APP_GUARD` trong `auth.module.ts`):

```
Request
  ├─ Có @Public()?                → cho qua luôn
  ├─ Kiểm tra JWT trong header Authorization: Bearer ...
  │     sai / hết hạn             → 401
  ├─ JwtStrategy.validate()       → nạp danh sách quyền của role từ DB, gắn vào request.user
  ├─ Có @SkipPermission()?        → cho qua
  └─ hasPermission(user, method, request.route.path)
        không khớp                → 403
        khớp                      → vào controller
```

**Mặc định mọi API đều bị khóa.** Muốn mở thì phải ghi rõ `@Public()` hoặc `@SkipPermission()`.

`apiPath` lưu trong DB phải **giống hệt** đường dẫn route, gồm cả tiền tố và tên tham số: `/api/v1/products/:id`.

**Token:**

| | Access token | Refresh token |
|---|---|---|
| Thời hạn | `JWT_ACCESS_EXPIRE` (900 giây = 15 phút) | `JWT_REFRESH_EXPIRE` (604800 giây = 7 ngày) |
| Nằm ở đâu (frontend) | Redux (bộ nhớ, F5 là mất) | Cookie `refresh_token`: `HttpOnly`, `SameSite=Strict`, `Secure` khi production, `path=/api/v1/auth` |
| Lưu trong DB | Không | **Bản băm SHA-256** ở `user.refreshToken` |
| Gửi đi thế nào | Header `Authorization: Bearer ...` | Trình duyệt tự gửi cookie khi gọi `/api/v1/auth/*` |

**Các API auth:**

| API | Decorator | Làm gì |
|---|---|---|
| `POST /auth/login` | `@Public` + `LocalAuthGuard` | Kiểm tra mật khẩu, trả access token + thông tin user + danh sách quyền, đặt cookie |
| `POST /auth/register` | `@Public` | Tạo user với role mặc định `NORMAL_USER` |
| `GET /auth/refresh` | `@Public` | Đọc cookie, so bản băm, **cấp cặp token mới và ghi đè bản cũ** (rotation) |
| `POST /auth/logout` | `@SkipPermission` | Xóa refresh token trong DB, xóa cookie |

**3 role mặc định** (hằng số ở `roles/schemas/role.schema.ts`): `ADMIN` (mọi quyền), `HR` (quản lý job và hồ sơ của công ty mình), `NORMAL_USER` (ứng viên).

**Chống dò mật khẩu** (`local.strategy.ts`): sai 5 lần → khóa 15 phút (key Redis `login-fail:<email>`). Đăng nhập đúng thì xóa key. Không có Redis thì bỏ qua tính năng này.

### 4.9. Các tính năng phụ (chép khi dự án mới cần)

**Upload file** (`files/`):
- `POST /api/v1/files/upload` dạng `multipart/form-data`, có 2 trường `file` và `folder`.
- Kiểm tra: tối đa 5 MB, loại file (`FileTypeValidator`, kiểm cả nội dung file), `folder` chỉ được là giá trị trong danh sách cho phép (chống path traversal).
- Đặt tên file ngẫu nhiên bằng UUID, lưu vào `public/images/<folder>/`, trả về `{ url: '/images/<folder>/<uuid>.<đuôi>' }`.
- `StorageService` là lớp trừu tượng: muốn đổi sang Cloudinary/S3 chỉ cần viết class mới và đổi `useClass` trong `files.module.ts`.
- Luồng frontend: upload trước lấy `url`, rồi gửi `url` đó trong body của API tạo/sửa.

**Email qua hàng đợi** (`mail/`):
- Service khác gọi `mailService.send(to, subject, template, context)` **không cần `await`**: hàm này chỉ ghi việc vào hàng đợi, lỗi thì tự ghi log, không làm hỏng request chính.
- Worker `MailProcessor` lấy việc ra, gọi `deliver()`: dựng HTML từ `templates/<template>.hbs` bằng Handlebars, gửi qua Nodemailer. Lỗi thì **ném ra** để BullMQ thử lại: tối đa 5 lần, chờ tăng dần từ 5 giây.
- Thất bại lần nào cũng ghi log cảnh báo (`@OnWorkerEvent('failed')`). Chỉ giữ 1000 việc thất bại gần nhất.
- `nest-cli.json` phải có `assets: ["mail/templates/**/*"]`, nếu không file `.hbs` không được copy vào `dist`.

**Cache bằng Redis** (`jobs.service.ts → findPublic`), kiểu cache-aside:
```ts
const key = `jobs:public:${JSON.stringify(query)}`;
const cached = await redis?.get(key).catch(() => null);
if (cached) return JSON.parse(cached);
const result = await paginate(...);
await redis?.set(key, JSON.stringify(result), 'EX', CACHE_TTL).catch(() => null);
return result;
```
Mọi lệnh Redis đều `?.` và `.catch(() => null)`: **Redis hỏng thì hệ thống vẫn chạy**, chỉ mất cache.

**Dữ liệu ban đầu** (`databases/`):
- `DatabasesService.onModuleInit()` chạy mỗi lần khởi động. Chỉ tạo dữ liệu khi `SHOULD_INIT=true` **và** DB chưa có permission nào.
- Thứ tự: permissions → 3 role (gán quyền theo `seedRole` trong `seed-data.ts`) → công ty → 3 user demo → job mẫu → hồ sơ mẫu.
- Thêm module mới thì thêm quyền của nó vào `INIT_PERMISSIONS` trong `seed-data.ts`.

### 4.10. Biến môi trường (`backend/.env.example`)

```
PORT=8000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/ten_db
REDIS_URL=redis://localhost:6379

JWT_ACCESS_SECRET=...        # chuỗi bí mật, bản thật phải dài và ngẫu nhiên
JWT_ACCESS_EXPIRE=900        # tính bằng giây
JWT_REFRESH_SECRET=...       # khác JWT_ACCESS_SECRET
JWT_REFRESH_EXPIRE=604800

SHOULD_INIT=true             # tạo dữ liệu mẫu khi DB trống
ADMIN_EMAIL=admin@ten.local
ADMIN_PASSWORD=...

MAIL_HOST=localhost          # Mailpit khi dev
MAIL_PORT=1025
MAIL_USER=
MAIL_PASSWORD=
MAIL_FROM='"Tên App" <no-reply@ten.local>'   # nháy đơn bọc cả giá trị, nếu không docker compose báo lỗi
```

Biến bắt buộc đọc bằng `configService.getOrThrow(...)` để thiếu là app dừng ngay khi khởi động, không chạy sai âm thầm.

### 4.11. Lệnh thường dùng

| Lệnh | Làm gì |
|---|---|
| `npm run start:dev` | Chạy dev, tự khởi động lại khi sửa code (dùng SWC cho nhanh) |
| `npm run build` | Build ra `dist/` |
| `npm run start:prod` | Chạy bản build |
| `npm test` | Chạy test (`*.spec.ts` trong `src/`) |
| `npm run lint` / `npm run format` | Sửa lỗi ESLint / định dạng bằng Prettier |

---

## 5. Frontend

### 5.1. Cấu trúc `frontend/`

```
frontend/
├── src/
│   ├── main.tsx              Điểm vào: Redux, theme antd, tiếng Việt, router, khôi phục đăng nhập
│   ├── router.tsx            Khai báo mọi đường dẫn
│   │
│   ├── config/
│   │   ├── axios-customize.ts    Axios: baseURL, gắn token, tự refresh khi 401
│   │   ├── api.ts                Mọi hàm gọi API (callFetch..., callCreate...)
│   │   └── constants.ts          ALL_PERMISSIONS, danh sách chọn (LEVELS, LOCATIONS...)
│   │
│   ├── redux/
│   │   ├── store.ts              Tạo store
│   │   ├── hooks.ts              useAppDispatch, useAppSelector (có kiểu)
│   │   └── slice/accountSlice.ts Trạng thái đăng nhập
│   │
│   ├── types/
│   │   └── backend.d.ts          Interface dùng toàn cục, không cần import
│   │
│   ├── layouts/
│   │   ├── ClientLayout.tsx      Header + <Outlet/> + Footer cho trang người dùng
│   │   └── AdminLayout.tsx       ProLayout + menu lọc theo quyền
│   │
│   ├── components/
│   │   ├── share/                Dùng ở mọi nơi
│   │   │   ├── ProtectedRoute.tsx    Chặn trang khi chưa đăng nhập
│   │   │   └── Access.tsx            Ẩn/hiện nút theo quyền
│   │   └── client/               Chỉ dùng ở trang người dùng (Header, Footer, JobCard, SearchBar...)
│   │       └── *.module.scss
│   │
│   ├── pages/
│   │   ├── auth/                 Login.tsx, Register.tsx
│   │   ├── admin/                Mỗi bảng dữ liệu 1 file: Company.tsx, Job.tsx, User.tsx...
│   │   └── client/               Home.tsx, JobList.tsx, JobDetail.tsx... + ClientPages.module.scss
│   │
│   └── styles/
│       └── global.scss           Biến màu (CSS variables), reset, ghi đè style antd
│
├── index.html
├── vite.config.ts            Proxy /api và /images sang localhost:8000 khi dev
├── tsconfig.json             strict: true
├── Dockerfile, .dockerignore, nginx.conf
├── vercel.json               Rewrites /api và /images sang backend thật
└── package.json
```

### 5.2. Quy ước đặt tên

| Thứ | Quy ước | Ví dụ |
|---|---|---|
| File component, page | PascalCase `.tsx` | `JobCard.tsx`, `Company.tsx` |
| Export | Vừa `export const Ten` vừa `export default Ten` | `export const JobCard: React.FC<JobCardProps> = ...` |
| Page quản trị | Hậu tố `Page` | `CompanyPage`, `ProductPage` |
| Hàm gọi API | `callFetchXxx`, `callFetchXxxById`, `callCreateXxx`, `callUpdateXxx`, `callDeleteXxx` | `callFetchCompanies` |
| Interface | Chữ `I` + tên, khai báo trong `types/backend.d.ts` | `IJob`, `ICompany`, `IBackendRes<T>` |
| Props | `TenComponentProps` | `JobCardProps`, `ApplyModalProps` |
| Hằng số | `UPPER_SNAKE_CASE` | `ALL_PERMISSIONS`, `PAGE_SIZE` |
| File CSS module | `Ten.module.scss`, dùng `styles.tenClass` | `styles.jobCard` |

### 5.3. `main.tsx`: điểm vào

Theo thứ tự:
1. `import '@ant-design/v5-patch-for-react-19'` **ở dòng đầu tiên**.
2. Cấu hình `dayjs` tiếng Việt + plugin `relativeTime`.
3. `injectStore(store)`: đưa Redux store cho axios dùng (axios nằm ngoài component nên không dùng hook được).
4. `useEffect(() => { refreshToken(); }, [])`: mở trang (hoặc F5) là gọi `/auth/refresh` để lấy lại đăng nhập từ cookie.
5. Bọc ứng dụng: `<Provider store>` → `<ConfigProvider locale={viVN} theme={{ token: {...} }}>` → `<ProConfigProvider intl={viVNIntl}>` → `<RouterProvider router>`.

Màu chủ đạo, font, bo góc của antd đặt **một chỗ duy nhất** trong `theme.token` ở `main.tsx`.

### 5.4. `router.tsx`: điều hướng

```tsx
export const router = createBrowserRouter([
  {
    path: '/',
    element: <ClientLayout />,           // khung chung: Header + Footer
    children: [
      { index: true, element: <Home /> },
      { path: 'job', element: <JobList /> },
      { path: 'job/:id', element: <JobDetail /> },
      { path: 'account', element: <ProtectedRoute><Account /></ProtectedRoute> },
    ],
  },
  { path: '/login', element: <Login /> },
  { path: '/register', element: <Register /> },
  {
    path: '/admin',
    element: <ProtectedRoute admin><AdminLayout /></ProtectedRoute>,
    children: [
      { path: 'companies', element: <CompanyPage /> },
      // ...mỗi bảng quản trị 1 dòng
    ],
  },
  { path: '*', element: <Result status="404" ... /> },
]);
```

- `ProtectedRoute`: đang kiểm tra đăng nhập thì hiện vòng xoay. Chưa đăng nhập thì chuyển sang `/login?callback=<trang đang đứng>`. Có `admin` mà role là `NORMAL_USER` thì hiện 403.
- Trang đăng nhập xong quay về `callback` (chỉ nhận đường dẫn bắt đầu bằng `/` và không phải `//`, chống chuyển hướng sang trang lạ).

### 5.5. Gọi API

**`config/axios-customize.ts`** (chép nguyên sang dự án mới):
- `baseURL: '/api/v1'`, `withCredentials: true` (gửi kèm cookie).
- **Interceptor request:** lấy `accessToken` từ Redux, gắn header `Authorization: Bearer ...`.
- **Interceptor response:**
  - Thành công → trả thẳng `res.data` (tức `{ statusCode, message, data }`), nên ở page viết `res.data` là ra dữ liệu.
  - Gặp 401 (trừ API login) → gọi `refreshToken()` → có token mới thì **gửi lại request cũ đúng một lần** (đánh dấu bằng header `x-no-retry`).
  - Lỗi khác → `Promise.reject(error.response?.data)`, nên ở page `catch (error: any)` thì đọc `error.message`.
- `refreshToken()` dùng **mutex**: nhiều request cùng gặp 401 thì chỉ một request đi refresh, các request khác chờ rồi dùng chung token mới. Không có mutex thì refresh token rotation sẽ làm người dùng bị đăng xuất oan.

**`config/api.ts`**: mọi lời gọi API nằm ở đây, page không gọi `axios` trực tiếp.

```ts
// Products
export const callFetchProducts = (params?: any): Promise<IBackendRes<IModelPaginate<IProduct>>> => {
  return axios.get('/products', { params });
};

export const callCreateProduct = (data: any): Promise<IBackendRes<IProduct>> => {
  return axios.post('/products', data);
};

export const callUpdateProduct = (id: string, data: any): Promise<IBackendRes<IProduct>> => {
  return axios.patch(`/products/${id}`, data);
};

export const callDeleteProduct = (id: string): Promise<IBackendRes<any>> => {
  return axios.delete(`/products/${id}`);
};
```

**`types/backend.d.ts`**: interface khớp với dữ liệu backend trả về. File `.d.ts` không có `import`/`export` nên interface dùng được ở mọi nơi mà không cần import.

```ts
interface IBackendRes<T> { statusCode: number; message: string | string[]; data?: T; }
interface IModelPaginate<T> { meta: { current: number; pageSize: number; pages: number; total: number }; result: T[]; }
interface IProduct { _id: string; name: string; price: number; createdAt?: string; updatedAt?: string; }
```

Trường tham chiếu có thể là id hoặc object đã `populate`, nên khai báo kiểu hợp: `company: ICompany | { _id: string; name: string }`.

### 5.6. Redux: chỉ để lưu đăng nhập

- Store chỉ có **một** slice: `account` = `{ isLoading, isAuthenticated, accessToken, user }`.
- Hai action: `setLogin(ILoginRes)` và `setLogout()`.
- Trong component: đọc bằng `useAppSelector((state) => state.account)`, gửi action bằng `useAppDispatch()`.
- **Dữ liệu từ API (danh sách job, công ty...) không đưa vào Redux.** Page tự gọi API rồi giữ trong `useState`, hoặc để `ProTable` tự gọi qua prop `request`.
- `isLoading` ban đầu là `true`, để `ProtectedRoute` chờ kết quả refresh rồi mới quyết định có chuyển sang login hay không. Nếu bắt đầu bằng `false`, người dùng F5 sẽ bị đá về trang login.

### 5.7. Phân quyền ở frontend

- `user.permissions` (trả về khi login/refresh) là danh sách `{ method, apiPath }`.
- `config/constants.ts` có `ALL_PERMISSIONS`: bản sao các quyền phía backend, nhóm theo module:
  ```ts
  PRODUCTS: {
    CREATE: { method: 'POST', apiPath: '/api/v1/products', module: 'PRODUCTS' },
    UPDATE: { method: 'PATCH', apiPath: '/api/v1/products/:id', module: 'PRODUCTS' },
    DELETE: { method: 'DELETE', apiPath: '/api/v1/products/:id', module: 'PRODUCTS' },
  },
  ```
- `<Access permission={ALL_PERMISSIONS.PRODUCTS.CREATE} hideChildren>`: không có quyền thì ẩn nút (bỏ `hideChildren` thì hiện trang 403).
- `AdminLayout` chỉ hiện mục menu nào mà user có ít nhất một quyền thuộc module đó.
- Ẩn nút chỉ để giao diện gọn. **Chặn thật là ở backend** (guard trả 403).

### 5.8. Khuôn trang quản trị (ProTable + DrawerForm)

Mọi trang trong `pages/admin/` đều cùng một dạng: bảng có tìm kiếm và phân trang, bấm "Thêm mới" hoặc "Sửa" thì mở ngăn kéo (drawer) chứa form.

```tsx
import React, { useRef, useState } from 'react';
import { ActionType, DrawerForm, ProColumns, ProFormDigit, ProFormText, ProTable } from '@ant-design/pro-components';
import { Button, message, Popconfirm, Space } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { callCreateProduct, callDeleteProduct, callFetchProducts, callUpdateProduct } from '../../config/api';
import { ALL_PERMISSIONS } from '../../config/constants';
import { Access } from '../../components/share/Access';

export const ProductPage: React.FC = () => {
  const actionRef = useRef<ActionType>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [currentRecord, setCurrentRecord] = useState<IProduct | null>(null);

  const handleDelete = async (id: string) => {
    try {
      await callDeleteProduct(id);
      message.success('Xóa sản phẩm thành công');
      actionRef.current?.reload();
    } catch (error: any) {
      message.error(error?.message || 'Xóa sản phẩm thất bại');
    }
  };

  const columns: ProColumns<IProduct>[] = [
    { title: 'Tên sản phẩm', dataIndex: 'name' },
    { title: 'Giá', dataIndex: 'price', hideInSearch: true },
    {
      title: 'Hành động',
      valueType: 'option',
      render: (_, record) => (
        <Space>
          <Access permission={ALL_PERMISSIONS.PRODUCTS.UPDATE} hideChildren>
            <Button type="text" icon={<EditOutlined />} onClick={() => { setCurrentRecord(record); setDrawerOpen(true); }}>
              Sửa
            </Button>
          </Access>
          <Access permission={ALL_PERMISSIONS.PRODUCTS.DELETE} hideChildren>
            <Popconfirm title="Xóa sản phẩm này?" onConfirm={() => handleDelete(record._id)} okText="Xóa" cancelText="Hủy">
              <Button type="text" danger icon={<DeleteOutlined />}>Xóa</Button>
            </Popconfirm>
          </Access>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <ProTable<IProduct>
        headerTitle="Danh sách sản phẩm"
        actionRef={actionRef}
        rowKey="_id"
        columns={columns}
        toolBarRender={() => [
          <Access key="create" permission={ALL_PERMISSIONS.PRODUCTS.CREATE} hideChildren>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => { setCurrentRecord(null); setDrawerOpen(true); }}>
              Thêm mới
            </Button>
          </Access>,
        ]}
        request={async (params) => {
          const query: any = { current: params.current, pageSize: params.pageSize };
          if (params.name) query.name = params.name;
          const res = await callFetchProducts(query);
          return { data: res.data?.result || [], total: res.data?.meta?.total || 0, success: true };
        }}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
      />

      <DrawerForm
        title={currentRecord ? 'Cập nhật sản phẩm' : 'Tạo mới sản phẩm'}
        open={drawerOpen}
        onOpenChange={(open) => { setDrawerOpen(open); if (!open) setCurrentRecord(null); }}
        initialValues={currentRecord ?? {}}
        drawerProps={{ destroyOnClose: true, maskClosable: false }}
        onFinish={async (values) => {
          try {
            if (currentRecord) {
              await callUpdateProduct(currentRecord._id, values);
              message.success('Cập nhật sản phẩm thành công');
            } else {
              await callCreateProduct(values);
              message.success('Tạo mới sản phẩm thành công');
            }
            actionRef.current?.reload();
            return true;   // true = đóng drawer
          } catch (error: any) {
            message.error(error?.message || 'Có lỗi xảy ra, vui lòng thử lại');
            return false;  // false = giữ drawer mở để sửa
          }
        }}
      >
        <ProFormText name="name" label="Tên sản phẩm" rules={[{ required: true, message: 'Vui lòng nhập tên' }]} />
        <ProFormDigit name="price" label="Giá" min={0} rules={[{ required: true, message: 'Vui lòng nhập giá' }]} />
      </DrawerForm>
    </div>
  );
};

export default ProductPage;
```

Ô mô tả có định dạng thì dùng `ReactQuill` giữ giá trị trong `useState`. Upload ảnh thì dùng `<Upload customRequest>` gọi `callUploadFile(file, 'product')`. Xem mẫu đầy đủ ở `pages/admin/Company.tsx`.

### 5.9. Khuôn trang người dùng

- Bộ lọc, trang hiện tại đặt **trên URL** bằng `useSearchParams` (`?skills=REACTJS&level=JUNIOR&current=2`). Nhờ vậy F5 hoặc gửi link cho người khác vẫn giữ nguyên bộ lọc.
- `useEffect` phụ thuộc vào các tham số URL, đổi tham số là gọi lại API.
- Mỗi lần gọi có 3 trạng thái: đang tải (`<Spin/>`), có dữ liệu, rỗng (`<Empty/>`).
- Hiển thị HTML do người dùng nhập **luôn** qua `DOMPurify.sanitize(...)` trước khi đưa vào `dangerouslySetInnerHTML`.
- Thao tác cần đăng nhập (ứng tuyển...) mà chưa đăng nhập thì chuyển sang `/login?callback=...`.

### 5.10. CSS

| Ở đâu | Dùng cho |
|---|---|
| `main.tsx` → `ConfigProvider theme.token` | Màu chủ đạo, font, bo góc, chiều cao ô nhập của **component antd** |
| `styles/global.scss` | Biến màu `:root { --primary; --text; --bg-page; ... }`, reset, font tiêu đề, class `.client-container`, ghi đè style antd, `prefers-reduced-motion` |
| `Ten.module.scss` | Style riêng của một nhóm component hoặc page (`import styles from './X.module.scss'`) |
| `style={{ ... }}` | Chỉnh nhỏ, một chỗ |

Màu luôn gọi qua biến (`var(--primary)`), không viết mã màu rải rác.

### 5.11. Lệnh thường dùng

| Lệnh | Làm gì |
|---|---|
| `npm run dev` | Chạy dev ở `http://localhost:5173` (backend phải đang chạy ở cổng 8000) |
| `npm run build` | `tsc` kiểm lỗi kiểu, rồi `vite build` ra `dist/` |
| `npm run preview` | Xem thử bản build |

Lưu ý: ở ITJobs, lệnh `dev` và `build` được bọc thêm một đoạn `node -e` để đặt biến `SWC_NATIVE_BINDING_CACHE`. Đây là cách chữa riêng cho lỗi SWC trên máy này. Dự án mới cứ dùng `"dev": "vite"` và `"build": "tsc && vite build"`, chỉ thêm lại khi gặp đúng lỗi đó.

---

## 6. Cơ sở dữ liệu (MongoDB)

### 6.1. Quy ước chung

- Tên collection do Mongoose tự đặt: tên class viết thường, số nhiều (`Company` → `companies`).
- **Mọi** bản ghi có: `createdBy`, `updatedBy`, `deletedBy` (dạng `{ _id, email }`), `isDeleted`, `deletedAt`, `createdAt`, `updatedAt`.
- **Không xóa thật.** Xóa là đặt `isDeleted: true`. Plugin tự ẩn bản ghi đã xóa khỏi `find`, `findOne`, `countDocuments`, `update...`.
- Trường duy nhất (email, tên...) dùng **unique index có điều kiện** `partialFilterExpression: { isDeleted: false }`, để xóa xong vẫn tạo lại được cùng tên.
- Liên kết giữa bảng bằng `ObjectId` + `ref`, lấy dữ liệu kèm bằng `.populate({ path, select })`. Chỉ `select` những trường cần.
- Dữ liệu chỉ thuộc về một bản ghi và không truy vấn riêng thì **nhúng thẳng** vào bản ghi đó (ví dụ `resume.history[]`).
- Chép thêm dữ liệu khi giúp lọc nhanh và phân quyền dễ (ví dụ `resume.company` chép từ `job.company`, để HR lọc hồ sơ theo công ty mà không cần nối bảng).

### 6.2. Mô hình dữ liệu của ITJobs (để tham khảo)

| Collection | Trường chính | Index |
|---|---|---|
| `permissions` | `name`, `apiPath`, `method`, `module` | unique (`apiPath`, `method`) |
| `roles` | `name` (tự viết hoa), `description`, `isActive`, `permissions: [→ Permission]` | unique `name` |
| `users` | `name`, `email` (tự viết thường), `password` (bcrypt, ẩn), `role → Role`, `company? → Company`, `refreshToken` (SHA-256, ẩn) | unique `email` |
| `companies` | `name`, `address`, `description` (HTML), `logo` (url) | unique `name` |
| `jobs` | `name`, `skills[]`, `company → Company`, `location`, `salary`, `quantity`, `level` (enum), `description` (HTML), `startDate`, `endDate`, `isActive` | `skills`, `company`, (`isActive`, `endDate`) |
| `resumes` | `email`, `user → User`, `url`, `status` (enum), `company → Company`, `job → Job`, `history[{ status, updatedAt, updatedBy }]` | (`user`, `job`), `company`, `status` |

```
Permission ◄── nhiều ── Role ◄── 1 ── User ──► 0..1 Company ◄── 1 ── Job
                                        ▲                       ▲        ▲
                                        └─────── Resume ────────┴────────┘
```

---

## 7. Docker, CI, triển khai

### 7.1. `docker-compose.yml`

```yaml
name: ten-du-an

services:
  mongo:
    image: mongo:7
    volumes:
      - mongo-data:/data/db      # dữ liệu không mất khi xóa container

  redis:
    image: redis:7

  mailpit:
    image: axllent/mailpit
    ports:
      - '8025:8025'              # xem email ở http://localhost:8025

  backend:
    build: ./backend
    env_file: ./backend/.env
    environment:                 # ghi đè các địa chỉ cho đúng tên service trong Docker
      MONGODB_URI: mongodb://mongo:27017/ten_db
      REDIS_URL: redis://redis:6379
      MAIL_HOST: mailpit
    ports:
      - "8000:8000"
    depends_on:
      - mongo
      - redis

  frontend:
    build: ./frontend
    ports:
      - "3000:80"
    depends_on:
      - backend

volumes:
  mongo-data:
```

Chạy: `docker compose up -d --build`. Website ở `http://localhost:3000`.

### 7.2. `frontend/Dockerfile` (hai giai đoạn) và `nginx.conf`

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
```

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    client_max_body_size 5m;                       # bằng giới hạn upload của backend

    location /api/    { proxy_pass http://backend:8000; }
    location /images/ { proxy_pass http://backend:8000; }
    location /        { try_files $uri /index.html; }   # F5 ở /job/123 không bị 404
}
```

### 7.3. `backend/Dockerfile`

ITJobs đang dùng bản **một giai đoạn**:

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 8000
CMD ["node", "dist/main"]
```

Dự án mới nên dùng **hai giai đoạn** để image nhỏ hơn và không chứa công cụ dev:

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY public ./public
EXPOSE 8000
CMD ["node", "dist/main"]
```

`.dockerignore` của cả hai bên: `node_modules`, `dist`, `.env` (frontend thêm `.swc_cache`).

### 7.4. CI (`.github/workflows/ci.yml`)

Chạy mỗi lần push lên `master` và mỗi Pull Request. Hai job chạy song song:
- **backend:** `npm ci` → `npm test` → `npm run build`
- **frontend:** `npm ci` → `npm run build`

Dùng `actions/setup-node` với Node 22 và `cache: npm` (trỏ đúng `cache-dependency-path` của từng thư mục).

### 7.5. Triển khai

| Phần | Nơi chạy | Ghi chú |
|---|---|---|
| Frontend | Vercel, thư mục gốc `frontend/` | `vercel.json` rewrite `/api/*` và `/images/*` sang địa chỉ backend, mọi đường dẫn khác về `/index.html` |
| Backend | Render, build từ `backend/Dockerfile` | Bật "chỉ deploy khi CI xanh". Biến môi trường nhập trên Render, `NODE_ENV=production` |
| MongoDB | Atlas | Nhớ có **tên database** trong `MONGODB_URI` (`.../ten_db?...`), không có thì dữ liệu rơi vào db `test` |
| Redis | Render Key Value | Chính sách bộ nhớ `noeviction` (bắt buộc cho BullMQ) |
| Email | Brevo SMTP cổng 2525 | Render gói miễn phí chặn cổng 25, 465, 587 |

---

## 8. Dựng dự án mới theo khuôn này

### 8.1. Backend

```bash
npx @nestjs/cli new backend --package-manager npm
cd backend

# Bắt buộc
npm i @nestjs/config @nestjs/mongoose mongoose @nestjs/swagger swagger-ui-express class-validator class-transformer helmet cookie-parser
npm i @nestjs/passport passport passport-local passport-jwt @nestjs/jwt bcryptjs
npm i -D @types/cookie-parser @types/passport-local @types/passport-jwt @types/multer @swc/cli @swc/core

# Chỉ khi cần hàng đợi, cache, email
npm i @nestjs/bullmq bullmq ioredis nodemailer handlebars
npm i -D @types/nodemailer
```

Rồi chép từ ITJobs sang (sửa tên cho hợp dự án mới):

1. `.prettierrc`, `.eslintrc.js`, `nest-cli.json`, `tsconfig.json`, script `start:dev` = `nest start -b swc -w`.
2. `src/core/` và `src/decorator/` (chép nguyên).
3. `src/main.ts`, `src/app.module.ts` (bỏ những module chưa có).
4. Bộ phân quyền: `src/auth/`, `src/users/`, `src/roles/`, `src/permissions/` (gần như chép nguyên).
5. `src/databases/` với `seed-data.ts` viết lại theo quyền của dự án mới.
6. Khi cần: `src/files/` (+ thư mục `public/images/<folder>/.gitkeep`), `src/mail/`.
7. `.env.example`, `Dockerfile`, `.dockerignore`.

### 8.2. Frontend

```bash
npm create vite@latest frontend -- --template react-swc-ts
cd frontend

npm i antd @ant-design/icons @ant-design/pro-components @ant-design/v5-patch-for-react-19
npm i react-router @reduxjs/toolkit react-redux axios async-mutex dayjs
npm i -D sass-embedded

# Chỉ khi có ô soạn thảo HTML
npm i react-quill-new dompurify
```

Rồi chép từ ITJobs sang:

1. `vite.config.ts` (proxy), `tsconfig.json`.
2. `src/config/axios-customize.ts` (chép nguyên), `src/config/api.ts` và `constants.ts` (viết lại theo API mới).
3. `src/redux/` (chép nguyên).
4. `src/types/backend.d.ts`: giữ `IBackendRes`, `IModelPaginate`, `IAccount`, `ILoginRes`, viết lại các interface còn lại.
5. `src/components/share/` (chép nguyên).
6. `src/layouts/`, `src/main.tsx`, `src/router.tsx`, `src/styles/global.scss` (đổi màu, menu, tên).
7. `Dockerfile`, `nginx.conf`, `.dockerignore`, `vercel.json` (đổi địa chỉ backend).

### 8.3. Gốc dự án

`docker-compose.yml`, `.github/workflows/ci.yml`, `.gitignore`, `README.md`.

---

## 9. Thêm một chức năng mới (ví dụ Products), từ đầu đến cuối

**Backend:**
1. `products/schemas/product.schema.ts` (`extends BaseSchema`)
2. `products/dto/product.dto.ts` (Create, Update, Query)
3. `products/products.service.ts`
4. `products/products.controller.ts`
5. `products/products.module.ts`
6. Thêm `ProductsModule` vào `imports` của `app.module.ts`
7. Thêm các quyền `/api/v1/products...` vào `seed-data.ts`, kèm `seedRole` nếu role không phải ADMIN cũng cần.
   DB đã có dữ liệu thì seed **không chạy lại**: vào trang quản trị Permissions tạo quyền mới, rồi gán cho role ở trang Roles.
8. Mở `/swagger` thử từng API.

**Frontend:**
1. `interface IProduct` trong `types/backend.d.ts`
2. Các hàm `callFetchProducts`... trong `config/api.ts`
3. Nhóm `PRODUCTS` trong `ALL_PERMISSIONS` ở `config/constants.ts` (phải **khớp** với `seed-data.ts`)
4. `pages/admin/Product.tsx` (theo khuôn mục 5.8)
5. Thêm route `{ path: 'products', element: <ProductPage /> }` trong `router.tsx`
6. Thêm mục menu trong `rawMenuItems` của `AdminLayout.tsx` với `module: 'PRODUCTS'`
7. Đăng xuất rồi đăng nhập lại để nhận danh sách quyền mới.

---

## 10. Những điểm ITJobs còn yếu, dự án mới nên làm tốt hơn

| Vấn đề ở ITJobs | Dự án mới nên làm |
|---|---|
| `backend/Dockerfile` chỉ có một giai đoạn (image chứa cả công cụ dev và mã nguồn) | Dùng bản hai giai đoạn ở mục 7.3 |
| `core/redis.ts` đọc `process.env.REDIS_URL` ngay lúc nạp file, **trước** khi `ConfigModule` đọc `.env`. Chạy bằng Docker hay Render thì không sao (biến môi trường có sẵn), nhưng chạy `npm run start:dev` thuần thì nhiều khả năng `redis` = `null`, cache và khóa đăng nhập tắt mà không báo gì (đọc code thấy vậy, chưa chạy thử) | Tạo kết nối Redis bên trong một provider dùng `ConfigService`, hoặc đọc biến môi trường bên trong hàm thay vì ở đầu file |
| Redis ngừng hoạt động thì cache và đăng nhập chậm nhiều giây trước khi bỏ qua | Đặt `enableOfflineQueue: false` và `commandTimeout` cho kết nối cache |
| File upload lưu trên ổ đĩa server, Render deploy lại là mất | Viết `CloudinaryStorageService extends StorageService` |
| Mỗi user chỉ có một refresh token, đăng nhập máy mới là máy cũ bị đăng xuất | Lưu refresh token thành bảng riêng, mỗi thiết bị một dòng |
| Chỉ có test cho `hasPermission` | Thêm test cho đăng nhập, refresh, upload, và mỗi service có logic `if` |
| `JwtStrategy` truy vấn role và quyền ở **mọi** request | Cache quyền theo `roleId` trong Redis (có ghi chú `ponytail` trong code) |
| Cache danh sách job không bị xóa khi sửa job (chậm tối đa 60 giây) | Xóa key cache trong `create`/`update`/`remove` nếu cần thấy ngay |
| Kiểm tra "đã nộp hồ sơ chưa" bằng `findOne` rồi mới tạo, index (`user`, `job`) không unique, hai request cùng lúc vẫn tạo được 2 hồ sơ | Đặt index unique có điều kiện `isDeleted: false` cho cặp trường không được trùng |
| `ALL_PERMISSIONS` ở frontend chép tay từ `seed-data.ts`, dễ lệch | Ít nhất ghi chú ở cả hai file là phải sửa cùng lúc |
| `ProtectedRoute admin` so cứng tên role `'NORMAL_USER'` | Kiểm tra theo quyền, hoặc gom tên role thành hằng số |
| `vercel.json` ghi cứng địa chỉ Render | Không tránh được (Vercel không đọc biến môi trường trong rewrites), nhớ sửa khi đổi backend |
| Plugin xóa mềm không áp dụng cho `aggregate` | Dùng `aggregate` thì tự thêm `{ $match: { isDeleted: { $ne: true } } }` |
| Nhiều chỗ dùng kiểu `any` | Dự án mới bớt `any` dần, nhất là trong `api.ts` |
