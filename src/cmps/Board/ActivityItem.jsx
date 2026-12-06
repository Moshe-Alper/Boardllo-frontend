import { MemberAvatar } from './MemberAvatar'
import { getActivityParts, formatActivityTime } from '../../services/board/activity'

// One board activity entry: "<avatar> Dana moved Fix login from To do to Done · 5 minutes ago".
// onOpenTask(taskId) is called when a card name is clicked; canOpenTask(taskId) says whether
// the card still exists (deleted cards show as plain text). onCard: shown on the card itself.
export function ActivityItem({ activity, onCard = false, onOpenTask, canOpenTask }) {
  const parts = getActivityParts(activity, { onCard })
  const createdAt = activity.createdAt ? new Date(activity.createdAt) : null

  return (
    <li className="activity-entry">
      <MemberAvatar member={activity.by} />
      <div className="activity-body">
        <p className="activity-sentence">
          <strong>{activity.by?.fullname || 'Someone'}</strong>{' '}
          {parts.map((part, idx) => {
            if (typeof part === 'string') return <span key={idx}>{part}</span>
            if (part.strong !== undefined) return <strong key={idx}>{part.strong}</strong>
            const { task } = part
            if (task?.id && onOpenTask && canOpenTask?.(task.id)) {
              return (
                <button key={idx} className="activity-task-link" onClick={() => onOpenTask(task.id)}>
                  {task.title}
                </button>
              )
            }
            return <strong key={idx}>{task?.title}</strong>
          })}
        </p>
        {activity.type === 'task-comment' && activity.txt && (
          <blockquote className="activity-comment">{activity.txt}</blockquote>
        )}
        {createdAt && (
          <time dateTime={createdAt.toISOString()} title={createdAt.toLocaleString()}>
            {formatActivityTime(activity.createdAt)}
          </time>
        )}
      </div>
    </li>
  )
}
