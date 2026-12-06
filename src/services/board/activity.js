// Turns board activity entries (logged by the server, see backend/api/board/board.activity.js)
// into sentences. getActivityParts returns the sentence after the person's name, as parts:
//   a string                  - plain text
//   { strong: 'text' }        - a name or title, shown in bold
//   { task: { id, title } }   - a card, which can link to the card
// With onCard: true (on the card itself) the card is called "this card".

export function getActivityParts(activity, { onCard = false } = {}) {
  const a = activity || {}
  const card = onCard ? 'this card' : { task: a.task || { title: 'a card' } }
  const list = (group) => ({ strong: group?.title || 'a list' })
  const name = (member) => ({ strong: member?.fullname || 'someone' })
  const isSelf = a.member && a.by && String(a.member._id) === String(a.by._id)

  switch (a.type) {
    case 'board-create': return ['created this board']
    case 'board-copy': return ['created this board by copying ', { strong: a.fromTitle }]
    case 'board-rename': return ['renamed this board to ', { strong: a.title }, ' (from ', { strong: a.fromTitle }, ')']
    case 'board-description': return ['updated the board description']
    case 'board-background': return ['changed the board background']
    case 'board-labels': return ['updated the board labels']
    case 'board-close': return ['closed this board']
    case 'board-reopen': return ['reopened this board']

    case 'group-add': return ['added list ', list(a.group)]
    case 'group-rename': return ['renamed list ', { strong: a.fromTitle }, ' to ', list(a.group)]
    case 'group-archive': return ['archived list ', list(a.group)]
    case 'group-restore': return ['restored list ', list(a.group)]
    case 'group-remove': {
      const count = a.taskCount ? ` and its ${a.taskCount} ${a.taskCount === 1 ? 'card' : 'cards'}` : ''
      return ['deleted list ', list(a.group), count]
    }

    case 'task-add': return ['added ', card, ' to ', list(a.group)]
    case 'task-rename': return onCard
      ? ['renamed this card from ', { strong: a.fromTitle }]
      : ['renamed ', { strong: a.fromTitle }, ' to ', card]
    case 'task-archive': return ['archived ', card]
    case 'task-restore': return ['restored ', card]
    case 'task-complete': return ['marked ', card, ' as complete']
    case 'task-incomplete': return ['marked ', card, ' as incomplete']
    case 'task-due': return ['set ', card, ' to be due ', { strong: _formatDate(a.dueDate) }]
    case 'task-due-remove': return ['removed the due date from ', card]
    case 'task-member-add': return isSelf ? ['joined ', card] : ['added ', name(a.member), ' to ', card]
    case 'task-member-remove': return isSelf ? ['left ', card] : ['removed ', name(a.member), ' from ', card]
    case 'task-move': return ['moved ', card, ' from ', list(a.group), ' to ', list(a.toGroup)]
    case 'task-comment': return onCard ? ['commented'] : ['commented on ', card]
    // A deleted card can't be opened, so it's plain bold text
    case 'task-remove': return ['deleted card ', { strong: a.task?.title || 'a card' }, ' from ', list(a.group)]

    case 'member-add': return ['added ', name(a.member), ' to this board']
    case 'member-remove': return ['removed ', name(a.member), ' from this board']
    case 'member-leave': return ['left this board']

    default: return ['made a change']
  }
}

// The whole sentence as plain text, e.g. "Dana moved Fix login from To do to Done"
export function getActivityText(activity, options) {
  const parts = getActivityParts(activity, options).map((part) => {
    if (typeof part === 'string') return part
    if (part.strong !== undefined) return part.strong
    return part.task?.title || ''
  })
  return `${activity?.by?.fullname || 'Someone'} ${parts.join('')}`
}

// Entries about one card (on the card itself)
export function getTaskActivities(activities, taskId) {
  return (activities || []).filter((a) => a.task?.id === taskId)
}

// "just now", "5 minutes ago", "3 hours ago", "yesterday", then a date
export function formatActivityTime(createdAt, now = Date.now()) {
  const time = new Date(createdAt).getTime()
  if (isNaN(time)) return ''
  const minutes = Math.floor((now - time) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
  if (hours < 48) return 'yesterday'
  const date = new Date(time)
  const isThisYear = date.getFullYear() === new Date(now).getFullYear()
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(isThisYear ? {} : { year: 'numeric' }) })
}

function _formatDate(value) {
  const date = new Date(value)
  if (!value || isNaN(date)) return 'a date'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
