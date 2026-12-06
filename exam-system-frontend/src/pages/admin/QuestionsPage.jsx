import { useEffect, useState } from 'react'
import {
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  ExportOutlined,
  ImportOutlined,
  PlusOutlined,
  SearchOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Upload,
} from 'antd'
import { questionApi } from '../../api'
import AdminPageHeading from '../../components/AdminPageHeading'
import { message, modal } from '../../utils/feedback'

export default function QuestionsPage() {
  const [questions, setQuestions] = useState([])
  const [bank, setBank] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({})
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()
  const questionType = Form.useWatch('type', form)

  const load = async (params = filters) => {
    setLoading(true)
    try {
      const [list, status] = await Promise.all([
        questionApi.list(params),
        questionApi.status(),
      ])
      setQuestions(list)
      setBank(status)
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
    form.setFieldsValue({
      type: 'SINGLE',
      options: ['', '', '', ''],
      answer: [],
      score: 4,
      sortOrder: (bank?.total || 0) + 1,
    })
    setOpen(true)
  }

  const openEdit = (record) => {
    setEditing(record)
    form.setFieldsValue(record)
    setOpen(true)
  }

  const save = async () => {
    const values = await form.validateFields()
    if (values.type === 'SINGLE' && values.answer.length !== 1) {
      message.error('单选题只能设置一个正确答案')
      return
    }
    setSaving(true)
    try {
      if (editing) {
        await questionApi.update(editing.id, values)
        message.success('试题已更新')
      } else {
        await questionApi.create(values)
        message.success('试题已新增')
      }
      setOpen(false)
      load()
    } catch (error) {
      message.error(error.message)
    } finally {
      setSaving(false)
    }
  }

  const remove = (record) => {
    modal.confirm({
      title: '删除这道题？',
      content: '删除后题库可能暂时不完整，必须重新补齐 15 道单选和 5 道多选。已有答题记录的题目不能删除。',
      okText: '确认删除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: async () => {
        try {
          await questionApi.remove(record.id)
          message.success('试题已删除')
          load()
        } catch (error) {
          message.error(error.message)
        }
      },
    })
  }

  const importFile = async (file) => {
    try {
      const result = await questionApi.importFile(file)
      message.success(`题库导入完成：新增 ${result.created}，更新 ${result.updated}`)
      load()
    } catch (error) {
      message.error(error.message)
    }
    return false
  }

  const columns = [
    {
      title: '序号',
      dataIndex: 'sortOrder',
      width: 70,
      render: (value) => <span className="table-index">{String(value).padStart(2, '0')}</span>,
    },
    {
      title: '题型',
      dataIndex: 'type',
      width: 110,
      render: (value) => <Tag color={value === 'SINGLE' ? 'cyan' : 'gold'}>{value === 'SINGLE' ? '单选' : '多选'}</Tag>,
    },
    {
      title: '题干',
      dataIndex: 'content',
      ellipsis: true,
      render: (value) => <span className="question-content-cell">{value}</span>,
    },
    {
      title: '正确答案',
      dataIndex: 'answer',
      width: 120,
      render: (value) => <code className="answer-code">{value.join(' / ')}</code>,
    },
    {
      title: '分值',
      dataIndex: 'score',
      width: 80,
      render: (value) => <strong>{value} 分</strong>,
    },
    {
      title: '操作',
      key: 'actions',
      width: 145,
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>编辑</Button>
          <Button type="link" danger size="small" icon={<DeleteOutlined />} onClick={() => remove(record)}>删除</Button>
        </Space>
      ),
    },
  ]

  return (
    <div className="admin-page">
      <AdminPageHeading
        eyebrow="QUESTION BANK"
        title="试题管理"
        description="维护固定 20 题题库。考试开始时，服务端会随机打乱题目与选项顺序。"
        actions={
          <>
            <Button icon={<DownloadOutlined />} onClick={() => questionApi.template().catch((error) => message.error(error.message))}>下载模板</Button>
            <Upload beforeUpload={importFile} showUploadList={false} accept=".csv">
              <Button icon={<ImportOutlined />}>导入题库</Button>
            </Upload>
            <Button icon={<ExportOutlined />} onClick={() => questionApi.exportFile().catch((error) => message.error(error.message))}>导出题库</Button>
            <Tooltip title={bank?.total >= 20 ? '题库已满，请先删除一道题再新增' : ''}>
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreate} disabled={bank?.total >= 20}>
                新增试题
              </Button>
            </Tooltip>
          </>
        }
      />

      {bank && (
        <Alert
          className="bank-status-alert"
          type={bank.valid ? 'success' : 'warning'}
          showIcon
          icon={bank.valid ? undefined : <WarningOutlined />}
          message={bank.valid ? '题库状态正常，可直接开始考试' : '题库约束尚未满足，开始考试前必须修正'}
          description={
            <div className="bank-status-line">
              <span>总题数 <strong>{bank.total} / 20</strong></span>
              <span>单选题 <strong>{bank.single} / 15</strong></span>
              <span>多选题 <strong>{bank.multiple} / 5</strong></span>
              <span>总分 <strong>{bank.totalScore} / 100</strong></span>
              {!bank.valid && <em>{bank.warnings.join('；')}</em>}
            </div>
          }
        />
      )}

      <Card className="filter-card">
        <Form
          layout="inline"
          onFinish={(values) => {
            setFilters(values)
            load(values)
          }}
        >
          <Form.Item name="type">
            <Select allowClear placeholder="全部题型" style={{ width: 140 }} options={[
              { value: 'SINGLE', label: '单项选择题' },
              { value: 'MULTIPLE', label: '多项选择题' },
            ]} />
          </Form.Item>
          <Form.Item name="keyword"><Input allowClear prefix={<SearchOutlined />} placeholder="搜索题干内容" style={{ width: 280 }} /></Form.Item>
          <Form.Item><Button type="primary" htmlType="submit">查询</Button></Form.Item>
          <Form.Item><Button onClick={() => { setFilters({}); load({}); }}>重置</Button></Form.Item>
        </Form>
      </Card>

      <Card className="table-card">
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={questions}
          scroll={{ x: 850 }}
          pagination={{ pageSize: 10, showSizeChanger: false }}
        />
      </Card>

      <Modal
        title={editing ? `编辑试题 #${editing.sortOrder}` : '新增试题'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={save}
        confirmLoading={saving}
        width={720}
        okText="保存试题"
        cancelText="取消"
        destroyOnHidden
      >
        <Form form={form} layout="vertical" requiredMark={false} className="question-form">
          <div className="form-row-3">
            <Form.Item label="题型" name="type" rules={[{ required: true }]}>
              <Select
                options={[
                  { value: 'SINGLE', label: '单项选择题' },
                  { value: 'MULTIPLE', label: '多项选择题' },
                ]}
                onChange={(value) => form.setFieldValue('score', value === 'SINGLE' ? 4 : 8)}
              />
            </Form.Item>
            <Form.Item label="分值" name="score" rules={[{ required: true }]}>
              <InputNumber min={1} max={20} addonAfter="分" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="显示序号" name="sortOrder" rules={[{ required: true }]}>
              <InputNumber min={1} max={999} style={{ width: '100%' }} />
            </Form.Item>
          </div>
          <Form.Item label="题干" name="content" rules={[{ required: true, message: '请输入题干' }]}>
            <Input.TextArea rows={3} placeholder="请输入完整题目内容" />
          </Form.Item>
          <div className="option-input-grid">
            {['A', 'B', 'C', 'D'].map((key, index) => (
              <Form.Item
                label={`选项 ${key}`}
                name={['options', index]}
                key={key}
                rules={[{ required: true, message: `请输入选项 ${key}` }]}
              >
                <Input placeholder={`选项 ${key} 内容`} />
              </Form.Item>
            ))}
          </div>
          <Form.Item label="正确答案" name="answer" rules={[{ required: true, type: 'array', min: 1, message: '请选择正确答案' }]}>
            <Checkbox.Group className="answer-key-picker">
              {['A', 'B', 'C', 'D'].map((key) => (
                <Checkbox.Button key={key} value={key}>{key}</Checkbox.Button>
              ))}
            </Checkbox.Group>
          </Form.Item>
          <div className="form-inline-note">
            {questionType === 'SINGLE'
              ? '单选题只能设置一个正确答案，默认 4 分。'
              : '多选题可设置多个答案，必须完全一致才得 8 分。'}
          </div>
        </Form>
      </Modal>
    </div>
  )
}
