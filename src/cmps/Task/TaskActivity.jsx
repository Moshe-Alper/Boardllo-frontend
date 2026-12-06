import { useState } from 'react'
import { useSelector } from 'react-redux'
import { svgService } from '../../services/svg.service'
import { getTaskActivities } from '../../services/board/activity'
import { ActivityItem } from '../Board/ActivityItem'
import { TaskComments } from './TaskComments'

// Comments, then (with "Show details") the card's history from the board activity log,
// then the "added this card" entry
export function TaskActivity({ boardId, groupId, groupTitle, task }) {
    const [isShowingDetails, setIsShowingDetails] = useState(false)
    const activities = useSelector(storeState => storeState.boardModule.board?.activities)
    // Comments and "added this card" are already shown below
    const details = getTaskActivities(activities, task.id)
        .filter(activity => activity.type !== 'task-comment' && activity.type !== 'task-add')

    return (
        <section className="activity">
            <img src={svgService.activityIcon} alt="Activity" className="activity-icon" />
            <hgroup className="activity-header">
                <div className="activity-controls">
                    <h3>Activity</h3>
                    <button onClick={() => setIsShowingDetails(!isShowingDetails)} aria-pressed={isShowingDetails}>
                        {isShowingDetails ? 'Hide details' : 'Show details'}
                    </button>
                </div>
            </hgroup>
            <TaskComments boardId={boardId} groupId={groupId} taskId={task.id} />

            {isShowingDetails && (
                details.length
                    ? (
                        <ul className="card-activity-list">
                            {details.map(activity => (
                                <ActivityItem key={activity.id} activity={activity} onCard />
                            ))}
                        </ul>
                    )
                    : <p className="card-activity-empty">No other changes to this card yet.</p>
            )}

            <div className="activity-item">
                <div className="user-avatar">
                    {task.byMember?.imgUrl && <img src={task.byMember.imgUrl} alt={task.byMember.fullname} />}
                </div>
                <p>
                    <span>{task.byMember?.fullname || 'User'}</span> added this card to {groupTitle}
                </p>
                <time>{new Date(task.createdAt).toLocaleString()}</time>
            </div>
        </section>
    )
}
