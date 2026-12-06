# 大学生计算机基础网上考试系统

本项目依据桌面上的《需求规格说明书》和《实施方案与开发流程》构建，包含考生考试端与后台管理端。

## 主要功能

- 考生学号登录、考试说明、45 分钟在线答题、倒计时、答题卡、草稿保存、自动交卷与成绩查询
- 20 题固定题库：15 道单选（每题 4 分）+ 5 道多选（每题 8 分），满分 100 分
- 服务端安全随机 Fisher-Yates 组卷，题目与四个选项分别随机
- JWT 身份认证，学生、普通管理员、超级管理员三级权限
- 用户、学生、试题、成绩、后门（成绩修改与审计）五类后台管理
- 学生与试题 CSV/Excel 导入，成绩与学生导出、成绩统计及答题明细
- SQLite 单文件数据库，首次启动自动建表和填充演示数据

## 快速启动

在 Windows PowerShell 中进入项目根目录后执行：

```powershell
.\build.ps1
.\start.ps1
```

浏览器访问：`http://localhost:8080`

如果机器已经配置好 JDK 25+ 与 Maven，也可以直接执行：

```powershell
cd exam-system-backend
mvn test
mvn spring-boot:run
```

接口文档请参考 [docs/API.md](docs/API.md)。

前端开发模式：

```powershell
cd exam-system-frontend
npm install
npm run dev
```

## 演示账号

| 角色 | 登录名 | 密码 |
| --- | --- | --- |
| 超级管理员 | `admin` | `Admin@123` |
| 普通管理员 | `teacher` | `Teacher@123` |
| 学生 | `20260001` | `Student@123` |

首次登录后请在生产环境中及时修改默认密码。

## 目录结构

```text
demo/
├── exam-system-backend/    Spring Boot 4.1 + JPA + SQLite
├── exam-system-frontend/   React + Vite + Ant Design
├── build.ps1               一键构建前后端
├── start.ps1               启动已构建项目
└── README.md
```

## 数据与配置

默认数据库位于 `exam-system-backend/data/exam.db`。可通过环境变量覆盖：

```powershell
$env:EXAM_DB_PATH = "D:\exam-data\exam.db"
$env:EXAM_JWT_SECRET = "<Base64 编码的 32 字节以上随机密钥>"
```

生产部署前必须更换 JWT 密钥、修改初始账号密码，并通过 HTTPS 提供服务。
