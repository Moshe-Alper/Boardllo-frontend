// A board "op" describes one small change, e.g. { type: 'task-move', taskId, toGroupId, toIndex }.
// The server emits the same ops over the socket ('board-op') after saving them,
// so the client applies its own changes and other people's changes the same way.
//
// applyBoardOp never mutates: it returns a new board (or the same one if the op doesn't apply).
// Ops are idempotent - applying one twice gives the same result - so a late
// or repeated socket message can't duplicate or reorder anything.

export function applyBoardOp(board, op) {
    if (!board || !op) return board
    const groups = board.groups || []

    switch (op.type) {
        case 'board-patch':
            return { ...board, ...op.fields }

        case 'group-add':
            if (groups.some(g => g.id === op.group.id)) {
                return _mapGroup(board, op.group.id, g => ({ ...g, ...op.group }))
            }
            return { ...board, groups: [...groups, { tasks: [], ...op.group }] }

        case 'group-patch': {
            // A group patch never carries tasks
            const { tasks, ...fields } = op.fields || {}
            return _mapGroup(board, op.groupId, g => ({ ...g, ...fields }))
        }

        case 'group-remove':
            return { ...board, groups: groups.filter(g => g.id !== op.groupId) }

        case 'group-move': {
            const group = groups.find(g => g.id === op.groupId)
            if (!group) return board
            const rest = groups.filter(g => g.id !== op.groupId)
            return { ...board, groups: _insertAt(rest, group, op.toIndex) }
        }

        case 'task-add':
            return _mapGroup(board, op.groupId, g => {
                const tasks = g.tasks || []
                if (tasks.some(t => t.id === op.task.id)) {
                    return { ...g, tasks: tasks.map(t => (t.id === op.task.id ? { ...t, ...op.task } : t)) }
                }
                return { ...g, tasks: [...tasks, op.task] }
            })

        case 'task-update':
            // op.task may be partial (optimistic) or the full saved task (from the server)
            return _mapGroup(board, op.groupId, g => ({
                ...g,
                tasks: (g.tasks || []).map(t => (t.id === op.task.id ? { ...t, ...op.task } : t)),
            }))

        case 'task-remove':
            return _mapGroup(board, op.groupId, g => ({
                ...g,
                tasks: (g.tasks || []).filter(t => t.id !== op.taskId),
            }))

        case 'task-move': {
            const task = groups.flatMap(g => g.tasks || []).find(t => t.id === op.taskId)
            if (!task || !groups.some(g => g.id === op.toGroupId)) return board
            return {
                ...board,
                groups: groups.map(g => {
                    const rest = (g.tasks || []).filter(t => t.id !== op.taskId)
                    if (g.id === op.toGroupId) return { ...g, tasks: _insertAt(rest, task, op.toIndex) }
                    return rest.length === (g.tasks || []).length ? g : { ...g, tasks: rest }
                }),
            }
        }

        case 'member-add': {
            const members = board.members || []
            const id = String(op.member._id)
            if (members.some(m => String(m._id) === id)) {
                return { ...board, members: members.map(m => (String(m._id) === id ? { ...m, ...op.member } : m)) }
            }
            return { ...board, members: [...members, op.member] }
        }

        case 'member-remove': {
            // Also takes them off the tasks they were assigned to or watching (as the server does)
            const userId = String(op.userId)
            const members = board.members || []
            const rest = members.filter(m => String(m._id) !== userId)
            const without = ids => (ids || []).filter(id => String(id) !== userId)
            const hasUser = ids => (ids || []).some(id => String(id) === userId)
            const isOnTask = t => hasUser(t.memberIds) || hasUser(t.watchers)
            if (rest.length === members.length && !groups.some(g => (g.tasks || []).some(isOnTask))) return board
            return {
                ...board,
                members: rest,
                groups: groups.map(g => {
                    if (!(g.tasks || []).some(isOnTask)) return g
                    return {
                        ...g,
                        tasks: g.tasks.map(t => (isOnTask(t)
                            ? { ...t, memberIds: without(t.memberIds), watchers: without(t.watchers) }
                            : t)),
                    }
                }),
            }
        }

        case 'msg-add':
            if ((board.msgs || []).some(m => m.id === op.msg.id)) return board
            return { ...board, msgs: [...(board.msgs || []), op.msg] }

        case 'msg-remove':
            return { ...board, msgs: (board.msgs || []).filter(m => m.id !== op.msgId) }

        default:
            console.warn('Unknown board op', op)
            return board
    }
}

export function findTask(board, taskId) {
    for (const group of board?.groups || []) {
        const task = (group.tasks || []).find(t => t.id === taskId)
        if (task) return { group, task }
    }
    return null
}

function _mapGroup(board, groupId, fn) {
    let isFound = false
    const groups = (board.groups || []).map(g => {
        if (g.id !== groupId) return g
        isFound = true
        return fn(g)
    })
    return isFound ? { ...board, groups } : board
}

function _insertAt(arr, item, idx) {
    const res = [...arr]
    res.splice(Math.min(Math.max(idx, 0), res.length), 0, item)
    return res
}
