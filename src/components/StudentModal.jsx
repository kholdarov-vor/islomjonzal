import { useEffect, useState } from 'react'
import Icon from './Icons.jsx'

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function formatPhone(value) {
  const digits = value.replace(/\D/g, '')
  const localDigits = digits.startsWith('998') && digits.length > 9 ? digits.slice(3, 12) : digits.slice(0, 9)
  if (!localDigits) return ''
  let formatted = `+998 (${localDigits.slice(0, 2)}`
  if (localDigits.length >= 2) formatted += ')'
  if (localDigits.length > 2) formatted += ` ${localDigits.slice(2, 5)}`
  if (localDigits.length > 5) formatted += `-${localDigits.slice(5, 7)}`
  if (localDigits.length > 7) formatted += `-${localDigits.slice(7, 9)}`
  return formatted
}

export default function StudentModal({ student, ownerId, onClose, onSave }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [error, setError] = useState('')
  const isEditing = Boolean(student)

  useEffect(() => {
    setName(student?.name ?? '')
    setPhone(student?.phone ?? '')
    setBirthDate(student?.birthDate ?? '')
    setError('')
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [student, onClose])

  function handleSubmit(event) {
    event.preventDefault()
    const phoneDigits = phone.replace(/\D/g, '')
    const localDigits = phoneDigits.startsWith('998') && phoneDigits.length > 9 ? phoneDigits.slice(3) : phoneDigits
    if (localDigits.length !== 9) {
      setError('Telefon raqami +998 kodi bilan 9 ta raqamdan iborat bo‘lsin.')
      return
    }
    onSave({
      id: student?.id ?? createId(),
      ownerId: student?.ownerId ?? ownerId,
      name: name.trim(),
      phone: formatPhone(phone),
      birthDate,
      createdAt: student?.createdAt ?? new Date().toISOString(),
    })
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="student-modal glass-panel" role="dialog" aria-modal="true" aria-labelledby="student-modal-title">
        <div className="modal-heading">
          <span className="modal-icon"><Icon name={isEditing ? 'edit' : 'student'} size={19} /></span>
          <div><span className="modal-kicker">O‘QUVCHILAR RO‘YXATI</span><h2 id="student-modal-title">{isEditing ? 'Ma’lumotni tahrirlash' : 'Yangi o‘quvchi'}</h2></div>
          <button type="button" className="icon-button modal-close" aria-label="Oynani yopish" onClick={onClose}><Icon name="close" /></button>
        </div>
        <form className="student-modal-form" onSubmit={handleSubmit}>
          <label className="field-label">
            Ism va familiya <span className="required-mark">*</span>
            <input autoFocus autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Masalan, Aziza Rahimova" />
          </label>
          <label className="field-label">
            Telefon raqam <span className="required-mark">*</span>
            <input type="tel" inputMode="tel" autoComplete="tel" required value={phone} onChange={(event) => setPhone(formatPhone(event.target.value))} placeholder="+998 (90) 123-45-67" />
            <span className="field-hint">O‘zbekiston raqami: +998 va 9 ta raqam</span>
          </label>
          <label className="field-label">
            Tug‘ilgan sana
            <input type="date" value={birthDate} onChange={(event) => setBirthDate(event.target.value)} />
          </label>
          {error && <p className="form-error" role="alert"><Icon name="warning" size={15} />{error}</p>}
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>Bekor qilish</button>
            <button type="submit" className="button button-primary"><Icon name={isEditing ? 'check' : 'plus'} size={17} />{isEditing ? 'O‘zgarishni saqlash' : 'O‘quvchini qo‘shish'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}