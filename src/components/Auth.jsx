import { useState } from 'react'
import Icon from './Icons.jsx'

async function hashPassword(password) {
  const bytes = new TextEncoder().encode(password)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export default function Auth({ users, onAuth }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isRegister = mode === 'register'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const normalizedLogin = login.trim().toLowerCase()

    try {
      if (isRegister && password !== confirmPassword) {
        setError('Parollar mos kelmadi. Ikkala maydonni tekshiring.')
        return
      }

      const passwordHash = await hashPassword(password)
      if (isRegister) {
        if (users.some((user) => user.login === normalizedLogin)) {
          setError('Bu login allaqachon band. Boshqa login tanlang.')
          return
        }
        const user = {
          id: createId(),
          name: name.trim(),
          login: normalizedLogin,
          passwordHash,
          createdAt: new Date().toISOString(),
        }
        onAuth(user, [...users, user])
      } else {
        const user = users.find((item) => item.login === normalizedLogin && item.passwordHash === passwordHash)
        if (!user) {
          setError('Login yoki parol noto‘g‘ri. Qayta urinib ko‘ring.')
          return
        }
        onAuth(user, users)
      }
    } catch {
      setError('Brauzer xavfsiz kirishni qo‘llab-quvvatlamadi. Boshqa brauzerda urinib ko‘ring.')
    } finally {
      setBusy(false)
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setError('')
  }

  return (
    <main className="auth-screen">
      <section className="auth-story">
        <a className="brand-lockup auth-brand" href="#login" aria-label="Davomat CRM bosh sahifasi">
          <span className="brand-symbol"><Icon name="activity" size={21} /></span>
          <span>davomat<span className="brand-accent">/</span>crm</span>
        </a>
        <div className="story-copy">
          <span className="story-badge"><Icon name="shield" size={14} /> ADMIN CONSOLE</span>
          <h1>Davomat —<br /><span>aniq boshqaruv.</span></h1>
          <p>Har bir o‘quvchi, har bir dars va har bir belgi — yagona boshqaruv markazida.</p>
          <div className="story-metrics">
            <div><strong>01</strong><span>O‘quvchilar</span></div>
            <div><strong>02</strong><span>Kunlik nazorat</span></div>
            <div><strong>03</strong><span>Jonli hisobot</span></div>
          </div>
        </div>
        <div className="story-footer"><span className="story-pulse" />Xavfsiz administrator muhiti<span className="story-version">v1.0</span></div>
        <div className="story-grid" aria-hidden="true" />
      </section>

      <section className="auth-stage" id="login">
        <div className="auth-card glass-panel">
          <div className="auth-card-heading">
            <span className="auth-kicker">ADMINISTRATOR PANELI</span>
            <h2>{isRegister ? 'Hisob yarating' : 'Xush kelibsiz'}</h2>
            <p>{isRegister ? 'Yangi administrator hisobini sozlang.' : 'Davomatni boshqarish uchun tizimga kiring.'}</p>
          </div>
          <div className="auth-switch" role="tablist" aria-label="Kirish yoki ro‘yxatdan o‘tish">
            <button type="button" role="tab" aria-selected={!isRegister} className={!isRegister ? 'is-active' : ''} onClick={() => changeMode('login')}>Kirish</button>
            <button type="button" role="tab" aria-selected={isRegister} className={isRegister ? 'is-active' : ''} onClick={() => changeMode('register')}>Ro‘yxatdan o‘tish</button>
          </div>
          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegister && (
              <label className="field-label">
                Ism-familiya
                <span className="field-control"><Icon name="users" size={17} /><input autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Administrator ismi" /></span>
              </label>
            )}
            <label className="field-label">
              Login yoki email
              <span className="field-control"><Icon name="mail" size={17} /><input autoComplete="username" required value={login} onChange={(event) => setLogin(event.target.value)} placeholder="admin yoki name@example.com" /></span>
            </label>
            <label className="field-label">
              Parol
              <span className="field-control"><Icon name="shield" size={17} /><input type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} minLength="6" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Kamida 6 ta belgi" /></span>
            </label>
            {isRegister && (
              <label className="field-label">
                Parolni tasdiqlang
                <span className="field-control"><Icon name="shield" size={17} /><input type="password" autoComplete="new-password" minLength="6" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Parolni qayta kiriting" /></span>
              </label>
            )}
            {error && <p className="form-error auth-error" role="alert"><Icon name="warning" size={16} />{error}</p>}
            <button type="submit" className="button button-primary auth-submit" disabled={busy}>
              {busy ? 'Tekshirilmoqda...' : isRegister ? 'Hisob yaratish' : 'Tizimga kirish'}
              {!busy && <Icon name="chevron" size={17} />}
            </button>
          </form>
          <p className="auth-note"><Icon name="shield" size={14} />Hisob ma’lumotlari shu qurilmada himoyalangan holda saqlanadi.</p>
        </div>
      </section>
    </main>
  )
}