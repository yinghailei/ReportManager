/**
 * 统一请求封装
 *
 * ⚠️ 当前未被任何模块 import，因此不会进入构建产物、不影响现有静态数据运行。
 * 接入后端时：由 src/api/dataset.ts、src/api/thresholds.ts 使用，stores 再改为调用 api 层。
 */

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  /** 查询参数，undefined / null / 空字符串会被忽略 */
  query?: Record<string, unknown>
  /** 请求体，自动 JSON 序列化 */
  body?: unknown
  /** 超时毫秒，默认 15000 */
  timeout?: number
  signal?: AbortSignal
  headers?: Record<string, string>
}

/** 统一的接口异常 */
export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly payload?: unknown

  constructor(message: string, status: number, code?: string, payload?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.payload = payload
  }
}

/** 接口基地址：vite 代理前缀 / 生产网关地址 */
const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api'
const DEFAULT_TIMEOUT = 15000

/**
 * 读取认证 token
 * TODO(后端接入)：接入登录后改为从 pinia / cookie 中读取，或在此处做 token 刷新
 */
export function getAuthToken(): string | null {
  try {
    return localStorage.getItem('report-manager:token')
  } catch {
    return null
  }
}

function buildUrl(path: string, query?: Record<string, unknown>): string {
  const base = `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
  if (!query) return base

  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    search.append(key, String(value))
  }
  const qs = search.toString()
  return qs ? `${base}?${qs}` : base
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

function extractMessage(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined
  const record = payload as Record<string, unknown>
  const message = record.message ?? record.msg ?? record.error
  return typeof message === 'string' ? message : undefined
}

/** 通用请求方法 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = 'GET',
    query,
    body,
    timeout = DEFAULT_TIMEOUT,
    signal,
    headers = {},
  } = options

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  if (signal) {
    signal.addEventListener('abort', () => controller.abort(), { once: true })
  }

  try {
    const token = getAuthToken()
    const response = await fetch(buildUrl(path, query), {
      method,
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    })

    if (response.status === 401) {
      // TODO(后端接入)：跳转登录页 / 清除 token / 触发刷新
    }

    const text = await response.text()
    const payload = text ? safeParse(text) : null

    if (!response.ok) {
      const record = payload as { code?: string } | null
      throw new ApiError(
        extractMessage(payload) ?? `请求失败（HTTP ${response.status}）`,
        response.status,
        record?.code,
        payload,
      )
    }

    return payload as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('请求超时，请稍后重试', 0)
    }
    throw new ApiError(error instanceof Error ? error.message : '网络异常', 0)
  } finally {
    clearTimeout(timer)
  }
}

export function get<T>(path: string, query?: Record<string, unknown>): Promise<T> {
  return request<T>(path, { method: 'GET', query })
}

export function post<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, { method: 'POST', body })
}

export function put<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, { method: 'PUT', body })
}

export function del<T>(path: string, query?: Record<string, unknown>): Promise<T> {
  return request<T>(path, { method: 'DELETE', query })
}
