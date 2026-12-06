import { Printer, FileJson, FileSpreadsheet, Link2 } from 'lucide-react'
import { boardService } from '../../../services/board'
import { showSuccessMsg, showErrorMsg } from '../../../services/event-bus.service'

// "Print, export, and share" view of the board menu
export function PrintExportShare({ board, closeMenu }) {
  function onPrint() {
    closeMenu()
    // Let the menu slide away before the print dialog takes a snapshot of the page
    setTimeout(() => window.print(), 300)
  }

  function onExportJson() {
    _download(`${_fileName(board.title)}.json`, JSON.stringify(board, null, 2), 'application/json')
  }

  function onExportCsv() {
    _download(`${_fileName(board.title)}.csv`, _boardToCsv(board), 'text/csv')
  }

  async function onCopyLink() {
    const link = `${window.location.origin}/board/${board._id}`
    try {
      await navigator.clipboard.writeText(link)
      showSuccessMsg('Link copied. Only members of this board can open it.')
    } catch {
      showErrorMsg('Could not copy the link')
    }
  }

  const actions = [
    { icon: Printer, text: 'Print', subText: 'Print the board, or save it as a PDF', onClick: onPrint },
    { icon: FileJson, text: 'Export as JSON', subText: 'Everything on the board, as data', onClick: onExportJson },
    { icon: FileSpreadsheet, text: 'Export as CSV', subText: 'One row per card, for spreadsheets', onClick: onExportCsv },
    { icon: Link2, text: 'Copy link to this board', subText: 'Only board members can open it', onClick: onCopyLink },
  ]

  return (
    <ul className="board-menu-list">
      {actions.map(({ icon: Icon, text, subText, onClick }) => (
        <li key={text}>
          <button className="board-menu-item" onClick={onClick}>
            <Icon size={20} className="item-icon" />
            <span className="item-text">
              <span className="primary">{text}</span>
              <span className="secondary">{subText}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

// One row per card, in board order. Archived lists and cards are left out.
function _boardToCsv(board) {
  const labelsById = Object.fromEntries(boardService.getBoardLabels(board).map((l) => [l.id, l]))
  const membersById = Object.fromEntries((board.members || []).map((m) => [String(m._id), m]))

  const rows = [['List', 'Card', 'Description', 'Labels', 'Members', 'Due date', 'Status', 'Created']]
  for (const group of board.groups || []) {
    if (group.archivedAt) continue
    for (const task of group.tasks || []) {
      if (task.archivedAt) continue
      rows.push([
        group.title,
        task.title,
        task.description,
        (task.labelIds || []).map((id) => labelsById[id]?.title).filter(Boolean).join(', '),
        (task.memberIds || []).map((id) => membersById[String(id)]?.fullname).filter(Boolean).join(', '),
        _date(task.dueDate),
        task.status,
        _date(task.createdAt),
      ])
    }
  }
  return rows.map((row) => row.map(_csvCell).join(',')).join('\r\n')
}

function _csvCell(value) {
  let str = value == null ? '' : String(value)
  // Spreadsheet apps run cells starting with these as formulas
  if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`
  return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
}

function _date(value) {
  if (!value) return ''
  const date = new Date(value)
  return isNaN(date) ? '' : date.toISOString().slice(0, 10)
}

function _fileName(title) {
  // Keeps letters in any language and digits; drops characters not allowed in file names
  return (title || 'board').replace(/[^\p{L}\p{N}_\- ]+/gu, '').trim().replace(/\s+/g, '-') || 'board'
}

function _download(fileName, content, type) {
  // The BOM makes Excel read the CSV as UTF-8 (Hebrew, emoji, ...)
  const blob = new Blob([type === 'text/csv' ? '﻿' + content : content], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
