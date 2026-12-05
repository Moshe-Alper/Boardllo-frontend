import { useState } from 'react'
import { svgService } from '../../services/svg.service'

// Title (click to edit), the list the task is in, and the close button
export function TaskDetailsHeader({ title, groupTitle, isWatching, onTitleSave, onClose }) {
    const [isEditing, setIsEditing] = useState(false)
    const [editedTitle, setEditedTitle] = useState(title)

    // Pick up a title changed elsewhere, unless this user is editing it
    const [prevTitle, setPrevTitle] = useState(title)
    if (title !== prevTitle) {
        setPrevTitle(title)
        if (!isEditing) setEditedTitle(title)
    }

    async function handleSave() {
        const isSaved = await onTitleSave(editedTitle)
        if (isSaved) setIsEditing(false)
        else setEditedTitle(title)
    }

    function handleKeyDown(ev) {
        if (ev.key === 'Enter') ev.target.blur()
        if (ev.key === 'Escape') {
            // Cancel the edit without also closing the whole task modal
            ev.stopPropagation()
            setEditedTitle(title)
            setIsEditing(false)
        }
    }

    function handleChange(ev) {
        const textarea = ev.target
        textarea.style.height = 'auto'
        textarea.style.height = `${textarea.scrollHeight}px`
        setEditedTitle(textarea.value)
    }

    return (
        <header className="task-header">
            <div className="task-header-container">
                <hgroup>
                    {isEditing ? (
                        <textarea
                            value={editedTitle}
                            onChange={handleChange}
                            onBlur={handleSave}
                            onKeyDown={handleKeyDown}
                            autoFocus
                            rows={1}
                        />
                    ) : (
                        <span onClick={() => setIsEditing(true)}>{title}</span>
                    )}
                </hgroup>

                <img src={svgService.cardIcon} alt="Card Icon" className="card-icon" />

                <div className="task-list-container">
                    <p className="list-title">
                        <span>in list</span>
                        <button>
                            <span>{groupTitle}</span>
                        </button>
                        {isWatching && (
                            <span className="watchers-icon" title="You are watching this list">
                                <img src={svgService.watchIcon} alt="Watching" />
                            </span>
                        )}
                    </p>
                </div>
            </div>
            <button className="close-btn" onClick={onClose}>
                <img src={svgService.closeIcon} alt="Close" />
            </button>
        </header>
    )
}
