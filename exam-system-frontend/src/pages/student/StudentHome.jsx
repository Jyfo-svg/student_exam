import { useEffect, useState } from 'react'
import {
  ArrowRightOutlined,
  BarChartOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  FileTextOutlined,
  LogoutOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons'
import { Button, Card, Skeleton, Tag } from 'antd'
import { useNavigate } from 'react-router-dom'
import { authApi, examApi } from '../../api'
import { useAuthStore } from '../../store/auth'
import { message } from '../../utils/feedback'

export default function StudentHome() {
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [result, setResult] = useState(null)
  const navigate = useNavigate()
  const displayName = useAuthStore((state) => state.displayName)
  const username = useAuthStore((state) => state.username)
  const clearSession = useAuthStore((state) => state.clearSession)

  useEffect(() => {
    let active = true
    examApi
      .result()
      .then((data) => {
        if (active) setResult(data)
      })
      .catch(() => {
        if (active) setResult(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const startExam = async () => {
    setStarting(true)
    try {
      await examApi.start()
      navigate('/student/exam')
    } catch (error) {
      if (error.status === 409) {
        const latest = await examApi.result().catch(() => null)
        if (latest) {
          message.info('该场考试已结束，正在打开成绩')
          navigate('/student/result', { replace: true })
          return
        }
      }
      message.error(error.message)
    } finally {
      setStarting(false)
    }
  }

  const logout = async () => {
    await authApi.logout().catch(() => null)
    clearSession()
    navigate('/student/login', { replace: true })
  }

  return (
    <main className="student-home">
      <header className="student-topbar">
        <div className="brand-lockup">
          <span className="brand-symbol dark">
            <span />
            <span />
            <span />
          </span>
          <span>
            <strong>计算机基础考试中心</strong>
            <small>STUDENT DESK</small>
          </span>
        </div>
        <div className="student-user">
          <div className="avatar-mini">{displayName?.slice(0, 1)}</div>
          <span><strong>{displayName}</strong><small>{username}</small></span>
          <Button type="text" icon={<LogoutOutlined />} onClick={logout}>退出</Button>
        </div>
      </header>

      <section className="student-home-body">
        <div className="student-welcome">
          <div>
            <Tag bordered={false} color="cyan">2026 秋季学期</Tag>
            <h1>你好，{displayName}</h1>
            <p>阅读考试说明后开始作答。你的试卷将在点击开始后生成。</p>
          </div>
          <div className="student-date-card">
            <small>当前状态</small>
            <strong>{result ? '考试已完成' : '等待开考'}</strong>
            <span>{result ? '成绩已归档' : '本场限时 45 分钟'}</span>
          </div>
        </div>

        {loading ? (
          <Card className="exam-intro-card"><Skeleton active /></Card>
        ) : result ? (
          <Card className="completed-card">
            <div className="completed-mark"><CheckCircleFilled /></div>
            <div className="completed-copy">
              <span className="section-kicker">EXAM COMPLETED</span>
              <h2>本场考试已经交卷</h2>
              <p>成绩已生成，答题记录不可再修改。你可以查看总分、题型得分与考试用时。</p>
              <div className="completed-score">
                <strong>{result.totalScore}</strong>
                <span>/ 100 分</span>
              </div>
              <Button
                type="primary"
                size="large"
                onClick={() => navigate('/student/result')}
              >
                查看成绩详情 <ArrowRightOutlined />
              </Button>
            </div>
            <div className="completed-breakdown">
              <div><span>单项选择题</span><strong>{result.singleScore} / 60</strong></div>
              <div><span>多项选择题</span><strong>{result.multipleScore} / 40</strong></div>
              <div><span>答对题数</span><strong>{result.correctCount} / 20</strong></div>
            </div>
          </Card>
        ) : (
          <div className="exam-intro-layout">
            <Card className="exam-intro-card">
              <div className="intro-card-head">
                <div>
                  <span className="section-kicker">EXAM BRIEFING</span>
                  <h2>《大学生计算机基础》在线考试</h2>
                </div>
                <div className="exam-time-seal">
                  <strong>45</strong>
                  <span>分钟</span>
                </div>
              </div>
              <div className="intro-stats">
                <div><FileTextOutlined /><span><strong>20 题</strong><small>固定题库</small></span></div>
                <div><BarChartOutlined /><span><strong>100 分</strong><small>自动判分</small></span></div>
                <div><SafetyCertificateOutlined /><span><strong>随机卷</strong><small>顺序打乱</small></span></div>
              </div>
              <div className="score-rule-grid">
                <div><span>单项选择题</span><strong>15 × 4 分</strong><small>选中唯一正确项得分</small></div>
                <div><span>多项选择题</span><strong>5 × 8 分</strong><small>完全一致才得分</small></div>
              </div>
            </Card>

            <Card className="exam-rules-card">
              <h3>考试须知</h3>
              <ol>
                <li>点击开始后计时立即生效，中途退出不会暂停。</li>
                <li>作答选择会实时保存，刷新页面后可以继续。</li>
                <li>倒计时归零时系统自动交卷，请合理安排时间。</li>
                <li>交卷后答案锁定，默认仅能参加一次考试。</li>
                <li>考试期间请勿切换窗口或尝试向外复制试题。</li>
              </ol>
              <div className="rules-note">
                <ClockCircleOutlined />
                剩余 5 分钟时，倒计时会变为醒目的提醒色。
              </div>
              <Button
                type="primary"
                size="large"
                block
                loading={starting}
                onClick={startExam}
              >
                生成试卷并开始考试 <ArrowRightOutlined />
              </Button>
            </Card>
          </div>
        )}
      </section>
    </main>
  )
}
