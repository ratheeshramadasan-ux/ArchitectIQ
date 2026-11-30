// Vitest runs with the jsdom environment configured in vite.config.ts.
// Extend Vitest assertions with the DOM matchers once per test worker.
import '@testing-library/jest-dom/vitest'

if (typeof global.ResizeObserver === 'undefined') {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

