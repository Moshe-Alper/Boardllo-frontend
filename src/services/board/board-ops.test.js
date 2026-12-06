import { describe, it, expect, vi } from 'vitest'

import { applyBoardOp, findTask, activeItems, toFullIndex } from './board-ops'

// A small board: two groups, three tasks, two members
function makeBoard() {
    return {
        _id: 'b1',
        title: 'Board',
        members: [
            { _id: 'u1', fullname: 'Owner' },
            { _id: 'u2', fullname: 'Member' },
        ],
        msgs: [{ id: 'm1', txt: 'hi' }],
        groups: [
            {
                id: 'g1',
                title: 'To do',
                tasks: [
                    { id: 't1', title: 'One', memberIds: ['u1', 'u2'], watchers: ['u2'] },
                    { id: 't2', title: 'Two', memberIds: ['u1'] },
                ],
            },
            { id: 'g2', title: 'Done', tasks: [{ id: 't3', title: 'Three' }] },
        ],
    }
}

// Applies `op` to a fresh board and checks the input board wasn't mutated
function apply(op, board = makeBoard()) {
    const before = JSON.stringify(board)
    const res = applyBoardOp(board, op)
    expect(JSON.stringify(board)).toBe(before)
    return res
}

// Ops can arrive twice (optimistic change + server echo, socket retries):
// applying one again must change nothing
function expectIdempotent(op, board = makeBoard()) {
    const once = applyBoardOp(board, op)
    expect(applyBoardOp(once, op)).toEqual(once)
    return once
}

const taskIds = board => board.groups.map(g => g.tasks.map(t => t.id))

describe('applyBoardOp', () => {
    it('returns the board unchanged for a missing board or op', () => {
        const board = makeBoard()
        expect(applyBoardOp(null, { type: 'board-patch', fields: {} })).toBeNull()
        expect(applyBoardOp(board, null)).toBe(board)
    })

    it('ignores (and warns about) an unknown op type', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const board = makeBoard()
        expect(applyBoardOp(board, { type: 'nope' })).toBe(board)
        expect(warn).toHaveBeenCalled()
        warn.mockRestore()
    })

    describe('board', () => {
        it('board-patch merges the fields', () => {
            const res = apply({ type: 'board-patch', fields: { title: 'Renamed', isStarred: true } })
            expect(res.title).toBe('Renamed')
            expect(res.isStarred).toBe(true)
            expect(res.groups).toEqual(makeBoard().groups)
        })
    })

    describe('groups', () => {
        it('group-add appends a group, once', () => {
            const op = { type: 'group-add', group: { id: 'g3', title: 'New' } }
            const res = expectIdempotent(op)
            expect(res.groups.map(g => g.id)).toEqual(['g1', 'g2', 'g3'])
            expect(res.groups[2].tasks).toEqual([])
        })

        it('group-patch changes the group but never its tasks', () => {
            const res = apply({ type: 'group-patch', groupId: 'g1', fields: { title: 'Doing', tasks: [] } })
            expect(res.groups[0].title).toBe('Doing')
            expect(res.groups[0].tasks).toHaveLength(2)
        })

        it('group-remove removes the group', () => {
            const res = expectIdempotent({ type: 'group-remove', groupId: 'g1' })
            expect(res.groups.map(g => g.id)).toEqual(['g2'])
        })

        it('group-move moves the group to the index', () => {
            const res = expectIdempotent({ type: 'group-move', groupId: 'g2', toIndex: 0 })
            expect(res.groups.map(g => g.id)).toEqual(['g2', 'g1'])
        })

        it('leaves the board alone for an unknown group', () => {
            const board = makeBoard()
            expect(applyBoardOp(board, { type: 'group-patch', groupId: 'nope', fields: { title: 'x' } })).toBe(board)
            expect(applyBoardOp(board, { type: 'group-move', groupId: 'nope', toIndex: 0 })).toBe(board)
        })
    })

    describe('tasks', () => {
        it('task-add appends a task, once', () => {
            const res = expectIdempotent({ type: 'task-add', groupId: 'g2', task: { id: 't4', title: 'Four' } })
            expect(taskIds(res)).toEqual([['t1', 't2'], ['t3', 't4']])
        })

        it('task-update merges a partial task', () => {
            const res = apply({ type: 'task-update', groupId: 'g1', task: { id: 't2', title: 'Edited' } })
            expect(res.groups[0].tasks[1]).toEqual({ id: 't2', title: 'Edited', memberIds: ['u1'] })
        })

        it('task-remove removes the task', () => {
            const res = expectIdempotent({ type: 'task-remove', groupId: 'g1', taskId: 't1' })
            expect(taskIds(res)).toEqual([['t2'], ['t3']])
        })

        it('task-move moves within a group and across groups', () => {
            const within = expectIdempotent({ type: 'task-move', taskId: 't2', toGroupId: 'g1', toIndex: 0 })
            expect(taskIds(within)).toEqual([['t2', 't1'], ['t3']])

            const across = expectIdempotent({ type: 'task-move', taskId: 't1', toGroupId: 'g2', toIndex: 1 })
            expect(taskIds(across)).toEqual([['t2'], ['t3', 't1']])
        })

        it('task-move clamps an out-of-range index to the end', () => {
            const res = apply({ type: 'task-move', taskId: 't1', toGroupId: 'g2', toIndex: 99 })
            expect(taskIds(res)).toEqual([['t2'], ['t3', 't1']])
        })

        it('task-move leaves the board alone for an unknown task or group', () => {
            const board = makeBoard()
            expect(applyBoardOp(board, { type: 'task-move', taskId: 'nope', toGroupId: 'g1', toIndex: 0 })).toBe(board)
            expect(applyBoardOp(board, { type: 'task-move', taskId: 't1', toGroupId: 'nope', toIndex: 0 })).toBe(board)
        })
    })

    describe('messages', () => {
        it('msg-add appends a message, once', () => {
            const res = expectIdempotent({ type: 'msg-add', msg: { id: 'm2', txt: 'yo' } })
            expect(res.msgs.map(m => m.id)).toEqual(['m1', 'm2'])
        })

        it('msg-remove removes the message', () => {
            const res = expectIdempotent({ type: 'msg-remove', msgId: 'm1' })
            expect(res.msgs).toEqual([])
        })
    })

    describe('members', () => {
        it('member-add appends a member, once', () => {
            const res = expectIdempotent({ type: 'member-add', member: { _id: 'u3', fullname: 'New' } })
            expect(res.members.map(m => m._id)).toEqual(['u1', 'u2', 'u3'])
        })

        it('member-add updates an existing member instead of duplicating them', () => {
            const res = apply({ type: 'member-add', member: { _id: 'u2', fullname: 'Renamed', imgUrl: 'x.png' } })
            expect(res.members).toEqual([
                { _id: 'u1', fullname: 'Owner' },
                { _id: 'u2', fullname: 'Renamed', imgUrl: 'x.png' },
            ])
        })

        it('member-add works on a board with no members list yet', () => {
            const res = apply({ type: 'member-add', member: { _id: 'u3' } }, { _id: 'b1', groups: [] })
            expect(res.members).toEqual([{ _id: 'u3' }])
        })

        it('member-remove removes the member and takes them off task members and watchers', () => {
            const res = expectIdempotent({ type: 'member-remove', userId: 'u2' })
            expect(res.members.map(m => m._id)).toEqual(['u1'])
            expect(res.groups[0].tasks[0]).toEqual({ id: 't1', title: 'One', memberIds: ['u1'], watchers: [] })
        })

        it('member-remove keeps untouched groups and tasks as the same objects', () => {
            const board = makeBoard()
            const res = applyBoardOp(board, { type: 'member-remove', userId: 'u2' })
            expect(res.groups[0].tasks[1]).toBe(board.groups[0].tasks[1]) // t2: u2 not on it
            expect(res.groups[1]).toBe(board.groups[1]) // g2: no task has u2
        })

        it('member-remove matches ids as strings', () => {
            const board = { _id: 'b1', members: [{ _id: 42 }], groups: [{ id: 'g', tasks: [{ id: 't', memberIds: [42] }] }] }
            const res = applyBoardOp(board, { type: 'member-remove', userId: '42' })
            expect(res.members).toEqual([])
            expect(res.groups[0].tasks[0].memberIds).toEqual([])
        })

        it('member-remove returns the same board when the user is nowhere on it', () => {
            const board = makeBoard()
            expect(applyBoardOp(board, { type: 'member-remove', userId: 'u9' })).toBe(board)
        })

        it('member-remove still cleans up tasks for someone already off the members list', () => {
            const board = makeBoard()
            board.members = board.members.filter(m => m._id !== 'u2')
            const res = applyBoardOp(board, { type: 'member-remove', userId: 'u2' })
            expect(res.groups[0].tasks[0].memberIds).toEqual(['u1'])
        })
    })
})

describe('findTask', () => {
    it('finds a task with its group', () => {
        const board = makeBoard()
        const { group, task } = findTask(board, 't3')
        expect(group.id).toBe('g2')
        expect(task.title).toBe('Three')
    })

    it('answers null for an unknown task or a missing board', () => {
        expect(findTask(makeBoard(), 'nope')).toBeNull()
        expect(findTask(null, 't1')).toBeNull()
    })
})

describe('activeItems', () => {
    it('leaves out archived items', () => {
        const items = [{ id: 'a' }, { id: 'b', archivedAt: 5 }, { id: 'c', archivedAt: null }]
        expect(activeItems(items).map(i => i.id)).toEqual(['a', 'c'])
    })

    it('handles a missing array', () => {
        expect(activeItems(undefined)).toEqual([])
    })
})

describe('toFullIndex', () => {
    // a, [x archived], b, c, [y archived]  -> shown: a, b, c
    const items = [
        { id: 'a' },
        { id: 'x', archivedAt: 1 },
        { id: 'b' },
        { id: 'c' },
        { id: 'y', archivedAt: 1 },
    ]
    // Moves the item the way the server does: take it out, insert at the index
    function move(arr, movedId, shownIndex) {
        const idx = toFullIndex(arr, movedId, shownIndex)
        const moved = arr.find(i => i.id === movedId) || { id: movedId }
        const rest = arr.filter(i => i.id !== movedId)
        rest.splice(idx, 0, moved)
        return activeItems(rest).map(i => i.id)
    }

    it('is the same index when nothing is archived', () => {
        const plain = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
        expect(toFullIndex(plain, 'c', 0)).toBe(0)
        expect(toFullIndex(plain, 'a', 2)).toBe(2)
    })

    it('moves within the list to the shown position', () => {
        expect(move(items, 'c', 0)).toEqual(['c', 'a', 'b'])
        expect(move(items, 'a', 1)).toEqual(['b', 'a', 'c'])
        expect(move(items, 'a', 2)).toEqual(['b', 'c', 'a'])
        expect(move(items, 'c', 1)).toEqual(['a', 'c', 'b'])
    })

    it('puts an item dropped at the end after the last shown item, not after archived ones', () => {
        expect(toFullIndex(items, 'n', 3)).toBe(4)
    })

    it('handles an item coming from another list', () => {
        expect(move(items, 'n', 0)).toEqual(['n', 'a', 'b', 'c'])
        expect(move(items, 'n', 2)).toEqual(['a', 'b', 'n', 'c'])
        expect(move(items, 'n', 3)).toEqual(['a', 'b', 'c', 'n'])
    })

    it('handles a list with only archived items, or none', () => {
        expect(toFullIndex([{ id: 'x', archivedAt: 1 }], 'n', 0)).toBe(1)
        expect(toFullIndex([], 'n', 0)).toBe(0)
    })
})

describe('activity-add', () => {
    const entry = (id) => ({ id, type: 'group-add' })

    it('puts new entries first, newest first', () => {
        const board = { ...makeBoard(), activities: [entry('a1')] }
        const res = applyBoardOp(board, { type: 'activity-add', activities: [entry('a2'), entry('a3')] })
        expect(res.activities.map(a => a.id)).toEqual(['a3', 'a2', 'a1'])
    })

    it('ignores entries it already has (a repeated socket message)', () => {
        const board = { ...makeBoard(), activities: [entry('a1')] }
        expect(applyBoardOp(board, { type: 'activity-add', activities: [entry('a1')] })).toBe(board)
    })

    it('works on a board with no activity yet, and keeps at most 300', () => {
        const board = { ...makeBoard(), activities: Array.from({ length: 300 }, (_, i) => entry(`old${i}`)) }
        const res = applyBoardOp(board, { type: 'activity-add', activities: [entry('new')] })
        expect(res.activities).toHaveLength(300)
        expect(res.activities[0].id).toBe('new')

        const empty = applyBoardOp(makeBoard(), { type: 'activity-add', activities: [entry('x')] })
        expect(empty.activities.map(a => a.id)).toEqual(['x'])
    })
})
