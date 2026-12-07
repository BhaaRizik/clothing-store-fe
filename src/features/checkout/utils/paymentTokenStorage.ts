import { createSessionValueStore } from '@/shared/utils/sessionValueStore'

/**
 * The access token of each payment started in this tab, keyed by payment id. It is needed to read the payment's
 * status when the provider sends the customer back, and lives only for the browser tab (sessionStorage).
 */
export const paymentTokenStore = createSessionValueStore('clothing-store.paymentToken')
