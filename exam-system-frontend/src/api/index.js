import { del, download, get, post, put, upload } from './client'

export const authApi = {
  studentLogin: (payload) => post('/auth/student/login', payload),
  adminLogin: (payload) => post('/auth/admin/login', payload),
  logout: () => post('/auth/logout'),
}

export const examApi = {
  start: () => post('/exam/start'),
  paper: () => get('/exam/paper'),
  saveAnswer: (payload) => post('/exam/answer', payload),
  submit: (answers) => post('/exam/submit', { answers }),
  result: () => get('/exam/result'),
  detail: () => get('/exam/result/detail'),
}

export const userApi = {
  list: (params) => get('/admin/users', { params }),
  create: (payload) => post('/admin/users', payload),
  update: (id, payload) => put(`/admin/users/${id}`, payload),
  resetPassword: (id, password) =>
    put(`/admin/users/${id}/password`, { password }),
  remove: (id) => del(`/admin/users/${id}`),
}

export const studentAdminApi = {
  list: (params) => get('/admin/students', { params }),
  create: (payload) => post('/admin/students', payload),
  update: (id, payload) => put(`/admin/students/${id}`, payload),
  resetPassword: (id, password) =>
    put(`/admin/students/${id}/password`, { password }),
  resetExam: (id) => put(`/admin/students/${id}/reset-exam`),
  remove: (id) => del(`/admin/students/${id}`),
  importFile: (file) => upload('/admin/students/import', file),
  exportFile: () => download('/admin/students/export', '学生名单.csv'),
  template: () => download('/admin/students/template', '学生导入模板.csv'),
}

export const questionApi = {
  list: (params) => get('/admin/questions', { params }),
  status: () => get('/admin/questions/bank-status'),
  create: (payload) => post('/admin/questions', payload),
  update: (id, payload) => put(`/admin/questions/${id}`, payload),
  remove: (id) => del(`/admin/questions/${id}`),
  importFile: (file) => upload('/admin/questions/import', file),
  exportFile: () => download('/admin/questions/export', '题库导出.csv'),
  template: () => download('/admin/questions/template', '题库导入模板.csv'),
}

export const scoreApi = {
  list: (params) => get('/admin/scores', { params }),
  stats: (params) => get('/admin/scores/stat', { params }),
  detail: (studentId) => get(`/admin/scores/${studentId}/detail`),
  modify: (id, payload) => put(`/admin/scores/${id}`, payload),
  modifyLogs: () => get('/admin/scores/modify-log'),
  systemLogs: () => get('/admin/scores/system-log'),
  exportFile: (params) =>
    download('/admin/scores/export', '考试成绩.csv', { params }),
}
