import liff from '@line/liff'

export type LineProfile = {
  userId: string
  displayName: string
  pictureUrl?: string
  statusMessage?: string
}

export type LiffEnvironment = {
  liffId: string | null
  isInClient: boolean
  isLoggedIn: boolean
  os: string
  language: string
  lineVersion: string | null
  sdkVersion: string
  viewType: string
}

export type LiffBoot =
  | {
      mode: 'liff'
      environment: LiffEnvironment
      profile: LineProfile | null
      notice?: string
    }
  | {
      mode: 'demo'
      environment: LiffEnvironment
      profile: LineProfile
      notice: string
    }
  | {
      mode: 'error'
      environment: LiffEnvironment
      profile: null
      notice: string
      errorMessage: string
    }

type ShareCheckInPayload = {
  code: string
  createdAt: string
  displayName: string
}

const demoProfile: LineProfile = {
  userId: 'demo-user',
  displayName: 'Demo User',
  statusMessage: 'ローカル確認',
}

export async function bootLiff(liffId?: string): Promise<LiffBoot> {
  if (!liffId) {
    return {
      mode: 'demo',
      environment: createFallbackEnvironment(null),
      profile: demoProfile,
      notice: 'VITE_LIFF_ID 未設定',
    }
  }

  try {
    await liff.init({ liffId })

    const environment = readLiffEnvironment(liffId)
    const profile = environment.isLoggedIn ? await liff.getProfile() : null

    return {
      mode: 'liff',
      environment,
      profile,
      notice: environment.isLoggedIn ? undefined : 'LINEログイン待機中',
    }
  } catch (error) {
    return {
      mode: 'error',
      environment: createFallbackEnvironment(liffId),
      profile: null,
      notice: 'LIFF初期化エラー',
      errorMessage: toErrorMessage(error),
    }
  }
}

export function startLineLogin(action: 'login' | 'logout') {
  if (action === 'logout') {
    liff.logout()
    window.location.reload()
    return
  }

  liff.login({
    redirectUri: window.location.href,
  })
}

export function closeMiniApp() {
  liff.closeWindow()
}

export async function shareCheckIn(payload: ShareCheckInPayload) {
  if (!liff.isLoggedIn()) {
    throw new Error('LINEログインが必要です')
  }

  if (!liff.isApiAvailable('shareTargetPicker')) {
    throw new Error('共有APIを利用できません')
  }

  await liff.shareTargetPicker([
    {
      type: 'text',
      text: `${payload.displayName} checked in: ${payload.code} (${payload.createdAt})`,
    },
  ])
}

export async function copyText(text: string) {
  await navigator.clipboard.writeText(text)
}

function readLiffEnvironment(liffId: string): LiffEnvironment {
  const context = readSafely(() => liff.getContext(), null)
  const contextRecord = asRecord(context)

  return {
    liffId,
    isInClient: readSafely(() => liff.isInClient(), false),
    isLoggedIn: readSafely(() => liff.isLoggedIn(), false),
    os: readSafely(() => liff.getOS(), null) ?? 'unknown',
    language: readSafely(() => liff.getLanguage(), navigator.language),
    lineVersion: readSafely(() => liff.getLineVersion(), null),
    sdkVersion: readSafely(() => liff.getVersion(), 'unknown'),
    viewType: readString(contextRecord, 'viewType') ?? readString(contextRecord, 'type') ?? 'unknown',
  }
}

function createFallbackEnvironment(liffId: string | null): LiffEnvironment {
  return {
    liffId,
    isInClient: false,
    isLoggedIn: false,
    os: detectBrowserOS(),
    language: navigator.language,
    lineVersion: null,
    sdkVersion: 'not initialized',
    viewType: 'browser',
  }
}

function detectBrowserOS() {
  const userAgent = navigator.userAgent.toLowerCase()

  if (userAgent.includes('iphone') || userAgent.includes('ipad')) return 'ios'
  if (userAgent.includes('android')) return 'android'
  if (userAgent.includes('mac')) return 'mac'
  if (userAgent.includes('win')) return 'windows'
  return 'web'
}

function readSafely<T>(read: () => T, fallback: T): T {
  try {
    return read()
  } catch {
    return fallback
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null
}

function readString(record: Record<string, unknown> | null, key: string) {
  const value = record?.[key]
  return typeof value === 'string' && value ? value : null
}

function toErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  return 'Unknown LIFF initialization error'
}
