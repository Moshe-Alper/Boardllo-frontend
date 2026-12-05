import { useState, useRef, useEffect } from 'react'
import { svgService } from '../../services/svg.service'
import { patchBoard } from '../../store/actions/board.actions'
import { showErrorMsg } from '../../services/event-bus.service'
import { BoardMenu } from './BoardMenu'
import { Droppable } from "react-beautiful-dnd"
import { MemberDraggable } from '../DragDropSystem'
import { Loader } from '../Loader'
import { BoardSharePicker } from './BoardSharePicker'

export function BoardHeader({ board, isSidebarOpen }) {
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [title, setTitle] = useState(board?.title || '')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isShareOpen, setIsShareOpen] = useState(false)
  // The Share button element, for positioning the share picker
  const [shareBtnEl, setShareBtnEl] = useState(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.width = '0px'
      const scrollWidth = textareaRef.current.scrollWidth
      textareaRef.current.style.width = scrollWidth + 'px'
    }
  }, [title, isEditingTitle])

  async function handleTitleUpdate() {
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      showErrorMsg('Board title cannot be empty')
      setTitle(board?.title || '')
      setIsEditingTitle(false)
      return
    }

    try {
      if (trimmedTitle !== board.title) await patchBoard(board._id, { title: trimmedTitle })
      setIsEditingTitle(false)
    } catch {
      setTitle(board?.title || '')
      setIsEditingTitle(false)
    }
  }

  if (!board) return <Loader />
  
  return (
    <section className={`board-header ${isMenuOpen ? 'menu-open' : ''} ${isSidebarOpen ? 'sidebar-open' : ''}`}>
      {isEditingTitle ? (
        <textarea
          ref={textareaRef}
          value={title}
          onChange={(ev) => setTitle(ev.target.value)}
          onBlur={handleTitleUpdate}
          onKeyDown={(ev) => {
            if (ev.key === 'Enter') {
              ev.preventDefault()
              ev.target.blur()
            }
            if (ev.key === 'Escape') {
              setTitle(board?.title || '')
              setIsEditingTitle(false)
            }
          }}
          rows={1}
          autoFocus
        />
      ) : (
        <h1 onClick={() => board?._id && setIsEditingTitle(true)}>{board.title}</h1>
      )}

      <Droppable droppableId="board-members" direction="horizontal" type="member">
        {(provided) => (
          <div ref={provided.innerRef} {...provided.droppableProps} className="members">
            {board.members?.map((member, index) => (
              <MemberDraggable key={member._id} member={member} index={index} />
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>

      <button
        ref={setShareBtnEl}
        className='header-btn share-btn'
        onClick={() => setIsShareOpen(!isShareOpen)}
        aria-expanded={isShareOpen}
      >
        <img src={svgService.memberIcon} alt='' />
        <span>Share</span>
      </button>

      {/* Mounted only while open, so the search starts fresh each time */}
      {isShareOpen && (
        <BoardSharePicker
          board={board}
          anchorEl={shareBtnEl}
          onClose={() => setIsShareOpen(false)}
        />
      )}

      <button className='header-btn' onClick={() => setIsMenuOpen(!isMenuOpen)}>
        <img src={svgService.threeDotsIcon} alt='Menu' />
      </button>

      <BoardMenu
        isOpen={isMenuOpen}
        toggleMenu={() => setIsMenuOpen(!isMenuOpen)}
        board={board}
      />
    </section>
  )
}