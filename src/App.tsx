import {
  BadgeCheck,
  CalendarClock,
  CircleAlert,
  Copy,
  LogIn,
  LogOut,
  RefreshCcw,
  Send,
  ShieldCheck,
  Smartphone,
  TicketCheck,
  UserRound,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import './App.css'
import {
  bootLiff,
  closeMiniApp,
  copyText,
  startLineLogin,
  type LiffBoot,
  shareCheckIn,
} from './liffClient'

type CheckIn = {
  code: string
  createdAt: string
}

type ActionState = {
  tone: 'idle' | 'success' | 'error'
  message: string
}

const STORAGE_KEY = 'line-mini-starter-check-in'
const liffId = import.meta.env.VITE_LIFF_ID?.trim()

const dateFormatter = new Intl.DateTimeFormat('ja-JP', {
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

function readStoredCheckIn(): CheckIn | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as CheckIn) : null
  } catch {
    return null
  }
}

function createCheckInCode() {
  const random = Math.random().toString(36).slice(2, 6).toUpperCase()
  const time = Date.now().toString(36).slice(-4).toUpperCase()
  return `LN-${time}-${random}`
}

function formatDate(value: string | null) {
  if (!value) return '-'
  return dateFormatter.format(new Date(value))
}

function maskUserId(userId?: string) {
  if (!userId) return '未取得'
  return `${userId.slice(0, 5)}...${userId.slice(-4)}`
}

function getInitial(name?: string) {
  return name?.trim().slice(0, 1).toUpperCase() || 'M'
}

function App() {
  const [boot, setBoot] = useState<LiffBoot | null>(null)
  const [checkIn, setCheckIn] = useState<CheckIn | null>(readStoredCheckIn)
  const [action, setAction] = useState<ActionState>({
    tone: 'idle',
    message: '待機中',
  })

  const applyBootResult = useCallback((result: LiffBoot) => {
    setBoot(result)
    setAction({
      tone: result.mode === 'error' ? 'error' : 'success',
      message: result.notice ?? '準備完了',
    })
  }, [])

  const load = useCallback(async () => {
    setBoot(null)
    setAction({ tone: 'idle', message: '初期化中' })
    const result = await bootLiff(liffId)
    applyBootResult(result)
  }, [applyBootResult])

  useEffect(() => {
    let active = true

    void bootLiff(liffId).then((result) => {
      if (active) applyBootResult(result)
    })

    return () => {
      active = false
    }
  }, [applyBootResult])

  const profile = boot?.profile
  const environment = boot?.environment

  const environmentRows = useMemo(
    () => [
      ['LIFF ID', environment?.liffId || '未設定'],
      ['実行環境', environment?.isInClient ? 'LINE内' : '外部ブラウザ'],
      ['ログイン', environment?.isLoggedIn ? '済み' : '未ログイン'],
      ['OS', environment?.os || 'unknown'],
      ['LINE', environment?.lineVersion || 'unknown'],
      ['SDK', environment?.sdkVersion || 'unknown'],
      ['言語', environment?.language || 'unknown'],
      ['画面', environment?.viewType || 'unknown'],
    ],
    [environment],
  )

  const handleCheckIn = () => {
    const next = {
      code: createCheckInCode(),
      createdAt: new Date().toISOString(),
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setCheckIn(next)
    setAction({ tone: 'success', message: 'チェックイン済み' })
  }

  const handleShare = async () => {
    if (!checkIn) {
      setAction({ tone: 'error', message: 'チェックイン未作成' })
      return
    }

    try {
      await shareCheckIn({
        code: checkIn.code,
        createdAt: formatDate(checkIn.createdAt),
        displayName: profile?.displayName ?? 'ゲスト',
      })
      setAction({ tone: 'success', message: '共有しました' })
    } catch (error) {
      setAction({
        tone: 'error',
        message: error instanceof Error ? error.message : '共有に失敗しました',
      })
    }
  }

  const handleCopy = async () => {
    if (!checkIn) {
      setAction({ tone: 'error', message: 'コピー対象なし' })
      return
    }

    try {
      await copyText(checkIn.code)
      setAction({ tone: 'success', message: 'コピーしました' })
    } catch {
      setAction({ tone: 'error', message: 'コピーに失敗しました' })
    }
  }

  const canUseLiffActions = boot?.mode === 'liff'
  const isLoggedIn = environment?.isLoggedIn

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-lockup" aria-label="Mini Check-in">
          <span className="brand-mark">M</span>
          <div>
            <p className="eyebrow">LINE MINI APP</p>
            <h1>Mini Check-in</h1>
          </div>
        </div>
        <div className="topbar-actions">
          <span className={`status-pill status-${boot?.mode ?? 'loading'}`}>
            {boot?.mode === 'liff'
              ? 'LIFF'
              : boot?.mode === 'demo'
                ? 'DEMO'
                : boot?.mode === 'error'
                  ? 'ERROR'
                  : 'LOADING'}
          </span>
          <button
            className="icon-button"
            type="button"
            onClick={load}
            aria-label="再読み込み"
            title="再読み込み"
          >
            <RefreshCcw size={18} strokeWidth={2.4} />
          </button>
        </div>
      </header>

      <section className="summary-band">
        <div className="summary-copy">
          <p className="section-kicker">会員証</p>
          <h2>{profile?.displayName ?? 'ゲストユーザー'}</h2>
          <p className="muted">
            {profile?.statusMessage || boot?.notice || 'LINEプロフィール待機中'}
          </p>
        </div>
        <div className="profile-token" aria-label="プロフィール">
          {profile?.pictureUrl ? (
            <img src={profile.pictureUrl} alt="" />
          ) : (
            <span>{getInitial(profile?.displayName)}</span>
          )}
        </div>
      </section>

      {boot?.mode === 'error' ? (
        <section className="alert-row" role="status">
          <CircleAlert size={18} />
          <span>{boot.errorMessage}</span>
        </section>
      ) : null}

      <section className="content-grid" aria-busy={!boot}>
        <article className="profile-panel">
          <div className="panel-title">
            <UserRound size={20} />
            <h2>プロフィール</h2>
          </div>

          <dl className="profile-facts">
            <div>
              <dt>表示名</dt>
              <dd>{profile?.displayName ?? '未取得'}</dd>
            </div>
            <div>
              <dt>User ID</dt>
              <dd>{maskUserId(profile?.userId)}</dd>
            </div>
            <div>
              <dt>状態</dt>
              <dd>{isLoggedIn ? 'ログイン済み' : '未ログイン'}</dd>
            </div>
          </dl>

          <div className="button-row">
            {isLoggedIn ? (
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  window.localStorage.removeItem(STORAGE_KEY)
                  setCheckIn(null)
                  setAction({ tone: 'idle', message: 'ログアウト処理中' })
                  startLineLogin('logout')
                }}
                disabled={!canUseLiffActions}
              >
                <LogOut size={18} />
                ログアウト
              </button>
            ) : (
              <button
                className="primary-button"
                type="button"
                onClick={() => startLineLogin('login')}
                disabled={!canUseLiffActions}
              >
                <LogIn size={18} />
                LINEログイン
              </button>
            )}
            <button
              className="secondary-button"
              type="button"
              onClick={closeMiniApp}
              disabled={!environment?.isInClient}
            >
              <X size={18} />
              閉じる
            </button>
          </div>
        </article>

        <article className="ticket-panel">
          <div className="panel-title">
            <TicketCheck size={20} />
            <h2>チェックイン</h2>
          </div>

          <div className="ticket-visual" aria-label="チェックインコード">
            <div className="ticket-topline">
              <BadgeCheck size={18} />
              <span>{checkIn ? 'ACTIVE' : 'READY'}</span>
            </div>
            <strong>{checkIn?.code ?? 'LN-READY'}</strong>
            <span>{formatDate(checkIn?.createdAt ?? null)}</span>
          </div>

          <div className="button-row">
            <button className="primary-button" type="button" onClick={handleCheckIn}>
              <CalendarClock size={18} />
              チェックイン
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={handleShare}
              disabled={!checkIn || !canUseLiffActions || !isLoggedIn}
            >
              <Send size={18} />
              共有
            </button>
            <button
              className="icon-button"
              type="button"
              onClick={handleCopy}
              disabled={!checkIn}
              aria-label="コードをコピー"
              title="コードをコピー"
            >
              <Copy size={18} />
            </button>
          </div>
        </article>
      </section>

      <section className="environment-panel">
        <div className="panel-title">
          <Smartphone size={20} />
          <h2>環境</h2>
        </div>
        <div className="environment-grid">
          {environmentRows.map(([label, value]) => (
            <div className="environment-item" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </section>

      <footer className={`action-bar action-${action.tone}`} role="status">
        <ShieldCheck size={18} />
        <span>{action.message}</span>
      </footer>
    </main>
  )
}

export default App
