const TOKEN_KEY = 'wt_token'

// The only module allowed to touch localStorage (effects stay at the edge).
export const tokenStorage = {
  read(): string | null {
    return localStorage.getItem(TOKEN_KEY)
  },
  write(token: string): void {
    localStorage.setItem(TOKEN_KEY, token)
  },
  clear(): void {
    localStorage.removeItem(TOKEN_KEY)
  },
}
