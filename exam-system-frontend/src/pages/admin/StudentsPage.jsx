import { useEffect, useState } from 'react'
import {
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  ExportOutlined,
  ImportOutlined,
  KeyOutlined,
  PlusOutlined,
  ReloadOutlined,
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
  Upload,
} from 'antd'
import { studentAdminApi } from '../../api'
import AdminPageHeading from '../../components/AdminPageHeading'
import { message, modal } from '../../utils/feedback'

export default function StudentsPage() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({})
  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordTarget, setPasswordTarget] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()
  const [passwordForm] = Form.useForm()

  const load = async (params = filters) => {
    setLoading(true)
    try {
      setStudents(await studentAdminApi.list(params))
    } catch (error) {
      message.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load({})
  }, [])

  const openCreate = () => {
    setEditing(null)
    form.resetFields()
    form.setFieldsValue({ status: 1 })
    setEditOpen(true)
  }

  const openEdit = (record) => {
    setEditing(record)
    form.setFieldsValue(record)
    setEditOpen(true)
  }

  const save = async () => {
    const values = await form.validateFields()
    setSaving(true)
    try {
      if (editing) {
        await studentAdminApi.update(editing.id, values)
        message.success('学生信息已更新')
      } else {
        await studentAdminApi.create(values)
        message.success('学生已添加')
      }
      setEditOpen(false)
      load()
    } catch (error) {
      message.error(error.message)
    } finally {
      setSaving(false)
    }
  }

  const resetExam = (record) => {
    modal.confirm({
      title: '重置考试状态？',
      content: `将把 ${record.name}（${record.studentNo}）恢复为未考状态，已有成绩记录仍会保留。`,
      okText: '确认重置',
      cancelText: '取消',
      onOk: async () => {
        try {
          await studentAdminApi.resetExam(record.id)
          message.success('考试状态已重置')
          load()
        } catch (error) {
          message.error(error.message)
        }
      },
    })
  }

  const remove = (record) => {
    modal.confirm({
      title: '删除学生？',
      content: '已有考试记录的学生不能删除。此操作不可撤销。',
      okText: '删除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: async () => {
        try {
          await studentAdminApi.remove(record.id)
          message.success('学生已删除')
          load()
        } catch (error) {
          message.error(error.message)
        }
      },
    })
  }

  const importFile = async (file) => {
    try {
      const result = await studentAdminApi.importFile(file)
      message.success(`导入完成：新增 ${result.created}，更新 ${result.updated}，跳过 ${result.skipped}`)
      load()
    } catch (error) {
      message.error(error.message)
    }
    return false
  }

  const submitPassword = async () => {
    const values = await passwordForm.validateFields()
    try {
      await studentAdminApi.resetPassword(passwordTarget.id, values.password)
      message.success('密码已重置')
      setPasswordOpen(false)
      passwordForm.resetFields()
    } catch (error) {
      message.error(error.message)
    }
  }

  const statusTag = (status) => {
    const map = {
      NONE: { text: '未考', color: 'default' },
      DOING: { text: '进行中', color: 'processing' },
      DONE: { text: '已考', color: 'success' },
    }
    return <Tag color={map[status]?.color}>{map[status]?.text || status}</Tag>
  }

  const columns = [
    {
      title: '学生',
      key: 'student',
      width: 200,
      render: (_, record) => (
        <div className="table-person">
          <span>{record.name?.slice(0, 1)}</span>
          <div><strong>{record.name}</strong><small>{record.studentNo}</small></div>
        </div>
      ),
    },
    { title: '班级', dataIndex: 'className', ellipsis: true },
    {
      title: '账号状态',
      dataIndex: 'status',
      width: 100,
      render: (value) => <Tag color={value === 1 ? 'cyan' : 'default'}>{value === 1 ? '启用' : '禁用'}</Tag>,
    },
    {
      title: '考试状态',
      dataIndex: 'examStatus',
      width: 110,
      render: statusTag,
    },
    { title: '创建时间', dataIndex: 'createTime', width: 175 },
    {
      title: '操作',
      key: 'actions',
      width: 260,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>编辑</Button>
          <Button
            type="link"
            size="small"
            icon={<KeyOutlined />}
            onClick={() => {
              setPasswordTarget(record)
              setPasswordOpen(true)
            }}
          >
            密码
          </Button>
          <Button type="link" size="small" icon={<ReloadOutlined />} onClick={() => resetExam(record)}>重置</Button>
          <Button type="link" danger size="small" icon={<DeleteOutlined />} onClick={() => remove(record)}>删除</Button>
        </Space>
      ),
    },
  ]

  return (
    <div className="admin-page">
      <AdminPageHeading
        eyebrow="STUDENTS"
        title="学生管理"
        description="维护考生名单、账号状态与考试资格，支持 CSV / Excel 批量导入。"
        actions={
          <>
            <Button icon={<DownloadOutlined />} onClick={() => studentAdminApi.template().catch((error) => message.error(error.message))}>下载模板</Button>
            <Upload beforeUpload={importFile} showUploadList={false} accept=".csv,.xlsx,.xls">
              <Button icon={<ImportOutlined />}>批量导入</Button>
            </Upload>
            <Button icon={<ExportOutlined />} onClick={() => studentAdminApi.exportFile().catch((error) => message.error(error.message))}>导出名单</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新增学生</Button>
          </>
        }
      />

      <Card className="filter-card">
        <Form
          layout="inline"
          onFinish={(values) => {
            setFilters(values)
            load(values)
          }}
        >
          <Form.Item name="keyword"><Input allowClear prefix={<SearchOutlined />} placeholder="搜索学号或姓名" /></Form.Item>
          <Form.Item name="className"><Input allowClear placeholder="按班级筛选" /></Form.Item>
          <Form.Item name="examStatus">
            <Select allowClear placeholder="考试状态" style={{ width: 140 }} options={[
              { value: 'NONE', label: '未考' },
              { value: 'DOING', label: '进行中' },
              { value: 'DONE', label: '已考' },
            ]} />
          </Form.Item>
          <Form.Item><Button type="primary" htmlType="submit" icon={<SearchOutlined />}>查询</Button></Form.Item>
          <Form.Item><Button onClick={() => { setFilters({}); load({}); }}>重置</Button></Form.Item>
        </Form>
      </Card>

      <Card className="table-card">
        <div className="table-card-heading">
          <span>共 {students.length} 名学生</span>
          <Button type="text" size="small" onClick={() => load()}>刷新</Button>
        </div>
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={students}
          scroll={{ x: 1050 }}
          pagination={{ pageSize: 10, showSizeChanger: true }}
        />
      </Card>

      <Modal
        title={editing ? '编辑学生' : '新增学生'}
        open={editOpen}
        onCancel={() => setEditOpen(false)}
        onOk={save}
        confirmLoading={saving}
        okText="保存"
        cancelText="取消"
        destroyOnHidden
      >
        <Form form={form} layout="vertical" requiredMark={false}>
          <Form.Item label="学号" name="studentNo" rules={[{ required: true, message: '请输入学号' }]}>
            <Input placeholder="例如：20260005" />
          </Form.Item>
          <Form.Item label="姓名" name="name" rules={[{ required: true, message: '请输入姓名' }]}>
            <Input placeholder="请输入学生姓名" />
          </Form.Item>
          <Form.Item label="班级" name="className">
            <Input placeholder="例如：计算机科学 2601 班" />
          </Form.Item>
          {!editing && (
            <Form.Item label="初始密码" name="password" rules={[{ required: true, min: 6, message: '密码至少 6 位' }]}>
              <Input.Password placeholder="至少 6 位" />
            </Form.Item>
          )}
          {editing && (
            <Form.Item label="账号状态" name="status">
              <Select options={[{ value: 1, label: '启用' }, { value: 0, label: '禁用' }]} />
            </Form.Item>
          )}
        </Form>
      </Modal>

      <Modal
        title={`重置密码 · ${passwordTarget?.name || ''}`}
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
