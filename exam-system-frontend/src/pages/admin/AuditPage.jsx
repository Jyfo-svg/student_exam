import { useEffect, useState } from 'react'
import {
  AuditOutlined,
  HistoryOutlined,
  LockOutlined,
} from '@ant-design/icons'
import { Card, Table, Tabs, Tag } from 'antd'
import { scoreApi } from '../../api'
import { useAuthStore } from '../../store/auth'
import AdminPageHeading from '../../components/AdminPageHeading'
import { message } from '../../utils/feedback'

export default function AuditPage() {
  const role = useAuthStore((state) => state.role)
  const [modifyLogs, setModifyLogs] = useState([])
  const [systemLogs, setSystemLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (role !== 'SUPER_ADMIN') {
      setLoading(false)
      return
    }
    Promise.all([scoreApi.modifyLogs(), scoreApi.systemLogs()])
      .then(([modify, system]) => {
        setModifyLogs(modify)
        setSystemLogs(system)
      })
      .catch((error) => message.error(error.message))
      .finally(() => setLoading(false))
  }, [role])

  if (role !== 'SUPER_ADMIN') {
    return (
      <div className="admin-page">
        <Card className="no-permission">
          <LockOutlined />
          <h2>仅超级管理员可查看审计日志</h2>
          <p>成绩修改记录与关键操作日志不向普通管理员开放。</p>
        </Card>
      </div>
    )
  }

  const modifyColumns = [
    { title: '时间', dataIndex: 'createTime', width: 175 },
    {
      title: '学生',
      key: 'student',
      width: 170,
      render: (_, record) => <div><strong>{record.studentName}</strong><br /><small>{record.studentNo}</small></div>,
    },
    {
      title: '成绩变化',
      key: 'change',
      width: 150,
      render: (_, record) => (
        <span className="score-change">
          <b>{record.oldScore}</b><span>→</span><strong>{record.newScore}</strong>
        </span>
      ),
    },
    { title: '操作人', dataIndex: 'operatorName', width: 130 },
    { title: '修改原因', dataIndex: 'reason' },
  ]

  const systemColumns = [
    { title: '时间', dataIndex: 'createTime', width: 175 },
    { title: '操作人', dataIndex: 'username', width: 130 },
    {
      title: '动作',
      dataIndex: 'action',
      width: 180,
      render: (value) => <Tag bordered={false} color="blue">{value}</Tag>,
    },
    { title: '详情', dataIndex: 'detail' },
    { title: 'IP', dataIndex: 'ip', width: 140 },
  ]

  return (
    <div className="admin-page">
      <AdminPageHeading
        eyebrow="AUDIT TRAIL"
        title="审计日志"
        description="关键操作不可删除。成绩修改记录会永久保留修改前后分值、操作人和原因。"
      />
      <Card className="audit-summary">
        <div><HistoryOutlined /><span><strong>{modifyLogs.length}</strong><small>成绩修改记录</small></span></div>
        <div><AuditOutlined /><span><strong>{systemLogs.length}</strong><small>关键操作日志</small></span></div>
        <div><LockOutlined /><span><strong>只读</strong><small>审计记录不可删除</small></span></div>
      </Card>
      <Card className="table-card">
        <Tabs
          items={[
            {
              key: 'modify',
              label: '成绩修改记录',
              children: (
                <Table
                  rowKey="id"
                  loading={loading}
                  columns={modifyColumns}
                  dataSource={modifyLogs}
                  scroll={{ x: 900 }}
                  pagination={{ pageSize: 10 }}
                  locale={{ emptyText: '暂无成绩修改记录' }}
                />
              ),
            },
            {
              key: 'system',
              label: '关键操作日志',
              children: (
                <Table
                  rowKey="id"
                  loading={loading}
                  columns={systemColumns}
                  dataSource={systemLogs}
                  scroll={{ x: 850 }}
                  pagination={{ pageSize: 10 }}
                  locale={{ emptyText: '暂无操作日志' }}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  )
}
