import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ActivityItem } from '../ActivityItem'
import { findTask } from '../../../services/board/board-ops'

const PAGE_SIZE = 30

// "Activity" view of the board menu: who did what on this board, newest first.
// New entries arrive live over the socket (the 'activity-add' board op).
export function BoardActivity({ board, closeMenu }) {
  const [filter, setFilter] = useState('all')
  const [shownCount, setShownCount] = useState(PAGE_SIZE)
  const navigate = useNavigate()

  const activities = board.activities || []
  const filtered = filter === 'comments' ? activities.filter((a) => a.type === 'task-comment') : activities
  const shown = filtered.slice(0, shownCount)

  function onOpenTask(taskId) {
    closeMenu()
    navigate(`/board/${board._id}/${taskId}`)
  }

  function onFilter(newFilter) {
    setFilter(newFilter)
    setShownCount(PAGE_SIZE)
  }

  return (
    <div className="board-activity">
      <div className="activity-filters" role="tablist">
        <button role="tab" aria-selected={filter === 'all'} className={filter === 'all' ? 'active' : ''} onClick={() => onFilter('all')}>
          All
        </button>
        <button role="tab" aria-selected={filter === 'comments'} className={filter === 'comments' ? 'active' : ''} onClick={() => onFilter('comments')}>
          Comments
        </button>
      </div>

      {shown.length === 0 ? (
        <p className="muted-text">
          {filter === 'comments' ? 'No comments yet.' : 'No activity yet. Changes to this board will show here.'}
        </p>
      ) : (
        <ul className="activity-list">
          {shown.map((activity) => (
            <ActivityItem
              key={activity.id}
              activity={activity}
              onOpenTask={onOpenTask}
              canOpenTask={(taskId) => Boolean(findTask(board, taskId))}
            />
          ))}
        </ul>
      )}

      {filtered.length > shown.length && (
        <button className="btn-outlined" onClick={() => setShownCount(shownCount + PAGE_SIZE)}>
          Show more
        </button>
      )}
    </div>
  )
}
