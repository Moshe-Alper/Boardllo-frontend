import { useState } from 'react'

export function AboutBoard({ admins, description, setDescription }) {
  const [isEditingDescription, setIsEditingDescription] = useState(false)
  const [tempDescription, setTempDescription] = useState(description)

  function handleSave() {
    setDescription(tempDescription)
    setIsEditingDescription(false)
  }

  function handleCancel() {
    setTempDescription(description)
    setIsEditingDescription(false)
  }

  return (
    <div className="about-board">
      <section>
        <h4>Board admins</h4>
        <div className="admins">
          {admins.map((admin, idx) => (
            <img key={idx} className="admin-avatar" src={admin.avatar} alt={admin.name} title={admin.name} />
          ))}
        </div>
      </section>

      <section>
        <h4 className="description-title">
          <span>Description</span>
          {!isEditingDescription && (
            <button className="text-btn" onClick={() => setIsEditingDescription(true)}>
              Edit
            </button>
          )}
        </h4>

        {isEditingDescription ? (
          <div>
            {/* Formatting toolbar - not wired up yet */}
            <div className="description-toolbar">
              <button className="text-btn">Aa</button>
              <button className="text-btn">B</button>
              <button className="text-btn">I</button>
              <button className="text-btn">...</button>
            </div>
            <textarea
              className="description-textarea"
              value={tempDescription}
              onChange={(ev) => setTempDescription(ev.target.value)}
              autoFocus
            />
            <div className="description-actions">
              <button className="btn-primary" onClick={handleSave}>Save</button>
              <button className="text-btn muted" onClick={handleCancel}>Cancel</button>
            </div>
          </div>
        ) : (
          <p className={`description ${description ? '' : 'empty'}`}>
            {description || 'Click the edit button to add a description...'}
          </p>
        )}
      </section>

      <section>
        <h4>Members can...</h4>
        <p className="permissions">Comment on cards</p>
        <button className="btn-outlined">Change permissions...</button>
      </section>
    </div>
  )
}
