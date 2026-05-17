import axios from 'axios'

export const http = axios.create({
  baseURL: '',
  timeout: 15000,
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (resp) => resp,
  (err) => {
    const msg =
      err?.response?.data?.message ||
      err?.message ||
      '请求失败，请检查后端是否启动'
    return Promise.reject(new Error(msg))
  }
)

