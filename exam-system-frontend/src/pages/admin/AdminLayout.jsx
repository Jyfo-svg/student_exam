import { useState } from 'react'
import {
  AuditOutlined,
  BarChartOutlined,
  BookOutlined,
  DashboardOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { Button, Grid, Layout, Menu, Tag } from 'antd'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { authApi } from '../../api'
import { useAuthStore } from '../../store/auth'

const { Sider, Header, Content } = Layout

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const screens = Grid.useBreakpoint()
  const displayName = useAuthStore((state) => state.displayName)
  const username = useAuthStore((state) => state.username)
  const role = useAuthStore((state) => state.role)
  const clearSession = useAuthStore((state) => state.clearSession)
  const isSuper = role === 'SUPER_ADMIN'

  const items = [
    { key: '/admin/dashboard', icon: <DashboardOutlined />, label: '概览' },
    { key: '/admin/students', icon: <TeamOutlined />, label: '学生管理' },
    { key: '/admin/questions', icon: <BookOutlined />, label: '试题管理' },
    { key: '/admin/scores', icon: <BarChartOutlined />, label: '成绩管理' },
    ...(isSuper
      ? [
          { key: '/admin/users', icon: <UserOutlined />, label: '用户管理' },
          { key: '/admin/audit', icon: <AuditOutlined />, label: '审计日志' },
        ]
      : []),
  ]

  const logout = async () => {
    await authApi.logout().catch(() => null)
    clearSession()
    navigate('/admin/login', { replace: true })
  }

  return (
    <Layout className="admin-shell">
      <Sider
        width={248}
        collapsedWidth={screens.lg ? 82 : 0}
        collapsible
        collapsed={collapsed}
        trigger={null}
        className="admin-sider"
      >
        <button className="admin-brand" onClick={() => navigate('/admin/dashboard')}>
          <span className="brand-symbol"><span /><span /><span /></span>
          {!collapsed && (
            <span>
              <strong>EXAM CONTROL</strong>
              <small>课程考试管理</small>
            </span>
          )}
        </button>
        <div className="sider-section-label">{collapsed ? '•••' : '工作台'}</div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={items}
          onClick={({ key }) => {
            navigate(key)
            if (!screens.lg) setCollapsed(true)
          }}
        />
        {!collapsed && (
          <div className="sider-security">
            <AuditOutlined />
            <span>
              <strong>权限已启用</strong>
              <small>{isSuper ? '超级管理员模式' : '普通管理员模式'}</small>
            </span>
          </div>
        )}
      </Sider>

      <Layout>
        <Header className="admin-header">
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed((value) => !value)}
          />
          <div className="admin-header-right">
            <Tag bordered={false} color={isSuper ? 'gold' : 'cyan'}>
              {isSuper ? '超级管理员' : '普通管理员'}
            </Tag>
            <div className="admin-user-chip">
              <div className="avatar-mini">{displayName?.slice(0, 1)}</div>
              <span><strong>{displayName}</strong><small>{username}</small></span>
            </div>
            <Button type="text" icon={<LogoutOutlined />} onClick={logout}>
              退出
            </Button>
          </div>
        </Header>
        <Content className="admin-content">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
