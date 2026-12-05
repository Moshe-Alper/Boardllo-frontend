import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router'

import { userService } from '../../services/user'
import { showErrorMsg, showSuccessMsg } from '../../services/event-bus.service'
import { addBoardMember, removeBoardMember } from '../../store/actions/board.actions'
import { Popover } from '../Popover'

const MIN_SEARCH_LENGTH = 2 // the server refuses shorter searches
const SEARCH_DELAY = 300 // ms of no typing before searching

// Opened from the board header's "Share" button.
// The owner searches for people to add and can remove members;
// any other member sees who is on the board and can leave it.
// Rendered only while open, so closing it clears the search.
export function BoardSharePicker({ board, anchorEl, onClose }) {
    const loggedinUser = useSelector(storeState => storeState.userModule.user)
    const navigate = useNavigate()
    const [txt, setTxt] = useState('')
    const [results, setResults] = useState([])
    const [isSearching, setIsSearching] = useState(false)
    const [pendingIds, setPendingIds] = useState([])
    // The query the results should match: older, slower responses are dropped
    const latestQueryRef = useRef('')
    const searchTimerRef = useRef(null)

    const ownerId = String(board.owner?._id)
    const myId = String(loggedinUser?._id)
    const isOwner = myId === ownerId || Boolean(loggedinUser?.isAdmin)
    const members = board.members || []
    const memberIds = new Set(members.map(m => String(m._id)))

    async function search(searchTxt) {
        if (searchTxt !== latestQueryRef.current) return
        let users = []
        try {
            users = await userService.searchUsers(searchTxt)
        } catch (err) {
            console.error('Cannot search users', err)
        }
        if (searchTxt !== latestQueryRef.current) return
        setResults(users)
        setIsSearching(false)
    }

    // Don't run a pending search after the picker closes
    useEffect(() => () => clearTimeout(searchTimerRef.current), [])

    function onChangeTxt(ev) {
        const value = ev.target.value
        setTxt(value)
        latestQueryRef.current = value.trim()
        if (value.trim().length < MIN_SEARCH_LENGTH) {
            clearTimeout(searchTimerRef.current)
            setResults([])
            setIsSearching(false)
            return
        }
        setIsSearching(true)
        clearTimeout(searchTimerRef.current)
        searchTimerRef.current = setTimeout(() => search(value.trim()), SEARCH_DELAY)
    }

    async function withPending(userId, fn) {
        setPendingIds(ids => [...ids, userId])
        try {
            await fn()
        } finally {
            setPendingIds(ids => ids.filter(id => id !== userId))
        }
    }

    function onAdd(user) {
        return withPending(user._id, async () => {
            try {
                await addBoardMember(board._id, user._id)
                showSuccessMsg(`${user.fullname} was added to the board`)
            } catch (err) {
                const isConflict = err.response?.status === 409
                showErrorMsg(isConflict ? `${user.fullname} is already on the board` : 'Cannot add member')
            }
        })
    }

    function onRemove(member) {
        const isSelf = String(member._id) === myId
        const question = isSelf
            ? `Leave "${board.title}"? You will lose access to it.`
            : `Remove ${member.fullname} from this board?`
        if (!window.confirm(question)) return

        return withPending(String(member._id), async () => {
            try {
                await removeBoardMember(board._id, member._id)
                if (isSelf) {
                    onClose()
                    showSuccessMsg(`You left "${board.title}"`)
                    navigate('/board')
                } else {
                    showSuccessMsg(`${member.fullname} was removed from the board`)
                }
            } catch {
                showErrorMsg(isSelf ? 'Cannot leave the board' : 'Cannot remove member')
            }
        })
    }

    const searchResults = results.filter(user => !memberIds.has(String(user._id)))
    const showNoResults = !isSearching && txt.trim().length >= MIN_SEARCH_LENGTH && !searchResults.length

    return (
        <Popover anchorEl={anchorEl} isOpen onClose={onClose} className="board-share-picker">
            <header>
                <h2>Share board</h2>
                <button className="close-btn" onClick={onClose} aria-label="Close">×</button>
            </header>

            {isOwner && (
                <section className="share-search">
                    <input
                        className="form-input"
                        type="text"
                        value={txt}
                        onChange={onChangeTxt}
                        placeholder="Search people by name"
                        aria-label="Search people by name"
                        autoFocus
                    />
                    {isSearching && <p className="share-hint">Searching…</p>}
                    {showNoResults && <p className="share-hint">No one new matches &quot;{txt.trim()}&quot;</p>}
                    {searchResults.length > 0 && (
                        <ul className="share-list">
                            {searchResults.map(user => (
                                <li key={user._id}>
                                    <MemberAvatar member={user} />
                                    <span className="share-name">{user.fullname}</span>
                                    <button
                                        className="share-action add"
                                        onClick={() => onAdd(user)}
                                        disabled={pendingIds.includes(user._id)}
                                    >
                                        Add
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}

            <section className="share-members">
                <h3>Board members ({members.length})</h3>
                <ul className="share-list">
                    {members.map(member => {
                        const id = String(member._id)
                        const isMemberOwner = id === ownerId
                        const isSelf = id === myId
                        const canRemove = !isMemberOwner && (isOwner || isSelf)
                        return (
                            <li key={id}>
                                <MemberAvatar member={member} />
                                <span className="share-name">
                                    {member.fullname}
                                    {isSelf && <span className="share-tag"> (you)</span>}
                                </span>
                                {isMemberOwner && <span className="share-role">Owner</span>}
                                {canRemove && (
                                    <button
                                        className="share-action remove"
                                        onClick={() => onRemove(member)}
                                        disabled={pendingIds.includes(id)}
                                    >
                                        {isSelf ? 'Leave' : 'Remove'}
                                    </button>
                                )}
                            </li>
                        )
                    })}
                </ul>
            </section>
        </Popover>
    )
}

function MemberAvatar({ member }) {
    return (
        <span className="share-avatar">
            {member.imgUrl
                ? <img src={member.imgUrl} alt="" />
                : member.fullname?.charAt(0).toUpperCase()}
        </span>
    )
}
