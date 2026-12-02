import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import s from './Inbox.module.css'

function formatDate(dateStr) {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' at ' +
    d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export default function Inbox() {
  const { token } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    loadData()

    // Real-time: auto-refresh when coordinator sends a new message
    const channel = supabase
      .channel(`inbox-${token}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => {
        loadData()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [token])

  useEffect(() => {
    if (data) {
      setTimeout(() => messagesEndRef.current?.scrollTo(0, messagesEndRef.current.scrollHeight), 100)
    }
  }, [data])

  async function loadData() {
    setLoading(true)
    const { data: result, error: err } = await supabase.rpc('get_inbox_by_token', { p_token: token })

    if (err || !result || !result.fname) {
      setError('This link is invalid or has expired.')
      setLoading(false)
      return
    }

    setData(result)
    setLoading(false)
  }

  async function sendReply() {
    if (!input.trim() || sending) return
    const msg = input.trim()
    setSending(true)
    await supabase.rpc('send_message_by_token', { p_token: token, p_message: msg })
    setInput('')
    await loadData()
    setSending(false)
    setTimeout(() => messagesEndRef.current?.scrollTo(0, messagesEndRef.current.scrollHeight), 100)

    // Notify coordinator via email (fire-and-forget)
    if (data) {
      fetch('/api/notify-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromName: `${data.fname} ${data.lname}`,
          region: data.region || '',
          message: msg,
          chatUrl: 'https://sidelineswap-hub.vercel.app/hub',
          direction: 'applicant_to_coordinator',
        }),
      }).catch(() => {})
    }
  }



  if (loading) {
    return (
      <div className={s.screen}>
        <div className={s.loadingCard}>
          <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
          <p>Loading your messages...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={s.screen}>
        <div className={s.errorCard}>
          <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
          <div className={s.errorIcon}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
          <h2>Link not valid</h2>
          <p>{error}</p>
        </div>
      </div>
    )
  }

  const messages = data.messages || []

  return (
    <>
      <div className={s.heroWrap}>
        <div className={s.heroInner}>
          <div className={s.top}>
            <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
            <span className={s.badge}>Inbox</span>
          </div>
          <div className={s.hero}>
            <h1>Hey {data.fname}, <span>your messages.</span></h1>
            <p>Messages from your SidelineSwap coordinator will appear here.</p>
          </div>
        </div>
      </div>

      <div className={s.statsBar}>
        <div className={s.statsInner}>
          <div className={s.stat}>
            <div className={s.statVal}>{messages.length}</div>
            <div className={s.statLabel}>{messages.length === 1 ? 'Message' : 'Messages'}</div>
          </div>
        </div>
      </div>

      <div className={s.page}>
        <div className={s.chatCard}>
          <div className={s.chatHeader}>
            <h3>Message &mdash; SidelineSwap Team</h3>
          </div>

          <div className={s.chatThread} ref={messagesEndRef}>
            {!messages.length && (
              <div className={s.empty}>No messages yet. Your coordinator will be in touch soon!</div>
            )}
            {messages.map(m => (
              <div key={m.id}>
                <div className={s.chatSender}>{m.from_coord ? 'SidelineSwap Team' : 'You'}</div>
                <div className={`${s.chatBubble} ${m.from_coord ? s.chatCoord : s.chatYou}`}>
                  {m.message}
                </div>
              </div>
            ))}
          </div>

          <div className={s.chatInputRow}>
            <input
              type="text"
              placeholder="Type a message..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendReply()}
            />
            <button className={s.replyBtn} onClick={sendReply} disabled={sending || !input.trim()}>
              {sending ? '...' : 'Send'}
            </button>
          </div>
        </div>

        <div className={s.footer}>
          For urgent questions, email <strong>events@sidelineswap.com</strong>
        </div>
      </div>
    </>
  )
}
