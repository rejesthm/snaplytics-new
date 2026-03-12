import type { User } from './types'

const MOCK_MODE = false

function getApiUrl(): string {
  return (typeof window !== 'undefined' && (window as any).API_BASE)
    ? (window as any).API_BASE
    : 'http://127.0.0.1:8000/api'
}

const MOCK_USERS: Record<string, { password: string; user: User }> = {
  'admin@heigen.com': {
    password: 'admin123',
    user: { id: 1, name: 'HANA BABILONIA', email: 'admin@heigen.com', role: 'ADMIN' },
  },
  'staff@heigen.com': {
    password: 'staff123',
    user: { id: 2, name: 'JOHN DOE', email: 'staff@heigen.com', role: 'STAFF' },
  },
  'test@heigen.com': {
    password: 'test123',
    user: { id: 3, name: 'TEST USER', email: 'test@heigen.com', role: 'STAFF' },
  },
}

const mockDelay = (ms = 500) => new Promise((r) => setTimeout(r, ms))

export interface LoginResult {
  success: boolean
  token?: string
  user?: User
  needs_profile_setup?: boolean
  error?: string
}

export interface SignupResult {
  success: boolean
  message?: string
  error?: string
}

export interface ProfileData {
  must_change_password?: boolean
  profile_completed?: boolean
  profile_photo_url?: string
  phone_number?: string
  date_of_birth?: string
  nickname?: string
}

export interface ProfileResult {
  success: boolean
  user?: User
  profile?: ProfileData
  error?: string
}

export const authApi = {
  async login(email: string, password: string): Promise<LoginResult> {
    if (MOCK_MODE) {
      await mockDelay(800)
      const mockUser = MOCK_USERS[email]
      if (mockUser && mockUser.password === password) {
        const token = 'mock_token_' + Date.now()
        sessionStorage.setItem('authToken', token)
        sessionStorage.setItem('user', JSON.stringify(mockUser.user))
        return {
          success: true,
          token,
          user: mockUser.user,
          needs_profile_setup: false,
        }
      }
      return { success: false, error: 'Invalid email or password' }
    }

    try {
      const res = await fetch(`${getApiUrl()}/auth/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (data.success) {
        sessionStorage.setItem('authToken', data.token)
        sessionStorage.setItem('user', JSON.stringify(data.user))
      }
      return data
    } catch (e) {
      console.error('Login error:', e)
      return { success: false, error: 'Network error' }
    }
  },

  async signup(name: string, email: string, password: string): Promise<SignupResult> {
    if (MOCK_MODE) {
      await mockDelay(800)
      if (MOCK_USERS[email]) return { success: false, error: 'Email already registered' }
      return { success: true, message: 'Account created successfully' }
    }

    try {
      const res = await fetch(`${getApiUrl()}/auth/signup/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      })
      return await res.json()
    } catch (e) {
      console.error('Signup error:', e)
      return { success: false, error: 'Network error' }
    }
  },

  async resetPassword(email: string): Promise<SignupResult> {
    if (MOCK_MODE) {
      await mockDelay(800)
      if (!MOCK_USERS[email]) return { success: false, error: 'Email not found' }
      return {
        success: true,
        message:
          'Request submitted. A superuser must approve it before a temporary password is emailed.',
      }
    }

    try {
      const res = await fetch(`${getApiUrl()}/auth/reset-password/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      return await res.json()
    } catch (e) {
      console.error('Reset password error:', e)
      return { success: false, error: 'Network error' }
    }
  },

  async getProfile(): Promise<ProfileResult> {
    if (MOCK_MODE) {
      return {
        success: true,
        user: JSON.parse(sessionStorage.getItem('user') || '{}'),
        profile: { must_change_password: false, profile_completed: true, profile_photo_url: null },
      }
    }

    try {
      const token = sessionStorage.getItem('authToken')
      const res = await fetch(`${getApiUrl()}/auth/profile/`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      })
      return await res.json()
    } catch (e) {
      console.error('Get profile error:', e)
      return { success: false, error: 'Network error' }
    }
  },

  async updateProfile(payload: {
    first_name?: string
    last_name?: string
    profile_photo_url?: string
    new_password?: string
    nickname?: string
    phone_number?: string
    date_of_birth?: string
  }): Promise<{ success: boolean; needs_profile_setup?: boolean; user?: User; error?: string }> {
    if (MOCK_MODE) return { success: true, needs_profile_setup: false }

    try {
      const token = sessionStorage.getItem('authToken')
      const res = await fetch(`${getApiUrl()}/auth/profile/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload || {}),
      })
      const text = await res.text()
      try {
        return JSON.parse(text)
      } catch {
        if (!res.ok) return { success: false, error: 'Server error while updating profile.' }
        return { success: false, error: 'Invalid server response.' }
      }
    } catch (e) {
      console.error('Update profile error:', e)
      return { success: false, error: 'Network error' }
    }
  },

  async logout(): Promise<{ success: boolean }> {
    if (MOCK_MODE) {
      await mockDelay(300)
      sessionStorage.removeItem('authToken')
      sessionStorage.removeItem('user')
      return { success: true }
    }

    try {
      const token = sessionStorage.getItem('authToken')
      await fetch(`${getApiUrl()}/auth/logout/`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      })
    } catch (e) {
      console.error('Logout error:', e)
    }
    sessionStorage.removeItem('authToken')
    sessionStorage.removeItem('user')
    return { success: true }
  },
}
