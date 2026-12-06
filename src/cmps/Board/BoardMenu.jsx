import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router'
import { Info, List, Archive, Brush, Tag, Copy, Share2, X, LogOut, ChevronLeft, RotateCcw } from 'lucide-react'
import { AboutBoard } from './AboutBoard'
import { ChangeBackground } from './menu/ChangeBackground'
import { BoardLabels } from './menu/BoardLabels'
import { PrintExportShare } from './menu/PrintExportShare'
import { ArchivedItems } from './menu/ArchivedItems'
import { CopyBoard } from './menu/CopyBoard'
import { BoardActivity } from './menu/BoardActivity'
import { patchBoard, removeBoardMember } from '../../store/actions/board.actions'
import { showSuccessMsg, showErrorMsg } from '../../services/event-bus.service'
import { userService } from '../../services/user'
import { isBoardOwner, isTheOwner } from '../../services/board/board-permissions'
import { isTypingTarget } from '../../services/util.service'

const ICON_SIZE = 20

// Sub-views of the menu. 'main' is the item list; each other view has its own title and a Back button
const VIEW_TITLES = {
  main: 'Menu',
  about: 'About this board',
  background: 'Change background',
  labels: 'Labels',
  share: 'Print, export, and share',
  archived: 'Archived items',
  copy: 'Copy board',
  activity: 'Activity',
}

// Board menu on the right of the board. ']' toggles it.
export function BoardMenu({ board, isOpen, toggleMenu }) {
  const [view, setView] = useState('main')
  const navigate = useNavigate()

  useEffect(() => {
    function handleKeyDown(ev) {
      if (ev.key !== ']' || ev.ctrlKey || ev.metaKey || ev.altKey) return
      if (isTypingTarget(ev.target)) return
      toggleMenu()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [toggleMenu])

  // Closing the menu goes back to the item list, so it always reopens there
  const [wasOpen, setWasOpen] = useState(isOpen)
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen)
    if (!isOpen) setView('main')
  }

  const loggedinUser = userService.getLoggedinUser()
  const isOwner = isBoardOwner(board, loggedinUser)
  const isClosed = Boolean(board?.archivedAt)

  async function onToggleClosed() {
    if (!isClosed && !confirm(`Close "${board.title}"? It will be hidden from your boards until it is reopened.`)) return
    try {
      await patchBoard(board._id, { archivedAt: isClosed ? null : Date.now() })
      showSuccessMsg(isClosed ? 'Board reopened' : 'Board closed')
      if (!isClosed) toggleMenu()
    } catch {
      showErrorMsg(`Could not ${isClosed ? 'reopen' : 'close'} the board`)
    }
  }

  // The server then tells this user's tabs they left, which shows a message and leaves any open copy of the board
  async function onLeave() {
    if (!confirm(`Leave "${board.title}"? You will lose access to it until someone adds you again.`)) return
    try {
      await removeBoardMember(board._id, loggedinUser._id)
      navigate('/board')
    } catch {
      showErrorMsg('Could not leave the board')
    }
  }

  const menuItems = [
    {
      icon: Info,
      text: 'About this board',
      subText: 'Add a description to your board',
      action: () => setView('about'),
    },
    { icon: List, text: 'Activity', action: () => setView('activity') },
    { icon: Archive, text: 'Archived items', action: () => setView('archived') },
    { divider: true },
    { icon: Brush, text: 'Change background', action: () => setView('background') },
    { icon: Tag, text: 'Labels', action: () => setView('labels') },
    { icon: Copy, text: 'Copy board', action: () => setView('copy') },
    { icon: Share2, text: 'Print, export, and share', action: () => setView('share') },
    // Only the owner (or an admin) can close or reopen a board; the owner can't leave it
    isOwner && (isClosed
      ? { icon: RotateCcw, text: 'Reopen board', action: onToggleClosed }
      : { icon: X, text: 'Close board', action: onToggleClosed }),
    loggedinUser && !isTheOwner(board, loggedinUser) && { icon: LogOut, text: 'Leave board', action: onLeave },
  ].filter(Boolean)

  if (!board) return null
  const isMain = view === 'main'

  return (
    <aside className={`board-menu ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen}>
      <header className={`board-menu-header ${isMain ? '' : 'with-back'}`}>
        {!isMain && (
          <button className="icon-btn back-btn" onClick={() => setView('main')} title="Back">
            <ChevronLeft size={24} />
          </button>
        )}
        <h3>{VIEW_TITLES[view]}</h3>
        <button className="icon-btn" onClick={toggleMenu} title="Close menu ( ] )">
          <X size={24} />
        </button>
      </header>
      <hr />

      {view === 'main' && (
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
      )}

      {view === 'about' && <AboutBoard board={board} />}
      {view === 'background' && <ChangeBackground board={board} />}
      {view === 'labels' && <BoardLabels board={board} />}
      {view === 'activity' && <BoardActivity board={board} closeMenu={toggleMenu} />}
      {view === 'archived' && <ArchivedItems board={board} />}
      {view === 'copy' && <CopyBoard board={board} closeMenu={toggleMenu} />}
      {view === 'share' && <PrintExportShare board={board} closeMenu={toggleMenu} />}
    </aside>
  )
}
