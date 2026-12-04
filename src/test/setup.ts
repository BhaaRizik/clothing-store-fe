import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { setupI18n } from '@/app/i18n/setupI18n'
import { i18n } from '@/shared/i18n/i18n'

// Tests run in English (the source language) so assertions read like the UI copy; Hebrew/Arabic tests switch explicitly.
setupI18n('en')

// jsdom does not implement scrolling; React Router's <ScrollRestoration> calls it.
// A plain function (not vi.fn) so vi.resetAllMocks() cannot affect it.
Object.defineProperty(window, 'scrollTo', { value: () => {}, writable: true })

afterEach(async () => {
  cleanup()
  // A test that switched language must not leak it (nor <html lang dir>) into the next test.
  if (i18n.language !== 'en') await i18n.changeLanguage('en')
  // Reset implementations too, so no test depends on stubs left over from another test.
  vi.resetAllMocks()
  // The cart id is persisted in localStorage; no test may inherit another test's cart.
  localStorage.clear()
  // The admin session is persisted in sessionStorage; no test may inherit another test's sign-in.
  sessionStorage.clear()
})
