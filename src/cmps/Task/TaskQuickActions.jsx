import { useState } from 'react'
import { store } from '../../store/store'
import { updateTask } from '../../store/actions/board.actions'
import { findTask } from '../../services/board/board-ops'
import { showErrorMsg, showSuccessMsg } from '../../services/event-bus.service'
import { CoverPicker } from '../DynamicPickers/Pickers/CoverPicker'

export function TaskQuickActions({ task, boardId, onClose }) {
    const [showColorPicker, setShowColorPicker] = useState(false)

    async function handleCoverUpdate(coverColor) {
        // Look up the task's current list - it may have moved since the popover opened
        const found = findTask(store.getState().boardModule.board, task.id)
        if (!found) return showErrorMsg('Card not found')
        try {
            await updateTask(boardId, found.group.id, {
                ...found.task,
                style: { ...found.task.style, coverColor },
            })
        } catch {
            showErrorMsg('Failed to update cover')
        }
    }

    // The card stays on the board; board menu > Archived items brings it back
    async function onArchive() {
        const found = findTask(store.getState().boardModule.board, task.id)
        if (!found) return showErrorMsg('Card not found')
        if (onClose) onClose()
        try {
            await updateTask(boardId, found.group.id, { ...found.task, archivedAt: Date.now() })
            showSuccessMsg('Card archived')
        } catch {
            showErrorMsg('Could not archive the card')
        }
    }

    function onOpenCard() {
        if (onClose) onClose()
    }


    if (showColorPicker) {
        return (
            <CoverPicker initialTask={task} onCoverUpdate={handleCoverUpdate} />
        )
    }

    return (
        <div className="task-quick-actions">
            <div className="actions-list">
                <button onClick={onOpenCard} className="quick-action-btn">
                    <span>Open card</span>
                </button>
            </div>
            <div className="actions-list">
                <button className="quick-action-btn">
                    <span>Edit labels</span>
                </button>
                <button onClick={() => setShowColorPicker(true)} className="quick-action-btn">
                    <span>Change cover</span>
                </button>
            </div>
            <div className="actions-list">
                <button className="quick-action-btn">
                    <span>Move</span>
                </button>
                <button className="quick-action-btn">
                    <span>Copy</span>
                </button>
            </div>
            <div className="actions-list danger">
                <button className="quick-action-btn" onClick={onArchive}>
                    <span>Archive</span>
                </button>
                <button className="save" onClick={onClose} style={{ color: 'blue' }}>Save</button>
            </div>
        </div>
    )
}
