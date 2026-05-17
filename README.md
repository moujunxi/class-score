# 班级操行分管理系统 - 后端

Node.js + Express + MySQL 后端，提供学生管理、操行分记录、排名与导出等 API。

## 环境要求

- Node.js 18+
- MySQL 8.0+（已创建数据库 `class_score` 及四张表：class、student、preset_item、score_record）

## 配置

复制 `.env.example` 为 `.env` 并按需修改：

- `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME`：数据库连接
- `JWT_SECRET`：登录 Token 密钥
- `PORT`：服务端口，默认 3000

首次启动时会自动创建 `admin` 表并插入默认管理员（详见 `.env.example`，请修改 `.env` 中的 `JWT_SECRET` 后启动）。

## 安装与运行

```bash
npm install
npm run dev    # 开发（带 --watch）
# 或
npm start      # 生产
```

## 用 Postman 测试接口（推荐）

### 1) 确认服务已启动

默认端口是 3000（可在 `.env` 改 `PORT`）。

- **健康检查**
  - 方法：GET
  - 地址：`http://localhost:3000/api/health`
  - 期望返回：`{ "code": 0, "message": "ok" }`

### 2) Postman 创建环境变量（强烈建议）

在 Postman 右上角选择 **Environments** 新建一个环境，例如 `ClassScore-Local`，添加变量：

- **baseUrl**：`http://localhost:3000`
- **token**：先留空（登录后自动写入）

后续请求都用 `{{baseUrl}}` 拼接地址，避免改端口/域名时到处修改。

### 3) 登录并自动保存 token

创建请求：

- 方法：POST
- 地址：`{{baseUrl}}/api/auth/login`
- Headers：`Content-Type: application/json`
- Body -> raw -> JSON：

```json
{
  "username": "admin",
  "password": "your_password"
}
```

在该请求的 **Tests** 里粘贴下面脚本，让 Postman 自动把返回的 `data.token` 写入环境变量 `token`：

```javascript
pm.test("login success", function () {
  pm.response.to.have.status(200);
  const json = pm.response.json();
  pm.expect(json.code).to.eql(0);
  pm.expect(json.data.token).to.be.a("string");
  pm.environment.set("token", json.data.token);
});
```

之后所有“需登录”的接口，在请求 Headers 加：

- `Authorization: Bearer {{token}}`

### 4) 按功能测试（附可直接复制的示例）

> 日期筛选参数统一使用 `YYYY-MM-DD`，例如 `2026-03-06`。

#### A. 班级（需登录）

1) 获取班级列表
- GET `{{baseUrl}}/api/class`
- Header：`Authorization: Bearer {{token}}`

2) 新增班级
- POST `{{baseUrl}}/api/class`
- Header：`Authorization: Bearer {{token}}`
- Body(JSON)：

```json
{ "class_name": "高一(1)班" }
```

3) 修改班级
- PUT `{{baseUrl}}/api/class/1`
- Header：`Authorization: Bearer {{token}}`
- Body(JSON)：

```json
{ "class_name": "高一(01)班" }
```

4) 删除班级
- DELETE `{{baseUrl}}/api/class/1`
- Header：`Authorization: Bearer {{token}}`

#### B. 学生

1) 快速按学号查询（主界面用，**不需要登录**）
- GET `{{baseUrl}}/api/student/search?student_no=20260001`

2) 学生列表（需登录，可分页/筛选）
- GET `{{baseUrl}}/api/student?page=1&page_size=20&class_id=1&keyword=张`
- Header：`Authorization: Bearer {{token}}`

3) 新增学生（需登录）
- POST `{{baseUrl}}/api/student`
- Header：`Authorization: Bearer {{token}}`
- Body(JSON)：

```json
{
  "student_no": "20260001",
  "name": "张三",
  "gender": "男",
  "class_id": 1
}
```

4) 修改学生（需登录）
- PUT `{{baseUrl}}/api/student/1`
- Header：`Authorization: Bearer {{token}}`
- Body(JSON)：

```json
{
  "student_no": "20260001",
  "name": "张三",
  "gender": "男",
  "class_id": 1
}
```

5) 删除学生（需登录）
- DELETE `{{baseUrl}}/api/student/1`
- Header：`Authorization: Bearer {{token}}`

#### C. 预设加减分项目

1) 获取预设列表（主界面下拉，**不需要登录**）
- GET `{{baseUrl}}/api/preset`

2) 新增预设（需登录）
- POST `{{baseUrl}}/api/preset`
- Header：`Authorization: Bearer {{token}}`
- Body(JSON)：

```json
{
  "item_name": "迟到",
  "default_score": -2,
  "description": "上课迟到扣分"
}
```

3) 修改预设（需登录）
- PUT `{{baseUrl}}/api/preset/1`
- Header：`Authorization: Bearer {{token}}`
- Body(JSON)：

```json
{
  "item_name": "迟到",
  "default_score": -1,
  "description": "轻微迟到扣 1 分"
}
```

4) 删除预设（需登录）
- DELETE `{{baseUrl}}/api/preset/1`
- Header：`Authorization: Bearer {{token}}`

#### D. 加减分与记录查询

1) 给学生加/扣分（主界面用，当前实现 **不需要登录**）
- POST `{{baseUrl}}/api/score`
- Headers：`Content-Type: application/json`
- Body(JSON)：

```json
{
  "student_id": 1,
  "preset_id": 2,
  "score_change": -2,
  "reason": "迟到"
}
```

如果选“其他”（不选预设），把 `preset_id` 传 `null` 或不传即可：

```json
{
  "student_id": 1,
  "score_change": 3,
  "reason": "参加校运动会获奖"
}
```

2) 查看有哪些日期有记录（**不需要登录**）
- GET `{{baseUrl}}/api/score/dates`
- 或按范围：GET `{{baseUrl}}/api/score/dates?start_date=2026-03-01&end_date=2026-03-31`

3) 后台查看某学生详细记录（需登录，支持日期筛选/分页）
- GET `{{baseUrl}}/api/score/student/1?start_date=2026-03-01&end_date=2026-03-31&page=1&page_size=20`
- Header：`Authorization: Bearer {{token}}`

#### E. 班级排名（不需要登录）

- GET `{{baseUrl}}/api/ranking?class_id=1`

#### F. Excel 导出（需登录）

> Postman 直接点 **Send** 会收到二进制响应。建议用 **Send and Download** 保存为 `.xlsx`。

1) 导出单个学生记录（可选日期范围）
- GET `{{baseUrl}}/api/export/student/1?start_date=2026-03-01&end_date=2026-03-31`
- Header：`Authorization: Bearer {{token}}`
- 操作：点击 **Send and Download**，保存为 `学生操行分_xxx.xlsx`

2) 导出全班操行分
- GET `{{baseUrl}}/api/export/class/1`
- Header：`Authorization: Bearer {{token}}`
- 操作：点击 **Send and Download**，保存为 `班级操行分_xxx.xlsx`

## API 接口说明

### 认证

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/login | 管理员登录，body: `{ "username", "password" }`，返回 `data.token` |

需登录的接口在请求头中携带：`Authorization: Bearer <token>`

---

### 班级（需登录）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/class | 班级列表 |
| POST | /api/class | 新增班级，body: `{ "class_name" }` |
| PUT | /api/class/:id | 修改班级 |
| DELETE | /api/class/:id | 删除班级 |

### 学生

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/student/search?student_no=xxx | 按学号快速查询（主界面） |
| GET | /api/student | 学生列表（需登录），query: class_id, keyword, page, page_size |
| POST | /api/student | 新增学生（需登录），body: student_no, name, gender, class_id |
| PUT | /api/student/:id | 修改学生（需登录） |
| DELETE | /api/student/:id | 删除学生（需登录） |

### 预设项目

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/preset | 预设列表（主界面下拉） |
| POST | /api/preset | 新增预设（需登录），body: item_name, default_score, description |
| PUT | /api/preset/:id | 修改预设（需登录） |
| DELETE | /api/preset/:id | 删除预设（需登录） |

### 操行分记录

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/score | 加减分，body: student_id, score_change, reason, preset_id（可选） |
| GET | /api/score/dates | 有记录的日期列表，query: start_date, end_date |
| GET | /api/score/student/:studentId | 某学生详细记录（需登录），query: start_date, end_date, page, page_size |

### 班级排名

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/ranking?class_id=1 | 按操行分从高到低排名 |

### 导出（需登录）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/export/student/:studentId | 导出单个学生操行分记录 Excel，query: start_date, end_date |
| GET | /api/export/class/:classId | 导出全班操行分 Excel |

---

响应格式：成功 `{ code: 0, data?, message? }`，失败 `{ code: 4xx/5xx, message }`。
