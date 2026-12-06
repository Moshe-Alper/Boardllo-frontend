import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useNavigate } from 'react-router'

import { httpService } from './services/http.service'
import { loadLoggedinUser, clearLoggedinUser } from './store/actions/user.actions'

import { AppHeader } from './cmps/AppHeader'
import { UserMsg } from './cmps/UserMsg.jsx'
import { DynamicPicker } from './cmps/DynamicPickers/DynamicPicker.jsx'
import { DynamicModal } from './cmps/DynamicModal.jsx'
import { useBoardMembershipEvents } from './customHooks/useBoardMembershipEvents'

// Each page is its own chunk, loaded when its route is first visited
// (react-beautiful-dnd, for one, only ships with the board page)
const named = (load, name) => lazy(() => load().then(mod => ({ default: mod[name] })))

const HomePage = named(() => import('./pages/HomePage.jsx'), 'HomePage')
const BoardIndex = named(() => import('./pages/BoardIndex.jsx'), 'BoardIndex')
const BoardDetails = named(() => import('./pages/BoardDetails.jsx'), 'BoardDetails')
const UserProfile = named(() => import('./pages/UserProfile.jsx'), 'UserProfile')
const AdminIndex = named(() => import('./pages/AdminIndex.jsx'), 'AdminIndex')
const TaskDetails = named(() => import('./cmps/Task/TaskDetails.jsx'), 'TaskDetails')
const LoginForm = named(() => import('./cmps/LoginForm.jsx'), 'LoginForm')
const SignupForm = named(() => import('./cmps/SignupForm.jsx'), 'SignupForm')
const MobileSearch = named(() => import('./cmps/MobileSearch.jsx'), 'MobileSearch')

export function RootCmp() {
  // "You were added to / removed from a board", on every page
  useBoardMembershipEvents()

  // Restore the session from the login cookie, and when a request answers 401
  // (login expired or removed) drop the user and go to the login page
  const navigate = useNavigate()
  useEffect(() => {
    httpService.setUnauthorizedHandler(() => {
      clearLoggedinUser()
      navigate('/login')
    })
    loadLoggedinUser()
  }, [navigate])

  return (
    <div className='main-container'>
      <AppHeader />
      <UserMsg />
      <DynamicModal />
      <DynamicPicker />

      <main>
        {/* No spinner: page chunks are small and usually arrive before one would show */}
        <Suspense fallback={null}>
          <Routes>
            <Route path='' element={<HomePage />} />
            <Route path='board' element={<BoardIndex />} />
            <Route path='board/:boardId' element={<BoardDetails />} />
            <Route
              path='board/:boardId/:taskId'
              element={
                <>
                  <BoardDetails />
                  {/* Its own boundary, so the board stays up while the task chunk loads */}
                  <Suspense fallback={null}>
                    <TaskDetails />
                  </Suspense>
                </>
              }
            />
            <Route path='user/:id' element={<UserProfile />} />
            <Route path='admin' element={<AdminIndex />} />
            <Route path='login' element={<LoginForm />}></Route>
            <Route path='signup' element={<SignupForm />}></Route>
            <Route path='search' element={<MobileSearch />}></Route>
          </Routes>
        </Suspense>
      </main>
    </div>
  )
}
