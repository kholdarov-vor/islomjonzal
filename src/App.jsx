import { useEffect, useMemo, useRef, useState } from 'react'
import Auth from './components/Auth.jsx'
import AttendanceList from './components/AttendanceList.jsx'
import Icon from './components/Icons.jsx'
import Sidebar from './components/Sidebar.jsx'
import StudentModal from './components/StudentModal.jsx'
import { readStorage, writeStorage } from './storage.js'

function localDate() {
  const now = new Date()
  const offset = now.getTimezoneOffset()
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10)
}

function formatLongDate(value) {
  if (!value) return ''
  const parsedDate = new Date(`${value}T12:00:00`)
  const weekdays = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba']
  const months = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']
  return `${weekdays[parsedDate.getDay()]}, ${parsedDate.getDate()}-${months[parsedDate.getMonth()]} ${parsedDate.getFullYear()}`
}

export default function App() {
  const [users, setUsers] = useState(() => {
    const stored = readStorage('crm_users', [])
    return Array.isArray(stored) ? stored : []
  })
  const [authUser, setAuthUser] = useState(() => readStorage('crm_current_user', null))
  const [students, setStudents] = useState(() => {
    const stored = readStorage('crm_students', [])
    return Array.isArray(stored) ? stored : []
  })
  const [attendance, setAttendance] = useState(() => {
    const stored = readStorage('crm_attendance', {})
    return stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {}
  })
  const [date, setDate] = useState(localDate)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [studentModal, setStudentModal] = useState(null)
  const [studentToDelete, setStudentToDelete] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeItem, setActiveItem] = useState('overview')
  const [toasts, setToasts] = useState([])
  const toastTimers = useRef(new Map())

  useEffect(() => { writeStorage('crm_users', users) }, [users])
  useEffect(() => { writeStorage('crm_current_user', authUser) }, [authUser])
  useEffect(() => { writeStorage('crm_students', students) }, [students])
  useEffect(() => { writeStorage('crm_attendance', attendance) }, [attendance])
  useEffect(() => () => toastTimers.current.forEach((timer) => window.clearTimeout(timer)), [])

  function showToast(message, type = 'success') {
    const id = `${Date.now()}-${Math.random()}`
    setToasts((current) => [...current, { id, message, type }])
    const timer = window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
      toastTimers.current.delete(id)
    }, 3500)
    toastTimers.current.set(id, timer)
  }

  const ownedStudents = useMemo(
    () => students.filter((student) => student.ownerId === authUser?.id),
    [students, authUser],
  )
  const visibleStudents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    const phoneQuery = query.replace(/\D/g, '')
    return ownedStudents.filter((student) => {
      const matchesName = student.name.toLocaleLowerCase().includes(query)
      const matchesPhone = phoneQuery.length > 0 && student.phone.replace(/\D/g, '').includes(phoneQuery)
      const matchesQuery = !query || matchesName || matchesPhone
      const status = attendance?.[date]?.[student.id] ?? ''
      const matchesStatus = statusFilter === 'all' || (statusFilter === 'unmarked' ? !status : status === statusFilter)
      return matchesQuery && matchesStatus
    })
  }, [ownedStudents, search, attendance, date, statusFilter])
  const presentCount = ownedStudents.filter((student) => attendance?.[date]?.[student.id] === '+').length
  const absentCount = ownedStudents.filter((student) => attendance?.[date]?.[student.id] === '-').length
  const unmarkedCount = Math.max(ownedStudents.length - presentCount - absentCount, 0)
  const presentPercent = ownedStudents.length ? Math.round((presentCount / ownedStudents.length) * 100) : 0

  function handleAuth(user, nextUsers) {
    setUsers(nextUsers)
    setAuthUser({ id: user.id, name: user.name, login: user.login })
    showToast(`Xush kelibsiz, ${user.name}.`)
  }

  function saveStudent(student) {
    const isEditing = students.some((item) => item.id === student.id)
    setStudents((current) => isEditing
      ? current.map((item) => item.id === student.id ? student : item)
      : [...current, student])
    setStudentModal(null)
    showToast(isEditing ? 'O‘quvchi ma’lumotlari yangilandi.' : 'Yangi o‘quvchi ro‘yxatga qo‘shildi.')
  }

  function changeAttendance(student, status) {
    setAttendance((current) => ({
      ...current,
      [date]: { ...(current[date] ?? {}), [student.id]: status },
    }))
    showToast(`${student.name}: ${status === '+' ? 'keldi' : 'kelmadi'} deb belgilandi.`)
  }

  function markAllPresent() {
    if (!ownedStudents.length) {
      showToast('Avval o‘quvchi qo‘shing.', 'warning')
      return
    }
    const todaysAttendance = Object.fromEntries(ownedStudents.map((student) => [student.id, '+']))
    setAttendance((current) => ({ ...current, [date]: { ...(current[date] ?? {}), ...todaysAttendance } }))
    showToast(`${ownedStudents.length} nafar o‘quvchi keldi deb belgilandi.`)
  }

  function confirmDeleteStudent() {
    if (!studentToDelete) return
    setStudents((current) => current.filter((student) => student.id !== studentToDelete.id))
    setAttendance((current) => Object.fromEntries(Object.entries(current).map(([day, records]) => {
      const nextRecords = { ...records }
      delete nextRecords[studentToDelete.id]
      return [day, nextRecords]
    })))
    showToast(`${studentToDelete.name} ro‘yxatdan o‘chirildi.`)
    setStudentToDelete(null)
  }

  function logout() {
    setAuthUser(null)
    setMenuOpen(false)
  }

  if (!authUser) return <><Auth users={users} onAuth={handleAuth} /><ToastStack toasts={toasts} onDismiss={(id) => setToasts((current) => current.filter((toast) => toast.id !== id))} /></>

  return (
    <div className="app-shell">
      <div className={`sidebar-scrim ${menuOpen ? 'is-visible' : ''}`} onClick={() => setMenuOpen(false)} />
      <Sidebar user={authUser} activeItem={activeItem} open={menuOpen} onClose={() => setMenuOpen(false)} onNavigate={setActiveItem} onLogout={logout} />

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-leading">
            <button type="button" className="icon-button menu-toggle" aria-label="Navigatsiya menyusini ochish" onClick={() => setMenuOpen(true)}><Icon name="menu" size={20} /></button>
            <span className="topbar-context"><span>ADMIN CONSOLE</span><strong>O‘quv markazi</strong></span>
          </div>
          <div className="topbar-actions">
            <span className="topbar-date"><Icon name="calendar" size={16} />{formatLongDate(date)}</span>
            <span className="topbar-divider" />
            <span className="online-status"><span />Onlayn</span>
            <span className="topbar-user">{authUser.name}</span>
            <button type="button" className="topbar-logout" onClick={logout}><Icon name="logout" size={16} /><span>Chiqish</span></button>
          </div>
        </header>

        <main className="dashboard-content" id="overview">
          <section className="dashboard-heading">
            <div>
              <p className="section-eyebrow"><span /> BUGUNGI NAZORAT</p>
              <h1>Davomat <span>paneli</span></h1>
              <p className="dashboard-subtitle">O‘quvchilar faolligi va kunlik qatnov ko‘rsatkichi.</p>
            </div>
            <div className="heading-actions">
              <label className="date-picker"><Icon name="calendar" size={17} /><span>Sana</span><input aria-label="Davomat sanasini tanlang" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
              <button type="button" className="button button-primary" onClick={() => setStudentModal({ mode: 'create' })}><Icon name="plus" size={17} />O‘quvchi qo‘shish</button>
            </div>
          </section>

          <section className="kpi-grid" aria-label="Davomat statistikasi">
            <article className="kpi-card glass-panel kpi-total"><div className="kpi-top"><span>RO‘YXATDAGI JAMI</span><span className="kpi-icon"><Icon name="users" size={18} /></span></div><div className="kpi-value">{ownedStudents.length}<span>nafar</span></div><p>Faol o‘quvchilar</p><div className="kpi-track"><span style={{ width: ownedStudents.length ? '100%' : '0%' }} /></div></article>
            <article className="kpi-card glass-panel kpi-present"><div className="kpi-top"><span>KELGANLAR</span><span className="kpi-icon"><Icon name="check" size={18} /></span></div><div className="kpi-value">{presentCount}<span>nafar</span></div><p><strong>{presentPercent}%</strong> jami ro‘yxatdan</p><div className="kpi-track"><span style={{ width: `${presentPercent}%` }} /></div></article>
            <article className="kpi-card glass-panel kpi-absent"><div className="kpi-top"><span>KELMAGANLAR</span><span className="kpi-icon"><Icon name="minus" size={18} /></span></div><div className="kpi-value">{absentCount}<span>nafar</span></div><p>Bugun kelmagan</p><div className="kpi-track"><span style={{ width: `${ownedStudents.length ? Math.round(absentCount / ownedStudents.length * 100) : 0}%` }} /></div></article>
            <article className="kpi-card glass-panel kpi-unmarked"><div className="kpi-top"><span>BELGILANMAGAN</span><span className="kpi-icon"><Icon name="activity" size={18} /></span></div><div className="kpi-value">{unmarkedCount}<span>nafar</span></div><p>Davomat kutilmoqda</p><div className="kpi-track"><span style={{ width: `${ownedStudents.length ? Math.round(unmarkedCount / ownedStudents.length * 100) : 0}%` }} /></div></article>
          </section>

          <section className="roster-panel glass-panel" id="students">
            <div className="roster-heading" id="attendance">
              <div className="roster-title"><span className="roster-icon"><Icon name="student" size={19} /></span><div><h2>O‘quvchilar</h2><p>{formatLongDate(date)} <span className="title-dot">·</span> {visibleStudents.length} ta yozuv</p></div></div>
              <div className="roster-actions">
                <label className="search-field"><Icon name="search" size={17} /><input aria-label="O‘quvchi qidirish" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Ism yoki telefon..." />{search && <button type="button" aria-label="Qidiruvni tozalash" onClick={() => setSearch('')}><Icon name="close" size={15} /></button>}</label>
                <button type="button" className="button button-secondary mark-all-button" onClick={markAllPresent}><Icon name="check" size={16} />Barchasiga + qo‘yish</button>
              </div>
            </div>

            <div className="filter-bar" role="group" aria-label="Davomat holati bo‘yicha filtrlash">
              <span className="filter-label"><Icon name="filter" size={15} />Holat:</span>
              <button type="button" className={`filter-chip ${statusFilter === 'all' ? 'is-active' : ''}`} aria-pressed={statusFilter === 'all'} onClick={() => setStatusFilter('all')}>Barchasi <span>{ownedStudents.length}</span></button>
              <button type="button" className={`filter-chip ${statusFilter === '+' ? 'is-active' : ''}`} aria-pressed={statusFilter === '+'} onClick={() => setStatusFilter('+')}><i className="filter-dot dot-present" />Faqat + <span>{presentCount}</span></button>
              <button type="button" className={`filter-chip ${statusFilter === '-' ? 'is-active' : ''}`} aria-pressed={statusFilter === '-'} onClick={() => setStatusFilter('-')}><i className="filter-dot dot-absent" />Faqat − <span>{absentCount}</span></button>
              <button type="button" className={`filter-chip ${statusFilter === 'unmarked' ? 'is-active' : ''}`} aria-pressed={statusFilter === 'unmarked'} onClick={() => setStatusFilter('unmarked')}><i className="filter-dot dot-unmarked" />Belgilanmagan <span>{unmarkedCount}</span></button>
            </div>

            <AttendanceList students={visibleStudents} attendance={attendance} date={date} onStatusChange={changeAttendance} onEdit={(student) => setStudentModal({ mode: 'edit', student })} onDelete={setStudentToDelete} onAdd={() => setStudentModal({ mode: 'create' })} />
            <div className="roster-footer"><span><i className="legend-dot dot-present" />+ Keldi</span><span><i className="legend-dot dot-absent" />− Kelmadi</span><span><i className="legend-dot dot-unmarked" />Belgilanmagan</span><span className="footer-date"><Icon name="calendar" size={14} />{date}</span></div>
          </section>

          <footer className="dashboard-footer"><span>DAVOMAT CRM <i /> Administrator muhiti</span><span>Ma’lumotlar ushbu qurilmada saqlanadi</span></footer>
        </main>
      </div>

      {studentModal && <StudentModal student={studentModal.student} ownerId={authUser.id} onClose={() => setStudentModal(null)} onSave={saveStudent} />}
      {studentToDelete && <div className="modal-backdrop confirm-backdrop"><section className="confirm-modal glass-panel" role="alertdialog" aria-modal="true" aria-labelledby="delete-title"><span className="confirm-icon"><Icon name="trash" size={20} /></span><h2 id="delete-title">O‘quvchini o‘chirasizmi?</h2><p><strong>{studentToDelete.name}</strong> ro‘yxatdan va davomat tarixidan o‘chiriladi.</p><div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setStudentToDelete(null)}>Bekor qilish</button><button type="button" className="button button-danger" onClick={confirmDeleteStudent}><Icon name="trash" size={16} />O‘chirish</button></div></section></div>}
      <ToastStack toasts={toasts} onDismiss={(id) => setToasts((current) => current.filter((toast) => toast.id !== id))} />
    </div>
  )
}

function ToastStack({ toasts, onDismiss }) {
  return (
    <div className="toast-stack" aria-live="polite" aria-relevant="additions">
      {toasts.map((toast) => (
        <div className={`toast toast-${toast.type}`} key={toast.id} role="status">
          <span className="toast-icon"><Icon name={toast.type === 'warning' ? 'warning' : 'check'} size={17} /></span>
          <span>{toast.message}</span>
          <button type="button" aria-label="Bildirishnomani yopish" onClick={() => onDismiss(toast.id)}><Icon name="close" size={15} /></button>
        </div>
      ))}
    </div>
  )
}