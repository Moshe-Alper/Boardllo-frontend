import { patchBoard } from '../../store/actions/board.actions'
import { showSuccessMsg, showErrorMsg } from '../../services/event-bus.service'
import { userService } from '../../services/user'
import { isBoardOwner } from '../../services/board/board-permissions'

// Shown across the top of a board that was closed from the board menu
export function ClosedBoardBanner({ board }) {
  const canReopen = isBoardOwner(board, userService.getLoggedinUser())

  async function onReopen() {
    try {
      await patchBoard(board._id, { archivedAt: null })
      showSuccessMsg('Board reopened')
    } catch {
      showErrorMsg('Could not reopen the board')
    }
  }

  return (
    <div className="closed-board-banner" role="status">
      <span>
        This board is closed.{' '}
        {canReopen ? 'Reopen it to show it in your boards again.' : 'Only the board owner can reopen it.'}
      </span>
      {canReopen && <button onClick={onReopen}>Reopen board</button>}
    </div>
  )
}
