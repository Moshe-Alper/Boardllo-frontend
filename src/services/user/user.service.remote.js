import { httpService } from '../http.service'

const STORAGE_KEY_LOGGEDIN_USER = 'loggedinUser'

export const userService = {
    login,
    logout,
    signup,
    getUsers,
    searchUsers,
    getById,
    remove,
    update,
    getLoggedinUser,
    getMe,
    clearLocalUser,
    updateUserImg,
    updateUserName,
    updateUserBio,
}

function getUsers() {
    return httpService.get(`user`)
}

// Any logged-in user; resolves to [{ _id, fullname, imgUrl }] (txt: 2+ characters)
function searchUsers(txt) {
    return httpService.get('user/search', { txt })
}

async function getById(userId) {
    return await httpService.get(`user/${userId}`)
}

function remove(userId) {
    return httpService.delete(`user/${userId}`)
}

async function update({ _id, ...userFields }) {
    const user = await httpService.put(`user/${_id}`, userFields)
    const loggedinUser = getLoggedinUser()
    if (loggedinUser._id === user._id) _saveLocalUser(user)
    return user
}

async function login(userCred) {
    try {
        const user = await httpService.post('auth/login', userCred)
        if (user) return _saveLocalUser(user)
    } catch (err) {
        throw new Error('Invalid username or password', { cause: err })
    }
}

async function signup(userCred) {
    try {
        // Remove the image URL logic - let backend handle it
        const user = await httpService.post('auth/signup', userCred)
        return _saveLocalUser(user)
    } catch (err) {
        if (err.response?.status === 409) throw new Error('Username already taken', { cause: err })
        if (err.response?.status === 400) throw new Error('Invalid signup details', { cause: err })
        throw err
    }
}

async function logout() {
    try {
        await httpService.post('auth/logout')
        sessionStorage.removeItem(STORAGE_KEY_LOGGEDIN_USER)
    } catch (err) {
        console.error('Failed to logout:', err)
    }
}

// Asks the server who the login cookie belongs to, and caches that user.
// Resolves to null when there's no valid login (e.g. a new tab after it expired).
async function getMe() {
    try {
        const user = await httpService.get('auth/me')
        return _saveLocalUser(user)
    } catch (err) {
        if (err.response?.status === 401) {
            clearLocalUser()
            return null
        }
        throw err
    }
}

function clearLocalUser() {
    sessionStorage.removeItem(STORAGE_KEY_LOGGEDIN_USER)
}

function getLoggedinUser() {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY_LOGGEDIN_USER))
}

function _saveLocalUser(user) {
    const miniUser = {
        _id: user._id,
        fullname: user.fullname,
        imgUrl: user.imgUrl,
        isAdmin: user.isAdmin
    }
    sessionStorage.setItem(STORAGE_KEY_LOGGEDIN_USER, JSON.stringify(miniUser))
    return miniUser
}

async function updateUserImg(userCred) {
    try {
        const user = await httpService.put(`user/${userCred._id}/img`, {
            imgUrl: userCred.imgUrl
        })
        return _saveLocalUser(user)
    } catch (err) {
        console.error('Failed to update user image:', err)
        throw err
    }
}

async function updateUserName(userCred) {
    try {
        const user = await httpService.put(`user/${userCred._id}/fullname`, {
            fullname: userCred.fullname
        })
        return _saveLocalUser(user)
    } catch (err) {
        console.error('Failed to update username:', err)
        throw err
    }
}

// Resolves to the full saved user: the session copy keeps only a few fields, not the bio
async function updateUserBio(userId, bio) {
    const user = await httpService.put(`user/${userId}/bio`, { bio })
    _saveLocalUser(user)
    return user
}
