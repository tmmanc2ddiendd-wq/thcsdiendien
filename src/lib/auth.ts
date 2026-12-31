export type AuthUser = {
  id: string
  full_name: string
  email: string | null
  role: 'student' | 'teacher' | 'admin' | string
}

export function saveUser(user: AuthUser) {
  const raw = encodeURIComponent(JSON.stringify(user))
  document.cookie = `auth_user=${raw}; path=/; max-age=86400`
  localStorage.setItem('auth_user', JSON.stringify(user))
}

export function getCurrentUser(): AuthUser | null {
  if (typeof window === 'undefined') return null

  const fromStorage = localStorage.getItem('auth_user')
  if (fromStorage) {
    try {
      return JSON.parse(fromStorage)
    } catch {}
  }

  const cookie = document.cookie
    .split('; ')
    .find((row) => row.startsWith('auth_user='))
  if (cookie) {
    try {
      const value = decodeURIComponent(cookie.split('=')[1])
      return JSON.parse(value)
    } catch {}
  }
  return null
}

export function logout() {
  document.cookie = 'auth_user=; path=/; max-age=0'
  localStorage.removeItem('auth_user')
  window.location.href = '/login'
}