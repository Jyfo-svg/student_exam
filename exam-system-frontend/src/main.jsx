import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider, App as AntApp } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import App from './App'
import FeedbackBridge from './components/FeedbackBridge'
import './styles.css'

dayjs.locale('zh-cn')

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#0e7490',
          colorInfo: '#0e7490',
          colorSuccess: '#0f9f6e',
          colorWarning: '#d97706',
          colorError: '#dc4a4a',
          borderRadius: 10,
          borderRadiusLG: 16,
          fontFamily:
            '"Inter", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif',
          colorText: '#17243a',
          colorBorder: '#dfe6ef',
        },
        components: {
          Button: { controlHeight: 40, fontWeight: 600 },
          Table: { headerBg: '#f6f8fb', headerColor: '#59677c' },
          Card: { boxShadowTertiary: '0 12px 32px rgba(23, 36, 58, 0.06)' },
        },
      }}
    >
      <AntApp>
        <FeedbackBridge />
        <App />
      </AntApp>
    </ConfigProvider>
  </React.StrictMode>,
)
