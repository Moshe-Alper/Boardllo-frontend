import { socketService } from "../../services/socket.service"
import { store } from "../store"
import { userService } from "../../services/user"

import { showErrorMsg } from "../../services/event-bus.service"
import { LOADING_DONE, LOADING_START } from "../reducers/system.reducer"
import {
  REMOVE_USER,
  SET_USER,
  SET_USERS,
  SET_WATCHED_USER,
  IS_SIGNUP,
} from "../reducers/user.reducer"

export async function loadUsers() {
  try {
    store.dispatch({ type: LOADING_START })
    const users = await userService.getUsers()
    store.dispatch({ type: SET_USERS, users })
  } catch (err) {
    console.log("UserActions: err in loadUsers", err)
  } finally {
    store.dispatch({ type: LOADING_DONE })
  }
}

export async function removeUser(userId) {
  try {
    await userService.remove(userId)
    store.dispatch({ type: REMOVE_USER, userId })
  } catch (err) {
    console.log("UserActions: err in removeUser", err)
  }
}

export async function login(credentials) {
  try {
    const user = await userService.login(credentials)
    store.dispatch({
      type: SET_USER,
      user,
    })
    socketService.login(user._id)
    return user
  } catch (err) {
    console.log("Cannot login", err)
    throw err
  }
}

export async function signup(credentials) {
  try {
    const user = await userService.signup(credentials)
    store.dispatch({
      type: SET_USER,
      user,
    })
    socketService.login(user)
    return user
  } catch (err) {
    console.log("Cannot signup", err)
    throw err
  }
}

export async function logout() {
  try {
    await userService.logout()
    store.dispatch({
      type: SET_USER,
      user: null,
    })
    socketService.logout()
  } catch (err) {
    console.log("Cannot logout", err)
    throw err
  }
}

export async function loadUser(userId) {
  try {
    const user = await userService.getById(userId)
    store.dispatch({ type: SET_WATCHED_USER, user })
  } catch (err) {
    showErrorMsg("Cannot load user")
    console.log("Cannot load user", err)
  }
}

export async function updateUserImg(user) {
  try {
    const updatedUser = await userService.updateUserImg(user)
    store.dispatch({ type: "SET_USER", user: updatedUser })
    return updatedUser
  } catch (err) {
    console.error("Error updating user", err)
    throw err
  }
}

export async function updateUserName(user) {
  try {
    const updatedUser = await userService.updateUserName(user)
    store.dispatch({ type: "SET_USER", user: updatedUser })
    // updatedUser is the trimmed session copy - merge it so the profile keeps fields like bio
    store.dispatch({ type: "SET_WATCHED_USER", user: { ...user, ...updatedUser } })
    return updatedUser
  } catch (err) {
    console.error("Error updating user", err)
    throw err
  }
}

export async function updateUserBio(userId, bio) {
  try {
    const updatedUser = await userService.updateUserBio(userId, bio)
    store.dispatch({ type: "SET_WATCHED_USER", user: updatedUser })
    return updatedUser
  } catch (err) {
    console.error("Error updating bio", err)
    throw err
  }
}

// On app start: restore the session from the login cookie (works in new tabs,
// and picks up name / admin changes made since the last login)
export async function loadLoggedinUser() {
  try {
    const user = await userService.getMe()
    store.dispatch({ type: SET_USER, user })
  } catch (err) {
    // Server unreachable: keep whatever user was cached in this tab
    console.log("Cannot load logged-in user", err)
  }
}

// The server said the login is no longer valid
export function clearLoggedinUser() {
  userService.clearLocalUser()
  store.dispatch({ type: SET_USER, user: null })
}

export function toggleIsSignUp(isSignup) {
  store.dispatch({ type: IS_SIGNUP, isSignup })
}
