import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { ChevronLeft, ChevronRight, LayoutDashboard, Star } from 'lucide-react'
import { isTypingTarget } from '../../services/util.service'

// Workspace sidebar on the left of the board. '[' toggles it.
export function BoardSidebar({ isOpen, toggleDrawer, boards = [] }) {
    const navigate = useNavigate()

    useEffect(() => {
        function handleKeyDown(ev) {
            if (ev.key !== '[' || ev.ctrlKey || ev.metaKey || ev.altKey) return
            if (isTypingTarget(ev.target)) return
            toggleDrawer()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [toggleDrawer])

    return (
        <div className="board-sidebar">
            {!isOpen && (
                <>
                    <div className="sidebar-rail" onClick={toggleDrawer} />
                    <button className="sidebar-open-btn" onClick={toggleDrawer} title="Open sidebar ( [ )">
                        <ChevronRight size={16} />
                    </button>
                </>
            )}

            <aside className={`sidebar-panel ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen}>
                <header className="sidebar-header">
                    <h3>Boardllo Workspace</h3>
                    <button className="sidebar-close-btn" onClick={toggleDrawer} title="Close sidebar ( [ )">
                        <ChevronLeft size={20} />
                    </button>
                </header>

                <ul className="sidebar-boards">
                    {/* Closed boards are listed on the boards page only */}
                    {boards.filter(board => !board.archivedAt).map(board => (
                        <li key={board._id} className={board.isStarred ? 'starred' : ''}>
                            <button className="sidebar-board-btn" onClick={() => navigate(`/board/${board._id}`)}>
                                <LayoutDashboard size={16} className="board-icon" />
                                <span className="board-title">{board.title}</span>
                            </button>
                            <Star
                                size={19}
                                className="star-icon"
                                fill={board.isStarred ? 'currentColor' : 'none'}
                            />
                        </li>
                    ))}
                </ul>
            </aside>
        </div>
    )
}
