import axios from 'axios'
import { useAuthStore } from '../store/auth'

const client = axios.create({
  baseURL: '/api',
  timeout: 20000,
})

client.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const message =
      error.response?.data?.message ||
      (status === 429
        ? '操作过于频繁，请稍后再试'
        : status
          ? `请求失败（${status}）`
          : '无法连接服务器，请确认后端已启动')
    if (status === 401 && !error.config?.url?.includes('/auth/')) {
      window.dispatchEvent(new CustomEvent('exam:unauthorized'))
    }
    return Promise.reject(Object.assign(new Error(message), { status }))
  },
)

export async function get(path, config) {
  const response = await client.get(path, config)
  return response.data.data
}

export async function post(path, data, config) {
  const response = await client.post(path, data, config)
  return response.data.data
}

export async function put(path, data, config) {
  const response = await client.put(path, data, config)
  return response.data.data
}

export async function del(path, config) {
  const response = await client.delete(path, config)
  return response.data.data
}

export async function upload(path, file) {
  const form = new FormData()
  form.append('file', file)
  const response = await client.post(path, form)
  return response.data.data
}

export async function download(path, fallbackName, config = {}) {
  const response = await client.get(path, { ...config, responseType: 'blob' })
  const blob = new Blob([response.data])
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fallbackName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export default client
