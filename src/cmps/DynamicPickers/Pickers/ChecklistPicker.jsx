import { useState } from 'react'
import { makeId } from '../../../services/util.service'

export function ChecklistPicker({ initialTask, onChecklistUpdate, board }) {
  const [title, setTitle] = useState('Checklist')
  const [copyFrom, setCopyFrom] = useState('none')
  const [isLoading, setIsLoading] = useState(false)

  const groups = board.groups
  const tasksWithChecklists = groups.flatMap(group =>
    group.tasks.filter(task => task.checklists?.length > 0)
  )

  function handleSubmit(ev) {
    ev.preventDefault()
    setIsLoading(true)

    const newChecklist = {
      id: makeId(),
      title,
      todos: []
    }

    let sourceTask
    if (copyFrom !== 'none') {
      sourceTask = initialTask.checklists?.some(cl => cl.id === copyFrom)
        ? initialTask
        : tasksWithChecklists.find(task =>
          task.checklists?.some(checklist => checklist.id === copyFrom)
        )
      
      if (sourceTask) {
        const checklistToCopy = sourceTask.checklists.find(cl => cl.id === copyFrom)
        if (checklistToCopy) {
          newChecklist.todos = checklistToCopy.todos.map(todo => ({
            id: makeId(),
            title: todo.title,
            isDone: false
          }))
        }
      }
    }

    const updatedChecklists = [...(initialTask.checklists || []), newChecklist]
    onChecklistUpdate(updatedChecklists)
    setIsLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="checklist-picker">
      <div className="form-group">
        <label>Title</label>
        <input
          className="form-input"
          value={title}
          onChange={(ev) => setTitle(ev.target.value)}
          disabled={isLoading}
          autoFocus
        />
      </div>

      <div className="form-group">
        <label>Copy items from...</label>
        <select
          className="form-input"
          value={copyFrom}
          onChange={ev => setCopyFrom(ev.target.value)}
          disabled={isLoading}
        >
          <option value="none">(none)</option>
          {tasksWithChecklists.map(task =>
            task.checklists?.map(checklist => (
              <option key={checklist.id} value={checklist.id}>
                {`${task.title} - ${checklist.title}`}
              </option>
            ))
          )}
        </select>
      </div>

      <button
        type="submit"
        className="add-button"
        disabled={isLoading || !title.trim()}
      >
        Add
      </button>
    </form>
  )
}