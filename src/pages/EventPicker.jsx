import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { getParentRegion } from '../constants/regions'
import s from './EventPicker.module.css'
import { dateFor, yearFor } from '../lib/eventDates'

const MONTHS = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 }
function parseEventStartDate(dateStr) {
  if (!dateStr) return new Date(9999, 0)
  const match = dateStr.match(/([A-Z][a-z]+)\s+(\d+)/)
  if (!match) return new Date(9999, 0)
  const [, month, day] = match
  const monthIdx = MONTHS[month]
  if (monthIdx === undefined) return new Date(9999, 0)
  return dateFor(monthIdx, parseInt(day))
}
function parseEventEndDate(dateStr) {
  if (!dateStr) return new Date(0)
  // Multi-day event: "Fri-Sun, Apr 10-12" → end date is Apr 12
  const multi = dateStr.match(/([A-Z][a-z]+)\s+\d+[-–](\d+)/)
  if (multi) {
    const [, month, endDay] = multi
    const monthIdx = MONTHS[month]
    if (monthIdx !== undefined) return dateFor(monthIdx, parseInt(endDay))
  }
  return parseEventStartDate(dateStr)
}

const HOURS = [
  '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM',
  '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM',
]

function parseEventDays(dateStr) {
  // e.g. "Fri-Sun, Apr 10-12" or "Fri–Sun, Apr 17–19" (hyphen or en-dash)
  const match = dateStr.match(/\w+[-–]\w+,\s+(\w+)\s+(\d+)[-–](\d+)/)
  if (!match) return []
  const [, month, startDate, endDate] = match
  const months = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 }
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const year = yearFor(months[month], parseInt(startDate))
  const monthIdx = months[month]
  if (monthIdx === undefined) return []
  const result = []
  for (let d = parseInt(startDate); d <= parseInt(endDate); d++) {
    const date = new Date(year, monthIdx, d)
    const dow = date.getDay()
    if (dow !== 5) { // skip Friday
      result.push({ label: `${dayNames[dow]}, ${month} ${d}`, key: `${month}-${d}` })
    }
  }
  return result
}

export default function EventPicker() {
  const { token } = useParams()
  const [person, setPerson] = useState(null)
  const [events, setEvents] = useState([])
  const [dbPending, setDbPending] = useState(new Set())   // from DB on load
  const [localPending, setLocalPending] = useState(new Set()) // optimistic this session
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(null)
  const [signupModal, setSignupModal] = useState(null) // { ev, days, daySchedule, submitting }

  useEffect(() => {
    loadData()
  }, [token])

  async function loadData() {
    setLoading(true)
    setError(null)
    const { data: reg, error: regErr } = await supabase.rpc('get_registration_by_token', { p_token: token })
    if (regErr || !reg) {
      setError('This link is invalid or has expired.')
      setLoading(false)
      return
    }
    setPerson(reg)
    await Promise.all([fetchEvents(reg), fetchPending()])
    setLoading(false)
  }

  async function fetchPending() {
    const { data } = await supabase
      .from('event_signups')
      .select('event_id, status')
      .eq('picker_token', token)
      .eq('status', 'pending')
    if (data) setDbPending(new Set(data.map(r => r.event_id)))
  }

  async function fetchEvents(reg) {
    const personParentRegion = getParentRegion(reg.region)
    const offeredIds = Array.isArray(reg.offered_event_ids) ? reg.offered_event_ids : []
    const { data: allEvts } = await supabase
      .from('events').select('*').eq('needs_staff', true).order('date', { ascending: true })
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    let filtered = (allEvts || []).filter(e => parseEventEndDate(e.date) >= today)
    if (offeredIds.length > 0) {
      filtered = filtered.filter(e => offeredIds.includes(e.id) && getParentRegion(e.region) === personParentRegion)
    } else {
      filtered = filtered.filter(e => getParentRegion(e.region) === personParentRegion)
    }
    setEvents(filtered.sort((a, b) => parseEventStartDate(a.date) - parseEventStartDate(b.date)))
  }

  async function refreshEvents() {
    if (person) await Promise.all([fetchEvents(person), fetchPending()])
  }

  function openSignupModal(ev) {
    const days = parseEventDays(ev.date)
    setSignupModal({ ev, days, daySchedule: {}, submitting: false })
  }

  function toggleDay(key, label) {
    setSignupModal(prev => {
      const sched = { ...prev.daySchedule }
      if (sched[key]) {
        delete sched[key]
      } else {
        sched[key] = { label, start: '10:00 AM', end: '6:00 PM' }
      }
      return { ...prev, daySchedule: sched }
    })
  }

  function updateTime(key, field, value) {
    setSignupModal(prev => ({
      ...prev,
      daySchedule: { ...prev.daySchedule, [key]: { ...prev.daySchedule[key], [field]: value } }
    }))
  }

  async function submitRequest() {
    if (!signupModal || signupModal.submitting) return
    const { ev, daySchedule } = signupModal
    const schedule = Object.values(daySchedule).map(d => ({ day: d.label, start: d.start, end: d.end }))
    if (!schedule.length) return

    setSignupModal(prev => ({ ...prev, submitting: true }))
    setBusy(ev.id)

    // Insert as pending request (no picker_assign yet)
    const { error: insertErr } = await supabase.from('event_signups').insert({
      event_id: ev.id,
      person_name: fullName,
      picker_token: token,
      schedule,
      status: 'pending',
    })
    if (insertErr) {
      // Fallback: try without status column in case it doesn't exist yet
      await supabase.from('event_signups').insert({
        event_id: ev.id,
        person_name: fullName,
        picker_token: token,
        schedule,
      })
    }

    // Immediately flip the button — stored in localPending so DB refetch can't wipe it
    setLocalPending(prev => new Set([...prev, ev.id]))

    // Log request to message thread
    const scheduleLines = schedule.map(s => `• ${s.day}: ${s.start} – ${s.end}`).join('\n')
    await supabase.from('messages').insert({
      recipient: fullName,
      from_coord: false,
      message: `⏳ I requested to work ${ev.name} (${ev.date}).\n\nMy availability:\n${scheduleLines}`,
    })

    // Notify coordinator + send confirmation to applicant
    fetch('/api/notify-signup-request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personName: fullName,
        personEmail: person.email,
        eventName: ev.name,
        eventDate: ev.date,
        eventLocation: ev.location,
        schedule,
        eventRegion: ev.region,
        pickerToken: token,
      }),
    }).catch(() => {})

    setSignupModal(null)
    await refreshEvents()
    setBusy(null)
  }

  const fullName = person ? `${person.fname} ${person.lname}` : ''
  const pendingEventIds = new Set([...dbPending, ...localPending])
  const signedUpCount = events.filter(e => Array.isArray(e.assigned) && e.assigned.includes(fullName)).length
  const pendingCount = pendingEventIds.size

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
              <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
          <h2>Link not valid</h2>
          <p>{error}</p>
        </div>
      </div>
    )
  }

  const selectedDayCount = signupModal ? Object.keys(signupModal.daySchedule).length : 0

  return (
    <>
      {/* Shift selection modal */}
      {signupModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
          onClick={() => !signupModal.submitting && setSignupModal(null)}>
          <div style={{ background: '#fff', borderRadius: '16px', width: '100%', maxWidth: 520, padding: '28px 24px 36px', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#f59e0b', marginBottom: 4 }}>Request to Work This Event</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#253C32' }}>{signupModal.ev.name}</div>
                <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>{signupModal.ev.date} &middot; {signupModal.ev.location}</div>
              </div>
              <button onClick={() => setSignupModal(null)}
                style={{ background: 'none', border: 'none', fontSize: 22, color: '#aaa', cursor: 'pointer', lineHeight: 1, padding: '0 0 0 12px' }}>&#x2715;</button>
            </div>

            <div style={{ height: 1, background: '#f0f0ec', margin: '16px 0' }} />

            <p style={{ fontSize: 14, color: '#555', margin: '0 0 16px', lineHeight: 1.6 }}>
              Select the days you're available and enter your hours. Your coordinator will review your request and get back to you shortly.
            </p>

            {signupModal.days.length === 0 && (
              <p style={{ fontSize: 13, color: '#888' }}>Could not parse event days. Please reply to your coordinator directly.</p>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
              {signupModal.days.map(({ key, label }) => {
                const checked = !!signupModal.daySchedule[key]
                const sched = signupModal.daySchedule[key]
                return (
                  <div key={key} style={{ border: `2px solid ${checked ? '#02c874' : '#e8e8e4'}`, borderRadius: 12, padding: '14px 16px', background: checked ? '#f0fdf7' : '#fafaf8', transition: 'all 0.15s' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontWeight: 600, color: '#253C32', fontSize: 15 }}>
                      <input type="checkbox" checked={checked} onChange={() => toggleDay(key, label)}
                        style={{ width: 18, height: 18, accentColor: '#02c874', flexShrink: 0 }} />
                      {label}
                    </label>
                    {checked && (
                      <div style={{ display: 'flex', gap: 12, marginTop: 12, alignItems: 'center' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 11, fontWeight: 600, color: '#999', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Start</div>
                          <select value={sched.start} onChange={e => updateTime(key, 'start', e.target.value)}
                            style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #e8e8e4', fontSize: 14, color: '#253C32', background: '#fff' }}>
                            {HOURS.slice(0, -1).map(h => <option key={h} value={h}>{h}</option>)}
                          </select>
                        </div>
                        <div style={{ fontSize: 13, color: '#aaa', paddingTop: 18 }}>to</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 11, fontWeight: 600, color: '#999', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>End</div>
                          <select value={sched.end} onChange={e => updateTime(key, 'end', e.target.value)}
                            style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #e8e8e4', fontSize: 14, color: '#253C32', background: '#fff' }}>
                            {HOURS.slice(1).map(h => <option key={h} value={h}>{h}</option>)}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <button
              onClick={submitRequest}
              disabled={selectedDayCount === 0 || signupModal.submitting}
              style={{ width: '100%', padding: '15px', background: selectedDayCount > 0 ? '#02c874' : '#e8e8e4', color: selectedDayCount > 0 ? '#fff' : '#aaa', border: 'none', borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: selectedDayCount > 0 ? 'pointer' : 'default', transition: 'all 0.15s' }}
            >
              {signupModal.submitting ? 'Sending request...' : selectedDayCount > 0 ? `Submit Request — ${selectedDayCount} day${selectedDayCount !== 1 ? 's' : ''}` : 'Select at least one day'}
            </button>
          </div>
        </div>
      )}

      <div className={s.heroWrap}>
        <div className={s.heroInner}>
          <div className={s.top}>
            <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
            <a href={`/home/${token}`} className={s.badge} style={{ textDecoration: 'none', cursor: 'pointer' }}>My Hub →</a>
          </div>
          <div className={s.hero}>
            <h1>Hey {person.fname}, <span>pick your events.</span></h1>
            <p>Browse upcoming events and submit a request to work. Your coordinator will review and confirm your spot.</p>
          </div>
        </div>
      </div>

      <div className={s.statsBar}>
        <div className={s.statsInner}>
          <div className={s.stat}><div className={s.statVal}>{events.length}</div><div className={s.statLabel}>Available</div></div>
          <div className={s.stat}><div className={s.statVal}>{signedUpCount + pendingCount}</div><div className={s.statLabel}>Requested / signed up</div></div>
          <div className={s.stat}><div className={s.statVal}>$15–$20/hr</div><div className={s.statLabel}>Pay rate</div></div>
        </div>
      </div>

      <div className={s.page}>
        {(signedUpCount + pendingCount) > 0 && (
          <div className={s.confirmBanner}>
            {signedUpCount > 0 && <>You're confirmed for {signedUpCount} event{signedUpCount !== 1 ? 's' : ''}. </>}
            {pendingCount > 0 && <>{pendingCount} request{pendingCount !== 1 ? 's' : ''} pending coordinator approval.</>}
          </div>
        )}
        {!events.length && <div className={s.empty}>No events in your region yet. Check back soon!</div>}

        {events.map(ev => {
          const filled = Array.isArray(ev.assigned) ? ev.assigned.length : 0
          const isSignedUp = Array.isArray(ev.assigned) && ev.assigned.includes(fullName)
          const isPending = pendingEventIds.has(ev.id)
          const isFull = filled >= ev.spots && !isSignedUp && !isPending
          const isToggling = busy === ev.id
          const isActive = isSignedUp || isPending

          return (
            <div key={ev.id} className={`${s.eventCard} ${isActive ? s.eventCardActive : ''}`}>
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
                    <span className={s.tag}>$15/hr</span>
                    <span className={`${s.tag} ${isFull ? s.tagFull : ''}`}>{filled}/{ev.spots} spots filled</span>
                  </div>
                </div>
                <button
                  className={`${s.pickBtn} ${isSignedUp ? s.pickBtnActive : ''} ${isPending ? s.pickBtnPending : ''} ${isFull ? s.pickBtnDisabled : ''}`}
                  onClick={() => {
                    if (isToggling || isFull || isPending || isSignedUp) return
                    openSignupModal(ev)
                  }}
                  disabled={isToggling || isFull || isPending || isSignedUp}
                  style={isPending ? { background: '#fef3c7', color: '#92400e', borderColor: '#fcd34d', cursor: 'default' } : {}}
                >
                  {isToggling ? '...' : isSignedUp ? '✓ Signed up' : isPending ? '⏳ Requested' : isFull ? 'Full' : 'Request to work'}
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
