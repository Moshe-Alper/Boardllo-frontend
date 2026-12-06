import { storageService } from '../async-storage.service'
import { makeId } from '../util.service'
import { userService } from '../user'
import { applyBoardOp } from './board-ops'

const STORAGE_KEY = 'board'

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

async function query(filterBy = { txt: '', price: 0 }) {
  var boards = await storageService.query(STORAGE_KEY)
  const { txt, sortField, sortDir } = filterBy

  if (txt) {
    const regex = new RegExp(filterBy.txt, 'i')
    boards = boards.filter((board) => regex.test(board.title) || regex.test(board.description))
  }

  if (sortField === 'title' || sortField === 'owner') {
    boards.sort((board1, board2) => {
      let val1, val2

      if (sortField === 'owner') {
        val1 = board1.owner?.fullname || ''
        val2 = board2.owner?.fullname || ''
      } else {
        val1 = board1[sortField] || ''
        val2 = board2[sortField] || ''
      }

      return val1.localeCompare(val2) * +sortDir
    })
  }

  boards = boards.map(({ _id, title, owner }) => ({ _id, title, owner }))
  return boards
}

function getById(boardId) {
  return storageService.get(STORAGE_KEY, boardId)
}

async function remove(boardId) {
  // throw new Error('Nope')
  await storageService.remove(STORAGE_KEY, boardId)
}

// Same API as board.service.remote.js; each change is applied with applyBoardOp

async function add(board) {
  const loggedInUser = userService.getLoggedinUser()
  const boardToSave = {
    title: board.title,
    isStarred: false,
    archivedAt: null,
    groups: [],
    owner: loggedInUser,
    members: [loggedInUser],
    msgs: []
  }
  return storageService.post(STORAGE_KEY, boardToSave)
}

// Same result as the server's POST /board/:id/copy (backend/api/board/board.copy.js)
async function copy(boardId, { title, keepCards = true }) {
  const board = await getById(boardId)
  const user = userService.getLoggedinUser()
  const owner = user && { _id: user._id, fullname: user.fullname, imgUrl: user.imgUrl }
  const now = Date.now()
  const clone = (value) => JSON.parse(JSON.stringify(value))

  const groups = (board.groups || [])
    .filter((group) => !group.archivedAt)
    .map((group) => ({
      ...clone(group),
      id: makeId(8),
      tasks: keepCards
        ? (group.tasks || [])
            .filter((task) => !task.archivedAt)
            .map((task) => ({
              ...clone(task),
              id: makeId(8),
              comments: [],
              watchers: [],
              memberIds: (task.memberIds || []).filter((id) => user && String(id) === String(user._id)),
              byMember: owner,
              createdAt: now,
              archivedAt: null,
            }))
        : [],
    }))

  const boardCopy = {
    title,
    isStarred: false,
    archivedAt: null,
    owner: user,
    members: [user],
    groups,
    msgs: [],
    copiedFrom: { _id: String(board._id), title: board.title },
  }
  if (board.description) boardCopy.description = board.description
  if (board.style) boardCopy.style = clone(board.style)
  if (board.labels) boardCopy.labels = clone(board.labels)
  return storageService.post(STORAGE_KEY, boardCopy)
}

async function patchBoard(boardId, fields) {
  await _applyAndSave(boardId, { type: 'board-patch', fields })
  return fields
}

async function addGroup(boardId, group) {
  const newGroup = {
    archivedAt: null,
    style: {},
    isCollapsed: false,
    ...group,
    id: makeId(),
    tasks: []
  }
  await _applyAndSave(boardId, { type: 'group-add', group: newGroup })
  return newGroup
}

async function updateGroup(boardId, groupId, fields) {
  const board = await _applyAndSave(boardId, { type: 'group-patch', groupId, fields })
  const { tasks, ...group } = _getGroup(board, groupId)
  return group
}

async function removeGroup(boardId, groupId) {
  _getGroup(await getById(boardId), groupId)
  await _applyAndSave(boardId, { type: 'group-remove', groupId })
  return groupId
}

async function moveGroup(boardId, groupId, toIndex) {
  const op = { type: 'group-move', groupId, toIndex }
  await _applyAndSave(boardId, op)
  return op
}

async function addTask(boardId, groupId, task) {
  const loggedInUser = userService.getLoggedinUser()
  const newTask = {
    ...task,
    id: makeId(),
    comments: [],
    createdAt: Date.now(),
    byMember: loggedInUser && { _id: loggedInUser._id, fullname: loggedInUser.fullname, imgUrl: loggedInUser.imgUrl }
  }
  _getGroup(await getById(boardId), groupId)
  await _applyAndSave(boardId, { type: 'task-add', groupId, task: newTask })
  return newTask
}

async function updateTask(boardId, groupId, taskId, fields) {
  const board = await _applyAndSave(boardId, { type: 'task-update', groupId, task: { ...fields, id: taskId } })
  return _getTask(board, groupId, taskId)
}

async function removeTask(boardId, groupId, taskId) {
  _getTask(await getById(boardId), groupId, taskId)
  await _applyAndSave(boardId, { type: 'task-remove', groupId, taskId })
  return taskId
}

async function moveTask(boardId, taskId, toGroupId, toIndex) {
  const op = { type: 'task-move', taskId, toGroupId, toIndex }
  await _applyAndSave(boardId, op)
  return op
}

async function addTaskComment(boardId, groupId, taskId, txt) {
  const loggedInUser = userService.getLoggedinUser()
  if (!loggedInUser) throw new Error('User must be logged in to comment')
  const comment = {
    id: makeId(),
    txt,
    createdAt: Date.now(),
    byMember: { _id: loggedInUser._id, fullname: loggedInUser.fullname, imgUrl: loggedInUser.imgUrl }
  }
  const task = _getTask(await getById(boardId), groupId, taskId)
  return { comment, task: await updateTask(boardId, groupId, taskId, { comments: [comment, ...(task.comments || [])] }) }
}

async function updateTaskComment(boardId, groupId, taskId, commentId, txt) {
  const task = _getTask(await getById(boardId), groupId, taskId)
  const comments = (task.comments || []).map(c =>
    String(c.id) === String(commentId) ? { ...c, txt, updatedAt: Date.now() } : c
  )
  return { task: await updateTask(boardId, groupId, taskId, { comments }) }
}

async function removeTaskComment(boardId, groupId, taskId, commentId) {
  const task = _getTask(await getById(boardId), groupId, taskId)
  const comments = (task.comments || []).filter(c => String(c.id) !== String(commentId))
  return { task: await updateTask(boardId, groupId, taskId, { comments }) }
}

async function addMember(boardId, userId) {
  const { _id, fullname, imgUrl } = await userService.getById(userId)
  const member = { _id, fullname, imgUrl }
  await _applyAndSave(boardId, { type: 'member-add', member })
  return member
}

async function removeMember(boardId, userId) {
  await _applyAndSave(boardId, { type: 'member-remove', userId })
  return userId
}

async function _applyAndSave(boardId, op) {
  const board = applyBoardOp(await getById(boardId), op)
  return storageService.put(STORAGE_KEY, board)
}

function _getGroup(board, groupId) {
  const group = board.groups.find(g => g.id === groupId)
  if (!group) throw new Error('Group not found')
  return group
}

function _getTask(board, groupId, taskId) {
  const task = (_getGroup(board, groupId).tasks || []).find(t => t.id === taskId)
  if (!task) throw new Error('Task not found')
  return task
}
