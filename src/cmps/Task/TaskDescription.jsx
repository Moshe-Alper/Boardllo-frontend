import { useState } from 'react'

const TOOLBAR_BUTTONS = [
  { label: 'Aa', title: 'Text style', className: 'text-style' },
  { label: <strong>B</strong>, title: 'Bold' },
  { label: <em>I</em>, title: 'Italic' },
  { label: '...', title: 'More formatting' },
  { label: '•', title: 'Bulleted list' },
  { label: '🔗', title: 'Link' },
  { label: '@', title: 'Mention' },
  { label: '+', title: 'Insert' },
]

export function TaskDescription({ initialDescription = '', onDescriptionUpdate }) {
  const [isEditing, setIsEditing] = useState(false)
  const [description, setDescription] = useState(initialDescription)
  const [tempDescription, setTempDescription] = useState(initialDescription)

  // Pick up changes made elsewhere (e.g. another member, via the socket)
  // unless this user is in the middle of editing
  const [prevInitialDescription, setPrevInitialDescription] = useState(initialDescription)
  if (initialDescription !== prevInitialDescription) {
    setPrevInitialDescription(initialDescription)
    if (!isEditing) {
      setDescription(initialDescription)
      setTempDescription(initialDescription)
    }
  }

  function handleSave() {
    onDescriptionUpdate(tempDescription)
    setDescription(tempDescription)
    setIsEditing(false)
  }

  function handleCancel() {
    setTempDescription(description)
    setIsEditing(false)
  }

  if (isEditing) {
    return (
      <div className="description-editor">
        {/* Formatting toolbar - not wired up yet */}
        <div className="description-toolbar">
          {TOOLBAR_BUTTONS.map(({ label, title, className = '' }) => (
            <button key={title} type="button" title={title} className={className}>
              {label}
            </button>
          ))}
        </div>
        <textarea
          className="description-textarea"
          rows={4}
          value={tempDescription}
          onChange={(ev) => setTempDescription(ev.target.value)}
          placeholder="Add a more detailed description..."
          autoFocus
        />
        <div className="description-actions">
          <button type="button" className="btn-save" onClick={handleSave}>Save</button>
          <button type="button" className="btn-cancel" onClick={handleCancel}>Cancel</button>
        </div>
      </div>
    )
  }

  return (
    <div className="description-viewer" onClick={() => setIsEditing(true)}>
      <p className={description ? 'description-text' : 'description-placeholder'}>
        {description || 'Add a more detailed description...'}
      </p>
    </div>
  )
}
