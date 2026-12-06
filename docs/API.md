# REST API 摘要

所有接口统一返回：

```json
{ "code": 200, "message": "success", "data": {} }
```

除登录接口外，请携带请求头：

```text
Authorization: Bearer <JWT>
```

## 认证

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/auth/student/login` | 学号、密码登录 |
| POST | `/api/auth/admin/login` | 管理员用户名、密码登录 |
| GET | `/api/auth/me` | 当前登录信息 |
| POST | `/api/auth/logout` | 退出登录 |

## 考生考试

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/exam/start` | 创建或恢复试卷快照 |
| GET | `/api/exam/paper` | 获取随机排序后的试卷 |
| POST | `/api/exam/answer` | 实时保存单题答案 |
| POST | `/api/exam/submit` | 幂等交卷与判分 |
| GET | `/api/exam/result` | 查询本人最新成绩 |
| GET | `/api/exam/result/detail` | 查询本人答题记录 |

## 后台管理

| 模块 | 方法 | 路径 |
| --- | --- | --- |
| 用户 | GET/POST/PUT/DELETE | `/api/admin/users` |
| 用户 | PUT | `/api/admin/users/{id}/password` |
| 学生 | GET/POST/PUT/DELETE | `/api/admin/students` |
| 学生 | PUT | `/api/admin/students/{id}/password` |
| 学生 | PUT | `/api/admin/students/{id}/reset-exam` |
| 学生 | POST | `/api/admin/students/import` |
| 学生 | GET | `/api/admin/students/template` |
| 学生 | GET | `/api/admin/students/export` |
| 试题 | GET/POST/PUT/DELETE | `/api/admin/questions` |
| 试题 | GET | `/api/admin/questions/bank-status` |
| 试题 | POST | `/api/admin/questions/import` |
| 试题 | GET | `/api/admin/questions/template` |
| 试题 | GET | `/api/admin/questions/export` |
| 成绩 | GET | `/api/admin/scores` |
| 成绩 | GET | `/api/admin/scores/stat` |
| 成绩 | GET | `/api/admin/scores/{studentId}/detail` |
| 成绩 | GET | `/api/admin/scores/export` |
| 成绩修改 | PUT | `/api/admin/scores/{id}` |
| 修改日志 | GET | `/api/admin/scores/modify-log` |
| 系统日志 | GET | `/api/admin/scores/system-log` |

用户管理、成绩修改及审计日志接口仅允许 `SUPER_ADMIN` 调用。普通管理员调用这些接口会返回 `403`。
