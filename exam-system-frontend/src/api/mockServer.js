import { useAuthStore } from '../store/auth'

const STORAGE_KEY = 'exam-system-gh-pages-db-v1'
const BASE_KEYS = ['A', 'B', 'C', 'D']
const EXAM_DURATION_MINUTES = 45

function formatTime(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function parseTime(str) {
  if (!str) return new Date()
  return new Date(str.replace(' ', 'T'))
}

function makeError(message, status = 400) {
  return Object.assign(new Error(message), { status })
}

function shuffle(list) {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const rand = new Uint32Array(1)
    window.crypto.getRandomValues(rand)
    const j = rand[0] % (i + 1)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function createInitialDb() {
  const now = formatTime()
  const users = [
    {
      id: 1,
      username: 'admin',
      password: 'Admin@123',
      realName: '超级管理员',
      role: 'SUPER_ADMIN',
      status: 1,
      lastLoginTime: null,
      createTime: now,
    },
    {
      id: 2,
      username: 'teacher',
      password: 'Teacher@123',
      realName: '课程管理员',
      role: 'ADMIN',
      status: 1,
      lastLoginTime: null,
      createTime: now,
    },
  ]

  const students = [
    { id: 1, studentNo: '20260001', name: '张同学', className: '计算机科学 2601 班', password: 'Student@123', status: 1, examStatus: 'NONE', createTime: now },
    { id: 2, studentNo: '20260002', name: '李同学', className: '计算机科学 2601 班', password: 'Student@123', status: 1, examStatus: 'NONE', createTime: now },
    { id: 3, studentNo: '20260003', name: '王同学', className: '软件工程 2601 班', password: 'Student@123', status: 1, examStatus: 'NONE', createTime: now },
    { id: 4, studentNo: '20260004', name: '陈同学', className: '软件工程 2601 班', password: 'Student@123', status: 1, examStatus: 'NONE', createTime: now },
  ]

  const rawQuestions = [
    ['SINGLE', '二进制数 1011 转换为十进制数是多少？', ['9', '10', '11', '12'], ['C'], 4, 1],
    ['SINGLE', '计算机中央处理器中，负责算术运算和逻辑运算的部件是？', ['控制器', '运算器', '存储器', '输入设备'], ['B'], 4, 2],
    ['SINGLE', 'HTML 的中文全称是？', ['超文本标记语言', '高级传输语言', '数据库查询语言', '通用编程语言'], ['A'], 4, 3],
    ['SINGLE', '操作系统最核心的功能之一是？', ['制作演示文稿', '管理计算机软硬件资源', '编辑图片', '发送电子邮件'], ['B'], 4, 4],
    ['SINGLE', 'IPv4 地址由多少位二进制数组成？', ['16 位', '32 位', '64 位', '128 位'], ['B'], 4, 5],
    ['SINGLE', 'URL 的中文含义是？', ['统一资源定位符', '用户登录协议', '网络交换设备', '文件扩展名'], ['A'], 4, 6],
    ['SINGLE', '下列文件扩展名中，通常用于 Microsoft Word 文档的是？', ['.pptx', '.xlsx', '.docx', '.mp4'], ['C'], 4, 7],
    ['SINGLE', '在 Windows 中，复制所选内容的常用快捷键是？', ['Ctrl + V', 'Ctrl + C', 'Ctrl + X', 'Ctrl + Z'], ['B'], 4, 8],
    ['SINGLE', '关于随机存取存储器 RAM，下列说法正确的是？', ['断电后数据仍然保留', '通常用于临时存储运行中的数据', '容量永远大于硬盘', '只能读取不能写入'], ['B'], 4, 9],
    ['SINGLE', '关系数据库中最常用的结构化查询语言是？', ['HTML', 'SQL', 'CSS', 'JSON'], ['B'], 4, 10],
    ['SINGLE', '在电子表格公式中，用于锁定单元格行或列的符号是？', ['#', '@', '$', '&'], ['C'], 4, 11],
    ['SINGLE', '1 字节（Byte）等于多少位（bit）？', ['4 位', '8 位', '16 位', '32 位'], ['B'], 4, 12],
    ['SINGLE', '浏览器访问网页时最常用的应用层协议是？', ['HTTP/HTTPS', 'FTP', 'SMTP', 'ICMP'], ['A'], 4, 13],
    ['SINGLE', '收到“账户异常，请点击陌生链接验证”的短信时，较安全的做法是？', ['立即点击链接', '回复银行卡号', '通过官方渠道核实', '转发给同学'], ['C'], 4, 14],
    ['SINGLE', '软件开发过程中，用于明确“系统要做什么”的阶段通常是？', ['需求分析', '系统上线', '代码格式化', '硬件采购'], ['A'], 4, 15],
    ['MULTIPLE', '下列设备中属于计算机输入设备的有？', ['键盘', '扫描仪', '显示器', '打印机'], ['A', 'B'], 8, 16],
    ['MULTIPLE', '下列属于常见网络拓扑结构的有？', ['星型', '总线型', '环型', '光合型'], ['A', 'B', 'C'], 8, 17],
    ['MULTIPLE', '下列属于操作系统的是？', ['Windows', 'Linux', 'HarmonyOS', 'Microsoft Word'], ['A', 'B', 'C'], 8, 18],
    ['MULTIPLE', '提升个人信息安全性的有效措施包括？', ['使用高强度且不重复的密码', '及时安装系统安全更新', '定期备份重要数据', '将密码公开给同学'], ['A', 'B', 'C'], 8, 19],
    ['MULTIPLE', '云计算服务通常具备哪些特征？', ['按需自助服务', '广泛的网络访问', '资源池化', '只能在本机离线使用'], ['A', 'B', 'C'], 8, 20],
  ]

  const questions = rawQuestions.map(([type, content, options, answer, score, sortOrder], idx) => ({
    id: idx + 1,
    type,
    content,
    options,
    answer,
    score,
    sortOrder,
    createTime: now,
  }))

  return {
    seq: { user: 3, student: 5, question: 21, paper: 1, score: 1, modifyLog: 1, sysLog: 1 },
    users,
    students,
    questions,
    papers: [],
    answers: [],
    scores: [],
    modifyLogs: [],
    systemLogs: [],
  }
}

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      return JSON.parse(raw)
    }
  } catch {
    // ignore storage errors
  }
  const initial = createInitialDb()
  saveDb(initial)
  return initial
}

function saveDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch {
    // ignore storage errors
  }
}

function addLog(db, username, action, detail) {
  db.systemLogs.unshift({
    id: db.seq.sysLog++,
    username: username || 'system',
    action,
    detail,
    ip: 'GitHub Pages Local',
    createTime: formatTime(),
  })
  if (db.systemLogs.length > 200) {
    db.systemLogs.length = 200
  }
}

function parseToken() {
  const { token } = useAuthStore.getState()
  if (!token || !token.startsWith('ghp-mock:')) {
    window.dispatchEvent(new CustomEvent('exam:unauthorized'))
    throw makeError('登录已失效，请重新登录', 401)
  }
  try {
    return JSON.parse(decodeURIComponent(atob(token.slice(9))))
  } catch {
    window.dispatchEvent(new CustomEvent('exam:unauthorized'))
    throw makeError('登录已失效，请重新登录', 401)
  }
}

function createToken(payload) {
  return `ghp-mock:${btoa(encodeURIComponent(JSON.stringify(payload)))}`
}

function requireRole(roles) {
  const principal = parseToken()
  if (!roles.includes(principal.role)) {
    throw makeError('没有权限执行此操作', 403)
  }
  return principal
}

function computeBankStatus(questions) {
  const total = questions.length
  const single = questions.filter((q) => q.type === 'SINGLE').length
  const multiple = questions.filter((q) => q.type === 'MULTIPLE').length
  const totalScore = questions.reduce((sum, q) => sum + Number(q.score || 0), 0)
  const warnings = []
  if (total !== 20) warnings.push(`总题数需为 20 题（当前 ${total} 题）`)
  if (single !== 15) warnings.push(`单选题需为 15 题（当前 ${single} 题）`)
  if (multiple !== 5) warnings.push(`多选题需为 5 题（当前 ${multiple} 题）`)
  if (totalScore !== 100) warnings.push(`题库总分需为 100 分（当前 ${totalScore} 分）`)
  return {
    total,
    single,
    multiple,
    totalScore,
    valid: warnings.length === 0,
    warnings,
  }
}

function normalizeKeys(keys) {
  if (!Array.isArray(keys)) return []
  return [...new Set(keys.map((k) => String(k || '').trim().toUpperCase()).filter((k) => BASE_KEYS.includes(k)))].sort()
}

function isPaperExpired(paper) {
  return Date.now() > parseTime(paper.endTime).getTime()
}

function toPaperView(db, student, paper) {
  const qMap = new Map(db.questions.map((q) => [q.id, q]))
  const ansMap = new Map(
    db.answers.filter((a) => a.paperId === paper.id).map((a) => [a.questionId, a]),
  )
  const questions = []
  let index = 1
  for (const qId of paper.questionOrder) {
    const q = qMap.get(qId)
    if (!q) continue
    const origOrder = paper.optionOrders[String(qId)] || BASE_KEYS
    const displayedOptions = origOrder.map((origKey, idx) => {
      const origIdx = BASE_KEYS.indexOf(origKey)
      return {
        key: BASE_KEYS[idx],
        text: q.options[origIdx] ?? '',
      }
    })
    const saved = ansMap.get(qId)?.studentAnswer || []
    questions.push({
      id: q.id,
      index: index++,
      type: q.type,
      content: q.content,
      options: displayedOptions,
      score: q.score,
      savedAnswers: saved,
    })
  }
  const remaining = Math.max(0, Math.floor((parseTime(paper.endTime).getTime() - Date.now()) / 1000))
  return {
    paperId: paper.id,
    studentName: student.name,
    startTime: paper.startTime,
    endTime: paper.endTime,
    serverTime: formatTime(),
    durationSeconds: remaining,
    questions,
  }
}

function toScoreResult(student, score) {
  return {
    scoreId: score.id,
    studentId: student.id,
    studentNo: student.studentNo,
    studentName: student.name,
    className: student.className,
    totalScore: score.totalScore,
    singleScore: score.singleScore,
    multipleScore: score.multipleScore,
    correctCount: score.correctCount,
    submitTime: score.submitTime,
    duration: score.duration,
    showAnswers: false,
  }
}

function finalizePaper(db, paper, principal) {
  const existing = db.scores.find((s) => s.paperId === paper.id)
  const student = db.students.find((s) => s.id === paper.studentId)
  if (!student) throw makeError('学生不存在', 404)
  if (existing) return toScoreResult(student, existing)

  const qMap = new Map(db.questions.map((q) => [q.id, q]))
  let singleScore = 0
  let multipleScore = 0
  let correctCount = 0
  const nowStr = formatTime()

  for (const qId of paper.questionOrder) {
    const q = qMap.get(qId)
    if (!q) continue
    let ans = db.answers.find((a) => a.paperId === paper.id && a.questionId === qId)
    if (!ans) {
      ans = { paperId: paper.id, questionId: qId, studentAnswer: [], isCorrect: 0, score: 0, answerTime: nowStr }
      db.answers.push(ans)
    }
    const origOrder = paper.optionOrders[String(qId)] || BASE_KEYS
    const selectedOrig = ans.studentAnswer
      .map((dispKey) => {
        const idx = BASE_KEYS.indexOf(dispKey)
        return idx >= 0 ? origOrder[idx] : null
      })
      .filter(Boolean)
      .sort()
    const correctOrig = [...q.answer].sort()
    const isCorrect =
      selectedOrig.length > 0 &&
      selectedOrig.length === correctOrig.length &&
      selectedOrig.every((val, idx) => val === correctOrig[idx])
    const earned = isCorrect ? q.score : 0
    ans.isCorrect = isCorrect ? 1 : 0
    ans.score = earned
    ans.answerTime = nowStr
    if (isCorrect) {
      correctCount += 1
      if (q.type === 'SINGLE') singleScore += earned
      else multipleScore += earned
    }
  }

  const elapsed = Math.floor((Date.now() - parseTime(paper.startTime).getTime()) / 1000)
  const duration = Math.min(EXAM_DURATION_MINUTES * 60, Math.max(1, elapsed))
  const score = {
    id: db.seq.score++,
    studentId: student.id,
    paperId: paper.id,
    singleScore,
    multipleScore,
    totalScore: singleScore + multipleScore,
    correctCount,
    submitTime: nowStr,
    duration,
  }
  db.scores.push(score)
  paper.status = isPaperExpired(paper) ? 'TIMEOUT' : 'SUBMITTED'
  paper.score = score.totalScore
  student.examStatus = 'DONE'
  addLog(db, principal.username, 'EXAM_SUBMIT', `交卷判分，得分 ${score.totalScore}，用时 ${duration} 秒`)
  saveDb(db)
  return toScoreResult(student, score)
}

function getLatestScoreViews(db, params = {}) {
  const latestByStudent = new Map()
  for (let i = db.scores.length - 1; i >= 0; i -= 1) {
    const s = db.scores[i]
    if (!latestByStudent.has(s.studentId)) {
      latestByStudent.set(s.studentId, s)
    }
  }
  const kw = String(params.keyword || '').trim().toLowerCase()
  const cls = String(params.className || '').trim()
  const views = []
  for (const score of latestByStudent.values()) {
    const stu = db.students.find((item) => item.id === score.studentId)
    if (!stu) continue
    if (kw && !stu.studentNo.toLowerCase().includes(kw) && !stu.name.toLowerCase().includes(kw)) continue
    if (cls && stu.className !== cls) continue
    views.push({
      id: score.id,
      studentId: stu.id,
      studentNo: stu.studentNo,
      name: stu.name,
      className: stu.className,
      totalScore: score.totalScore,
      singleScore: score.singleScore,
      multipleScore: score.multipleScore,
      correctCount: score.correctCount,
      submitTime: score.submitTime,
      duration: score.duration,
    })
  }
  if (params.sort === 'score_asc') {
    views.sort((a, b) => a.totalScore - b.totalScore)
  } else if (params.sort === 'studentNo') {
    views.sort((a, b) => a.studentNo.localeCompare(b.studentNo))
  } else {
    views.sort((a, b) => b.totalScore - a.totalScore || a.studentNo.localeCompare(b.studentNo))
  }
  return views
}

function csvRow(...cols) {
  return `${cols
    .map((c) => {
      const s = String(c ?? '')
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s
    })
    .join(',')}\r\n`
}

function parseCsvLines(text) {
  const cleaned = text.replace(/^\uFEFF/, '')
  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0)
  return lines.map((line) => {
    const result = []
    let cur = ''
    let inQuotes = false
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i]
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"'
          i += 1
        } else if (ch === '"') {
          inQuotes = false
        } else {
          cur += ch
        }
      } else if (ch === '"') {
        inQuotes = true
      } else if (ch === ',') {
        result.push(cur.trim())
        cur = ''
      } else {
        cur += ch
      }
    }
    result.push(cur.trim())
    return result
  })
}

export function isStaticPagesEnv() {
  if (import.meta.env.VITE_STATIC_DEMO === 'true') return true
  if (typeof window === 'undefined') return false
  const host = window.location.hostname
  return host.endsWith('.github.io') || window.location.protocol === 'file:'
}

export async function handleMockRequest(method, path, data, config = {}) {
  await new Promise((resolve) => setTimeout(resolve, 60))
  const db = loadDb()
  const params = config.params || {}

  // Auth endpoints
  if (method === 'POST' && path === '/auth/student/login') {
    const student = db.students.find((s) => s.studentNo === String(data?.studentNo || '').trim())
    if (!student || student.password !== data?.password) {
      throw makeError('学号或密码错误', 401)
    }
    if (student.status !== 1) {
      throw makeError('学生账号已被禁用', 403)
    }
    addLog(db, student.studentNo, 'STUDENT_LOGIN', `考生 ${student.name} 登录系统`)
    saveDb(db)
    return {
      token: createToken({ id: student.id, username: student.studentNo, displayName: student.name, role: 'STUDENT' }),
      username: student.studentNo,
      displayName: student.name,
      role: 'STUDENT',
      expiresIn: 28800,
    }
  }

  if (method === 'POST' && path === '/auth/admin/login') {
    const user = db.users.find((u) => u.username === String(data?.username || '').trim())
    if (!user || user.password !== data?.password) {
      throw makeError('用户名或密码错误', 401)
    }
    if (user.status !== 1) {
      throw makeError('管理员账号已被禁用', 403)
    }
    user.lastLoginTime = formatTime()
    addLog(db, user.username, 'ADMIN_LOGIN', `管理员 ${user.realName} 登录后台`)
    saveDb(db)
    return {
      token: createToken({ id: user.id, username: user.username, displayName: user.realName, role: user.role }),
      username: user.username,
      displayName: user.realName,
      role: user.role,
      expiresIn: 28800,
    }
  }

  if (method === 'POST' && path === '/auth/logout') {
    return null
  }

  // Student Exam endpoints
  if (method === 'POST' && path === '/exam/start') {
    const principal = requireRole(['STUDENT'])
    const student = db.students.find((s) => s.id === principal.id)
    if (!student) throw makeError('学生不存在', 404)
    if (student.status !== 1) throw makeError('学生账号已被禁用', 403)

    const active = [...db.papers].reverse().find((p) => p.studentId === student.id && p.status === 'IN_PROGRESS')
    if (active) {
      if (isPaperExpired(active)) {
        finalizePaper(db, active, principal)
        throw makeError('考试已超时并自动交卷，请查看成绩', 409)
      }
      return toPaperView(db, student, active)
    }
    if (student.examStatus === 'DONE') {
      throw makeError('该考生已完成考试，不能重复进入', 409)
    }

    const bankStatus = computeBankStatus(db.questions)
    if (!bankStatus.valid) {
      throw makeError(bankStatus.warnings.join('；'), 400)
    }

    const sortedQuestions = [...db.questions].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
    const questionOrder = shuffle(sortedQuestions.map((q) => q.id))
    const optionOrders = {}
    for (const q of sortedQuestions) {
      optionOrders[String(q.id)] = shuffle(BASE_KEYS)
    }

    const now = new Date()
    const end = new Date(now.getTime() + EXAM_DURATION_MINUTES * 60 * 1000)
    const paper = {
      id: db.seq.paper++,
      studentId: student.id,
      questionOrder,
      optionOrders,
      startTime: formatTime(now),
      endTime: formatTime(end),
      status: 'IN_PROGRESS',
      score: null,
    }
    db.papers.push(paper)
    student.examStatus = 'DOING'
    addLog(db, principal.username, 'EXAM_START', `生成试卷快照，共 ${questionOrder.length} 题`)
    saveDb(db)
    return toPaperView(db, student, paper)
  }

  if (method === 'GET' && path === '/exam/paper') {
    const principal = requireRole(['STUDENT'])
    const student = db.students.find((s) => s.id === principal.id)
    if (!student) throw makeError('学生不存在', 404)
    const paper = [...db.papers].reverse().find((p) => p.studentId === student.id && p.status === 'IN_PROGRESS')
    if (!paper) throw makeError('当前没有进行中的考试', 404)
    if (isPaperExpired(paper)) {
      finalizePaper(db, paper, principal)
      throw makeError('考试已超时并自动交卷，请查看成绩', 409)
    }
    return toPaperView(db, student, paper)
  }

  if (method === 'POST' && path === '/exam/answer') {
    const principal = requireRole(['STUDENT'])
    const student = db.students.find((s) => s.id === principal.id)
    if (!student) throw makeError('学生不存在', 404)
    const paper = [...db.papers].reverse().find((p) => p.studentId === student.id && p.status === 'IN_PROGRESS')
    if (!paper) throw makeError('当前考试已结束', 409)
    if (isPaperExpired(paper)) {
      finalizePaper(db, paper, principal)
      throw makeError('考试时间已结束，系统已自动交卷', 409)
    }
    const qId = Number(data?.questionId)
    if (!paper.questionOrder.includes(qId)) {
      throw makeError('该题目不属于当前试卷', 400)
    }
    const keys = normalizeKeys(data?.answers)
    let ans = db.answers.find((a) => a.paperId === paper.id && a.questionId === qId)
    if (!ans) {
      ans = { paperId: paper.id, questionId: qId, studentAnswer: keys, answerTime: formatTime() }
      db.answers.push(ans)
    } else {
      ans.studentAnswer = keys
      ans.answerTime = formatTime()
    }
    saveDb(db)
    return toPaperView(db, student, paper)
  }

  if (method === 'POST' && path === '/exam/submit') {
    const principal = requireRole(['STUDENT'])
    const student = db.students.find((s) => s.id === principal.id)
    if (!student) throw makeError('学生不存在', 404)
    const paper = [...db.papers].reverse().find((p) => p.studentId === student.id && p.status === 'IN_PROGRESS')
    if (!paper) {
      const latest = [...db.scores].reverse().find((s) => s.studentId === student.id)
      if (!latest) throw makeError('尚未生成成绩', 404)
      return toScoreResult(student, latest)
    }
    if (Array.isArray(data?.answers)) {
      for (const item of data.answers) {
        const qId = Number(item?.questionId)
        if (!paper.questionOrder.includes(qId)) continue
        const keys = normalizeKeys(item?.answers)
        let ans = db.answers.find((a) => a.paperId === paper.id && a.questionId === qId)
        if (!ans) {
          ans = { paperId: paper.id, questionId: qId, studentAnswer: keys, answerTime: formatTime() }
          db.answers.push(ans)
        } else {
          ans.studentAnswer = keys
          ans.answerTime = formatTime()
        }
      }
    }
    return finalizePaper(db, paper, principal)
  }

  if (method === 'GET' && path === '/exam/result') {
    const principal = requireRole(['STUDENT'])
    const student = db.students.find((s) => s.id === principal.id)
    if (!student) throw makeError('学生不存在', 404)
    const latest = [...db.scores].reverse().find((s) => s.studentId === student.id)
    if (!latest) throw makeError('尚未生成成绩', 404)
    return toScoreResult(student, latest)
  }

  // Admin: Students
  if (method === 'GET' && path === '/admin/students') {
    requireRole(['ADMIN', 'SUPER_ADMIN'])
    const kw = String(params.keyword || '').trim().toLowerCase()
    const cls = String(params.className || '').trim()
    const examStatus = params.examStatus
    return db.students
      .filter((s) => (!kw || s.studentNo.toLowerCase().includes(kw) || s.name.toLowerCase().includes(kw)))
      .filter((s) => (!cls || (s.className || '').includes(cls)))
      .filter((s) => (!examStatus || s.examStatus === examStatus))
      .map(({ password, ...view }) => view)
  }

  if (method === 'POST' && path === '/admin/students') {
    const principal = requireRole(['ADMIN', 'SUPER_ADMIN'])
    const studentNo = String(data?.studentNo || '').trim()
    if (db.students.some((s) => s.studentNo === studentNo)) {
      throw makeError('该学号已存在', 400)
    }
    const student = {
      id: db.seq.student++,
      studentNo,
      name: String(data?.name || '').trim(),
      className: String(data?.className || '').trim(),
      password: data?.password || 'Student@123',
      status: 1,
      examStatus: 'NONE',
      createTime: formatTime(),
    }
    db.students.push(student)
    addLog(db, principal.username, 'STUDENT_CREATE', `新增学生 ${student.name}（${student.studentNo}）`)
    saveDb(db)
    const { password, ...view } = student
    return view
  }

  const stuMatch = path.match(/^\/admin\/students\/(\d+)(?:\/(password|reset-exam))?$/)
  if (stuMatch) {
    const principal = requireRole(['ADMIN', 'SUPER_ADMIN'])
    const id = Number(stuMatch[1])
    const sub = stuMatch[2]
    const student = db.students.find((s) => s.id === id)
    if (!student) throw makeError('学生不存在', 404)

    if (method === 'PUT' && !sub) {
      const nextNo = String(data?.studentNo || '').trim()
      if (db.students.some((s) => s.id !== id && s.studentNo === nextNo)) {
        throw makeError('该学号已存在', 400)
      }
      student.studentNo = nextNo
      student.name = String(data?.name || '').trim()
      student.className = String(data?.className || '').trim()
      student.status = Number(data?.status ?? student.status)
      addLog(db, principal.username, 'STUDENT_UPDATE', `更新学生 ${student.name}（${student.studentNo}）`)
      saveDb(db)
      const { password, ...view } = student
      return view
    }
    if (method === 'PUT' && sub === 'password') {
      student.password = data?.password
      addLog(db, principal.username, 'STUDENT_PASSWORD', `重置学生 ${student.studentNo} 密码`)
      saveDb(db)
      return null
    }
    if (method === 'PUT' && sub === 'reset-exam') {
      db.papers.forEach((p) => {
        if (p.studentId === id && p.status === 'IN_PROGRESS') p.status = 'RESET'
      })
      student.examStatus = 'NONE'
      addLog(db, principal.username, 'STUDENT_RESET_EXAM', `重置学生 ${student.studentNo} 考试资格`)
      saveDb(db)
      return null
    }
    if (method === 'DELETE' && !sub) {
      if (db.papers.some((p) => p.studentId === id) || db.scores.some((s) => s.studentId === id)) {
        throw makeError('已有考试记录的学生不能删除', 400)
      }
      db.students = db.students.filter((s) => s.id !== id)
      addLog(db, principal.username, 'STUDENT_DELETE', `删除学生 ${student.studentNo}`)
      saveDb(db)
      return null
    }
  }

  if (method === 'GET' && path === '/admin/students/template') {
    requireRole(['ADMIN', 'SUPER_ADMIN'])
    return `\uFEFF${csvRow('学号', '姓名', '班级', '初始密码')}${csvRow('20260005', '赵同学', '计算机科学 2601 班', 'Student@123')}`
  }

  if (method === 'GET' && path === '/admin/students/export') {
    requireRole(['ADMIN', 'SUPER_ADMIN'])
    let csv = `\uFEFF${csvRow('学号', '姓名', '班级', '账号状态', '考试状态', '创建时间')}`
    for (const s of db.students) {
      csv += csvRow(s.studentNo, s.name, s.className, s.status === 1 ? '启用' : '禁用', s.examStatus, s.createTime)
    }
    return csv
  }

  if (method === 'POST' && path === '/admin/students/import') {
    const principal = requireRole(['ADMIN', 'SUPER_ADMIN'])
    const file = data
    const text = await file.text()
    const rows = parseCsvLines(text)
    let created = 0
    let updated = 0
    let skipped = 0
    for (let i = 1; i < rows.length; i += 1) {
      const [studentNo, name, className = '', pwd = 'Student@123'] = rows[i]
      if (!studentNo || !name) {
        skipped += 1
        continue
      }
      const existing = db.students.find((s) => s.studentNo === studentNo)
      if (existing) {
        existing.name = name
        existing.className = className
        updated += 1
      } else {
        db.students.push({
          id: db.seq.student++,
          studentNo,
          name,
          className,
          password: pwd || 'Student@123',
          status: 1,
          examStatus: 'NONE',
          createTime: formatTime(),
        })
        created += 1
      }
    }
    addLog(db, principal.username, 'STUDENT_IMPORT', `批量导入学生：新增 ${created}，更新 ${updated}`)
    saveDb(db)
    return { created, updated, skipped, errors: [] }
  }

  // Admin: Questions
  if (method === 'GET' && path === '/admin/questions') {
    requireRole(['ADMIN', 'SUPER_ADMIN'])
    const kw = String(params.keyword || '').trim().toLowerCase()
    const type = params.type
    return [...db.questions]
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
      .filter((q) => (!type || q.type === type))
      .filter((q) => (!kw || q.content.toLowerCase().includes(kw)))
  }

  if (method === 'GET' && path === '/admin/questions/bank-status') {
    requireRole(['ADMIN', 'SUPER_ADMIN'])
    return computeBankStatus(db.questions)
  }

  if (method === 'POST' && path === '/admin/questions') {
    const principal = requireRole(['ADMIN', 'SUPER_ADMIN'])
    if (db.questions.length >= 20) {
      throw makeError('题库已满 20 题，请先删除旧题再新增', 400)
    }
    const q = {
      id: db.seq.question++,
      type: data.type,
      content: String(data.content || '').trim(),
      options: data.options.map((o) => String(o || '').trim()),
      answer: normalizeKeys(data.answer),
      score: Number(data.score),
      sortOrder: Number(data.sortOrder),
      createTime: formatTime(),
    }
    db.questions.push(q)
    addLog(db, principal.username, 'QUESTION_CREATE', `新增试题 #${q.sortOrder}`)
    saveDb(db)
    return q
  }

  const qMatch = path.match(/^\/admin\/questions\/(\d+)$/)
  if (qMatch) {
    const principal = requireRole(['ADMIN', 'SUPER_ADMIN'])
    const id = Number(qMatch[1])
    const q = db.questions.find((item) => item.id === id)
    if (!q) throw makeError('试题不存在', 404)

    if (method === 'PUT') {
      q.type = data.type
      q.content = String(data.content || '').trim()
      q.options = data.options.map((o) => String(o || '').trim())
      q.answer = normalizeKeys(data.answer)
      q.score = Number(data.score)
      q.sortOrder = Number(data.sortOrder)
      addLog(db, principal.username, 'QUESTION_UPDATE', `编辑试题 #${q.sortOrder}`)
      saveDb(db)
      return q
    }
    if (method === 'DELETE') {
      if (db.answers.some((a) => a.questionId === id)) {
        throw makeError('已有考生作答记录的题目不能删除', 400)
      }
      db.questions = db.questions.filter((item) => item.id !== id)
      addLog(db, principal.username, 'QUESTION_DELETE', `删除试题 #${q.sortOrder}`)
      saveDb(db)
      return null
    }
  }

  if (method === 'GET' && path === '/admin/questions/template') {
    requireRole(['ADMIN', 'SUPER_ADMIN'])
    return `\uFEFF${csvRow('序号', '题型(SINGLE/MULTIPLE)', '题干', '选项A', '选项B', '选项C', '选项D', '正确答案', '分值')}${csvRow(1, 'SINGLE', '1 字节等于多少位？', '4 位', '8 位', '16 位', '32 位', 'B', 4)}`
  }

  if (method === 'GET' && path === '/admin/questions/export') {
    requireRole(['ADMIN', 'SUPER_ADMIN'])
    let csv = `\uFEFF${csvRow('序号', '题型', '题干', '选项A', '选项B', '选项C', '选项D', '正确答案', '分值')}`
    for (const q of [...db.questions].sort((a, b) => a.sortOrder - b.sortOrder)) {
      csv += csvRow(q.sortOrder, q.type, q.content, q.options[0], q.options[1], q.options[2], q.options[3], q.answer.join(''), q.score)
    }
    return csv
  }

  if (method === 'POST' && path === '/admin/questions/import') {
    const principal = requireRole(['ADMIN', 'SUPER_ADMIN'])
    const text = await data.text()
    const rows = parseCsvLines(text)
    let created = 0
    let updated = 0
    for (let i = 1; i < rows.length; i += 1) {
      const [orderStr, type, content, optA, optB, optC, optD, ansStr, scoreStr] = rows[i]
      if (!content || !type) continue
      const sortOrder = Number(orderStr || i)
      const normType = type.toUpperCase().includes('MULT') || type.includes('多') ? 'MULTIPLE' : 'SINGLE'
      const answer = normalizeKeys(String(ansStr || '').split(''))
      const score = Number(scoreStr || (normType === 'SINGLE' ? 4 : 8))
      const existing = db.questions.find((q) => q.sortOrder === sortOrder)
      if (existing) {
        existing.type = normType
        existing.content = content
        existing.options = [optA, optB, optC, optD]
        existing.answer = answer
        existing.score = score
        updated += 1
      } else {
        db.questions.push({
          id: db.seq.question++,
          type: normType,
          content,
          options: [optA, optB, optC, optD],
          answer,
          score,
          sortOrder,
          createTime: formatTime(),
        })
        created += 1
      }
    }
    addLog(db, principal.username, 'QUESTION_IMPORT', `导入题库：新增 ${created}，更新 ${updated}`)
    saveDb(db)
    return { created, updated, skipped: 0, errors: [] }
  }

  // Admin: Scores & Audit
  if (method === 'GET' && path === '/admin/scores') {
    requireRole(['ADMIN', 'SUPER_ADMIN'])
    return getLatestScoreViews(db, params)
  }

  if (method === 'GET' && path === '/admin/scores/stat') {
    requireRole(['ADMIN', 'SUPER_ADMIN'])
    const views = getLatestScoreViews(db, params)
    const makeBands = (list) => [
      { label: '90–100', count: list.filter((v) => v.totalScore >= 90 && v.totalScore <= 100).length },
      { label: '80–89', count: list.filter((v) => v.totalScore >= 80 && v.totalScore <= 89).length },
      { label: '70–79', count: list.filter((v) => v.totalScore >= 70 && v.totalScore <= 79).length },
      { label: '60–69', count: list.filter((v) => v.totalScore >= 60 && v.totalScore <= 69).length },
      { label: '0–59', count: list.filter((v) => v.totalScore >= 0 && v.totalScore <= 59).length },
    ]
    if (views.length === 0) {
      return { count: 0, average: 0, highest: 0, lowest: 0, passRate: 0, bands: makeBands([]) }
    }
    const totals = views.map((v) => v.totalScore)
    const sum = totals.reduce((a, b) => a + b, 0)
    const passCount = views.filter((v) => v.totalScore >= 60).length
    return {
      count: views.length,
      average: Math.round((sum / views.length) * 10) / 10,
      highest: Math.max(...totals),
      lowest: Math.min(...totals),
      passRate: Math.round((passCount * 1000) / views.length) / 10,
      bands: makeBands(views),
    }
  }

  const scoreDetailMatch = path.match(/^\/admin\/scores\/(\d+)\/detail$/)
  if (method === 'GET' && scoreDetailMatch) {
    requireRole(['ADMIN', 'SUPER_ADMIN'])
    const studentId = Number(scoreDetailMatch[1])
    const student = db.students.find((s) => s.id === studentId)
    if (!student) throw makeError('学生不存在', 404)
    const score = [...db.scores].reverse().find((s) => s.studentId === studentId)
    if (!score) throw makeError('该学生尚无成绩', 404)
    const paper = db.papers.find((p) => p.id === score.paperId)
    if (!paper) throw makeError('试卷快照不存在', 404)
    const qMap = new Map(db.questions.map((q) => [q.id, q]))
    const ansMap = new Map(db.answers.filter((a) => a.paperId === paper.id).map((a) => [a.questionId, a]))
    const details = []
    let idx = 1
    for (const qId of paper.questionOrder) {
      const q = qMap.get(qId)
      if (!q) continue
      const origOrder = paper.optionOrders[String(qId)] || BASE_KEYS
      const displayOptions = origOrder.map((origKey) => q.options[BASE_KEYS.indexOf(origKey)] ?? '')
      const ans = ansMap.get(qId)
      const selectedDisplay = ans ? ans.studentAnswer : []
      const correctDisplay = q.answer
        .map((origKey) => {
          const pos = origOrder.indexOf(origKey)
          return pos >= 0 ? BASE_KEYS[pos] : origKey
        })
        .sort()
      details.push({
        index: idx++,
        type: q.type,
        content: q.content,
        options: displayOptions,
        studentAnswer: selectedDisplay,
        correctAnswer: correctDisplay,
        correct: Boolean(ans && ans.isCorrect === 1),
        score: ans ? ans.score : 0,
      })
    }
    return {
      score: {
        id: score.id,
        studentId: student.id,
        studentNo: student.studentNo,
        name: student.name,
        className: student.className,
        totalScore: score.totalScore,
        singleScore: score.singleScore,
        multipleScore: score.multipleScore,
        correctCount: score.correctCount,
        submitTime: score.submitTime,
        duration: score.duration,
      },
      answers: details,
    }
  }

  const scoreModMatch = path.match(/^\/admin\/scores\/(\d+)$/)
  if (method === 'PUT' && scoreModMatch) {
    const principal = requireRole(['SUPER_ADMIN'])
    const scoreId = Number(scoreModMatch[1])
    const score = db.scores.find((s) => s.id === scoreId)
    if (!score) throw makeError('成绩记录不存在', 404)
    const newScore = Number(data?.newScore)
    const reason = String(data?.reason || '').trim()
    if (score.totalScore === newScore) {
      throw makeError('新总分与当前总分相同', 400)
    }
    const oldScore = score.totalScore
    score.totalScore = newScore
    db.modifyLogs.unshift({
      id: db.seq.modifyLog++,
      scoreId: score.id,
      studentId: score.studentId,
      oldScore,
      newScore,
      operatorName: principal.username,
      reason,
      createTime: formatTime(),
    })
    addLog(db, principal.username, 'SCORE_MODIFY', `成绩记录 #${scoreId} 由 ${oldScore} 修改为 ${newScore}，原因：${reason}`)
    saveDb(db)
    const stu = db.students.find((s) => s.id === score.studentId)
    return {
      id: score.id,
      studentId: stu.id,
      studentNo: stu.studentNo,
      name: stu.name,
      className: stu.className,
      totalScore: score.totalScore,
      singleScore: score.singleScore,
      multipleScore: score.multipleScore,
      correctCount: score.correctCount,
      submitTime: score.submitTime,
      duration: score.duration,
    }
  }

  if (method === 'GET' && path === '/admin/scores/modify-log') {
    requireRole(['SUPER_ADMIN'])
    return db.modifyLogs.map((log) => {
      const stu = db.students.find((s) => s.id === log.studentId)
      return {
        ...log,
        studentNo: stu ? stu.studentNo : '-',
        studentName: stu ? stu.name : '-',
      }
    })
  }

  if (method === 'GET' && path === '/admin/scores/system-log') {
    requireRole(['SUPER_ADMIN'])
    return db.systemLogs
  }

  if (method === 'GET' && path === '/admin/scores/export') {
    requireRole(['ADMIN', 'SUPER_ADMIN'])
    let csv = `\uFEFF${csvRow('学号', '姓名', '班级', '总分', '单选得分', '多选得分', '答对题数', '交卷时间', '用时（秒）')}`
    for (const v of getLatestScoreViews(db, params)) {
      csv += csvRow(v.studentNo, v.name, v.className, v.totalScore, v.singleScore, v.multipleScore, v.correctCount, v.submitTime, v.duration)
    }
    return csv
  }

  // Admin: Users
  if (method === 'GET' && path === '/admin/users') {
    requireRole(['SUPER_ADMIN'])
    const kw = String(params.keyword || '').trim().toLowerCase()
    const role = params.role
    const status = params.status
    return db.users
      .filter((u) => (!kw || u.username.toLowerCase().includes(kw) || u.realName.toLowerCase().includes(kw)))
      .filter((u) => (!role || u.role === role))
      .filter((u) => (status === undefined || status === null || status === '' || u.status === Number(status)))
      .map(({ password, ...view }) => view)
  }

  if (method === 'POST' && path === '/admin/users') {
    const principal = requireRole(['SUPER_ADMIN'])
    const username = String(data?.username || '').trim()
    if (db.users.some((u) => u.username === username)) {
      throw makeError('用户名已存在', 400)
    }
    const user = {
      id: db.seq.user++,
      username,
      password: data?.password || 'Admin@123',
      realName: String(data?.realName || '').trim(),
      role: data?.role || 'ADMIN',
      status: 1,
      lastLoginTime: null,
      createTime: formatTime(),
    }
    db.users.push(user)
    addLog(db, principal.username, 'USER_CREATE', `新增管理员 ${user.username}`)
    saveDb(db)
    const { password, ...view } = user
    return view
  }

  const userMatch = path.match(/^\/admin\/users\/(\d+)(?:\/(password))?$/)
  if (userMatch) {
    const principal = requireRole(['SUPER_ADMIN'])
    const id = Number(userMatch[1])
    const sub = userMatch[2]
    const user = db.users.find((u) => u.id === id)
    if (!user) throw makeError('管理员不存在', 404)

    if (method === 'PUT' && !sub) {
      user.realName = String(data?.realName || '').trim()
      user.role = data?.role || user.role
      user.status = Number(data?.status ?? user.status)
      addLog(db, principal.username, 'USER_UPDATE', `编辑管理员 ${user.username}`)
      saveDb(db)
      const { password, ...view } = user
      return view
    }
    if (method === 'PUT' && sub === 'password') {
      user.password = data?.password
      addLog(db, principal.username, 'USER_PASSWORD', `重置管理员 ${user.username} 密码`)
      saveDb(db)
      return null
    }
    if (method === 'DELETE' && !sub) {
      if (user.id === principal.id) {
        throw makeError('不能删除当前登录账号', 400)
      }
      db.users = db.users.filter((u) => u.id !== id)
      addLog(db, principal.username, 'USER_DELETE', `删除管理员 ${user.username}`)
      saveDb(db)
      return null
    }
  }

  throw makeError(`未找到接口 ${method} ${path}`, 404)
}
