import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import s from './LoginPage.module.css'

export default function LoginPage() {
  const { signIn, session } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (session) {
    navigate('/hub', { replace: true })
    return null
  }

  async function handleLogin(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = await signIn(email, password)
    if (error) {
      setError('Invalid email or password.')
      setLoading(false)
    } else {
      navigate('/hub', { replace: true })
    }
  }

  return (
    <div className={s.screen}>
      <form className={s.card} onSubmit={handleLogin}>
        <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
        <span className={s.hubBadge}>Coordinator Hub</span>
        <div className={s.field}>
          <label>Email</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@sidelineswap.com" />
        </div>
        <div className={s.field}>
          <label>Password</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" />
        </div>
        <button className={s.btn} type="submit" disabled={loading}>
          {loading ? 'Logging in\u2026' : 'Log in'}
        </button>
        {error && <div className={s.err}>{error}</div>}
      </form>
    </div>
  )
}
