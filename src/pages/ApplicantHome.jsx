import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { getParentRegion } from '../constants/regions'
import s from './EventPicker.module.css'
import hs from './ApplicantHome.module.css'

function regionLabel(region) {
  if (!region) return 'SidelineSwap Coordinator'
  const parent = getParentRegion(region)
  const short = parent.replace(/\s*\(.*?\)/, '').trim()
  return `${short} Coordinator`
}

export default function ApplicantHome() {
  const { token } = useParams()
  const [person, setPerson] = useState(null)
  const [events, setEvents] = useState([])
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reply, setReply] = useState('')
  const [sending, setSending] = useState(false)
  const threadRef = useRef(null)

  useEffect(() => { loadData() }, [token])

  useEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight
  }, [messages])

  // Real-time messages
  useEffect(() => {
    if (!person) return
    const fullName = `${person.fname} ${person.lname}`
    const sub = supabase
      .channel('applicant-home-messages')
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages',
        filter: `recipient=eq.${fullName}`,
      }, payload => setMessages(prev => [...prev, payload.new]))
      .subscribe()
    return () => supabase.removeChannel(sub)
  }, [person])

  async function loadData() {
    setLoading(true)
    setError(null)

    const { data, error: err } = await supabase.rpc('get_applicant_home', { p_token: token })
    if (err || !data) {
      setError('This link is invalid or has expired.')
      setLoading(false)
      return
    }

    setPerson(data)
    setEvents(Array.isArray(data.events) ? data.events : [])
    setMessages(Array.isArray(data.messages) ? data.messages : [])
    setLoading(false)
  }

  async function handleConfirm(eventId, eventName, status) {
    const fullName = `${person.fname} ${person.lname}`
    await supabase.rpc('set_confirmation_status', { p_token: token, p_event_id: eventId, p_status: status })
    const msg = status === 'confirmed'
      ? `✓ Confirmed! I'll be at ${eventName}.`
      : `✗ I won't be able to make it to ${eventName}. Sorry for the inconvenience.`
    await supabase.from('messages').insert({ recipient: fullName, from_coord: false, message: msg })
    fetch('/api/notify-reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromName: fullName, message: msg, direction: 'applicant_to_coordinator', region: person.region, chatUrl: `${window.location.origin}/home/${token}` }),
    }).catch(() => {})
    await loadData()
  }

  async function handleWithdraw(eventId, eventName, eventDate, eventRegion) {
    if (!window.confirm(`Withdraw from ${eventName}? This will notify your coordinator.`)) return
    const fullName = `${person.fname} ${person.lname}`
    await supabase.rpc('picker_unassign', { p_token: token, p_event_id: eventId })
    const msg = `❌ I need to withdraw from ${eventName} (${eventDate}). I'm sorry I can't make it.`
    await supabase.from('messages').insert({ recipient: fullName, from_coord: false, message: msg })
    fetch('/api/notify-cancellation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ personName: fullName, personEmail: person.email, eventName, eventDate, eventRegion: eventRegion || person.region, hubUrl: `${window.location.origin}/hub?tab=bench` }),
    }).catch(() => {})
    await loadData()
  }

  async function sendReply() {
    if (!reply.trim() || sending || !person) return
    const msg = reply.trim()
    const fullName = `${person.fname} ${person.lname}`
    setSending(true)
    setReply('')
    await supabase.from('messages').insert({ recipient: fullName, from_coord: false, message: msg })
    fetch('/api/notify-reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fromName: fullName,
        message: msg,
        direction: 'applicant_to_coordinator',
        region: person.region,
        chatUrl: `${window.location.origin}/home/${token}`,
      }),
    }).catch(() => {})
    setSending(false)
  }

  if (loading) {
    return (
      <div className={s.screen}>
        <div className={s.loadingCard}>
          <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
          <p>Loading your hub...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={s.screen}>
        <div className={s.errorCard}>
          <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
          <h2>Link not valid</h2>
          <p>{error}</p>
        </div>
      </div>
    )
  }

  const fullName = `${person.fname} ${person.lname}`

  return (
    <>
      {/* Hero */}
      <div className={s.heroWrap}>
        <div className={s.heroInner}>
          <div className={s.top}>
            <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
            <span className={s.badge}>My Hub</span>
          </div>
          <div className={s.hero}>
            <h1>Hey {person.fname}, <span>welcome back.</span></h1>
            <p>Here's everything in one place — your upcoming events, shift schedule, and messages from your coordinator.</p>
          </div>
        </div>
      </div>

      {/* Stats bar */}
      <div className={s.statsBar}>
        <div className={s.statsInner}>
          <div className={s.stat}>
            <div className={s.statVal}>{events.length}</div>
            <div className={s.statLabel}>Events signed up</div>
          </div>
          <div className={s.stat}>
            <div className={s.statVal}>{messages.length}</div>
            <div className={s.statLabel}>Messages</div>
          </div>
          <div className={s.stat}>
            <div className={s.statVal}>{person.region || '—'}</div>
            <div className={s.statLabel}>Your region</div>
          </div>
        </div>
      </div>

      <div className={s.page}>

        {/* Events section */}
        <div className={hs.sectionLabel}>Your Events</div>

        {!events.length && (
          <div className={hs.emptySection}>
            No events yet. Your coordinator will send you a list of upcoming events to sign up for.
          </div>
        )}

        {events.map(ev => (
          <div key={ev.id} className={`${s.eventCard} ${s.eventCardActive}`}>
            <div className={s.eventTop}>
              <div style={{ flex: 1 }}>
                <div className={s.eventName}>{ev.name}</div>
                <div className={s.eventMeta}>
                  <span>{ev.date}</span>
                  <span>{ev.time}</span>
                  <span>{ev.location}</span>
                </div>
                <div className={s.eventTags}>
                  <span className={s.tag}>{ev.sport}</span>
                  <span className={s.tag}>${ev.pay}/hr</span>
                </div>
                {/* Shift schedule */}
                {Array.isArray(ev.schedule) && ev.schedule.length > 0 && (
                  <div className={hs.shiftList}>
                    {ev.schedule.map((sh, i) => (
                      <div key={i} className={hs.shiftRow}>
                        <span className={hs.shiftDay}>{sh.day}</span>
                        <span className={hs.shiftHours}>{sh.start} – {sh.end}</span>
                      </div>
                    ))}
                  </div>
                )}
                {/* Confirmation request */}
                {ev.confirmation_status === 'requested' && (
                  <div className={hs.confirmBanner}>
                    <div className={hs.confirmQuestion}>📋 Can you confirm you're still coming?</div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <button className={hs.confirmBtn} onClick={() => handleConfirm(ev.id, ev.name, 'confirmed')}>✓ I'll be there</button>
                      <button className={hs.declineBtn} onClick={() => handleConfirm(ev.id, ev.name, 'declined')}>✗ Can't make it</button>
                    </div>
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                {ev.confirmation_status === 'confirmed'
                  ? <div className={hs.signedUpBadge} style={{ background: '#e6f9f0', color: '#02c874', borderColor: 'rgba(2,200,116,0.3)' }}>✓ Confirmed</div>
                  : ev.confirmation_status === 'declined'
                  ? <div className={hs.signedUpBadge} style={{ background: '#fff5f5', color: '#e74c3c', borderColor: '#fca5a5' }}>✗ Declined</div>
                  : <div className={hs.signedUpBadge}>✓ Signed up</div>
                }
                <button onClick={() => handleWithdraw(ev.id, ev.name, ev.date, ev.region)} className={hs.withdrawBtn}>
                  Withdraw
                </button>
              </div>
            </div>
          </div>
        ))}

        {person.picker_token && (
          <a href={`/pick-events/${person.picker_token}`} className={hs.moreEventsLink}>
            View &amp; sign up for more events →
          </a>
        )}

        {/* Messages section */}
        <div className={hs.sectionLabel} style={{ marginTop: '2rem' }}>Messages</div>

        <div className={hs.messageCard}>
          <div className={hs.thread} ref={threadRef}>
            {!messages.length && (
              <div className={hs.noMessages}>No messages yet. Your coordinator will reach out here.</div>
            )}
            {messages.map(m => (
              <div key={m.id} className={m.from_coord ? hs.msgCoordWrap : hs.msgApplicantWrap}>
                <div className={hs.msgSender}>{m.from_coord ? regionLabel(person.region) : 'You'}</div>
                <div className={m.from_coord ? hs.msgCoord : hs.msgApplicant}>{m.message}</div>
              </div>
            ))}
          </div>
          <div className={hs.replyRow}>
            <input
              className={hs.replyInput}
              value={reply}
              onChange={e => setReply(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendReply()}
              placeholder="Reply to your coordinator..."
              disabled={sending}
            />
            <button className={hs.replyBtn} onClick={sendReply} disabled={!reply.trim() || sending}>
              Send
            </button>
          </div>
        </div>

        <div className={s.footer}>
          Questions? Email us at <strong>events@sidelineswap.com</strong>
        </div>
      </div>
    </>
  )
}
