import { svgService } from '../../services/svg.service'
import { formatDueDate, getDueStatus } from '../../services/util.service'
import { MemberPicker } from '../DynamicPickers/Pickers/MemberPicker'
import { LabelPicker } from '../DynamicPickers/Pickers/LabelPicker'
import { DatePicker } from '../DynamicPickers/Pickers/DatePicker'

// Members, labels, watch toggle and due date, shown above the description
export function TaskDetailsMetadata({ task, boardMembers, labels, isWatching, onOpenPicker, onToggleWatch, onToggleComplete }) {
    const taskMembers = task.memberIds || []
    const taskLabelIds = task.labelIds || []
    const isDone = task.status === 'done'
    const isOverdue = !isDone && task.dueDate && getDueStatus(task.dueDate).status === 'past-due'

    return (
        <section className="task-metadata">
            {taskMembers.length > 0 && (
                <div className="metadata-container members">
                    <h3>Members</h3>
                    <div className="members-list">
                        {taskMembers.map((memberId) => {
                            const member = boardMembers.find(m => m._id === memberId)
                            if (!member) return null
                            return (
                                <div key={member._id} className="member" title={member.fullname}>
                                    {member.imgUrl && <img src={member.imgUrl} alt={member.fullname} />}
                                </div>
                            )
                        })}
                        <button onClick={(ev) => onOpenPicker(MemberPicker, 'Members', ev)}>
                            <img src={svgService.addIcon} alt="Add Member" />
                        </button>
                    </div>
                </div>
            )}

            {taskLabelIds.length > 0 && (
                <div className="metadata-container labels">
                    <h3>Labels</h3>
                    <div className="labels-list">
                        {labels
                            .filter(label => taskLabelIds.includes(label.id))
                            .map(label => (
                                <span
                                    key={label.id}
                                    className="label"
                                    style={{ backgroundColor: label.color }}
                                >
                                    {label.title}
                                </span>
                            ))}
                        <button onClick={(ev) => onOpenPicker(LabelPicker, 'Labels', ev)}>
                            <img src={svgService.addIcon} alt="Add Label" />
                        </button>
                    </div>
                </div>
            )}

            <div className="metadata-container notification">
                <h3>Notification</h3>
                <div className="notification-toggle" role="presentation">
                    <button onClick={onToggleWatch} className={isWatching ? 'watching' : ''}>
                        <img src={svgService.watchIcon} alt="Watch" />
                        <span>{isWatching ? 'Watching' : 'Watch'}</span>
                        {isWatching && (
                            <span className="watchers-icon" title={`${task.watchers.length} watching`}>
                                <img src={svgService.checkIcon} alt="Check icon" />
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {task.dueDate && (
                <div className="metadata-container due-date">
                    <h3>Due Date</h3>
                    <div className="date-info">
                        <input
                            type="checkbox"
                            checked={isDone}
                            onChange={(ev) => onToggleComplete(ev.target.checked)}
                            className="due-date-checkbox"
                            aria-label="Mark task as complete"
                        />
                        <button
                            className={`due-date-button ${isDone ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}`}
                            onClick={(ev) => onOpenPicker(DatePicker, 'Due Date', ev)}
                        >
                            <time>{formatDueDate(task.dueDate)}</time>
                            <img src={svgService.arrowDownIcon} alt="Toggle Calendar" />
                        </button>
                    </div>
                </div>
            )}
        </section>
    )
}
