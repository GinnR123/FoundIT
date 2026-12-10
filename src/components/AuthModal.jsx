import { useEffect, useRef, useState } from 'react'
import Modal from './Modal'
import PoliciesModal from './PoliciesModal'
import { googleLogin, loginUser, registerUser } from '../services/api'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''

export default function AuthModal({ onClose, onAuthChange }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [accepted, setAccepted] = useState(false)
  const [showPolicies, setShowPolicies] = useState(false)
  const [googleToken, setGoogleToken] = useState(null)
  const [googleReady, setGoogleReady] = useState(false)
  const googleButtonRef = useRef(null)

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined
    let script = document.querySelector('script[data-google-identity]')
    const initialize = () => {
      if (!window.google?.accounts?.id) return
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          setGoogleToken(response.credential)
          setBusy(true)
          setError(null)
          try {
            const result = await googleLogin(response.credential)
            if (result?.requiresPolicyAcceptance) {
              setError('Please review and accept the Terms & Conditions and Privacy Policy to continue with Google.')
              return
            }
            onAuthChange(result)
          } catch (e) {
            if (e.data?.requiresPolicyAcceptance) {
              setError('Please review and accept the Terms & Conditions and Privacy Policy to continue with Google.')
            } else setError(e.message || 'Google sign-in failed. Try again.')
          } finally {
            setBusy(false)
          }
        },
      })
      if (googleButtonRef.current) {
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          locale: 'en',
          width: Math.min(400, googleButtonRef.current.clientWidth || 400),
        })
      }
      setGoogleReady(true)
    }
    if (window.google?.accounts?.id) initialize()
    else {
      if (!script) {
        script = document.createElement('script')
        script.src = 'https://accounts.google.com/gsi/client'
        script.async = true
        script.defer = true
        script.dataset.googleIdentity = 'true'
        document.head.appendChild(script)
      }
      script.addEventListener('load', initialize)
    }
    return () => script?.removeEventListener('load', initialize)
  }, [onAuthChange])

  async function run(fn) {
    if (busy) return
    setBusy(true)
    setError(null)
    try { onAuthChange(await fn()) }
    catch (e) { setError(e.message || 'Something went wrong. Try again.') }
    finally { setBusy(false) }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email.trim()) return setError('Email is required.')
    if (!password.trim()) return setError('Password is required.')
    if (mode === 'register' && !name.trim()) return setError('Display name is required.')
    if (mode === 'register' && !accepted) return setError('Accept the Terms & Conditions and Privacy Policy to create an account.')
    if (mode === 'register') return run(() => registerUser(name.trim(), email.trim(), password))
    return run(() => loginUser(email.trim(), password))
  }

  async function acceptGooglePolicy() {
    if (!accepted) return setError('Please accept the Terms & Conditions and Privacy Policy first.')
    if (!googleToken || busy) return
    setBusy(true)
    setError(null)
    try {
      const user = await googleLogin(googleToken, 'v1.0')
      onAuthChange(user)
    } catch (e) { setError(e.message || 'Google sign-in failed. Try again.') }
    finally { setBusy(false) }
  }

  const inputCls = 'h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent'
  const labelCls = 'block text-[12px] font-medium text-ink'
  const policyLinks = <button type="button" onClick={() => setShowPolicies(true)} className="min-h-9 text-ink underline underline-offset-2">Read Terms &amp; Privacy</button>

  return <>
    <Modal title={mode === 'login' ? 'Sign in' : 'Create account'} onClose={onClose}>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5 pt-2">
        <div className="flex gap-1 rounded-full bg-paper p-1" role="tablist" aria-label="Login or register">
          {['login', 'register'].map((tab) => <button key={tab} type="button" role="tab" aria-selected={mode === tab} onClick={() => { setMode(tab); setError(null) }} className={`min-h-10 flex-1 rounded-full text-sm font-medium transition-colors ${mode === tab ? 'bg-elevated text-ink shadow-sm' : 'text-ink-soft hover:text-ink'}`}>{tab === 'login' ? 'Login' : 'Register'}</button>)}
        </div>
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {mode === 'register' && <div><label htmlFor="a-name" className={labelCls}>Display name</label><input id="a-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Juan Dela Cruz" className={`mt-1 ${inputCls}`} /></div>}
          <div><label htmlFor="a-email" className={labelCls}>Email</label><input id="a-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={`mt-1 ${inputCls}`} /></div>
          <div><label htmlFor="a-password" className={labelCls}>Password</label><input id="a-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className={`mt-1 ${inputCls}`} /></div>
          {mode === 'register' && <div><label className="flex min-h-11 items-center gap-2 text-[12px] leading-relaxed text-ink-soft"><input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="h-4 w-4 accent-[#c9b99a]" /> <span>I accept the Terms &amp; Conditions and Privacy Policy.</span></label><div className="-mt-1 text-[11px] text-ink-soft">{policyLinks}</div></div>}
          {error && <p className="rounded-md border border-lost bg-lost-bg px-3 py-2 text-[12px] text-lost" role="alert">{error}</p>}
          <button type="submit" disabled={busy} className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-accent px-3 text-sm font-medium text-black hover:bg-[#d6c9b2] disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Working…' : mode === 'login' ? 'Log in' : 'Create account'}</button>
        </form>
        <div className="mt-5">
          <div className="relative mb-4 flex items-center" aria-hidden="true"><div className="h-px flex-1 bg-line" /><span className="px-3 text-[10px] uppercase tracking-wider text-ink-soft">or</span><div className="h-px flex-1 bg-line" /></div>
          {GOOGLE_CLIENT_ID && <div className="flex min-h-11 justify-center" aria-label="Continue with Google"><div ref={googleButtonRef} className={busy ? 'pointer-events-none opacity-60' : ''} /></div>}
          {!GOOGLE_CLIENT_ID && <p className="mt-2 text-[11px] text-ink-soft">Google sign-in is not configured. Set VITE_GOOGLE_CLIENT_ID to enable it.</p>}
          {GOOGLE_CLIENT_ID && !googleReady && <p className="mt-2 text-[11px] text-ink-soft">Loading Google sign-in…</p>}
          {googleToken && error?.includes('accept') && <div className="mt-4 space-y-2 rounded-xl bg-paper p-4"><label className="flex min-h-11 items-center gap-2 text-[12px] leading-relaxed text-ink-soft"><input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="h-4 w-4 accent-[#c9b99a]" /><span>I accept the Terms &amp; Conditions and Privacy Policy.</span></label><div className="text-[11px] text-ink-soft">{policyLinks}</div><button type="button" disabled={busy || !accepted} onClick={acceptGooglePolicy} className="min-h-11 w-full rounded-lg bg-accent px-3 text-sm font-medium text-black disabled:opacity-60">{busy ? 'Continuing…' : 'Accept and continue with Google'}</button></div>}
        </div>
        {mode === 'login' && <p className="mt-5 border-t border-line/70 pt-3 text-[11px] leading-relaxed text-ink-soft">Pilot notice: avoid sharing sensitive information.</p>}
      </div>
    </Modal>
    {showPolicies && <PoliciesModal onClose={() => setShowPolicies(false)} />}
  </>
}
