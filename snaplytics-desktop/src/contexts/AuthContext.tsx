import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { User } from '../api/types'
import { authApi } from '../api/authApi'

interface AuthContextValue {
  user: User | null
  authToken: string | null
  needsProfileSetup: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
  setNeedsProfileSetup: (v: boolean) => void
  refreshUser: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [authToken, setAuthToken] = useState<string | null>(null)
  const [needsProfileSetup, setNeedsProfileSetupState] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const refreshUser = useCallback(() => {
    const token = sessionStorage.getItem('authToken')
    const u = sessionStorage.getItem('user')
    const needs = sessionStorage.getItem('needsProfileSetup') === 'true'
    setAuthToken(token)
    setUser(u ? JSON.parse(u) : null)
    setNeedsProfileSetupState(needs)
  }, [])

  useEffect(() => {
    refreshUser()
    setIsLoading(false)
  }, [refreshUser])

  const setNeedsProfileSetup = useCallback((v: boolean) => {
    sessionStorage.setItem('needsProfileSetup', v ? 'true' : 'false')
    setNeedsProfileSetupState(v)
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await authApi.login(email, password)
      if (result.success && result.user) {
        setUser(result.user)
        setAuthToken(result.token || null)
        setNeedsProfileSetup(!!result.needs_profile_setup)
        return { success: true }
      }
      return { success: false, error: result.error || 'Login failed' }
    },
    [setNeedsProfileSetup]
  )

  const logout = useCallback(async () => {
    await authApi.logout()
    sessionStorage.setItem('needsProfileSetup', 'false')
    setUser(null)
    setAuthToken(null)
    setNeedsProfileSetupState(false)
  }, [])

  const value: AuthContextValue = {
    user,
    authToken,
    needsProfileSetup,
    isLoading,
    login,
    logout,
    setNeedsProfileSetup,
    refreshUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
