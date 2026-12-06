import { httpService } from '../http.service'

const BASE_URL = 'board/'

// Every change is its own small request. The server saves just that part of
// the board and tells other viewers about it over the socket ('board-op').
export const boardService = {
    query,
    getById,
    add,
    copy,
    remove,
    patchBoard,

    addGroup,
    updateGroup,
    removeGroup,
    moveGroup,

    addTask,
    updateTask,
    removeTask,
    moveTask,

    addTaskComment,
    updateTaskComment,
    removeTaskComment,

    addMember,
    removeMember,
}

async function query(filterBy = { txt: '', archivedAt: '', sortField: '', sortDir: '' }) {
    return httpService.get(BASE_URL, filterBy)
}

function getById(boardId) {
    return httpService.get(`${BASE_URL}${boardId}`)
}

function add(board) {
    return httpService.post(BASE_URL, board)
}

// A new board of the user's own, made from this one. Returns the new board.
function copy(boardId, { title, keepCards }) {
    return httpService.post(`${BASE_URL}${boardId}/copy`, { title, keepCards })
}

function remove(boardId) {
    return httpService.delete(`${BASE_URL}${boardId}`)
}

// fields: any of title, description, isStarred, archivedAt, style, labels
function patchBoard(boardId, fields) {
    return httpService.patch(`${BASE_URL}${boardId}`, fields)
}

// Groups

function addGroup(boardId, group) {
    return httpService.post(`${_boardUrl(boardId)}/group`, group)
}

// fields: any of title, archivedAt, style, isCollapsed
function updateGroup(boardId, groupId, fields) {
    return httpService.patch(_groupUrl(boardId, groupId), fields)
}

function removeGroup(boardId, groupId) {
    return httpService.delete(_groupUrl(boardId, groupId))
}

function moveGroup(boardId, groupId, toIndex) {
    return httpService.put(`${_groupUrl(boardId, groupId)}/move`, { toIndex })
}

// Tasks

function addTask(boardId, groupId, task) {
    return httpService.post(`${_groupUrl(boardId, groupId)}/task`, task)
}

// Sends only the changed fields; resolves to the whole saved task
function updateTask(boardId, groupId, taskId, fields) {
    return httpService.patch(_taskUrl(boardId, groupId, taskId), fields)
}

function removeTask(boardId, groupId, taskId) {
    return httpService.delete(_taskUrl(boardId, groupId, taskId))
}

function moveTask(boardId, taskId, toGroupId, toIndex) {
    return httpService.put(`${_boardUrl(boardId)}/task/${taskId}/move`, { toGroupId, toIndex })
}

// Comments - each resolves to { task } (and { comment } when adding)

function addTaskComment(boardId, groupId, taskId, txt) {
    return httpService.post(`${_taskUrl(boardId, groupId, taskId)}/comment`, { txt })
}

function updateTaskComment(boardId, groupId, taskId, commentId, txt) {
    return httpService.patch(`${_taskUrl(boardId, groupId, taskId)}/comment/${commentId}`, { txt })
}

function removeTaskComment(boardId, groupId, taskId, commentId) {
    return httpService.delete(`${_taskUrl(boardId, groupId, taskId)}/comment/${commentId}`)
}

// Members - owner adds; owner removes anyone, a member can remove themselves

// Resolves to the added member ({ _id, fullname, imgUrl })
function addMember(boardId, userId) {
    return httpService.post(`${_boardUrl(boardId)}/member`, { userId })
}

function removeMember(boardId, userId) {
    return httpService.delete(`${_boardUrl(boardId)}/member/${userId}`)
}

function _boardUrl(boardId) {
    return `${BASE_URL}${boardId}`
}

function _groupUrl(boardId, groupId) {
    return `${_boardUrl(boardId)}/group/${groupId}`
}

function _taskUrl(boardId, groupId, taskId) {
    return `${_groupUrl(boardId, groupId)}/task/${taskId}`
}
