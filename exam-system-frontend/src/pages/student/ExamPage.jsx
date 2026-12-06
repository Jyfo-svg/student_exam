import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  CloudSyncOutlined,
  ExclamationCircleFilled,
  FileDoneOutlined,
  LoadingOutlined,
} from '@ant-design/icons'
import {
  Button,
  Checkbox,
  Progress,
  Radio,
  Skeleton,
  Tag,
} from 'antd'
import { useNavigate } from 'react-router-dom'
import { examApi } from '../../api'
import { message, modal } from '../../utils/feedback'

export default function ExamPage() {
  const [paper, setPaper] = useState(null)
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState({})
  const [remaining, setRemaining] = useState(0)
  const [saveState, setSaveState] = useState('saved')
  const [submitting, setSubmitting] = useState(false)
  const [switchCount, setSwitchCount] = useState(0)
  const timers = useRef({})
  const submittedRef = useRef(false)
  const navigate = useNavigate()

  const loadPaper = useCallback(async () => {
    try {
      const data = await examApi.paper()
      const initial = {}
      data.questions.forEach((question) => {
        initial[question.id] = question.savedAnswers || []
      })
      setAnswers(initial)
      setPaper(data)
      setRemaining(data.durationSeconds)
    } catch (error) {
      if (error.status === 409) {
        message.info('考试已结束，正在打开成绩')
        navigate('/student/result', { replace: true })
      } else if (error.status === 404) {
        message.info('当前没有进行中的考试')
        navigate('/student', { replace: true })
      } else {
        message.error(error.message)
      }
    }
  }, [navigate])

  useEffect(() => {
    loadPaper()
  }, [loadPaper])

  useEffect(() => {
    if (!paper) return undefined
    const timer = window.setInterval(() => {
      setRemaining((value) => Math.max(0, value - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [paper])

  useEffect(() => {
    const protect = (event) => event.preventDefault()
    document.addEventListener('contextmenu', protect)
    const onVisibility = () => {
      if (document.visibilityState === 'hidden' && paper && !submittedRef.current) {
        setSwitchCount((count) => {
          const next = count + 1
          message.warning(`检测到第 ${next} 次离开考试页面，系统已记录`)
          return next
        })
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    const unload = (event) => {
      if (!submittedRef.current) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', unload)
    return () => {
      document.removeEventListener('contextmenu', protect)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('beforeunload', unload)
    }
  }, [paper])

  const persistAnswer = useCallback((questionId, nextAnswers) => {
    if (timers.current[questionId]) {
      window.clearTimeout(timers.current[questionId])
    }
    setSaveState('saving')
    timers.current[questionId] = window.setTimeout(async () => {
      try {
        await examApi.saveAnswer({ questionId, answers: nextAnswers })
        setSaveState('saved')
      } catch (error) {
        setSaveState('error')
        message.error(`答案保存失败：${error.message}`)
      }
    }, 300)
  }, [])

  const changeAnswer = (questionId, value) => {
    const next = Array.isArray(value) ? value : value ? [value] : []
    setAnswers((previous) => ({ ...previous, [questionId]: next }))
    persistAnswer(questionId, next)
  }

  const submitExam = useCallback(
    async (automatic = false) => {
      if (!paper || submittedRef.current) return
      if (!automatic) {
        modal.confirm({
          title: '确认提交试卷？',
          icon: <ExclamationCircleFilled />,
          content: `你已作答 ${Object.values(answers).filter((value) => value.length > 0).length} / 20 题，交卷后不能修改。`,
          okText: '确认交卷',
          cancelText: '继续检查',
          onOk: () => submitExam(true),
        })
        return
      }
      submittedRef.current = true
      setSubmitting(true)
      Object.values(timers.current).forEach((timer) => window.clearTimeout(timer))
      try {
        const payload = paper.questions.map((question) => ({
          questionId: question.id,
          answers: answers[question.id] || [],
        }))
        const result = await examApi.submit(payload)
        message.success('交卷成功，成绩已生成')
        navigate('/student/result', { replace: true, state: { result } })
      } catch (error) {
        submittedRef.current = false
        message.error(error.message)
      } finally {
        setSubmitting(false)
      }
    },
    [answers, navigate, paper],
  )

  useEffect(() => {
    if (paper && remaining === 0 && !submittedRef.current) {
      message.warning('考试时间已结束，系统正在自动交卷')
      submitExam(true)
    }
  }, [paper, remaining, submitExam])

  if (!paper) {
    return (
      <main className="exam-loading">
        <div className="loading-card">
          <Skeleton active paragraph={{ rows: 8 }} />
        </div>
      </main>
    )
  }

  const question = paper.questions[current]
  const answeredCount = Object.values(answers).filter((value) => value.length > 0).length
  const selected = answers[question.id] || []
  const urgent = remaining <= 300
  const minutes = String(Math.floor(remaining / 60)).padStart(2, '0')
  const seconds = String(remaining % 60).padStart(2, '0')

  return (
    <main className="exam-shell" onContextMenu={(event) => event.preventDefault()}>
      <header className="exam-header">
        <div className="brand-lockup">
          <span className="brand-symbol dark">
            <span />
            <span />
            <span />
          </span>
          <span>
            <strong>计算机基础 · 在线考试</strong>
            <small>{paper.studentName} · 一人一卷</small>
          </span>
        </div>
        <div className={`exam-clock ${urgent ? 'urgent' : ''}`}>
          <ClockCircleOutlined />
          <span><small>剩余时间</small><strong>{minutes}:{seconds}</strong></span>
        </div>
        <Button
          type="primary"
          icon={<FileDoneOutlined />}
          loading={submitting}
          onClick={() => submitExam(false)}
        >
          交卷
        </Button>
      </header>

      <div className="exam-progress-strip">
        <Progress
          percent={Math.round((answeredCount / 20) * 100)}
          showInfo={false}
          strokeColor="#0e7490"
          trailColor="#dfe8ef"
          size="small"
        />
        <span>已作答 {answeredCount} / 20</span>
        {switchCount > 0 && <Tag color="warning">切屏 {switchCount} 次</Tag>}
      </div>

      <div className="exam-content">
        <section className="question-panel">
          <div className="question-meta">
            <div>
              <span className="question-number">Q{String(current + 1).padStart(2, '0')}</span>
              <Tag bordered={false} color={question.type === 'SINGLE' ? 'cyan' : 'gold'}>
                {question.type === 'SINGLE' ? '单项选择题' : '多项选择题'}
              </Tag>
              <span className="question-score">{question.score} 分</span>
            </div>
            <span className={`save-indicator ${saveState}`}>
              {saveState === 'saving' && <><LoadingOutlined /> 保存中</>}
              {saveState === 'saved' && <><CloudSyncOutlined /> 已保存</>}
              {saveState === 'error' && <><ExclamationCircleFilled /> 保存失败</>}
            </span>
          </div>
          <h2 className="question-title">{question.content}</h2>
          <p className="question-tip">
            {question.type === 'SINGLE' ? '请选择一个正确答案' : '请选择所有正确答案，多选、少选、错选均不得分'}
          </p>

          {question.type === 'SINGLE' ? (
            <Radio.Group
              value={selected[0]}
              onChange={(event) => changeAnswer(question.id, event.target.value)}
              className="answer-options"
            >
              {question.options.map((option) => (
                <Radio.Button value={option.key} key={option.key}>
                  <b>{option.key}</b>
                  <span>{option.text}</span>
                  <CheckCircleFilled className="option-check" />
                </Radio.Button>
              ))}
            </Radio.Group>
          ) : (
            <Checkbox.Group
              value={selected}
              onChange={(values) => changeAnswer(question.id, values)}
              className="answer-options"
            >
              {question.options.map((option) => (
                <Checkbox.Button value={option.key} key={option.key}>
                  <b>{option.key}</b>
                  <span>{option.text}</span>
                  <CheckCircleFilled className="option-check" />
                </Checkbox.Button>
              ))}
            </Checkbox.Group>
          )}

          <div className="question-navigation">
            <Button
              icon={<ArrowLeftOutlined />}
              disabled={current === 0}
              onClick={() => setCurrent((index) => index - 1)}
            >
              上一题
            </Button>
            {current < paper.questions.length - 1 ? (
              <Button
                type="primary"
                onClick={() => setCurrent((index) => index + 1)}
              >
                下一题 <ArrowRightOutlined />
              </Button>
            ) : (
              <Button
                type="primary"
                icon={<FileDoneOutlined />}
                onClick={() => submitExam(false)}
              >
                检查并交卷
              </Button>
            )}
          </div>
        </section>

        <aside className="answer-sheet">
          <div className="sheet-heading">
            <div><small>ANSWER SHEET</small><h3>答题卡</h3></div>
            <span>{answeredCount} / 20</span>
          </div>
          <div className="answer-grid">
            {paper.questions.map((item, index) => {
              const answered = (answers[item.id] || []).length > 0
              return (
                <button
                  key={item.id}
                  className={`${answered ? 'answered' : ''} ${index === current ? 'current' : ''}`}
                  onClick={() => setCurrent(index)}
                >
                  {String(index + 1).padStart(2, '0')}
                </button>
              )
            })}
          </div>
          <div className="sheet-legend">
            <span><i className="legend-current" />当前</span>
            <span><i className="legend-answered" />已答</span>
            <span><i />未答</span>
          </div>
          <div className="sheet-notice">
            <ClockCircleOutlined />
            <p>时间结束后将强制交卷。建议在剩余 5 分钟前检查答题卡。</p>
          </div>
        </aside>
      </div>
    </main>
  )
}
