import io from 'socket.io-client'
import { httpService } from './http.service'

// Board Events - the server emits a 'board-op' after saving each change
export const SOCKET_EVENT_BOARD_OP = 'board-op'
// Sent to the user themselves (all their tabs): { type: 'added' | 'removed', boardId, title }
export const SOCKET_EVENT_BOARD_MEMBERSHIP = 'board-membership'
const SOCKET_EMIT_BOARD_JOIN = 'board-join'
const SOCKET_EMIT_BOARD_LEAVE = 'board-leave'

const SOCKET_EMIT_LOGOUT = 'unset-user-socket'

const baseUrl = import.meta.env.PROD ? '' : '//localhost:3030'

export const socketService = createSocketService()

socketService.setup()

function createSocketService() {
    var socket = null
    var currBoardId = null
    const socketService = {
        setup() {
            // withCredentials sends the httpOnly loginToken cookie on the handshake,
            // which is how the server authenticates this socket
            socket = io(baseUrl, { withCredentials: true })
            httpService.setSocketIdProvider(() => socket?.id || null)
            // A reconnected socket is a new socket on the server - rejoin the board room
            socket.on('connect', () => {
                if (currBoardId) socket.emit(SOCKET_EMIT_BOARD_JOIN, currBoardId)
            })
        },
        joinBoard(boardId) {
            currBoardId = boardId
            if (socket) socket.emit(SOCKET_EMIT_BOARD_JOIN, boardId)
        },
        leaveBoard(boardId) {
            if (currBoardId !== boardId) return
            currBoardId = null
            if (socket) socket.emit(SOCKET_EMIT_BOARD_LEAVE, boardId)
        },
        on(eventName, cb) {
            socket.on(eventName, cb)
        },
        off(eventName, cb = null) {
            if (!socket) return
            if (!cb) socket.removeAllListeners(eventName)
            else socket.off(eventName, cb)
        },
        emit(eventName, data) {
            if (!socket) return
            socket.emit(eventName, data)
        },
        // The server reads the user from the cookie at handshake time,
        // so reconnect after login/logout to pick up the new cookie
        login() {
            _reconnect()
        },
        logout() {
            if (!socket) return
            socket.emit(SOCKET_EMIT_LOGOUT)
            _reconnect()
        },
        terminate() {
            socket = null
        }
    }

    function _reconnect() {
        if (!socket) return
        socket.disconnect()
        socket.connect()
    }

    return socketService
}
