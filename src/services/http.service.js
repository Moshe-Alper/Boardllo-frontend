import Axios from 'axios'

const BASE_URL = process.env.NODE_ENV === 'production'
    ? '/api/'
    : '//localhost:3030/api/'

const axios = Axios.create({ withCredentials: true })
console.log('BASE_URL:', BASE_URL)

// Set by the socket service. Sent as X-Socket-Id so the server
// doesn't echo a change back to the tab that made it.
let getSocketId = () => null

// Set by the app (RootCmp). Called when a request answers 401 - the login
// expired or was removed - so the app can drop the user and show the login page.
let onUnauthorized = () => {}

export const httpService = {
    get(endpoint, data) {
        return ajax(endpoint, 'GET', data)
    },
    post(endpoint, data) {
        return ajax(endpoint, 'POST', data)
    },
    put(endpoint, data) {
        return ajax(endpoint, 'PUT', data)
    },
    patch(endpoint, data) {
        return ajax(endpoint, 'PATCH', data)
    },
    delete(endpoint, data) {
        return ajax(endpoint, 'DELETE', data)
    },
    setSocketIdProvider(fn) {
        getSocketId = fn
    },
    setUnauthorizedHandler(fn) {
        onUnauthorized = fn
    },
}

async function ajax(endpoint, method = 'GET', data = null) {
    const url = `${BASE_URL}${endpoint}`
    const params = (method === 'GET') ? data : null

    const socketId = getSocketId()
    const headers = socketId ? { 'X-Socket-Id': socketId } : {}
    const options = { url, method, data, params, headers }

    try {
        const res = await axios(options)
        return res.data
    } catch (err) {
        console.log(`Had Issues ${method}ing to the backend, endpoint: ${endpoint}, with data: `, data)
        console.dir(err)
        // auth/ endpoints answer 401 as part of their normal flow (wrong password,
        // no session yet on GET auth/me) - their callers handle it themselves
        if (err.response?.status === 401 && !endpoint.startsWith('auth/')) {
            onUnauthorized()
        }
        throw err
    }
}