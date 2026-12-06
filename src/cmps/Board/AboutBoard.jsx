import { useState } from 'react'
import { patchBoard } from '../../store/actions/board.actions'
import { showErrorMsg } from '../../services/event-bus.service'
import { MemberAvatar } from './MemberAvatar'

const MAX_DESCRIPTION = 5000

// "About this board" view of the board menu: the owner, the members, and the board description
export function AboutBoard({ board }) {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const description = board.description || ''
  const ownerId = board.owner?._id
  const members = (board.members || []).filter((member) => member._id !== ownerId)

  function startEditing() {
    setDraft(description)
    setIsEditing(true)
  }

  async function handleSave() {
    const newDescription = draft.trim()
    if (newDescription === description) return setIsEditing(false)
    setIsSaving(true)
    try {
      await patchBoard(board._id, { description: newDescription })
      setIsEditing(false)
    } catch {
      // The board is reloaded from the server; keep the draft so nothing typed is lost
      showErrorMsg('Could not save the description')
    } finally {
      setIsSaving(false)
    }
  }

  function handleKeyDown(ev) {
    if (ev.key === 'Escape') {
      ev.stopPropagation()
      setIsEditing(false)
    }
    if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) handleSave()
  }

  return (
    <div className="about-board">
      <section>
        <h4>Board admin</h4>
        {board.owner ? <MemberRow member={board.owner} /> : <p className="muted-text">No owner</p>}
      </section>

      {members.length > 0 && (
        <section>
          <h4>Members ({members.length})</h4>
          <div className="members-avatars">
            {members.map((member) => (
              <MemberAvatar key={member._id} member={member} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h4 className="description-title">
          <span>Description</span>
          {!isEditing && (
            <button className="text-btn" onClick={startEditing}>
              Edit
            </button>
          )}
        </h4>

        {isEditing ? (
          <div>
            <textarea
              className="description-textarea"
              value={draft}
              onChange={(ev) => setDraft(ev.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={MAX_DESCRIPTION}
              placeholder="Add a description to let your team know what this board is used for."
              autoFocus
            />
            <div className="description-actions">
              <button className="btn-primary" onClick={handleSave} disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save'}
              </button>
              <button className="text-btn muted" onClick={() => setIsEditing(false)} disabled={isSaving}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p
            className={`description ${description ? '' : 'empty'}`}
            onClick={startEditing}
          >
            {description || 'Add a description to let your team know what this board is used for.'}
          </p>
        )}
      </section>
    </div>
  )
}

function MemberRow({ member }) {
  return (
    <div className="member-row">
      <MemberAvatar member={member} size="large" />
      <div className="member-info">
        <span className="member-name">{member.fullname}</span>
        {member.username && <span className="member-username">@{member.username}</span>}
      </div>
    </div>
  )
}
