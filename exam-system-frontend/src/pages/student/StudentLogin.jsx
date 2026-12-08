import { useEffect, useState } from 'react'
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { Button, Form, Input } from 'antd'
import { useNavigate } from 'react-router-dom'
import { authApi, examApi } from '../../api'
import { useAuthStore } from '../../store/auth'
import { message } from '../../utils/feedback'

export default function StudentLogin() {
  const [loading, setLoading] = useState(false)
  const [form] = Form.useForm()
  const navigate = useNavigate()
  const token = useAuthStore((state) => state.token)
  const role = useAuthStore((state) => state.role)
  const setSession = useAuthStore((state) => state.setSession)

  useEffect(() => {
    if (token && role === 'STUDENT') {
      navigate('/student', { replace: true })
    }
  }, [navigate, role, token])

  const onFinish = async (values) => {
    setLoading(true)
    try {
      const session = await authApi.studentLogin(values)
      setSession(session)
      message.success(`欢迎回来，${session.displayName}`)
      const completedResult = await examApi.result().catch(() => null)
      navigate(completedResult ? '/student/result' : '/student', { replace: true })
    } catch (error) {
      message.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-shell student-auth">
      <section className="auth-story">
        <button className="back-link" onClick={() => navigate('/')}>
          <ArrowLeftOutlined /> 返回首页
        </button>
        <div className="auth-story-content">
          <div className="auth-kicker">STUDENT PORTAL</div>
          <h1>沉着作答，<br />每一步都算数。</h1>
          <p>
            系统将在你开始考试时生成专属试卷。题目与选项顺序均为安全随机，交卷后自动计算成绩。
          </p>
          <div className="auth-rule-list">
            <div>
              <span>01</span>
              <p><strong>限时 45 分钟</strong><small>顶部倒计时实时提醒</small></p>
            </div>
            <div>
              <span>02</span>
              <p><strong>答案实时保存</strong><small>刷新页面可继续作答</small></p>
            </div>
            <div>
              <span>03</span>
              <p><strong>满分 100 分</strong><small>15 道单选 + 5 道多选</small></p>
            </div>
          </div>
        </div>
        <div className="auth-trust">
          <SafetyCertificateOutlined />
          <span>安全随机组卷 · 服务端权威判分</span>
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-card">
          <div className="form-heading">
            <span className="brand-symbol dark">
              <span />
              <span />
              <span />
            </span>
            <div>
              <small>大学生计算机基础</small>
              <h2>考生登录</h2>
            </div>
          </div>
          <p className="form-intro">请输入学号与密码进入考试中心。</p>
          <Form form={form} layout="vertical" size="large" onFinish={onFinish} requiredMark={false}>
            <Form.Item
              label="学号"
              name="studentNo"
              rules={[{ required: true, message: '请输入学号' }]}
            >
              <Input prefix={<UserOutlined />} placeholder="例如：20260001" autoFocus />
            </Form.Item>
            <Form.Item
              label="密码"
              name="password"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password prefix={<LockOutlined />} placeholder="请输入登录密码" />
            </Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              block
              loading={loading}
              className="auth-submit"
            >
              登录考试中心 <ArrowRightOutlined />
            </Button>
          </Form>
          <div
            className="demo-account"
            style={{ cursor: 'pointer' }}
            title="点击自动填入演示账号"
            onClick={() => form.setFieldsValue({ studentNo: '20260001', password: 'Student@123' })}
          >
            <span>演示账号（点击填入）</span>
            <code>20260001</code>
            <span>/</span>
            <code>Student@123</code>
          </div>
          <div className="auth-switch">
            管理人员？
            <button onClick={() => navigate('/admin/login')}>进入管理登录</button>
          </div>
        </div>
        <p className="auth-copyright">© 2026 计算机基础课程组 · 网上考试系统</p>
      </section>
    </main>
  )
}
