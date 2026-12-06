const { VITE_LOCAL } = import.meta.env;
import { makeId } from '../util.service';

import { boardService as local } from './board.service.local';
import { boardService as remote } from './board.service.remote';
import { userService } from '../user';

function getEmptyBoard() {
  return {
    title: makeId(),
    isStarred: false,
    archivedAt: null,
    groups: [],
    msgs: [],
  };
}

function getEmptyGroup() {
  return {
    id: makeId(),
    title: '',
    archivedAt: null,
    tasks: [],
    style: {},
  };
}

function getEmptyTask() {
  const loggedInUser = userService.getLoggedinUser();
  return {
    id: makeId(),
    title: '',
    description: '',
    status: 'pending',
    priority: 'normal',
    dueDate: null,
    comments: [],
    checklists: [],
    memberIds: [],
    labelIds: [],
    byMember: loggedInUser
      ? {
          _id: loggedInUser._id,
          fullname: loggedInUser.fullname,
          imgUrl: loggedInUser.imgUrl,
        }
      : null,
    watchers: [],
    style: {
      backgroundColor: '',
      coverColor: '',
    },
    archivedAt: null,
    createdAt: Date.now(),
  };
}

function getDefaultLabels() {
  return [
    { id: 'l1', title: 'Done', color: 'var(--label-done)' },
    { id: 'l2', title: 'To Do', color: 'var(--label-todo)' },
    { id: 'l3', title: 'Critical', color: 'var(--label-critical)' },
    { id: 'l4', title: 'Nice to do', color: 'var(--label-nice-to-do)' },
    { id: 'l5', title: 'In Progress', color: 'var(--label-in-progress)' },
  ];
}

// The board's own labels. Boards that never edited their labels have none saved, so they get the defaults.
// (An empty array means every label was deleted, so it stays empty.)
function getBoardLabels(board) {
  return board?.labels ?? getDefaultLabels();
}

// Background choices for the board menu. Stored in board.style.background as a CSS background value.
function getBoardBackgrounds() {
  return {
    colors: ['#0079bf', '#d29034', '#519839', '#b04632', '#89609e', '#cd5a91', '#4bbf6b', '#00aecc', '#838c91', '#172b4d'],
    gradients: [
      'linear-gradient(135deg, #0c66e4 0%, #37b4c3 100%)',
      'linear-gradient(135deg, #09326c 0%, #0c66e4 100%)',
      'linear-gradient(135deg, #6f5dc6 0%, #e774bb 100%)',
      'linear-gradient(135deg, #e34935 0%, #faa53d 100%)',
      'linear-gradient(135deg, #1f845a 0%, #4bce97 100%)',
      'linear-gradient(135deg, #172b4d 0%, #6f5dc6 100%)',
      'linear-gradient(135deg, #ae2e24 0%, #e774bb 100%)',
      'linear-gradient(135deg, #22272b 0%, #596773 100%)',
    ],
  };
}

function getDefaultFilter() {
  return {
    txt: '',
    archivedAt: '',
    sortField: '',
    sortDir: '',
    // pageIdx: 0
  };
}

const service = VITE_LOCAL === 'true' ? local : remote
// console.log(VITE_LOCAL == 'true', VITE_LOCAL)
// const service = remote

export const boardService = {
  getEmptyBoard,
  getEmptyGroup,
  getEmptyTask,
  getDefaultLabels,
  getBoardLabels,
  getBoardBackgrounds,
  getDefaultFilter,
  ...service,
};
