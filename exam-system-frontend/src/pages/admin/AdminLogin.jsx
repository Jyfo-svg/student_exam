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
import { authApi } from '../../api'
import { useAuthStore } from '../../store/auth'
import { message } from '../../utils/feedback'

export default function AdminLogin() {
  const [loading, setLoading] = useState(false)
  const [form] = Form.useForm()
  const navigate = useNavigate()
  const token = useAuthStore((state) => state.token)
  const role = useAuthStore((state) => state.role)
  const setSession = useAuthStore((state) => state.setSession)

  useEffect(() => {
    if (token && ['ADMIN', 'SUPER_ADMIN'].includes(role)) {
      navigate('/admin/dashboard', { replace: true })
    }
  }, [navigate, role, token])

  const onFinish = async (values) => {
    setLoading(true)
    try {
      const session = await authApi.adminLogin(values)
      setSession(session)
      message.success(`欢迎，${session.displayName}`)
      navigate('/admin/dashboard', { replace: true })
    } catch (error) {
      message.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="admin-login-shell">
      <div className="admin-grid-bg" />
      <button className="back-link light" onClick={() => navigate('/')}>
        <ArrowLeftOutlined /> 返回首页
      </button>
      <div className="admin-login-brand">
        <span className="brand-symbol">
          <span />
          <span />
          <span />
        </span>
        <div>
          <strong>EXAM CONTROL</strong>
          <small>教学考试管理平台</small>
        </div>
      </div>
      <section className="admin-login-stage">
        <div className="admin-login-copy">
          <div className="auth-kicker">ADMIN CONSOLE</div>
          <h1>把考试管理的每个环节，<span>放到同一张表里。</span></h1>
          <p>
            从学生名单、固定题库到成绩统计与修改审计，所有关键动作都有清晰入口与权限边界。
          </p>
          <div className="admin-security-note">
            <SafetyCertificateOutlined />
            <div>
              <strong>分级权限控制</strong>
              <span>普通管理员不可修改成绩，超级管理员操作全程留痕。</span>
            </div>
          </div>
        </div>
        <div className="admin-login-card">
          <div className="login-card-head">
            <small>SECURE ACCESS</small>
            <h2>管理员登录</h2>
            <p>使用分配给你的后台账号登录。</p>
          </div>
          <Form form={form} layout="vertical" size="large" onFinish={onFinish} requiredMark={false}>
            <Form.Item
              label="用户名"
              name="username"
              rules={[{ required: true, message: '请输入用户名' }]}
            >
              <Input prefix={<UserOutlined />} placeholder="请输入管理员用户名" autoFocus />
            </Form.Item>
            <Form.Item
              label="密码"
              name="password"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password prefix={<LockOutlined />} placeholder="请输入登录密码" />
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={loading}>
              进入管理控制台 <ArrowRightOutlined />
            </Button>
          </Form>
          <div className="admin-demo-accounts">
            <p>演示账号（点击自动填入）</p>
            <div
              style={{ cursor: 'pointer' }}
              onClick={() => form.setFieldsValue({ username: 'admin', password: 'Admin@123' })}
            >
              <span>超级管理员</span><code>admin / Admin@123</code>
            </div>
            <div
              style={{ cursor: 'pointer' }}
              onClick={() => form.setFieldsValue({ username: 'teacher', password: 'Teacher@123' })}
            >
              <span>普通管理员</span><code>teacher / Teacher@123</code>
            </div>
          </div>
          <div className="auth-switch">
            学生考生？
            <button onClick={() => navigate('/student/login')}>进入考生登录</button>
          </div>
        </div>
      </section>
      <footer>© 2026 COURSE EXAM SYSTEM · AUTHORIZED PERSONNEL ONLY</footer>
    </main>
  )
}
