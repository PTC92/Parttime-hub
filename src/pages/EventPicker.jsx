import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { getParentRegion } from '../constants/regions'
import s from './EventPicker.module.css'

export default function EventPicker() {
  const { token } = useParams()
  const [person, setPerson] = useState(null)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null) // event id currently being toggled

  useEffect(() => {
    loadData()
  }, [token])

  async function loadData() {
    setLoading(true)
    setError(null)

    // Get registration by token
    const { data: reg, error: regErr } = await supabase.rpc('get_registration_by_token', { p_token: token })

    if (regErr || !reg) {
      setError('This link is invalid or has expired.')
      setLoading(false)
      return
    }

    setPerson(reg)

    // Get events in their parent region
    const parentRegion = getParentRegion(reg.region)
    const { data: evts, error: evtErr } = await supabase
      .from('events')
      .select('*')
      .eq('region', parentRegion)
      .order('date', { ascending: true })

    if (evtErr) {
      setError('Could not load events. Please try again.')
      setLoading(false)
      return
    }

    setEvents(evts || [])
    setLoading(false)
  }

  async function toggleEvent(eventId, isSignedUp) {
    setBusy(eventId)
    if (isSignedUp) {
      await supabase.rpc('picker_unassign', { p_token: token, p_event_id: eventId })
    } else {
      await supabase.rpc('picker_assign', { p_token: token, p_event_id: eventId })
    }
    // Refresh events
    const parentRegion = getParentRegion(person.region)
    const { data: evts } = await supabase
      .from('events')
      .select('*')
      .eq('region', parentRegion)
      .order('date', { ascending: true })
    setEvents(evts || [])
    setBusy(null)
  }

  const fullName = person ? `${person.fname} ${person.lname}` : ''
  const signedUpCount = events.filter(e => Array.isArray(e.assigned) && e.assigned.includes(fullName)).length

  if (loading) {
    return (
      <div className={s.screen}>
        <div className={s.loadingCard}>
          <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
          <p>Loading your events...</p>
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

  return (
    <>
      <div className={s.heroWrap}>
        <div className={s.heroInner}>
          <div className={s.top}>
            <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
            <span className={s.badge}>Event Picker</span>
          </div>
          <div className={s.hero}>
            <h1>Hey {person.fname}, <span>pick your events.</span></h1>
            <p>Select the events you'd like to work below. You can sign up for as many as you want &mdash; just tap to toggle.</p>
          </div>
        </div>
      </div>

      <div className={s.statsBar}>
        <div className={s.statsInner}>
          <div className={s.stat}>
            <div className={s.statVal}>{events.length}</div>
            <div className={s.statLabel}>Available</div>
          </div>
          <div className={s.stat}>
            <div className={s.statVal}>{signedUpCount}</div>
            <div className={s.statLabel}>Signed up</div>
          </div>
          <div className={s.stat}>
            <div className={s.statVal}>$15–$20/hr</div>
            <div className={s.statLabel}>Pay rate</div>
          </div>
        </div>
      </div>

      <div className={s.page}>
        {signedUpCount > 0 && (
          <div className={s.confirmBanner}>
            You're signed up for {signedUpCount} event{signedUpCount !== 1 ? 's' : ''}. We'll follow up with details before each one.
          </div>
        )}

        {!events.length && (
          <div className={s.empty}>
            No events in your region yet. Check back soon!
          </div>
        )}

        {events.map(ev => {
          const filled = Array.isArray(ev.assigned) ? ev.assigned.length : 0
          const isSignedUp = Array.isArray(ev.assigned) && ev.assigned.includes(fullName)
          const isFull = filled >= ev.spots && !isSignedUp
          const isToggling = busy === ev.id

          return (
            <div key={ev.id} className={`${s.eventCard} ${isSignedUp ? s.eventCardActive : ''}`}>
              <div className={s.eventTop}>
                <div>
                  <div className={s.eventName}>{ev.name}</div>
                  <div className={s.eventMeta}>
                    <span>{ev.date}</span>
                    <span>{ev.time}</span>
                    <span>{ev.location}</span>
                  </div>
                  <div className={s.eventTags}>
                    <span className={s.tag}>{ev.sport}</span>
                    <span className={s.tag}>${ev.pay}/hr</span>
                    <span className={`${s.tag} ${isFull && !isSignedUp ? s.tagFull : ''}`}>
                      {filled}/{ev.spots} spots filled
                    </span>
                  </div>
                </div>
                <button
                  className={`${s.pickBtn} ${isSignedUp ? s.pickBtnActive : ''} ${isFull ? s.pickBtnDisabled : ''}`}
                  onClick={() => !isFull && toggleEvent(ev.id, isSignedUp)}
                  disabled={isToggling || (isFull && !isSignedUp)}
                >
                  {isToggling
                    ? '...'
                    : isSignedUp
                      ? '\u2713 Signed up'
                      : isFull
                        ? 'Full'
                        : 'Sign up'
                  }
                </button>
              </div>
            </div>
          )
        })}

        <div className={s.footer}>
          Questions? Reach out to your coordinator or email us at <strong>events@sidelineswap.com</strong>
        </div>
      </div>
    </>
  )
}
