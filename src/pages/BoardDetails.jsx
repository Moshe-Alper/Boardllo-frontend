import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { useSelector, useDispatch } from 'react-redux'
import { boardService } from '../services/board'
import { showSuccessMsg, showErrorMsg } from '../services/event-bus.service'
import { socketService, SOCKET_EVENT_BOARD_OP } from '../services/socket.service'
import {
  loadBoard, addGroup, loadBoardsToSidebar, updateGroup,
  assignMemberToTask, moveGroup, moveTask, applyRemoteBoardOp
} from '../store/actions/board.actions'
import { CLEAR_BOARD } from '../store/reducers/board.reducer'
import { BoardGroup } from '../cmps/Group/BoardGroup'
import { AddGroupForm } from '../cmps/Group/AddGroupForm'
import { BoardHeader } from '../cmps/Board/BoardHeader'
import { BoardSidebar } from '../cmps/Board/BoardSidebar'
import { GroupDragDropContainer } from '../cmps/DragDropSystem'
import { BoardMenu } from '../cmps/Board/BoardMenu'
import { ClosedBoardBanner } from '../cmps/Board/ClosedBoardBanner'
import { DragDropContext } from 'react-beautiful-dnd'
import { activeItems, toFullIndex } from '../services/board/board-ops'
import { Loader } from '../cmps/Loader'

export function BoardDetails() {
  const { boardId } = useParams()
  const board = useSelector((storeState) => storeState.boardModule.board)
  const boards = useSelector((storeState) => storeState.boardModule.boards)
  const [isAddingGroup, setIsAddingGroup] = useState(false)
  const [newGroupTitle, setNewGroupTitle] = useState('')
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    const sidebarState = localStorage.getItem('isSidebarOpen')
    return sidebarState ? JSON.parse(sidebarState) : false
  })
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const dispatch = useDispatch()

  const toggleSidebar = () => {
    const newSidebarState = !isSidebarOpen
    setIsSidebarOpen(newSidebarState)
    localStorage.setItem('isSidebarOpen', JSON.stringify(newSidebarState))
  }
  // Stable, so BoardMenu's ']' key listener isn't re-added on every render
  const toggleBoardMenu = useCallback(() => setIsMenuOpen((isOpen) => !isOpen), [])

  useEffect(() => {
    // Always clear board when boardId changes to prevent stale data rendering
      dispatch({ type: CLEAR_BOARD })
    loadBoard(boardId)
    loadBoardsToSidebar()
  }, [boardId, dispatch])

  // Live updates: the server sends each saved change made by others as a 'board-op'
  // (Being removed from this board is handled by useBoardMembershipEvents, on every page)
  useEffect(() => {
    socketService.joinBoard(boardId)
    socketService.on(SOCKET_EVENT_BOARD_OP, applyRemoteBoardOp)
    return () => {
      socketService.off(SOCKET_EVENT_BOARD_OP, applyRemoteBoardOp)
      socketService.leaveBoard(boardId)
    }
  }, [boardId])

  async function onAddGroup(boardId) {
    if (!newGroupTitle.trim()) {
      showErrorMsg('Group title cannot be empty')
      setIsAddingGroup(false)
      return
    }
    const group = boardService.getEmptyGroup()
    group.title = newGroupTitle
    try {
      const savedGroup = await addGroup(boardId, group)
      showSuccessMsg(`Group added (id: ${savedGroup.id})`)
      setNewGroupTitle('')
      setIsAddingGroup(false)
    } catch (err) {
      console.log('Cannot add group', err)
      showErrorMsg('Cannot add group')
    }
  }

  async function onUpdateGroup(updatedGroup) {
    try {
      const savedGroup = await updateGroup(board._id, updatedGroup)
      showSuccessMsg(`Group updated successfully (id: ${savedGroup.id})`)
    } catch (err) {
      console.error('Cannot update group', err)
      showErrorMsg('Cannot update group')
    }
  }

  async function handleDragEnd(result) {
    const { source, destination, type, draggableId } = result

    if (!destination) return
    const isSamePlace = source.droppableId === destination.droppableId && source.index === destination.index

    try {
      switch (type) {
        case 'group':
          if (isSamePlace) return
          // Archived lists are hidden, so turn the shown position into a position among all lists
          await moveGroup(board._id, draggableId, toFullIndex(board.groups, draggableId, destination.index))
          showSuccessMsg('Group order updated')
          break

        case 'task': {
          if (isSamePlace) return
          // droppableId of a task list is its group id.
          // Archived cards are hidden, so turn the shown position into a position among all its cards
          const toGroup = board.groups.find(group => group.id === destination.droppableId)
          const toIndex = toFullIndex(toGroup?.tasks, draggableId, destination.index)
          await moveTask(board._id, draggableId, destination.droppableId, toIndex)
          showSuccessMsg('Task moved successfully')
          break
        }

        case 'member':
          if (destination.droppableId.startsWith('task-')) {
            const taskId = destination.droppableId.replace('task-', '')
            const memberId = draggableId
            await assignMemberToTask(board._id, taskId, memberId)
          }
          break
      }
    } catch (err) {
      console.error('Failed to update after drag and drop:', err)
      showErrorMsg('Failed to update changes')
    }
  }

  // Ensure board exists and matches the route boardId to prevent rendering stale data
  if (!board || board._id !== boardId) return <Loader />
  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className={`board-layout ${isSidebarOpen ? 'sidebar-open' : ''}`}>
        <BoardSidebar
          isOpen={isSidebarOpen}
          toggleDrawer={toggleSidebar}
          boards={boards}
        />
        {/* board.style.background is set from the board menu; without it the stylesheet's default shows */}
        <section
          className={`board-details ${board.archivedAt ? 'is-closed' : ''}`}
          style={board.style?.background ? { background: board.style.background } : undefined}
        >
          {board.archivedAt && <ClosedBoardBanner board={board} />}
          <BoardHeader
            board={board}
            isSidebarOpen={isSidebarOpen}
            isMenuOpen={isMenuOpen}
            toggleMenu={toggleBoardMenu}
          />
          <main className='group-container'>
            <GroupDragDropContainer
              items={activeItems(board.groups)}
              onDragEnd={handleDragEnd}
            >
              {(group, index, isDragging) => (
                <BoardGroup
                  board={board}
                  group={group}
                  index={index}
                  onUpdateGroup={onUpdateGroup}
                  isDragging={isDragging}
                />
              )}
            </GroupDragDropContainer>

            <AddGroupForm
              board={board}
              newGroupTitle={newGroupTitle}
              setNewGroupTitle={setNewGroupTitle}
              onAddGroup={() => onAddGroup(board._id)}
              isAddingGroup={isAddingGroup}
              setIsAddingGroup={setIsAddingGroup}
            />
          </main>
        </section>
        <BoardMenu
          isOpen={isMenuOpen}
          toggleMenu={toggleBoardMenu}
          board={board}
        />
      </div>
    </DragDropContext>
  )
}
