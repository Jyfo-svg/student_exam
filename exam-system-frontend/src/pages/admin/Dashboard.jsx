import { useEffect, useState } from 'react'
import {
  ArrowRightOutlined,
  BarChartOutlined,
  BookOutlined,
  CheckCircleOutlined,
  PercentageOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import { Card, Skeleton, Table, Tag } from 'antd'
import { useNavigate } from 'react-router-dom'
import { questionApi, scoreApi, studentAdminApi } from '../../api'
import AdminPageHeading from '../../components/AdminPageHeading'
import { message } from '../../utils/feedback'

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [scores, setScores] = useState([])
  const [students, setStudents] = useState([])
  const [bank, setBank] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([
      scoreApi.stats(),
      scoreApi.list(),
      studentAdminApi.list(),
      questionApi.status(),
    ])
      .then(([statData, scoreData, studentData, bankData]) => {
        setStats(statData)
        setScores(scoreData)
        setStudents(studentData)
        setBank(bankData)
      })
      .catch((error) => message.error(error.message))
      .finally(() => setLoading(false))
  }, [])

  const metrics = [
    {
      label: '已生成成绩',
      value: stats?.count ?? 0,
      suffix: '份',
      icon: <BarChartOutlined />,
      tone: 'cyan',
      note: '按学生最新成绩统计',
    },
    {
      label: '学生总数',
      value: students.length,
      suffix: '人',
      icon: <TeamOutlined />,
      tone: 'navy',
      note: `${students.filter((item) => item.examStatus === 'DONE').length} 人已完成`,
    },
    {
      label: '平均分',
      value: stats?.average ?? 0,
      suffix: '分',
      icon: <PercentageOutlined />,
      tone: 'gold',
      note: `最高 ${stats?.highest ?? 0} / 最低 ${stats?.lowest ?? 0}`,
    },
    {
      label: '题库状态',
      value: bank?.valid ? '就绪' : '待校验',
      suffix: '',
      icon: <CheckCircleOutlined />,
      tone: bank?.valid ? 'green' : 'red',
      note: `${bank?.single ?? 0} 单选 · ${bank?.multiple ?? 0} 多选`,
    },
  ]

  const columns = [
    {
      title: '学生',
      key: 'student',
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
      width: 90,
      render: (value) => <strong className={value >= 60 ? 'score-pass' : 'score-fail'}>{value}</strong>,
    },
    {
      title: '交卷时间',
      dataIndex: 'submitTime',
      width: 170,
    },
  ]

  return (
    <div className="admin-page">
      <AdminPageHeading
        eyebrow="OVERVIEW"
        title="考试工作台"
        description="快速掌握考试规模、完成情况与题库健康度。"
      />
      {loading ? (
        <Card><Skeleton active paragraph={{ rows: 10 }} /></Card>
      ) : (
        <>
          <div className="metric-grid">
            {metrics.map((metric) => (
              <Card className="metric-card" key={metric.label}>
                <div className={`metric-icon ${metric.tone}`}>{metric.icon}</div>
                <span>{metric.label}</span>
                <strong>{metric.value}<small>{metric.suffix}</small></strong>
                <p>{metric.note}</p>
              </Card>
            ))}
          </div>

          <div className="dashboard-grid">
            <Card className="dashboard-panel">
              <div className="panel-heading">
                <div><span className="section-kicker">RECENT SCORES</span><h2>最新成绩</h2></div>
                <button onClick={() => navigate('/admin/scores')}>查看全部 <ArrowRightOutlined /></button>
              </div>
              <Table
                rowKey="id"
                columns={columns}
                dataSource={scores.slice(0, 6)}
                pagination={false}
                locale={{ emptyText: '暂无成绩，学生交卷后将在这里显示' }}
                size="middle"
              />
            </Card>

            <Card className="dashboard-panel health-panel">
              <div className="panel-heading">
                <div><span className="section-kicker">SYSTEM HEALTH</span><h2>运行状态</h2></div>
                <Tag bordered={false} color="success">运行中</Tag>
              </div>
              <div className="health-list">
                <div><span>题库完整性</span><b>{bank?.valid ? '通过' : '待处理'}</b></div>
                <div><span>题目总数</span><b>{bank?.total} 题</b></div>
                <div><span>题库总分</span><b>{bank?.totalScore} 分</b></div>
                <div><span>当前考试中</span><b>{students.filter((item) => item.examStatus === 'DOING').length} 人</b></div>
                <div><span>及格率</span><b>{stats?.passRate ?? 0}%</b></div>
              </div>
              <button className="health-link" onClick={() => navigate('/admin/questions')}>
                <BookOutlined /> 前往试题管理 <ArrowRightOutlined />
              </button>
            </Card>
          </div>

          <div className="quick-action-row">
            <button onClick={() => navigate('/admin/students')}>
              <TeamOutlined /><span><strong>导入学生</strong><small>CSV / Excel 批量维护名单</small></span><ArrowRightOutlined />
            </button>
            <button onClick={() => navigate('/admin/questions')}>
              <BookOutlined /><span><strong>检查题库</strong><small>固定 20 题与 100 分约束</small></span><ArrowRightOutlined />
            </button>
            <button onClick={() => navigate('/admin/scores')}>
              <BarChartOutlined /><span><strong>查看成绩</strong><small>统计、导出与答题明细</small></span><ArrowRightOutlined />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
