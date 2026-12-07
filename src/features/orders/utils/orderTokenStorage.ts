import { createSessionValueStore } from '@/shared/utils/sessionValueStore'

/** The access token of each order placed in this tab, keyed by order number (sessionStorage). */
export const orderTokenStore = createSessionValueStore('clothing-store.orderToken')

/** Keeps the token that lets this tab open the order's confirmation. */
export const rememberOrderAccess = (orderNumber: string, accessToken: string) => orderTokenStore.write(orderNumber, accessToken)
