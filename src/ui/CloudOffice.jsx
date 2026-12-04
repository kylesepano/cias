import { useEffect, useRef, useState } from 'react'
import { LogOut } from 'lucide-react'
import App from '../App.jsx'
import { readBrowserOffice } from '../data/browserOffice.js'
import { restoreStaff } from '../data/roster.js'
import { cloudConfigured, readSharedOffice, supabase, writeSharedOffice } from '../data/sharedOffice.js'
import { prepareLayout } from '../sim/editorLayout.js'

function OfficeGate({ title, children }) {
  return <main className="cloud-gate scene-card">
    <h1>{title}</h1>
    {children}
  </main>
}

function SignIn() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const { error: failure } = await supabase.auth.signInWithPassword({
        email: form.get('email').trim(), password: form.get('password'),
      })
      if (failure) setError('Sign-in failed. Check your email and password.')
    } catch {
      setError('Could not connect to Supabase. Try again.')
    } finally { setBusy(false) }
  }
  return <OfficeGate title="City Internal Audit Services">
    <p>Sign in to open the shared office.</p>
    <form className="edit-form" onSubmit={submit}>
      <label>Work email<input required name="email" type="email" autoComplete="username" /></label>
      <label>Password<input required name="password" type="password" autoComplete="current-password" /></label>
      {error && <p className="form-note" role="alert">{error}</p>}
      <button className="solid-button" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  </OfficeGate>
}

function SharedWorkspace({ userId, signOut }) {
  const [workspace, setWorkspace] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const version = useRef(0)
  useEffect(() => {
    let active = true
    readSharedOffice(userId).then(({ canEdit, record }) => {
      if (!active) return
      const office = record && prepareLayout(record.data.design)
      const baseline = record && prepareLayout(record.data.defaultDesign)
      if (office?.error || baseline?.error) throw new Error('The saved office could not be opened.')
      version.current = record?.version ?? 0
      setWorkspace({ canEdit, initialOffice: record && { office, defaultDesign: baseline.design, staff: restoreStaff(record.data.staff) } })
    }).catch(failure => { if (active) setError(failure.message) })
    return () => { active = false }
  }, [userId, attempt])

  async function save(office) {
    if (pending.current) throw new Error('An office save is already in progress.')
    pending.current = true
    try { version.current = await writeSharedOffice(version.current, office) }
    finally { pending.current = false }
  }

  async function initialize() {
    setError('')
    setBusy(true)
    try {
      const imported = readBrowserOffice()
      await save({ design: imported.office.design, defaultDesign: imported.defaultDesign, staff: imported.staff })
      setWorkspace({ ...workspace, initialOffice: imported })
    } catch (failure) { setError(failure.message) }
    finally { setBusy(false) }
  }

  if (workspace?.initialOffice) {
    return <App initialOffice={workspace.initialOffice} canEdit={workspace.canEdit} saveShared={save} signOut={signOut} />
  }
  const initializeOffice = workspace?.canEdit && !workspace.initialOffice
  return <OfficeGate title={workspace ? 'Set up the shared office' : 'Shared office'}>
    <p>{initializeOffice ? 'Use the browser where you saved your latest edits. If this browser has no saved office, the shared office starts with the defaults.' :
      workspace ? 'An editor needs to initialize the office first.' : error ? '' : 'Loading the shared office…'}</p>
    {error && <p className="form-note" role="alert">{error}</p>}
    <div className="cloud-actions">
      {initializeOffice && <button className="solid-button" disabled={busy} onClick={initialize}>Use this browser’s office</button>}
      {error && <button className="secondary-button" onClick={() => { setError(''); setWorkspace(null); setAttempt(value => value + 1) }}>Reload shared office</button>}
      <button className="secondary-button" onClick={signOut}><LogOut size={16} /> Sign out</button>
    </div>
  </OfficeGate>
}

function SignedInOffice({ session }) {
  const [error, setError] = useState('')
  async function signOut() {
    try {
      const { error: failure } = await supabase.auth.signOut({ scope: 'local' })
      if (failure) setError('Could not sign out. Try again.')
    } catch { setError('Could not sign out. Try again.') }
  }
  return <>
    <SharedWorkspace userId={session.user.id} signOut={signOut} />
    {error && <p className="cloud-error form-note" role="alert">{error}</p>}
  </>
}

function ConnectedOffice() {
  const [session, setSession] = useState(undefined)
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <OfficeGate title="Shared office"><p>Checking your session…</p></OfficeGate>
  if (!session) return <SignIn />
  return <SignedInOffice key={session.user.id} session={session} />
}

export default function CloudOffice() {
  if (supabase) return <ConnectedOffice />
  if (cloudConfigured) return <OfficeGate title="Shared office"><p>Check the Supabase project URL and publishable key in the deployment settings.</p></OfficeGate>
  return <App />
}
