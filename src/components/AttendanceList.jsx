import Icon from './Icons.jsx'

function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return parts.slice(0, 2).map((part) => `${part.charAt(0).toUpperCase()}.`).join('') || '?'
}

function avatarTone(name = '') {
  const palette = ['tone-mint', 'tone-blue', 'tone-amber', 'tone-rose', 'tone-violet', 'tone-cyan']
  const score = Array.from(name).reduce((total, character) => total + character.charCodeAt(0), 0)
  return palette[score % palette.length]
}

function formatBirthDate(value) {
  if (!value) return '—'
  const [year, month, day] = value.split('-')
  return `${day}.${month}.${year}`
}

function StudentAvatar({ name }) {
  return <span className={`student-avatar ${avatarTone(name)}`}>{initials(name)}</span>
}

function StatusButtons({ student, status, onStatusChange }) {
  return (
    <div className="attendance-controls" aria-label={`${student.name} davomatini belgilash`}>
      <button type="button" className={`attendance-button present-control ${status === '+' ? 'is-selected' : ''}`} aria-label={`${student.name}: + Keldi`} aria-pressed={status === '+'} onClick={() => onStatusChange(student, '+')}>
        <span className="status-symbol">+</span><span>Keldi</span>
      </button>
      <button type="button" className={`attendance-button absent-control ${status === '-' ? 'is-selected' : ''}`} aria-label={`${student.name}: - Kelmadi`} aria-pressed={status === '-'} onClick={() => onStatusChange(student, '-')}>
        <span className="status-symbol">−</span><span>Kelmadi</span>
      </button>
    </div>
  )
}

function StatusBadge({ status }) {
  if (status === '+') return <span className="attendance-badge is-present"><span>+</span> Keldi</span>
  if (status === '-') return <span className="attendance-badge is-absent"><span>−</span> Kelmadi</span>
  return <span className="attendance-badge is-unmarked"><span>•</span> Belgilanmagan</span>
}

function StudentActions({ student, onEdit, onDelete }) {
  return (
    <div className="student-actions">
      <button type="button" className="icon-button" title="Tahrirlash" aria-label={`${student.name} ma’lumotlarini tahrirlash`} onClick={() => onEdit(student)}><Icon name="edit" size={17} /></button>
      <button type="button" className="icon-button danger-action" title="O‘chirish" aria-label={`${student.name}ni o‘chirish`} onClick={() => onDelete(student)}><Icon name="trash" size={17} /></button>
    </div>
  )
}

export default function AttendanceList({ students, attendance, date, onStatusChange, onEdit, onDelete, onAdd }) {
  if (!students.length) {
    return (
      <div className="empty-state">
        <span className="empty-icon"><Icon name="student" size={23} /></span>
        <h3>Bu ro‘yxatda o‘quvchi topilmadi</h3>
        <p>Qidiruv yoki filtrni o‘zgartiring, yoxud yangi o‘quvchi qo‘shing.</p>
        <button type="button" className="button button-secondary" onClick={onAdd}><Icon name="plus" size={16} />O‘quvchi qo‘shish</button>
      </div>
    )
  }

  return (
    <>
      <div className="table-scroll">
        <table className="attendance-table">
          <thead><tr><th>O‘QUVCHI</th><th>TELEFON</th><th>TUG‘ILGAN SANA</th><th>BUGUNGI HOLAT</th><th>DAVOMATNI BELGILASH</th><th>AMALLAR</th></tr></thead>
          <tbody>
            {students.map((student) => {
              const status = attendance?.[date]?.[student.id] ?? ''
              return (
                <tr key={student.id}>
                  <td><span className="student-identity"><StudentAvatar name={student.name} /><span><strong>{student.name}</strong><small>O‘quvchi</small></span></span></td>
                  <td><span className="table-secondary">{student.phone}</span></td>
                  <td><span className="table-secondary">{formatBirthDate(student.birthDate)}</span></td>
                  <td><StatusBadge status={status} /></td>
                  <td><StatusButtons student={student} status={status} onStatusChange={onStatusChange} /></td>
                  <td><StudentActions student={student} onEdit={onEdit} onDelete={onDelete} /></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="mobile-student-list">
        {students.map((student) => {
          const status = attendance?.[date]?.[student.id] ?? ''
          return (
            <article className="mobile-student-card" key={student.id}>
              <div className="mobile-card-top">
                <span className="student-identity"><StudentAvatar name={student.name} /><span><strong>{student.name}</strong><small>{formatBirthDate(student.birthDate)}</small></span></span>
                <StudentActions student={student} onEdit={onEdit} onDelete={onDelete} />
              </div>
              <div className="mobile-card-meta"><span className="meta-label">TELEFON</span><span>{student.phone}</span><StatusBadge status={status} /></div>
              <StatusButtons student={student} status={status} onStatusChange={onStatusChange} />
            </article>
          )
        })}
      </div>
    </>
  )
}