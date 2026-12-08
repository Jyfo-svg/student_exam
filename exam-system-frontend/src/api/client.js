import axios from 'axios'
import { useAuthStore } from '../store/auth'
import { handleMockRequest, isStaticPagesEnv } from './mockServer'

const client = axios.create({
  baseURL: '/api',
  timeout: 20000,
})

function shouldFallbackToMock(error) {
  if (!error) return false
  if (!error.response) return true
  const contentType = String(error.response.headers?.['content-type'] || '')
  const isJsonBackend = contentType.includes('application/json') || (error.response.data && typeof error.response.data === 'object' && 'code' in error.response.data)
  return !isJsonBackend && [404, 405, 502, 503, 504].includes(error.response.status)
}

function triggerBlobDownload(blob, fallbackName) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fallbackName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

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
    return Promise.reject(Object.assign(new Error(message), { status, rawError: error }))
  },
)

export async function get(path, config) {
  if (isStaticPagesEnv()) {
    return handleMockRequest('GET', path, undefined, config)
  }
  try {
    const response = await client.get(path, config)
    return response.data.data
  } catch (err) {
    if (shouldFallbackToMock(err.rawError)) {
      return handleMockRequest('GET', path, undefined, config)
    }
    throw err
  }
}

export async function post(path, data, config) {
  if (isStaticPagesEnv()) {
    return handleMockRequest('POST', path, data, config)
  }
  try {
    const response = await client.post(path, data, config)
    return response.data.data
  } catch (err) {
    if (shouldFallbackToMock(err.rawError)) {
      return handleMockRequest('POST', path, data, config)
    }
    throw err
  }
}

export async function put(path, data, config) {
  if (isStaticPagesEnv()) {
    return handleMockRequest('PUT', path, data, config)
  }
  try {
    const response = await client.put(path, data, config)
    return response.data.data
  } catch (err) {
    if (shouldFallbackToMock(err.rawError)) {
      return handleMockRequest('PUT', path, data, config)
    }
    throw err
  }
}

export async function del(path, config) {
  if (isStaticPagesEnv()) {
    return handleMockRequest('DELETE', path, undefined, config)
  }
  try {
    const response = await client.delete(path, config)
    return response.data.data
  } catch (err) {
    if (shouldFallbackToMock(err.rawError)) {
      return handleMockRequest('DELETE', path, undefined, config)
    }
    throw err
  }
}

export async function upload(path, file) {
  if (isStaticPagesEnv()) {
    return handleMockRequest('POST', path, file)
  }
  try {
    const form = new FormData()
    form.append('file', file)
    const response = await client.post(path, form)
    return response.data.data
  } catch (err) {
    if (shouldFallbackToMock(err.rawError)) {
      return handleMockRequest('POST', path, file)
    }
    throw err
  }
}

export async function download(path, fallbackName, config = {}) {
  if (isStaticPagesEnv()) {
    const content = await handleMockRequest('GET', path, undefined, config)
    triggerBlobDownload(new Blob([content], { type: 'text/csv;charset=utf-8;' }), fallbackName)
    return
  }
  try {
    const response = await client.get(path, { ...config, responseType: 'blob' })
    triggerBlobDownload(new Blob([response.data]), fallbackName)
  } catch (err) {
    if (shouldFallbackToMock(err.rawError)) {
      const content = await handleMockRequest('GET', path, undefined, config)
      triggerBlobDownload(new Blob([content], { type: 'text/csv;charset=utf-8;' }), fallbackName)
      return
    }
    throw err
  }
}

export default client
