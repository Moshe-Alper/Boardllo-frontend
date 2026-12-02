import { describe, it, expect, vi } from 'vitest'

// The reducer only needs the default filter from the board service; the real
// service pulls in the HTTP/storage layers, which need a browser
vi.mock('../../services/board', () => ({
    boardService: { getDefaultFilter: () => ({ txt: '' }) },
}))

const { boardReducer, APPLY_BOARD_OP, SET_BOARD } = await import('./board.reducer')

function stateWith(board, boards = [{ _id: 'b1', title: 'Board' }, { _id: 'b2', title: 'Other' }]) {
    return boardReducer({ boards, board: null }, { type: SET_BOARD, board })
}

const viewed = () => ({
    _id: 'b1',
    title: 'Board',
    members: [{ _id: 'u1' }, { _id: 'u2' }],
    groups: [{ id: 'g1', tasks: [{ id: 't1', memberIds: ['u2'] }] }],
})

const applyOp = (state, op) => boardReducer(state, { type: APPLY_BOARD_OP, op })

describe('boardReducer APPLY_BOARD_OP', () => {
    it('applies an op to the board being viewed', () => {
        const state = applyOp(stateWith(viewed()), { type: 'member-remove', boardId: 'b1', userId: 'u2' })
        expect(state.board.members).toEqual([{ _id: 'u1' }])
        expect(state.board.groups[0].tasks[0].memberIds).toEqual([])
    })

    it('ignores an op for another board', () => {
        const before = stateWith(viewed())
        const after = applyOp(before, { type: 'member-remove', boardId: 'b2', userId: 'u2' })
        expect(after.board).toBe(before.board)
    })

    it('ignores ops when no board is open', () => {
        const before = stateWith(null)
        const after = applyOp(before, { type: 'member-add', boardId: 'b1', member: { _id: 'u3' } })
        expect(after.board).toBeNull()
    })

    it('matches the board id as a string', () => {
        const state = applyOp(stateWith(viewed()), { type: 'board-patch', boardId: { toString: () => 'b1' }, fields: { title: 'X' } })
        expect(state.board.title).toBe('X')
    })

    it('also updates the boards list for a board-patch (title / star)', () => {
        const state = applyOp(stateWith(viewed()), { type: 'board-patch', boardId: 'b1', fields: { title: 'Renamed' } })
        expect(state.board.title).toBe('Renamed')
        expect(state.boards.map(b => b.title)).toEqual(['Renamed', 'Other'])
    })

    it('leaves the boards list alone for other ops', () => {
        const before = stateWith(viewed())
        const after = applyOp(before, { type: 'member-add', boardId: 'b1', member: { _id: 'u3' } })
        expect(after.boards).toBe(before.boards)
        expect(after.board.members.map(m => m._id)).toEqual(['u1', 'u2', 'u3'])
    })

    it('does not mutate the previous state', () => {
        const before = stateWith(viewed())
        const snapshot = JSON.stringify(before)
        applyOp(before, { type: 'member-remove', boardId: 'b1', userId: 'u2' })
        expect(JSON.stringify(before)).toBe(snapshot)
    })
})
