import { useState } from 'react'
import { svgService } from '../../services/svg.service'
import { showErrorMsg, showSuccessMsg } from '../../services/event-bus.service'
import { makeId } from '../../services/util.service'

// All of a task's checklists. Every change is saved through onChecklistsUpdate,
// which resolves to true once saved (and shows its own error otherwise).
export function TaskChecklists({ checklists, onChecklistsUpdate }) {
    const [hiddenChecklists, setHiddenChecklists] = useState({})
    const [editingChecklistId, setEditingChecklistId] = useState(null)
    const [newTodoTitle, setNewTodoTitle] = useState('')

    if (!checklists?.length) return null

    function updateChecklist(checklistId, updateFn) {
        return onChecklistsUpdate(checklists.map(cl => cl.id === checklistId ? updateFn(cl) : cl))
    }

    async function handleDeleteChecklist(checklistId) {
        const isSaved = await onChecklistsUpdate(checklists.filter(cl => cl.id !== checklistId))
        if (isSaved) showSuccessMsg('Checklist deleted successfully')
    }

    function handleToggleTodo(checklistId, todoId) {
        updateChecklist(checklistId, cl => ({
            ...cl,
            todos: cl.todos.map(t => t.id === todoId ? { ...t, isDone: !t.isDone } : t),
        }))
    }

    async function handleAddTodo(checklistId) {
        if (!newTodoTitle.trim()) {
            showErrorMsg('Todo item cannot be empty')
            return
        }
        const newTodo = { id: makeId(), title: newTodoTitle.trim(), isDone: false }
        const isSaved = await updateChecklist(checklistId, cl => ({ ...cl, todos: [...(cl.todos || []), newTodo] }))
        if (isSaved) {
            setNewTodoTitle('')
            setEditingChecklistId(null)
            showSuccessMsg('Todo item added successfully')
        }
    }

    function handleCancelAdd() {
        setEditingChecklistId(null)
        setNewTodoTitle('')
    }

    function toggleHidden(checklistId) {
        setHiddenChecklists(prev => ({ ...prev, [checklistId]: !prev[checklistId] }))
    }

    return (
        <section className="checklist">
            {checklists.map(checklist => {
                const todos = checklist.todos || []
                const doneCount = todos.filter(todo => todo.isDone).length
                const isHidden = hiddenChecklists[checklist.id]
                const visibleTodos = isHidden ? todos.filter(todo => !todo.isDone) : todos
                const progress = todos.length ? (doneCount / todos.length) * 100 : 0

                return (
                    <div key={checklist.id} className="checklist-group">
                        <img src={svgService.checklistIcon} alt="Checklist" className="checklist-icon" />
                        <hgroup className="checklist-header">
                            <div className="checklist-controls">
                                <h3>{checklist.title}</h3>
                                <div className="checklist-actions">
                                    {doneCount > 0 && (
                                        <button onClick={() => toggleHidden(checklist.id)}>
                                            {isHidden ? 'Show checked items' : 'Hide checked items'}
                                        </button>
                                    )}
                                    <button onClick={() => handleDeleteChecklist(checklist.id)}>
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </hgroup>

                        {todos.length > 0 && (
                            <div className="checklist-progress">
                                <span className="progress-text">{Math.round(progress)}%</span>
                                <div
                                    className="progress-bar-container"
                                    role="progressbar"
                                    aria-valuemin="0"
                                    aria-valuemax="100"
                                    aria-valuenow={Math.round(progress)}
                                >
                                    <span className="progress-bar-fill" style={{ width: `${progress}%` }} />
                                </div>
                            </div>
                        )}

                        <div className="checklist-content">
                            {visibleTodos.length > 0 && (
                                <ul>
                                    {visibleTodos.map(todo => (
                                        <li key={todo.id}>
                                            <input
                                                type="checkbox"
                                                checked={todo.isDone}
                                                onChange={() => handleToggleTodo(checklist.id, todo.id)}
                                            />
                                            <span className={todo.isDone ? 'line-through' : ''}>
                                                {todo.title}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}

                            {editingChecklistId === checklist.id ? (
                                <form className="add-todo-form" onSubmit={(ev) => ev.preventDefault()}>
                                    <textarea
                                        value={newTodoTitle}
                                        onChange={(ev) => setNewTodoTitle(ev.target.value)}
                                        placeholder="Add an item..."
                                        autoFocus
                                        onKeyDown={(ev) => {
                                            if (ev.key === 'Enter' && !ev.shiftKey) {
                                                ev.preventDefault()
                                                handleAddTodo(checklist.id)
                                            }
                                        }}
                                    />
                                    <div className="add-todo-actions">
                                        <button type="button" onClick={() => handleAddTodo(checklist.id)}>
                                            Add
                                        </button>
                                        <button type="button" onClick={handleCancelAdd}>
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <div onClick={() => setEditingChecklistId(checklist.id)} className="add-todo-btn">
                                    <button>Add an item</button>
                                </div>
                            )}
                        </div>
                    </div>
                )
            })}
        </section>
    )
}
