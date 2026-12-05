import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate, useParams } from 'react-router'
import { boardService } from '../../services/board'
import { showErrorMsg, showSuccessMsg } from '../../services/event-bus.service'
import { updateTask, removeTask, loadBoard } from '../../store/actions/board.actions'
import { onTogglePicker } from '../../store/actions/app.actions'
import { userService } from '../../services/user'
import { Loader } from '../Loader'
import { TaskDetailsHeader } from './TaskDetailsHeader'
import { TaskDetailsMetadata } from './TaskDetailsMetadata'
import { TaskDescription } from './TaskDescription'
import { TaskChecklists } from './TaskChecklists'
import { TaskActivity } from './TaskActivity'
import { TaskDetailsSidebar } from './TaskDetailsSidebar'
import { svgService } from '../../services/svg.service'

const DEFAULT_LABELS = boardService.getDefaultLabels()

function findTaskAndGroup(groups, taskId) {
    for (const group of groups) {
        const task = group.tasks?.find(t => t.id === taskId)
        if (task) return [group, task]
    }
    return [null, null]
}

// The task modal. Holds the task being viewed and saves every change;
// each section of the modal is its own component.
export function TaskDetails() {
    const navigate = useNavigate()
    const { boardId, taskId } = useParams()
    const board = useSelector(storeState => storeState.boardModule.board)
    const [task, setTask] = useState(null)
    const [currGroup, setCurrGroup] = useState(null)
    const loggedInUserId = userService.getLoggedinUser()?._id

    useEffect(() => {
        if (!board?.groups) return
        const [foundGroup, foundTask] = findTaskAndGroup(board.groups, taskId)
        setTask(foundTask)
        setCurrGroup(foundGroup)
    }, [board, taskId])

    useEffect(() => {
        function handleEscape(ev) {
            if (ev.key === 'Escape') navigate(`/board/${boardId}`)
        }
        document.addEventListener('keydown', handleEscape)
        return () => document.removeEventListener('keydown', handleEscape)
    }, [boardId, navigate])

    function closeTask() {
        navigate(`/board/${boardId}`)
    }

    function handleOverlayClick(ev) {
        if (ev.target === ev.currentTarget) closeTask()
    }

    // Saves `changes` (a partial task). Only fields that differ from the task
    // this user was looking at are sent, so a stale copy here can't overwrite
    // another member's edit to a different field.
    // Resolves to true once saved; shows `errorMsg` and resolves to false on failure.
    async function saveChanges(changes, errorMsg, successMsg) {
        const updatedTask = { ...task, ...changes }
        const changedFields = { id: task.id }
        for (const key of Object.keys(changes)) {
            if (JSON.stringify(updatedTask[key]) !== JSON.stringify(task[key])) changedFields[key] = updatedTask[key]
        }
        try {
            await updateTask(board._id, currGroup.id, changedFields)
            setTask(updatedTask)
            if (successMsg) showSuccessMsg(successMsg)
            return true
        } catch (err) {
            console.error(errorMsg, err)
            showErrorMsg(errorMsg)
            return false
        }
    }

    // For required text fields (title, description): trims, and refuses empty values
    async function saveTextField(field, value) {
        const trimmed = value.trim()
        if (!trimmed) {
            showErrorMsg(`${field} cannot be empty`)
            return false
        }
        if (trimmed === task[field]) return true
        return saveChanges({ [field]: trimmed }, `Failed to update ${field}`, `${field} updated successfully`)
    }

    function handleToggleComplete(isDone) {
        return saveChanges(
            { status: isDone ? 'done' : 'pending', completedAt: isDone ? new Date().toISOString() : null },
            'Failed to update task status',
            `Task marked as ${isDone ? 'complete' : 'pending'}`
        )
    }

    function handleToggleWatch() {
        const isWatching = task.watchers?.includes(loggedInUserId)
        const watchers = isWatching
            ? task.watchers.filter(id => id !== loggedInUserId)
            : [...(task.watchers || []), loggedInUserId]
        return saveChanges({ watchers }, 'Failed to update watch status', `Successfully ${isWatching ? 'unwatched' : 'watched'} task`)
    }

    function handleChecklistsUpdate(checklists) {
        return saveChanges({ checklists }, 'Failed to update checklist')
    }

    async function handleDeleteTask() {
        try {
            await removeTask(board._id, currGroup.id, task.id)
            await loadBoard(board._id)
            showSuccessMsg('Task deleted successfully')
            closeTask()
        } catch (err) {
            showErrorMsg('Failed to delete task')
        }
    }

    async function handleShareTask() {
        try {
            await navigator.clipboard.writeText(window.location.href)
            showSuccessMsg('Link to this card copied')
        } catch (err) {
            showErrorMsg('Could not copy the link')
        }
    }

    function handleAction(action) {
        if (action === 'delete') handleDeleteTask()
        else if (action === 'share') handleShareTask()
    }

    function handleOpenPicker(Picker, title, ev) {
        if (!Picker) return

        onTogglePicker({
            cmp: Picker,
            title,
            props: {
                board,
                groupId: currGroup.id,
                initialTask: task,
                onClose: () => onTogglePicker(),

                onLabelUpdate: (pickerTaskId, labelIds) => {
                    if (pickerTaskId === task.id) saveChanges({ labelIds }, 'Failed to update label')
                },
                onMemberUpdate: memberIds => saveChanges({ memberIds }, 'Failed to update members'),
                boardMembers: board.members || [],
                taskMembers: task.memberIds || [],
                onCoverUpdate: coverColor => saveChanges({ style: { ...task.style, coverColor } }, 'Failed to update cover'),
                onDateUpdate: dueDate => saveChanges({ dueDate }, 'Failed to update due date'),
                onChecklistUpdate: handleChecklistsUpdate,
            },
            triggerEl: ev.currentTarget,
        })
    }

    if (!task) return <Loader />

    const isWatching = !!task.watchers?.includes(loggedInUserId)
    const coverColor = task.style?.coverColor

    return (
        <div className="task-details-overlay" onClick={handleOverlayClick}>
            <article className={`task-details ${coverColor ? 'has-cover' : ''}`}>
                {coverColor && <div className="cover" style={{ backgroundColor: coverColor }} />}

                <TaskDetailsHeader
                    title={task.title}
                    groupTitle={currGroup.title}
                    isWatching={isWatching}
                    onTitleSave={title => saveTextField('title', title)}
                    onClose={closeTask}
                />

                <main className="task-main">
                    <section className="task-content">
                        <TaskDetailsMetadata
                            task={task}
                            boardMembers={board?.members || []}
                            labels={DEFAULT_LABELS}
                            isWatching={isWatching}
                            onOpenPicker={handleOpenPicker}
                            onToggleWatch={handleToggleWatch}
                            onToggleComplete={handleToggleComplete}
                        />

                        <section className="desc">
                            <img src={svgService.descriptionIcon} alt="Description" className="desc-icon" />
                            <hgroup className="desc-header">
                                <div className="desc-controls">
                                    <h3>Description</h3>
                                </div>
                            </hgroup>
                            <div className="desc-content">
                                <TaskDescription
                                    initialDescription={task.description}
                                    onDescriptionUpdate={description => saveTextField('description', description)}
                                />
                            </div>
                        </section>

                        <TaskChecklists checklists={task.checklists} onChecklistsUpdate={handleChecklistsUpdate} />

                        <TaskActivity
                            boardId={boardId}
                            groupId={currGroup.id}
                            groupTitle={currGroup.title}
                            task={task}
                        />
                    </section>

                    <TaskDetailsSidebar onOpenPicker={handleOpenPicker} onAction={handleAction} />
                </main>
            </article>
        </div>
    )
}
