import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { useParams } from 'react-router'

import { loadUser, updateUserName, updateUserBio } from '../store/actions/user.actions'
import { showErrorMsg } from '../services/event-bus.service'
import { ImgUploader } from '../cmps/ImgUploader'
import { Loader } from '../cmps/Loader'

export function UserProfile() {
  const params = useParams()
  const user = useSelector((storeState) => storeState.userModule.watchedUser)

  const [bio, setBio] = useState('')
  const [username, setUsername] = useState('')
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    loadUser(params.id)
  }, [params.id])

  function startEditing() {
    setUsername(user.fullname)
    setBio(user.bio || '')
    setIsEditing(true)
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    try {
      if (username !== user.fullname) {
        await updateUserName({ ...user, fullname: username })
      }
      if (bio.trim() !== (user.bio || '')) {
        await updateUserBio(user._id, bio)
      }
      setIsEditing(false)
    } catch (error) {
      console.error('Failed to update profile:', error)
      showErrorMsg('Could not save your profile')
    }
  }

  if (!user) return <Loader />

  return (
    <div className='user-profile-container'>
      <nav className='profile-nav'>
        <div className='nav-items'>
          <a className='nav-item active'>Profile and visibility</a>
          <a className='nav-item'>Activity</a>
        </div>
      </nav>

      <main className='profile-content'>
        <section className='profile-header'>
          <div className='profile-image'>
            <ImgUploader />
            <div className='profile-details'>
              <h3 className='fullname-user-details'>{user.fullname}</h3>
              <p className='username-user-details'>#{user._id}</p>
            </div>
          </div>

          <h1>Manage your personal information</h1>
        </section>

        <section className='profile-info'>
          <div className='info-header'>
            <h2>About</h2>
            {!isEditing && (
              <button className='edit-button' onClick={startEditing}>
                Edit
              </button>
            )}
          </div>

          {/* Inputs */}
          {isEditing ? (
            <form onSubmit={handleSubmit} className='edit-form'>
              <div className='form-group'>
                <label>Username</label>
                <div className='input-wrapper'>
                  <input
                    type='text'
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder='Enter username'
                  />
                  <span className='public-badge'>Always public</span>
                </div>
              </div>

              <div className='form-group'>
                <label>Bio</label>
                <div className='input-wrapper'>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder='Write a bio...'
                    maxLength={500}
                  />
                  <span className='public-badge'>Always public</span>
                </div>
              </div>

              <div className='button-group'>
                <button type='submit' className='save-button'>
                  Save
                </button>
                <button type='button' className='cancel-button' onClick={() => setIsEditing(false)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className='view-mode'>
              <div className='info-field'>
                <label>Username</label>
                <p>{user.fullname}</p>
              </div>
              <div className='info-field'>
                <label>Bio</label>
                <p>{user.bio || 'No bio provided'}</p>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
// <ImgUploader />
