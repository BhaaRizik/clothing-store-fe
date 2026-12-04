/** Every admin query lives under `all`, so signing out can remove them in one call. */
export const adminKeys = {
  all: ['admin'] as const,
  me: () => [...adminKeys.all, 'me'] as const,
}
