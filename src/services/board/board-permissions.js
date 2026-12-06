// Who may do what on a board. Mirrors the server's checks (backend/api/board/board.service.js),
// so the UI only offers what the server will accept.

// The board's owner, or a site admin
export function isBoardOwner(board, user) {
  if (!board || !user?._id) return false
  if (user.isAdmin) return true
  return isTheOwner(board, user)
}

// Exactly the owner (admins excluded). The owner can't leave or be removed from their board.
export function isTheOwner(board, user) {
  if (!board?.owner || !user?._id) return false
  return String(board.owner._id) === String(user._id)
}
