import { defineConfig } from 'vitest/config'

// Separate from vite.config.js: the tests cover plain JS (board ops, reducers),
// so they don't need the React plugin or a browser-like environment
export default defineConfig({
    test: {
        environment: 'node',
        include: ['src/**/*.test.js'],
    },
})
