import { useState } from 'react'
import { useNavigate } from 'react-router'
import { copyBoard } from '../../../store/actions/board.actions'
import { showSuccessMsg, showErrorMsg } from '../../../services/event-bus.service'
import { activeItems } from '../../../services/board/board-ops'

// "Copy board" view of the board menu: makes a new board of your own from this one
export function CopyBoard({ board, closeMenu }) {
  const [title, setTitle] = useState(`${board.title} (copy)`.slice(0, 200))
  const [keepCards, setKeepCards] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const navigate = useNavigate()

  const lists = activeItems(board.groups)
  const cardCount = lists.reduce((sum, group) => sum + activeItems(group.tasks).length, 0)
  const isValid = Boolean(title.trim())

  async function onSubmit(ev) {
    ev.preventDefault()
    if (!isValid || isSaving) return
    setIsSaving(true)
    try {
      const newBoard = await copyBoard(board._id, { title: title.trim(), keepCards })
      showSuccessMsg(`"${newBoard.title}" created`)
      closeMenu()
      navigate(`/board/${newBoard._id}`)
    } catch {
      showErrorMsg('Could not copy the board')
      setIsSaving(false)
    }
  }

  return (
    <form className="copy-board" onSubmit={onSubmit}>
      <label className="field">
        <span>Title</span>
        <input
          type="text"
          value={title}
          maxLength={200}
          onChange={(ev) => setTitle(ev.target.value)}
          autoFocus
          onFocus={(ev) => ev.target.select()}
        />
      </label>

      <label className="checkbox-field">
        <input type="checkbox" checked={keepCards} onChange={(ev) => setKeepCards(ev.target.checked)} />
        <span>Keep cards</span>
      </label>

      <p className="muted-text">
        {lists.length} {lists.length === 1 ? 'list' : 'lists'}
        {keepCards && ` and ${cardCount} ${cardCount === 1 ? 'card' : 'cards'}`} will be copied, with the
        labels, background and description. Comments, other people assigned to cards, and archived items are not copied.
        The new board is yours alone; add people with Share.
      </p>

      <button type="submit" className="btn-primary" disabled={!isValid || isSaving}>
        {isSaving ? 'Copying...' : 'Create copy'}
      </button>
    </form>
  )
}
