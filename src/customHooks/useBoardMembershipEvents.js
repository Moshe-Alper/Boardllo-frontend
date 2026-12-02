import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import { socketService, SOCKET_EVENT_BOARD_MEMBERSHIP } from '../services/socket.service'
import { showErrorMsg, showSuccessMsg } from '../services/event-bus.service'
import { loadBoards } from '../store/actions/board.actions'

// Listens (on every page) for the server telling this user they were added to
// or removed from a board, so the board list / sidebar update without a refresh.
// Events: { type: 'added' | 'removed', boardId, title, byOwner? }
export function useBoardMembershipEvents() {
    const navigate = useNavigate()

    useEffect(() => {
        function onMembership(event) {
            const { type, boardId, title } = event || {}
            if (!boardId) return
            loadBoards().catch(() => {})

            if (type === 'added') {
                showSuccessMsg(`You were added to "${title}"`)
                return
            }
            if (type !== 'removed') return

            // Removed by the owner, or left the board in another tab
            if (event.byOwner) showErrorMsg(`You were removed from "${title}"`)
            else showSuccessMsg(`You left "${title}"`)

            // The board (or a task in it) is open here: it can't be loaded any more
            if (_isViewingBoard(boardId)) navigate('/board')
        }

        socketService.on(SOCKET_EVENT_BOARD_MEMBERSHIP, onMembership)
        return () => socketService.off(SOCKET_EVENT_BOARD_MEMBERSHIP, onMembership)
    }, [navigate])
}

function _isViewingBoard(boardId) {
    const path = window.location.pathname
    return path === `/board/${boardId}` || path.startsWith(`/board/${boardId}/`)
}
