import { App } from 'antd'
import { bindFeedback } from '../utils/feedback'

export default function FeedbackBridge() {
  const api = App.useApp()
  bindFeedback(api.message, api.modal)
  return null
}
