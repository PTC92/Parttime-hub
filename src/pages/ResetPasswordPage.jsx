import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import s from './LoginPage.module.css'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    // Supabase fires PASSWORD_RECOVERY when the reset link is opened
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setReady(true)
    })
    // Also handle if the session is already established from the hash
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setReady(true)
    })
    return () => subscription.unsubscribe()
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    if (password !== confirm) { setError('Passwords do not match.'); return }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return }
    setError('')
    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      navigate('/hub/login')
    }
  }

  if (!ready) {
    return (
      <div className={s.screen}>
        <div className={s.card}>
          <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
          <span className={s.hubBadge}>Coordinator Hub</span>
          <p style={{ fontSize: 14, color: 'var(--gray-text)', marginTop: 8 }}>
            Loading reset link… If this takes too long, request a new password reset email.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={s.screen}>
      <form className={s.card} onSubmit={handleSubmit}>
        <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
        <span className={s.hubBadge}>Set New Password</span>
        <div className={s.field}>
          <label>New password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="New password"
            autoFocus
          />
        </div>
        <div className={s.field}>
          <label>Confirm password</label>
          <input
            type="password"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            placeholder="Confirm password"
          />
        </div>
        <button className={s.btn} type="submit" disabled={loading}>
          {loading ? 'Saving…' : 'Set password'}
        </button>
        {error && <div className={s.err}>{error}</div>}
      </form>
    </div>
  )
}
