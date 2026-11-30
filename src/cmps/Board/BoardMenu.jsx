import { useState, useEffect } from 'react'
import { Info, List, Archive, Settings, Brush, Tag, Eye, Copy, Share2, X, LogOut, ChevronLeft } from 'lucide-react'
import { AboutBoard } from './AboutBoard'

const ICON_SIZE = 20

// Board menu on the right of the board. ']' toggles it.
export function BoardMenu({ isOpen, toggleMenu }) {
  const [isAboutBoard, setIsAboutBoard] = useState(false)
  const [description, setDescription] = useState('')

  const admins = [
    { name: 'Admin 1', avatar: 'https://via.placeholder.com/32' },
    { name: 'Admin 2', avatar: 'https://via.placeholder.com/32' },
  ]

  useEffect(() => {
    function handleKeyDown(ev) {
      if (ev.key === ']') toggleMenu()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [toggleMenu])

  const menuItems = [
    {
      icon: Info,
      text: 'About this board',
      subText: 'Add a description to your board',
      action: () => setIsAboutBoard(true),
    },
    { icon: List, text: 'Activity' },
    { icon: Archive, text: 'Archived items' },
    { divider: true },
    { icon: Settings, text: 'Settings' },
    { icon: Brush, text: 'Change background' },
    { icon: Tag, text: 'Labels' },
    { icon: Eye, text: 'Watch' },
    { icon: Copy, text: 'Copy board' },
    { icon: Share2, text: 'Print, export, and share' },
    { icon: X, text: 'Close board' },
    { icon: LogOut, text: 'Leave board' },
  ]

  return (
    <aside className={`board-menu ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen}>
      <header className={`board-menu-header ${isAboutBoard ? 'with-back' : ''}`}>
        {isAboutBoard && (
          <button className="icon-btn back-btn" onClick={() => setIsAboutBoard(false)} title="Back">
            <ChevronLeft size={24} />
          </button>
        )}
        <h3>{isAboutBoard ? 'About this board' : 'Menu'}</h3>
        <button className="icon-btn" onClick={toggleMenu} title="Close menu ( ] )">
          <X size={24} />
        </button>
      </header>
      <hr />

      {!isAboutBoard ? (
        <ul className="board-menu-list">
          {menuItems.map((item, idx) => {
            if (item.divider) return <li key={`divider-${idx}`} className="divider" role="separator" />
            const Icon = item.icon
            return (
              <li key={item.text}>
                <button className="board-menu-item" onClick={item.action}>
                  <Icon size={ICON_SIZE} className="item-icon" />
                  <span className="item-text">
                    <span className="primary">{item.text}</span>
                    {item.subText && <span className="secondary">{item.subText}</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <AboutBoard
          admins={admins}
          description={description}
          setDescription={setDescription}
          onClose={() => setIsAboutBoard(false)}
        />
      )}
    </aside>
  )
}
