import {
  ArrowRightOutlined,
  BarChartOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  SolutionOutlined,
} from '@ant-design/icons'
import { Button, Tag } from 'antd'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/auth'

export default function LandingPage() {
  const navigate = useNavigate()
  const token = useAuthStore((state) => state.token)
  const role = useAuthStore((state) => state.role)

  const studentTarget =
    token && role === 'STUDENT' ? '/student' : '/student/login'
  const adminTarget =
    token && ['ADMIN', 'SUPER_ADMIN'].includes(role)
      ? '/admin/dashboard'
      : '/admin/login'

  return (
    <main className="landing-shell">
      <div className="landing-grid" />
      <header className="landing-nav">
        <button className="brand-lockup brand-button" onClick={() => navigate('/')}>
          <span className="brand-symbol">
            <span />
            <span />
            <span />
          </span>
          <span>
            <strong>EXAM / 基础</strong>
            <small>COURSE ASSESSMENT</small>
          </span>
        </button>
        <div className="landing-nav-actions">
          <Button type="text" onClick={() => navigate(adminTarget)}>
            管理后台
          </Button>
          <Button type="primary" onClick={() => navigate(studentTarget)}>
            考生入口
          </Button>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-copy">
          <div className="eyebrow">
            <span className="live-dot" />
            2026 课程考试平台
          </div>
          <h1>
            让每一次考试
            <br />
            <span>公平、清晰、可追溯</span>
          </h1>
          <p className="landing-lead">
            《大学生计算机基础》在线考试系统，围绕随机组卷、自动判分与成绩审计构建，为师生提供轻量而可靠的考试体验。
          </p>
          <div className="landing-actions">
            <Button
              type="primary"
              size="large"
              className="hero-primary"
              onClick={() => navigate(studentTarget)}
            >
              进入考生端 <ArrowRightOutlined />
            </Button>
            <Button size="large" onClick={() => navigate(adminTarget)}>
              管理后台
            </Button>
          </div>
          <div className="landing-proof">
            <span>
              <CheckCircleFilled /> 服务端随机组卷
            </span>
            <span>
              <CheckCircleFilled /> 自动判分
            </span>
            <span>
              <CheckCircleFilled /> 修改留痕
            </span>
          </div>
        </div>

        <div className="hero-visual" aria-hidden="true">
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="paper-card paper-back">
            <div className="paper-line short" />
            <div className="paper-line" />
            <div className="paper-line" />
          </div>
          <div className="paper-card paper-main">
            <div className="paper-topline">
              <Tag bordered={false} color="cyan">
                考试进行中
              </Tag>
              <span>34:18</span>
            </div>
            <small>QUESTION 08 / 20</small>
            <h3>下列属于计算机输入设备的是？</h3>
            <div className="fake-option active">
              <b>A</b> 键盘
            </div>
            <div className="fake-option">
              <b>B</b> 显示器
            </div>
            <div className="fake-option">
              <b>C</b> 打印机
            </div>
            <div className="paper-progress">
              <span style={{ width: '58%' }} />
            </div>
          </div>
          <div className="floating-badge badge-score">
            <BarChartOutlined />
            <span>
              <small>自动判分</small>
              <strong>100 分制</strong>
            </span>
          </div>
          <div className="floating-badge badge-safe">
            <SafetyCertificateOutlined />
            <span>
              <small>安全随机</small>
              <strong>一人一卷</strong>
            </span>
          </div>
        </div>
      </section>

      <section className="landing-feature-strip">
        <article>
          <ClockCircleOutlined />
          <div>
            <strong>45 分钟</strong>
            <span>自动计时与交卷</span>
          </div>
        </article>
        <article>
          <SolutionOutlined />
          <div>
            <strong>20 道题</strong>
            <span>15 单选 + 5 多选</span>
          </div>
        </article>
        <article>
          <SafetyCertificateOutlined />
          <div>
            <strong>随机顺序</strong>
            <span>题目与选项双重打乱</span>
          </div>
        </article>
        <article>
          <SettingOutlined />
          <div>
            <strong>五类管理</strong>
            <span>用户到成绩全流程</span>
          </div>
        </article>
      </section>
    </main>
  )
}
