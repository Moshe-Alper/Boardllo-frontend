import { useState } from 'react'
import { Pencil, Check } from 'lucide-react'
import { boardService } from '../../../services/board'
import { patchBoard } from '../../../store/actions/board.actions'
import { showErrorMsg } from '../../../services/event-bus.service'
import { makeId } from '../../../services/util.service'

const LABEL_COLORS = [
  '#4bce97', '#f5cd48', '#fea362', '#f87168', '#9f8fef',
  '#579dff', '#6cc3e0', '#94c748', '#e774bb', '#8590a2',
  '#1f845a', '#946f00', '#c25100', '#c9372c', '#6e5dc6',
  '#0c66e4', '#227d9b', '#5b7f24', '#ae4787', '#626f86',
]

// "Labels" view of the board menu: the board's labels, which tasks can then be tagged with
export function BoardLabels({ board }) {
  // The label being edited or created ({ id: null, ... } for a new one), or null while showing the list
  const [draft, setDraft] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const labels = boardService.getBoardLabels(board)

  async function saveLabels(newLabels) {
    setIsSaving(true)
    try {
      await patchBoard(board._id, { labels: newLabels })
      setDraft(null)
    } catch {
      showErrorMsg('Could not save the labels')
    } finally {
      setIsSaving(false)
    }
  }

  function onSave() {
    const label = { ...draft, title: draft.title.trim() }
    const newLabels = label.id
      ? labels.map((l) => (l.id === label.id ? label : l))
      : [...labels, { ...label, id: makeId() }]
    saveLabels(newLabels)
  }

  function onDelete() {
    // Tasks still holding this label's id just stop showing it
    if (!confirm(`Delete the label "${draft.title || 'Untitled'}"? It will be removed from every card.`)) return
    saveLabels(labels.filter((l) => l.id !== draft.id))
  }

  if (draft) {
    return (
      <div className="board-labels">
        <div className="label-preview-wrap">
          <span className="label-chip large" style={{ backgroundColor: draft.color }}>
            {draft.title.trim()}
          </span>
        </div>

        <label className="field">
          <span>Title</span>
          <input
            type="text"
            value={draft.title}
            maxLength={100}
            onChange={(ev) => setDraft({ ...draft, title: ev.target.value })}
            onKeyDown={(ev) => ev.key === 'Enter' && !isSaving && onSave()}
            autoFocus
          />
        </label>

        <div className="field">
          <span>Select a color</span>
          <ul className="label-colors">
            {LABEL_COLORS.map((color) => (
              <li key={color}>
                <button
                  className={`label-color-option ${color === draft.color ? 'selected' : ''}`}
                  style={{ backgroundColor: color }}
                  onClick={() => setDraft({ ...draft, color })}
                  aria-pressed={color === draft.color}
                  title={color}
                >
                  {color === draft.color && <Check size={14} />}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="label-actions">
          <button className="btn-primary" onClick={onSave} disabled={isSaving}>
            {draft.id ? 'Save' : 'Create'}
          </button>
          <button className="text-btn muted" onClick={() => setDraft(null)} disabled={isSaving}>
            Cancel
          </button>
          {draft.id && (
            <button className="btn-danger" onClick={onDelete} disabled={isSaving}>
              Delete
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="board-labels">
      {labels.length === 0 && <p className="muted-text">This board has no labels yet.</p>}
      <ul className="label-list">
        {labels.map((label) => (
          <li key={label.id}>
            <span className="label-chip" style={{ backgroundColor: label.color }}>
              {label.title}
            </span>
            <button className="icon-btn" onClick={() => setDraft({ ...label, title: label.title || '' })} title="Edit label">
              <Pencil size={16} />
            </button>
          </li>
        ))}
      </ul>
      <button className="btn-outlined" onClick={() => setDraft({ id: null, title: '', color: LABEL_COLORS[0] })}>
        Create a new label
      </button>
    </div>
  )
}
