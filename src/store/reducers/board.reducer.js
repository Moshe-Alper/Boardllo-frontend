import { boardService } from '../../services/board'
import { applyBoardOp } from '../../services/board/board-ops'

export const SET_BOARDS = 'SET_BOARDS'
export const SET_BOARD = 'SET_BOARD'
export const CLEAR_BOARD = 'CLEAR_BOARD'
export const REMOVE_BOARD = 'REMOVE_BOARD'
export const ADD_BOARD = 'ADD_BOARD'
export const SET_FILTER_BY = 'SET_FILTER_BY'
export const UNDO_REMOVE_BOARD = 'UNDO_REMOVE_BOARD'

// Every change inside a board (groups, tasks, comments, moves...) is one op,
// whether it was made here or arrived from the server's socket. See board-ops.js
export const APPLY_BOARD_OP = 'APPLY_BOARD_OP'

const initialState = {
  boards: [],
  filterBy: boardService.getDefaultFilter(),
  board: null,
  lastBoard: null,
}

export function boardReducer(state = initialState, action) {
  let newState = state

  switch (action.type) {
    case SET_BOARDS:
      newState = { ...state, boards: action.boards }
      break
    case SET_BOARD:
      newState = { ...state, board: action.board }
      break
    case CLEAR_BOARD:
      newState = { ...state, board: null }
      break
    case REMOVE_BOARD: {
      const removedBoard = state.boards.find(
        (board) => board._id === action.boardId
      )
      newState = {
        ...state,
        boards: state.boards.filter((board) => board._id !== action.boardId),
        lastBoard: removedBoard,
      }
      break
    }
    case SET_FILTER_BY:
      newState = { ...state, filterBy: action.filterBy }
      break
    case UNDO_REMOVE_BOARD:
      if (state.lastBoard) {
        newState = {
          ...state,
          boards: [...state.boards, state.lastBoard],
          lastBoard: null,
        }
      }
      break
    case ADD_BOARD:
      newState = { ...state, boards: [...state.boards, action.board] }
      break

    case APPLY_BOARD_OP: {
      const { op } = action
      // Ignore ops for a board that isn't the one being viewed
      const board = state.board && String(state.board._id) === String(op.boardId)
        ? applyBoardOp(state.board, op)
        : state.board
      // Title / star changes also show in the boards list and sidebar
      const boards = op.type === 'board-patch'
        ? state.boards.map(b => (String(b._id) === String(op.boardId) ? applyBoardOp(b, op) : b))
        : state.boards
      newState = { ...state, board, boards }
      break
    }

    default:
  }
  return newState
}

