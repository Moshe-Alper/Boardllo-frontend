import { useState } from 'react'
import { useNavigate } from 'react-router'
import { updateTask, removeTask, updateGroup, removeGroup } from '../../../store/actions/board.actions'
import { showSuccessMsg, showErrorMsg } from '../../../services/event-bus.service'

// "Archived items" view of the board menu: archived cards and lists, to restore or delete for good
export function ArchivedItems({ board }) {
  const [tab, setTab] = useState('cards')
  const [searchTerm, setSearchTerm] = useState('')
  const navigate = useNavigate()

  const groups = board.groups || []
  // Newest first
  const byArchivedAt = (a, b) => _time(b.item.archivedAt) - _time(a.item.archivedAt)
  const archivedCards = groups
    .flatMap((group) => (group.tasks || []).filter((task) => task.archivedAt).map((task) => ({ item: task, group })))
    .sort(byArchivedAt)
  const archivedLists = groups.filter((group) => group.archivedAt).map((group) => ({ item: group })).sort(byArchivedAt)

  const term = searchTerm.trim().toLowerCase()
  const shown = (tab === 'cards' ? archivedCards : archivedLists).filter(({ item }) =>
    (item.title || '').toLowerCase().includes(term)
  )

  async function onRestore({ item, group }) {
    try {
      if (tab === 'cards') await updateTask(board._id, group.id, { ...item, archivedAt: null })
      else await updateGroup(board._id, { id: item.id, archivedAt: null })
      showSuccessMsg(
        group?.archivedAt
          ? `Card restored. Its list "${group.title}" is still archived; restore the list to see it.`
          : `"${item.title}" restored`
      )
    } catch {
      showErrorMsg('Could not restore it')
    }
  }

  async function onDelete({ item, group }) {
    const what = tab === 'cards' ? 'card' : `list and its ${(item.tasks || []).length} cards`
    if (!confirm(`Delete the ${what} "${item.title}"? This cannot be undone.`)) return
    try {
      if (tab === 'cards') await removeTask(board._id, group.id, item.id)
      else await removeGroup(board._id, item.id)
      showSuccessMsg(`"${item.title}" deleted`)
    } catch {
      showErrorMsg('Could not delete it')
    }
  }

  return (
    <div className="archived-items">
      <div className="archived-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'cards'} className={tab === 'cards' ? 'active' : ''} onClick={() => setTab('cards')}>
          Cards ({archivedCards.length})
        </button>
        <button role="tab" aria-selected={tab === 'lists'} className={tab === 'lists' ? 'active' : ''} onClick={() => setTab('lists')}>
          Lists ({archivedLists.length})
        </button>
      </div>

      <input
        type="search"
        className="archived-search"
        placeholder={`Search archived ${tab}`}
        value={searchTerm}
        onChange={(ev) => setSearchTerm(ev.target.value)}
      />

      {shown.length === 0 ? (
        <p className="muted-text">
          {term ? 'Nothing matches your search.' : `No archived ${tab}.`}
        </p>
      ) : (
        <ul className="archived-list">
          {shown.map((entry) => {
            const { item, group } = entry
            return (
              <li key={item.id}>
                {tab === 'cards' ? (
                  <button className="archived-title link" onClick={() => navigate(`/board/${board._id}/${item.id}`)}>
                    {item.title}
                  </button>
                ) : (
                  <span className="archived-title">{item.title}</span>
                )}
                <span className="archived-meta">
                  {tab === 'cards'
                    ? `in ${group.title}${group.archivedAt ? ' (archived list)' : ''}`
                    : `${(item.tasks || []).length} cards`}
                  {item.archivedAt && ` · archived ${_formatDate(item.archivedAt)}`}
                </span>
                <div className="archived-actions">
                  <button className="text-btn" onClick={() => onRestore(entry)}>Restore</button>
                  <span aria-hidden="true">·</span>
                  <button className="text-btn danger" onClick={() => onDelete(entry)}>Delete</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function _time(value) {
  const time = new Date(value).getTime()
  return isNaN(time) ? 0 : time
}

function _formatDate(value) {
  const date = new Date(value)
  if (isNaN(date)) return ''
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
