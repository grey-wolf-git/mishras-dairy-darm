import { createContext, useContext, useEffect, useState, useMemo } from 'react'
import { makeT } from '../i18n'

const AppContext = createContext(null)

const LANG_KEY = 'vdf:lang'

function readLang() {
  try {
    const v = localStorage.getItem(LANG_KEY)
    if (v === 'hi' || v === 'en') return v
  } catch {
    /* private mode - fall through to default */
  }
  return 'hi'
}

export function AppProvider({ children }) {
  const [lang, setLangState] = useState(readLang)

  const setLang = (next) => {
    setLangState(next)
    try {
      localStorage.setItem(LANG_KEY, next)
    } catch {
      /* non-fatal */
    }
  }

  // Keep the document language in sync so Devanagari line-breaking and
  // font fallback behave correctly.
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const value = useMemo(() => {
    const t = makeT(lang)
    return { lang, setLang, t }
  }, [lang])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}
