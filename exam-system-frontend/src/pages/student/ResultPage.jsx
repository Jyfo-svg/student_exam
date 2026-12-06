import { useEffect, useState } from 'react'
import {
  ArrowRightOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  FileTextOutlined,
  LogoutOutlined,
  TrophyOutlined,
} from '@ant-design/icons'
import { Button, Card, Progress, Skeleton, Tag } from 'antd'
import { useLocation, useNavigate } from 'react-router-dom'
import { authApi, examApi } from '../../api'
import { useAuthStore } from '../../store/auth'
import { message } from '../../utils/feedback'

export default function ResultPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [result, setResult] = useState(location.state?.result || null)
  const [loading, setLoading] = useState(!location.state?.result)
  const displayName = useAuthStore((state) => state.displayName)
  const username = useAuthStore((state) => state.username)
  const clearSession = useAuthStore((state) => state.clearSession)

  useEffect(() => {
    if (result) return
    examApi
      .result()
      .then(setResult)
      .catch((error) => message.error(error.message))
      .finally(() => setLoading(false))
  }, [result])

  const logout = async () => {
    await authApi.logout().catch(() => null)
    clearSession()
    navigate('/student/login', { replace: true })
  }

  if (loading) {
    return (
      <main className="result-shell">
        <Card className="result-loading"><Skeleton active /></Card>
      </main>
    )
  }

  if (!result) {
    return (
      <main className="result-shell">
        <Card className="result-empty">
          <FileTextOutlined />
          <h2>暂时没有成绩记录</h2>
          <Button type="primary" onClick={() => navigate('/student')}>返回考试中心</Button>
        </Card>
      </main>
    )
  }

  return (
    <main className="result-shell">
      <header className="result-topbar">
        <div className="brand-lockup">
          <span className="brand-symbol dark"><span /><span /><span /></span>
          <span><strong>计算机基础考试中心</strong><small>SCORE REPORT</small></span>
        </div>
        <Button type="text" icon={<LogoutOutlined />} onClick={logout}>退出</Button>
      </header>

      <section className="result-content">
        <div className="result-heading">
          <div>
            <Tag bordered={false} color="success"><CheckCircleFilled /> 已交卷</Tag>
            <h1>考试完成，成绩已生成</h1>
            <p>{displayName} · {username} · {result.className}</p>
          </div>
          <Button onClick={() => navigate('/student')}>返回考试中心 <ArrowRightOutlined /></Button>
        </div>

        <div className="result-score-card">
          <div className="score-ring-wrap">
            <Progress
              type="circle"
              percent={result.totalScore}
              size={220}
              strokeWidth={7}
              strokeColor={{ '0%': '#0e7490', '100%': '#37c4af' }}
              trailColor="#e7eef3"
              format={() => (
                <div className="score-ring-label">
                  <span>总分</span>
                  <strong>{result.totalScore}</strong>
                  <small>满分 100</small>
                </div>
              )}
            />
          </div>
          <div className="score-summary">
            <div className="summary-title">
              <TrophyOutlined />
              <span><small>FINAL SCORE</small><h2>{result.totalScore >= 60 ? '顺利通过' : '继续加油'}</h2></span>
            </div>
            <p>
              本次考试共答对 {result.correctCount} 道题。单项选择题得分
              {' '}{result.singleScore} 分，多项选择题得分 {result.multipleScore} 分。
            </p>
            <div className="result-facts">
              <div><span>答对题数</span><strong>{result.correctCount} / 20</strong></div>
              <div><span>考试用时</span><strong>{Math.ceil(result.duration / 60)} 分钟</strong></div>
              <div><span>交卷时间</span><strong>{result.submitTime}</strong></div>
            </div>
          </div>
        </div>

        <div className="result-breakdown-grid">
          <Card>
            <div className="breakdown-icon cyan"><FileTextOutlined /></div>
            <div>
              <span>单项选择题</span>
              <strong>{result.singleScore}<small> / 60</small></strong>
              <Progress percent={Math.round((result.singleScore / 60) * 100)} showInfo={false} strokeColor="#0e7490" />
            </div>
          </Card>
          <Card>
            <div className="breakdown-icon gold"><CheckCircleFilled /></div>
            <div>
              <span>多项选择题</span>
              <strong>{result.multipleScore}<small> / 40</small></strong>
              <Progress percent={Math.round((result.multipleScore / 40) * 100)} showInfo={false} strokeColor="#d99a2b" />
            </div>
          </Card>
          <Card>
            <div className="breakdown-icon green"><ClockCircleOutlined /></div>
            <div>
              <span>答题效率</span>
              <strong>{Math.round(result.duration / 20)}<small> 秒 / 题</small></strong>
              <p>成绩记录已保存，不可再次修改答卷。</p>
            </div>
          </Card>
        </div>

        <div className="result-footer-note">
          标准答案解析默认不展示。如对成绩有疑问，请联系任课教师进行复核。
        </div>
      </section>
    </main>
  )
}
