import { useEffect, useState } from 'react'
import {
  DeleteOutlined,
  EditOutlined,
  KeyOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import {
  Button,
  Card,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Tag,
} from 'antd'
import { userApi } from '../../api'
import { useAuthStore } from '../../store/auth'
import AdminPageHeading from '../../components/AdminPageHeading'
import { message, modal } from '../../utils/feedback'

export default function UsersPage() {
  const currentRole = useAuthStore((state) => state.role)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({})
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordTarget, setPasswordTarget] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()
  const [passwordForm] = Form.useForm()

  const load = async (params = filters) => {
    setLoading(true)
    try {
      setUsers(await userApi.list(params))
    } catch (error) {
      message.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (currentRole === 'SUPER_ADMIN') load({})
    else setLoading(false)
  }, [currentRole])

  if (currentRole !== 'SUPER_ADMIN') {
    return (
      <div className="admin-page">
        <Card className="no-permission">
          <KeyOutlined />
          <h2>仅超级管理员可访问</h2>
          <p>普通管理员可以管理学生、试题和成绩，但不能维护管理员账号。</p>
        </Card>
      </div>
    )
  }

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    setModalOpen(true)
  }

  const openEdit = (record) => {
    setEditing(record)
    form.setFieldsValue(record)
    setModalOpen(true)
  }

  const save = async () => {
    const values = await form.validateFields()
    setSaving(true)
    try {
      if (editing) {
        await userApi.update(editing.id, values)
        message.success('管理员信息已更新')
      } else {
        await userApi.create(values)
        message.success('管理员已创建')
      }
      setModalOpen(false)
      load()
    } catch (error) {
      message.error(error.message)
    } finally {
      setSaving(false)
    }
  }

  const remove = (record) => {
    modal.confirm({
      title: '删除管理员账号？',
      content: `将删除账号 ${record.username}，此操作不可撤销。`,
      okText: '删除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: async () => {
        try {
          await userApi.remove(record.id)
          message.success('管理员已删除')
          load()
        } catch (error) {
          message.error(error.message)
        }
      },
    })
  }

  const submitPassword = async () => {
    const values = await passwordForm.validateFields()
    try {
      await userApi.resetPassword(passwordTarget.id, values.password)
      message.success('密码已重置')
      setPasswordOpen(false)
      passwordForm.resetFields()
    } catch (error) {
      message.error(error.message)
    }
  }

  const columns = [
    {
      title: '管理员',
      key: 'user',
      render: (_, record) => (
        <div className="table-person">
          <span>{record.realName?.slice(0, 1)}</span>
          <div><strong>{record.realName}</strong><small>{record.username}</small></div>
        </div>
      ),
    },
    {
      title: '角色',
      dataIndex: 'role',
      render: (value) => (
        <Tag color={value === 'SUPER_ADMIN' ? 'gold' : 'cyan'}>
          {value === 'SUPER_ADMIN' ? '超级管理员' : '普通管理员'}
        </Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (value) => <Tag color={value === 1 ? 'success' : 'default'}>{value === 1 ? '启用' : '禁用'}</Tag>,
    },
    { title: '最近登录', dataIndex: 'lastLoginTime', render: (value) => value || '尚未登录' },
    { title: '创建时间', dataIndex: 'createTime' },
    {
      title: '操作',
      key: 'actions',
      width: 210,
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>编辑</Button>
          <Button
            type="link"
            size="small"
            icon={<KeyOutlined />}
            onClick={() => { setPasswordTarget(record); setPasswordOpen(true) }}
          >
            密码
          </Button>
          <Button type="link" danger size="small" icon={<DeleteOutlined />} onClick={() => remove(record)}>删除</Button>
        </Space>
      ),
    },
  ]

  return (
    <div className="admin-page">
      <AdminPageHeading
        eyebrow="ADMINISTRATORS"
        title="用户管理"
        description="管理系统后台账号与角色。只有超级管理员拥有用户管理和成绩修改权限。"
        actions={<Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增管理员</Button>}
      />
      <Card className="filter-card">
        <Form
          layout="inline"
          onFinish={(values) => {
            setFilters(values)
            load(values)
          }}
        >
          <Form.Item name="keyword"><Input allowClear prefix={<SearchOutlined />} placeholder="用户名或姓名" /></Form.Item>
          <Form.Item name="role">
            <Select allowClear placeholder="角色" style={{ width: 150 }} options={[
              { value: 'SUPER_ADMIN', label: '超级管理员' },
              { value: 'ADMIN', label: '普通管理员' },
            ]} />
          </Form.Item>
          <Form.Item name="status">
            <Select allowClear placeholder="状态" style={{ width: 120 }} options={[
              { value: 1, label: '启用' },
              { value: 0, label: '禁用' },
            ]} />
          </Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">查询</Button></Form.Item>
        </Form>
      </Card>
      <Card className="table-card">
        <Table rowKey="id" loading={loading} columns={columns} dataSource={users} pagination={{ pageSize: 10 }} />
      </Card>

      <Modal
        title={editing ? '编辑管理员' : '新增管理员'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={save}
        confirmLoading={saving}
        okText="保存"
        cancelText="取消"
        destroyOnHidden
      >
        <Form form={form} layout="vertical" requiredMark={false}>
          {!editing && (
            <Form.Item label="用户名" name="username" rules={[{ required: true, message: '请输入用户名' }]}>
              <Input placeholder="用于登录的账号" />
            </Form.Item>
          )}
          <Form.Item label="姓名" name="realName" rules={[{ required: true, message: '请输入姓名' }]}>
            <Input placeholder="管理员姓名" />
          </Form.Item>
          <Form.Item label="角色" name="role" rules={[{ required: true, message: '请选择角色' }]}>
            <Select options={[
              { value: 'SUPER_ADMIN', label: '超级管理员' },
              { value: 'ADMIN', label: '普通管理员' },
            ]} />
          </Form.Item>
          {!editing && (
            <Form.Item label="初始密码" name="password" rules={[{ required: true, min: 6, message: '密码至少 6 位' }]}>
              <Input.Password placeholder="至少 6 位" />
            </Form.Item>
          )}
          {editing && (
            <Form.Item label="状态" name="status">
              <Select options={[{ value: 1, label: '启用' }, { value: 0, label: '禁用' }]} />
            </Form.Item>
          )}
        </Form>
      </Modal>

      <Modal
        title={`重置密码 · ${passwordTarget?.realName || ''}`}
        open={passwordOpen}
        onCancel={() => setPasswordOpen(false)}
        onOk={submitPassword}
        okText="确认重置"
        cancelText="取消"
        destroyOnHidden
      >
        <Form form={passwordForm} layout="vertical" requiredMark={false}>
          <Form.Item label="新密码" name="password" rules={[{ required: true, min: 6, message: '密码至少 6 位' }]}>
            <Input.Password placeholder="请输入新密码" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
