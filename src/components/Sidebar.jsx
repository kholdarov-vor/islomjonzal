import Icon from './Icons.jsx'

const navigation = [
  { id: 'overview', label: 'Umumiy ko‘rinish', icon: 'home' },
  { id: 'students', label: 'O‘quvchilar', icon: 'users' },
  { id: 'attendance', label: 'Davomat', icon: 'calendar' },
]

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => `${part.charAt(0).toUpperCase()}.`).join('') || 'A.'
}

export default function Sidebar({ user, activeItem, open, onClose, onNavigate, onLogout }) {
  return (
    <aside className={`sidebar ${open ? 'is-open' : ''}`} aria-label="Asosiy navigatsiya">
      <div className="sidebar-brand-row">
        <a className="brand-lockup" href="#overview" onClick={() => onNavigate('overview')}>
          <span className="brand-symbol"><Icon name="activity" size={20} /></span>
          <span>davomat<span className="brand-accent">/</span>crm</span>
        </a>
        <button className="icon-button sidebar-close" type="button" onClick={onClose} aria-label="Menyuni yopish"><Icon name="close" /></button>
      </div>

      <div className="workspace-switcher">
        <span className="workspace-mark"><Icon name="student" size={17} /></span>
        <span className="workspace-copy"><strong>O‘quv markazi</strong><small>Administrator</small></span>
        <span className="workspace-dots" aria-hidden="true">•••</span>
      </div>

      <p className="nav-caption">ISH MAYDONI</p>
      <nav className="side-nav">
        {navigation.map((item) => (
          <a key={item.id} className={`nav-link ${activeItem === item.id ? 'is-active' : ''}`} href={`#${item.id}`} onClick={() => { onNavigate(item.id); onClose() }}>
            <Icon name={item.icon} size={18} /><span>{item.label}</span>{item.id === 'attendance' && <span className="nav-live-dot" />}
          </a>
        ))}
      </nav>

      <div className="sidebar-spacer" />
      <div className="sidebar-tip">
        <span className="tip-icon"><Icon name="spark" size={17} /></span>
        <strong>Bugungi nazorat</strong>
        <p>Davomatni muntazam belgilash hisobotlarni aniq saqlaydi.</p>
      </div>
      <div className="sidebar-profile">
        <span className="profile-avatar">{initials(user.name)}</span>
        <span className="profile-copy"><strong>{user.name}</strong><small>{user.login}</small></span>
        <button className="icon-button profile-logout" type="button" title="Tizimdan chiqish" aria-label="Tizimdan chiqish" onClick={onLogout}><Icon name="logout" size={17} /></button>
      </div>
    </aside>
  )
}