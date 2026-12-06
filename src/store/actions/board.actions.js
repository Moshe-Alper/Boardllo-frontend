import { store } from '../store'
import { boardService } from '../../services/board'
import { findTask } from '../../services/board/board-ops'

import {
  ADD_BOARD,
  REMOVE_BOARD,
  SET_BOARDS,
  SET_BOARD,
  UNDO_REMOVE_BOARD,
  APPLY_BOARD_OP,
} from '../reducers/board.reducer'

const GROUP_FIELDS = ['title', 'archivedAt', 'style', 'isCollapsed']
// Set by the server only - never sent in a task update
const PROTECTED_TASK_FIELDS = ['id', 'comments', 'byMember', 'createdAt']

// Board Actions
export async function loadBoards(filterBy) {
  filterBy = store.getState().boardModule.filterBy
  try {
    const boards = await boardService.query(filterBy)
    store.dispatch({ type: SET_BOARDS, boards })
  } catch (err) {
    console.log('Cannot load boards', err)
    throw err
  }
}

export async function loadBoard(boardId) {
  try {
    const board = await boardService.getById(boardId)
    store.dispatch({ type: SET_BOARD, board })
  } catch (err) {
    console.log('Cannot load board', err)
    throw err
  }
}

export async function addBoard(board) {
  try {
    const savedBoard = await boardService.add(board)
    store.dispatch({ type: ADD_BOARD, board: savedBoard })
    return savedBoard
  } catch (err) {
    console.log('Cannot add board', err)
    throw err
  }
}

// A new board made from this one (lists, and cards if keepCards), owned by the current user
export async function copyBoard(boardId, { title, keepCards }) {
  const savedBoard = await boardService.copy(boardId, { title, keepCards })
  store.dispatch({ type: ADD_BOARD, board: savedBoard })
  return savedBoard
}

// fields: any of title, description, isStarred, archivedAt, style, labels
export function patchBoard(boardId, fields) {
  return _optimistic(boardId, { type: 'board-patch', fields }, () =>
    boardService.patchBoard(boardId, fields)
  )
}

export async function removeBoard(boardId) {
  store.dispatch({ type: REMOVE_BOARD, boardId })
  try {
    await boardService.remove(boardId)
  } catch (err) {
    store.dispatch({ type: UNDO_REMOVE_BOARD })
    console.log('Cannot remove board', err)
    throw err
  }
}

export async function loadBoardsToSidebar() {
  try {
    const boards = await boardService.query()
    store.dispatch({ type: SET_BOARDS, boards })
    return boards
  } catch (err) {
    console.log('Cannot load boards for sidebar', err)
    throw err
  }
}

// A change someone else made, pushed by the server over the socket
export function applyRemoteBoardOp(op) {
  _apply(op)
}

// Group Actions

// The server creates the group id, so the group appears once it is saved
export async function addGroup(boardId, group) {
  const savedGroup = await boardService.addGroup(boardId, _pick(group, GROUP_FIELDS))
  _apply({ type: 'group-add', boardId, group: savedGroup })
  return savedGroup
}

// Saves only the group's own fields (title, style, ...) - never its tasks
export async function updateGroup(boardId, group) {
  const fields = _pick(group, GROUP_FIELDS)
  return _optimistic(boardId, { type: 'group-patch', groupId: group.id, fields }, () =>
    boardService.updateGroup(boardId, group.id, fields)
  )
}

export function removeGroup(boardId, groupId) {
  return _optimistic(boardId, { type: 'group-remove', groupId }, () =>
    boardService.removeGroup(boardId, groupId)
  )
}

export function moveGroup(boardId, groupId, toIndex) {
  return _optimistic(boardId, { type: 'group-move', groupId, toIndex }, () =>
    boardService.moveGroup(boardId, groupId, toIndex)
  )
}

// Task Actions

// The server creates the task id, so the task appears once it is saved
export async function addTask(boardId, groupId, task) {
  const savedTask = await boardService.addTask(boardId, groupId, _omit(task, PROTECTED_TASK_FIELDS))
  _apply({ type: 'task-add', boardId, groupId, task: savedTask })
  return savedTask
}

// Takes the whole edited task, but sends only the fields that changed,
// so two people editing different fields of the same task don't clash
export async function updateTask(boardId, groupId, task) {
  const currTask = findTask(store.getState().boardModule.board, task.id)?.task
  const fields = _changedFields(currTask, task)
  if (!Object.keys(fields).length) return currTask || task

  const savedTask = await _optimistic(
    boardId,
    { type: 'task-update', groupId, task: { ...fields, id: task.id } },
    () => boardService.updateTask(boardId, groupId, task.id, fields)
  )
  _apply({ type: 'task-update', boardId, groupId, task: savedTask })
  return savedTask
}

export function removeTask(boardId, groupId, taskId) {
  return _optimistic(boardId, { type: 'task-remove', groupId, taskId }, () =>
    boardService.removeTask(boardId, groupId, taskId)
  )
}

// Moves a task within its group or to another group
export function moveTask(boardId, taskId, toGroupId, toIndex) {
  return _optimistic(boardId, { type: 'task-move', taskId, toGroupId, toIndex }, () =>
    boardService.moveTask(boardId, taskId, toGroupId, toIndex)
  )
}

export async function assignMemberToTask(boardId, taskId, memberId) {
  const found = findTask(store.getState().boardModule.board, taskId)
  if (!found) throw new Error('Task not found')
  const { group, task } = found
  if ((task.memberIds || []).includes(memberId)) return task
  return updateTask(boardId, group.id, { ...task, memberIds: [...(task.memberIds || []), memberId] })
}

// Member Actions

// Owner only. The member shows once the server has saved them
export async function addBoardMember(boardId, userId) {
  const member = await boardService.addMember(boardId, userId)
  _apply({ type: 'member-add', boardId, member })
  return member
}

// The owner removing someone, or a member removing themselves (leaving the board)
export function removeBoardMember(boardId, userId) {
  return _optimistic(boardId, { type: 'member-remove', userId }, () =>
    boardService.removeMember(boardId, userId)
  )
}

// Comment Actions - the server sets the author, id and time

export async function addTaskComment(boardId, groupId, taskId, txt) {
  const { comment, task } = await boardService.addTaskComment(boardId, groupId, taskId, txt)
  _apply({ type: 'task-update', boardId, groupId, task })
  return comment
}

export async function updateTaskComment(boardId, groupId, taskId, commentId, txt) {
  const { task } = await boardService.updateTaskComment(boardId, groupId, taskId, commentId, txt)
  _apply({ type: 'task-update', boardId, groupId, task })
  return task
}

export async function removeTaskComment(boardId, groupId, taskId, commentId) {
  const { task } = await boardService.removeTaskComment(boardId, groupId, taskId, commentId)
  _apply({ type: 'task-update', boardId, groupId, task })
  return task
}

// Helpers

function _apply(op) {
  store.dispatch({ type: APPLY_BOARD_OP, op })
}

// Shows the change right away, then saves it. If saving fails, reload the
// board from the server instead of rolling back to a snapshot, which could
// also wipe out changes from other people that arrived in the meantime.
async function _optimistic(boardId, op, request) {
  _apply({ ...op, boardId })
  try {
    return await request()
  } catch (err) {
    console.error(`Cannot save ${op.type}`, err)
    _resync(boardId)
    throw err
  }
}

function _resync(boardId) {
  const { board } = store.getState().boardModule
  if (board && String(board._id) === String(boardId)) {
    loadBoard(boardId).catch(() => {})
  } else {
    loadBoards().catch(() => {})
  }
}

function _changedFields(currTask, task) {
  const fields = {}
  for (const [key, val] of Object.entries(task)) {
    if (PROTECTED_TASK_FIELDS.includes(key)) continue
    if (currTask && JSON.stringify(currTask[key]) === JSON.stringify(val)) continue
    fields[key] = val
  }
  return fields
}

function _pick(obj, keys) {
  const res = {}
  for (const key of keys) {
    if (obj?.[key] !== undefined) res[key] = obj[key]
  }
  return res
}

function _omit(obj, keys) {
  const res = { ...obj }
  for (const key of keys) delete res[key]
  return res
}
