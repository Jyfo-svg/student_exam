import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      username: '',
      displayName: '',
      role: null,
      setSession: (session) =>
        set({
          token: session.token,
          username: session.username,
          displayName: session.displayName,
          role: session.role,
        }),
      clearSession: () =>
        set({ token: null, username: '', displayName: '', role: null }),
    }),
    { name: 'exam-system-session' },
  ),
)
