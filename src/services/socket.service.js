import io from 'socket.io-client'
import { userService } from './user'
import { httpService } from './http.service'

// Chat Events
export const SOCKET_EVENT_ADD_MSG = 'chat-add-msg'
export const SOCKET_EMIT_SEND_MSG = 'chat-send-msg'
export const SOCKET_EMIT_SET_TOPIC = 'chat-set-topic'
export const SOCKET_EMIT_USER_WATCH = 'user-watch'

// User Events
export const SOCKET_EVENT_USER_UPDATED = 'user-updated'
export const SOCKET_EVENT_REVIEW_ADDED = 'review-added'
export const SOCKET_EVENT_REVIEW_REMOVED = 'review-removed'
export const SOCKET_EVENT_REVIEW_ABOUT_YOU = 'review-about-you'

// Task Events
export const SOCKET_EVENT_TASK_UPDATED = 'task-updated'
export const SOCKET_EMIT_TASK_TOPIC = 'task-set-topic'
export const SOCKET_EVENT_TASK_COMMENT_ADDED = 'task-comment-added'
export const SOCKET_EVENT_TASK_TYPING = 'task-user-typing'
export const SOCKET_EVENT_TASK_STOPPED_TYPING = 'task-stopped-typing'

// Board Events - the server emits a 'board-op' after saving each change
export const SOCKET_EVENT_BOARD_OP = 'board-op'
// Sent to the user themselves (all their tabs): { type: 'added' | 'removed', boardId, title }
export const SOCKET_EVENT_BOARD_MEMBERSHIP = 'board-membership'
const SOCKET_EMIT_BOARD_JOIN = 'board-join'
const SOCKET_EMIT_BOARD_LEAVE = 'board-leave'

const SOCKET_EMIT_LOGOUT = 'unset-user-socket'

const baseUrl = process.env.NODE_ENV === 'production' ? '' : '//localhost:3030'

// For production:
export const socketService = createSocketService()

// For development (comment out the line above and uncomment this for dummy service):
// export const socketService = createDummySocketService()

// For debugging from console
window.socketService = socketService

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
        },
        // Task specific methods
        joinTask(taskId) {
            if (!socket) return
            socket.emit(SOCKET_EMIT_TASK_TOPIC, taskId)
        },
        leaveTask(taskId) {
            if (!socket) return
            socket.emit(SOCKET_EMIT_TASK_TOPIC, null)
        },
        emitTaskComment(taskId, comment) {
            if (!socket) return
            socket.emit(SOCKET_EVENT_TASK_COMMENT_ADDED, { taskId, comment })
        },
        emitTaskTyping(taskId, username) {
            if (!socket) return
            socket.emit(SOCKET_EVENT_TASK_TYPING, { taskId, username })
        },
        emitTaskStoppedTyping(taskId) {
            if (!socket) return
            socket.emit(SOCKET_EVENT_TASK_STOPPED_TYPING, { taskId })
        }
    }

    function _reconnect() {
        if (!socket) return
        socket.disconnect()
        socket.connect()
    }

    return socketService
}

function createDummySocketService() {
    var listenersMap = {}
    const socketService = {
        listenersMap,
        setup() {
            listenersMap = {}
            console.log('Dummy socket service setup')
        },
        terminate() {
            this.setup()
        },
        login() {
            console.log('Dummy socket service here, login - got it')
        },
        logout() {
            console.log('Dummy socket service here, logout - got it')
        },
        on(eventName, cb) {
            listenersMap[eventName] = [...(listenersMap[eventName] || []), cb]
        },
        off(eventName, cb) {
            if (!listenersMap[eventName]) return
            if (!cb) delete listenersMap[eventName]
            else listenersMap[eventName] = listenersMap[eventName].filter(l => l !== cb)
        },
        emit(eventName, data) {
            var listeners = listenersMap[eventName]
            
            // Handle chat messages
            if (eventName === SOCKET_EMIT_SEND_MSG) {
                listeners = listenersMap[SOCKET_EVENT_ADD_MSG]
            }
            
            // Handle task comments (simulate real-time updates)
            if (eventName === SOCKET_EVENT_TASK_COMMENT_ADDED) {
                listeners = listenersMap[SOCKET_EVENT_TASK_COMMENT_ADDED]
            }
            
            if (!listeners) return

            listeners.forEach(listener => {
                listener(data)
            })
        },
        joinBoard(boardId) {
            console.log('Dummy socket service: Joining board', boardId)
        },
        leaveBoard(boardId) {
            console.log('Dummy socket service: Leaving board', boardId)
        },
        // Task specific methods (dummy versions)
        joinTask(taskId) {
            console.log('Dummy socket service: Joining task', taskId)
        },
        leaveTask(taskId) {
            console.log('Dummy socket service: Leaving task', taskId)
        },
        emitTaskComment(taskId, comment) {
            this.emit(SOCKET_EVENT_TASK_COMMENT_ADDED, { taskId, comment })
        },
        emitTaskTyping(taskId, username) {
            this.emit(SOCKET_EVENT_TASK_TYPING, { taskId, username })
        },
        emitTaskStoppedTyping(taskId) {
            this.emit(SOCKET_EVENT_TASK_STOPPED_TYPING, { taskId })
        },
        // Test methods
        testChatMsg() {
            this.emit(SOCKET_EVENT_ADD_MSG, { from: 'Someone', txt: 'Aha it worked!' })
        },
        testUserUpdate() {
            this.emit(SOCKET_EVENT_USER_UPDATED, { ...userService.getLoggedinUser() })
        },
        testTaskComment() {
            this.emit(SOCKET_EVENT_TASK_COMMENT_ADDED, {
                taskId: 'test-task',
                comment: { text: 'Test comment', user: 'Test User' }
            })
        }
    }
    window.listenersMap = listenersMap
    return socketService
}