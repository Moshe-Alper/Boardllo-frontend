import { svgService } from '../../services/svg.service'
import { TaskComments } from './TaskComments'

// Comments, followed by the "added this card" entry
export function TaskActivity({ boardId, groupId, groupTitle, task }) {
    return (
        <section className="activity">
            <img src={svgService.activityIcon} alt="Activity" className="activity-icon" />
            <hgroup className="activity-header">
                <div className="activity-controls">
                    <h3>Activity</h3>
                    <button>Show details</button>
                </div>
            </hgroup>
            <TaskComments boardId={boardId} groupId={groupId} taskId={task.id} />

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
