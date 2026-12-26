import { createContext, useContext, useEffect, useState } from 'react'
import { db, live } from './supabase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [state, set] = useState({ ready: !live, user: null, profile: null, recovery: false })
  const refresh = async (session, event) => {
    const user = session?.user ?? null
    const profile = user ? (await db.from('profiles').select('*').eq('id', user.id).maybeSingle()).data : null
    set((s) => ({ ready: true, user, profile, recovery: s.recovery || event === 'PASSWORD_RECOVERY' }))
  }
  useEffect(() => {
    if (!live) return
    // setTimeout: không gọi Supabase ngay trong callback auth (dễ bị khoá chéo)
    const { data } = db.auth.onAuthStateChange((event, session) => setTimeout(() => refresh(session, event), 0))
    return () => data.subscription.unsubscribe()
  }, [])
  const reload = async () => refresh((await db.auth.getSession()).data.session)
  return <Ctx.Provider value={{ ...state, isAdmin: state.profile?.role === 'admin', reload }}>{children}</Ctx.Provider>
}
