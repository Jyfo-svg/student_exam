import { useEffect, useState } from 'react'
import {
  BarChartOutlined,
  EditOutlined,
  ExportOutlined,
  EyeOutlined,
  SearchOutlined,
  TrophyOutlined,
  UserOutlined,
} from '@ant-design/icons'
import {
  Button,
  Card,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Progress,
  Select,
  Space,
  Table,
  Tag,
} from 'antd'
import { scoreApi } from '../../api'
import { useAuthStore } from '../../store/auth'
import AdminPageHeading from '../../components/AdminPageHeading'
import { message, modal } from '../../utils/feedback'

export default function ScoresPage() {
  const [scores, setScores] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({})
  const [detailOpen, setDetailOpen] = useState(false)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [modifyOpen, setModifyOpen] = useState(false)
  const [modifyTarget, setModifyTarget] = useState(null)
  const [modifyForm] = Form.useForm()
  const role = useAuthStore((state) => state.role)
  const isSuper = role === 'SUPER_ADMIN'

  const load = async (params = filters) => {
    setLoading(true)
    try {
      const [list, statData] = await Promise.all([
        scoreApi.list(params),
        scoreApi.stats({ keyword: params.keyword, className: params.className }),
      ])
      setScores(list)
      setStats(statData)
    } catch (error) {
      message.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load({})
  }, [])

  const showDetail = async (record) => {
    setDetailOpen(true)
    setDetailLoading(true)
    setDetail(null)
    try {
      setDetail(await scoreApi.detail(record.studentId))
    } catch (error) {
      message.error(error.message)
    } finally {
      setDetailLoading(false)
    }
  }

  const openModify = (record) => {
    setModifyTarget(record)
    modifyForm.setFieldsValue({ newScore: record.totalScore, reason: '' })
    setModifyOpen(true)
  }

  const submitModify = async () => {
    const values = await modifyForm.validateFields()
    modal.confirm({
      title: '确认修改成绩？',
      content: `将 ${modifyTarget.name} 的总分从 ${modifyTarget.totalScore} 分修改为 ${values.newScore} 分。该操作会写入不可删除的审计日志。`,
      okText: '确认修改',
      cancelText: '取消',
      onOk: async () => {
        try {
          await scoreApi.modify(modifyTarget.id, values)
          message.success('成绩已修改并留痕')
          setModifyOpen(false)
          load()
        } catch (error) {
          message.error(error.message)
        }
      },
    })
  }

  const columns = [
    {
      title: '学生',
      key: 'student',
      width: 190,
      render: (_, record) => (
        <div className="table-person">
          <span>{record.name?.slice(0, 1)}</span>
          <div><strong>{record.name}</strong><small>{record.studentNo}</small></div>
        </div>
      ),
    },
    { title: '班级', dataIndex: 'className', ellipsis: true },
    {
      title: '总分',
      dataIndex: 'totalScore',
      width: 100,
      sorter: (a, b) => a.totalScore - b.totalScore,
      render: (value) => <strong className={`score-pill ${value >= 60 ? 'pass' : 'fail'}`}>{value}</strong>,
    },
    { title: '单选', dataIndex: 'singleScore', width: 80, render: (value) => `${value} / 60` },
    { title: '多选', dataIndex: 'multipleScore', width: 80, render: (value) => `${value} / 40` },
    { title: '答对', dataIndex: 'correctCount', width: 80, render: (value) => `${value} 题` },
    { title: '用时', dataIndex: 'duration', width: 90, render: (value) => `${Math.ceil(value / 60)} 分钟` },
    { title: '交卷时间', dataIndex: 'submitTime', width: 185 },
    {
      title: '操作',
      key: 'actions',
      width: isSuper ? 190 : 100,
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => showDetail(record)}>明细</Button>
          {isSuper && (
            <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openModify(record)}>修改总分</Button>
          )}
        </Space>
      ),
    },
  ]

  const maxBand = Math.max(1, ...(stats?.bands?.map((item) => item.count) || [1]))

  return (
    <div className="admin-page">
      <AdminPageHeading
        eyebrow="SCORES & ANALYTICS"
        title="成绩管理"
        description="查询、统计和导出成绩，查看每位考生的答题明细。普通管理员只读，超级管理员可修改总分。"
        actions={
          <Button
            icon={<ExportOutlined />}
            onClick={() =>
              scoreApi.exportFile({ keyword: filters.keyword, className: filters.className })
                .catch((error) => message.error(error.message))
            }
          >
            导出成绩
          </Button>
        }
      />

      <div className="score-stat-grid">
        <Card>
          <span className="stat-icon cyan"><UserOutlined /></span>
          <div><small>有效成绩</small><strong>{stats?.count ?? 0}<em>份</em></strong></div>
        </Card>
        <Card>
          <span className="stat-icon navy"><BarChartOutlined /></span>
          <div><small>平均分</small><strong>{stats?.average ?? 0}<em>分</em></strong></div>
        </Card>
        <Card>
          <span className="stat-icon gold"><TrophyOutlined /></span>
          <div><small>最高 / 最低</small><strong>{stats?.highest ?? 0}<em> / {stats?.lowest ?? 0} 分</em></strong></div>
        </Card>
        <Card>
          <span className="stat-icon green"><BarChartOutlined /></span>
          <div><small>及格率</small><strong>{stats?.passRate ?? 0}<em>%</em></strong></div>
        </Card>
      </div>

      <div className="score-analysis-row">
        <Card className="filter-card score-filter-card">
          <Form
            layout="inline"
            onFinish={(values) => {
              setFilters(values)
              load(values)
            }}
          >
            <Form.Item name="keyword"><Input allowClear prefix={<SearchOutlined />} placeholder="学号或姓名" /></Form.Item>
            <Form.Item name="className"><Input allowClear placeholder="班级" /></Form.Item>
            <Form.Item name="sort">
              <Select allowClear placeholder="排序方式" style={{ width: 150 }} options={[
                { value: 'score_desc', label: '总分从高到低' },
                { value: 'score_asc', label: '总分从低到高' },
                { value: 'studentNo', label: '按学号排序' },
              ]} />
            </Form.Item>
            <Form.Item><Button type="primary" htmlType="submit">查询</Button></Form.Item>
            <Form.Item><Button onClick={() => { setFilters({}); load({}); }}>重置</Button></Form.Item>
          </Form>
        </Card>
        <Card className="band-card">
          <div className="panel-heading compact">
            <div><span className="section-kicker">DISTRIBUTION</span><h3>分数段分布</h3></div>
          </div>
          <div className="band-list">
            {stats?.bands?.map((band) => (
              <div key={band.label}>
                <span>{band.label}</span>
                <Progress
                  percent={Math.round((band.count / maxBand) * 100)}
                  showInfo={false}
                  strokeColor="#0e7490"
                />
                <strong>{band.count}</strong>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="table-card">
        <div className="table-card-heading">
          <span>成绩列表 <Tag bordered={false}>{scores.length} 条</Tag></span>
          {!isSuper && <Tag color="default">成绩修改仅超级管理员可用</Tag>}
        </div>
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={scores}
          scroll={{ x: 1150 }}
          pagination={{ pageSize: 10, showSizeChanger: true }}
        />
      </Card>

      <Drawer
        title="答题明细"
        width={720}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        loading={detailLoading}
      >
        {detail && (
          <>
            <div className="detail-student-banner">
              <div className="avatar-large">{detail.score.name?.slice(0, 1)}</div>
              <div>
                <h3>{detail.score.name}</h3>
                <p>{detail.score.studentNo} · {detail.score.className}</p>
              </div>
              <div className="detail-total">
                <strong>{detail.score.totalScore}</strong><span>总分</span>
              </div>
            </div>
            <div className="detail-answer-list">
              {detail.answers.map((answer) => (
                <article key={answer.index} className={answer.correct ? 'correct' : 'wrong'}>
                  <div className="detail-answer-head">
                    <span>Q{String(answer.index).padStart(2, '0')}</span>
                    <Tag color={answer.type === 'SINGLE' ? 'cyan' : 'gold'}>{answer.type === 'SINGLE' ? '单选' : '多选'}</Tag>
                    <b>{answer.score} 分</b>
                  </div>
                  <h4>{answer.content}</h4>
                  <div className="detail-options">
                    {answer.options.map((text, index) => {
                      const key = ['A', 'B', 'C', 'D'][index]
                      const selected = answer.studentAnswer.includes(key)
                      const correct = answer.correctAnswer.includes(key)
                      return (
                        <div key={key} className={`${selected ? 'selected' : ''} ${correct ? 'is-correct' : ''}`}>
                          <b>{key}</b><span>{text}</span>
                          {correct && <em>正确答案</em>}
                        </div>
                      )
                    })}
                  </div>
                  <p>
                    学生答案：<strong>{answer.studentAnswer.join('、') || '未作答'}</strong>
                    <span>正确答案：{answer.correctAnswer.join('、')}</span>
                  </p>
                </article>
              ))}
            </div>
          </>
        )}
      </Drawer>

      <Modal
        title={`修改总分 · ${modifyTarget?.name || ''}`}
        open={modifyOpen}
        onCancel={() => setModifyOpen(false)}
        onOk={submitModify}
        okText="提交修改"
        cancelText="取消"
        destroyOnHidden
      >
        <div className="score-modify-warning">
          仅可修改总分，单选得分、多选得分、答对题数与答题记录不会改变。操作记录将永久保留。
        </div>
        <Form form={modifyForm} layout="vertical" requiredMark={false}>
          <Form.Item label="新总分" name="newScore" rules={[{ required: true, message: '请输入新总分' }]}>
            <InputNumber min={0} max={100} style={{ width: '100%' }} addonAfter="分" />
          </Form.Item>
          <Form.Item label="修改原因" name="reason" rules={[{ required: true, message: '修改原因不能为空' }, { max: 500 }]}>
            <Input.TextArea rows={4} placeholder="请说明本次成绩修改的具体原因" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
