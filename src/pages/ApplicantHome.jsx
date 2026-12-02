import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { getParentRegion } from '../constants/regions'
import s from './EventPicker.module.css'
import hs from './ApplicantHome.module.css'
import { dateFor, yearFor } from '../lib/eventDates'

/* ── date helpers ── */
const MONTHS = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 }
function parseEventStartDate(dateStr) {
  if (!dateStr) return new Date(9999, 0)
  const m = dateStr.match(/([A-Z][a-z]+)\s+(\d+)/)
  if (!m) return new Date(9999, 0)
  const idx = MONTHS[m[1]]
  return idx !== undefined ? dateFor(idx, parseInt(m[2])) : new Date(9999, 0)
}
function parseEventEndDate(dateStr) {
  if (!dateStr) return new Date(0)
  const multi = dateStr.match(/([A-Z][a-z]+)\s+\d+[-–](\d+)/)
  if (multi) {
    const idx = MONTHS[multi[1]]
    if (idx !== undefined) return dateFor(idx, parseInt(multi[2]))
  }
  return parseEventStartDate(dateStr)
}
function parseEventDays(dateStr) {
  const match = dateStr.match(/\w+[-–]\w+,\s+(\w+)\s+(\d+)[-–](\d+)/)
  if (!match) return []
  const [, month, startDate, endDate] = match
  const dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
  const year = yearFor(MONTHS[month], parseInt(startDate))
  const monthIdx = MONTHS[month]
  if (monthIdx === undefined) return []
  const result = []
  for (let d = parseInt(startDate); d <= parseInt(endDate); d++) {
    const date = new Date(year, monthIdx, d)
    if (date.getDay() !== 5) result.push({ label: `${dayNames[date.getDay()]}, ${month} ${d}`, key: `${month}-${d}` })
  }
  return result
}
const HOURS = ['10:00 AM','11:00 AM','12:00 PM','1:00 PM','2:00 PM','3:00 PM','4:00 PM','5:00 PM','6:00 PM']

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
  const openEventsRef = useRef(null)

  // Available events panel
  const [availableEvents, setAvailableEvents] = useState([])
  const [avDbPending, setAvDbPending] = useState(new Set())
  const [avLocalPending, setAvLocalPending] = useState(new Set())
  const [signupModal, setSignupModal] = useState(null) // { ev, days, daySchedule, submitting }
  const [notifyRequested, setNotifyRequested] = useState(false)
  const [notifyBusy, setNotifyBusy] = useState(false)
  const [highlightSidebar, setHighlightSidebar] = useState(false)

  const avPending = new Set([...avDbPending, ...avLocalPending])

  useEffect(() => { loadData() }, [token])
  useEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight
  }, [messages])

  useEffect(() => {
    if (!person) return
    const fullName = `${person.fname} ${person.lname}`
    const sub = supabase
      .channel('applicant-home-messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient=eq.${fullName}` },
        payload => setMessages(prev => [...prev, payload.new]))
      .subscribe()
    return () => supabase.removeChannel(sub)
  }, [person])

  async function loadData() {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase.rpc('get_applicant_home', { p_token: token })
    if (err || !data) { setError('This link is invalid or has expired.'); setLoading(false); return }
    setPerson(data)
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const upcomingEvents = (Array.isArray(data.events) ? data.events : [])
      .filter(e => parseEventEndDate(e.date) >= today)
    setEvents(upcomingEvents)
    setMessages(Array.isArray(data.messages) ? data.messages : [])
    setLoading(false)
    await fetchAvailableEvents(data)
    await fetchAvPending()
  }

  async function fetchAvailableEvents(reg) {
    const personParentRegion = getParentRegion(reg.region)
    const offeredIds = Array.isArray(reg.offered_event_ids) ? reg.offered_event_ids : []
    const { data: allEvts } = await supabase.from('events').select('*').eq('needs_staff', true).order('date', { ascending: true })
    const today = new Date(); today.setHours(0,0,0,0)
    let filtered = (allEvts || []).filter(e => parseEventEndDate(e.date) >= today)
    if (offeredIds.length > 0) {
      filtered = filtered.filter(e => offeredIds.includes(e.id) && getParentRegion(e.region) === personParentRegion)
    } else {
      filtered = filtered.filter(e => getParentRegion(e.region) === personParentRegion)
    }
    setAvailableEvents(filtered.sort((a, b) => parseEventStartDate(a.date) - parseEventStartDate(b.date)))
  }

  async function fetchAvPending() {
    const { data } = await supabase.from('event_signups').select('event_id, status').eq('picker_token', token).eq('status', 'pending')
    if (data) setAvDbPending(new Set(data.map(r => r.event_id)))
  }

  function openSignupModal(ev) {
    const days = parseEventDays(ev.date)
    setSignupModal({ ev, days, daySchedule: {}, submitting: false })
  }

  function toggleDay(key, label) {
    setSignupModal(prev => {
      const sched = { ...prev.daySchedule }
      if (sched[key]) { delete sched[key] } else { sched[key] = { label, start: '10:00 AM', end: '6:00 PM' } }
      return { ...prev, daySchedule: sched }
    })
  }

  function updateTime(key, field, value) {
    setSignupModal(prev => ({ ...prev, daySchedule: { ...prev.daySchedule, [key]: { ...prev.daySchedule[key], [field]: value } } }))
  }

  async function submitRequest() {
    if (!signupModal || signupModal.submitting || !person) return
    const { ev, daySchedule } = signupModal
    const schedule = Object.values(daySchedule).map(d => ({ day: d.label, start: d.start, end: d.end }))
    if (!schedule.length) return
    setSignupModal(prev => ({ ...prev, submitting: true }))
    const fullName = `${person.fname} ${person.lname}`

    const { error: insertErr } = await supabase.from('event_signups').insert({
      event_id: ev.id, person_name: fullName, picker_token: token, schedule, status: 'pending',
    })
    if (insertErr) {
      await supabase.from('event_signups').insert({ event_id: ev.id, person_name: fullName, picker_token: token, schedule })
    }

    setAvLocalPending(prev => new Set([...prev, ev.id]))

    const scheduleLines = schedule.map(s => `• ${s.day}: ${s.start} – ${s.end}`).join('\n')
    await supabase.from('messages').insert({
      recipient: fullName, from_coord: false,
      message: `⏳ I requested to work ${ev.name} (${ev.date}).\n\nMy availability:\n${scheduleLines}`,
    })

    fetch('/api/notify-signup-request', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ personName: fullName, personEmail: person.email, eventName: ev.name, eventDate: ev.date, eventLocation: ev.location, schedule, eventRegion: ev.region, pickerToken: token }),
    }).catch(() => {})

    setSignupModal(null)
  }

  async function requestNotification() {
    if (notifyBusy || notifyRequested || !person) return
    setNotifyBusy(true)
    const fullName = `${person.fname} ${person.lname}`
    await supabase.from('messages').insert({
      recipient: fullName, from_coord: false,
      message: `👋 I'd like to be notified when new events become available in my region. Please keep me in mind!`,
    })
    fetch('/api/notify-reply', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromName: fullName, message: `${fullName} wants to be notified when new events become available in their region.`, direction: 'applicant_to_coordinator', region: person.region, chatUrl: `${window.location.origin}/home/${token}` }),
    }).catch(() => {})
    setNotifyBusy(false)
    setNotifyRequested(true)
  }

  async function handleConfirm(eventId, eventName, status) {
    const fullName = `${person.fname} ${person.lname}`
    await supabase.rpc('set_confirmation_status', { p_token: token, p_event_id: eventId, p_status: status })
    const msg = status === 'confirmed' ? `✓ Confirmed! I'll be at ${eventName}.` : `✗ I won't be able to make it to ${eventName}. Sorry for the inconvenience.`
    await supabase.from('messages').insert({ recipient: fullName, from_coord: false, message: msg })
    fetch('/api/notify-reply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fromName: fullName, message: msg, direction: 'applicant_to_coordinator', region: person.region, chatUrl: `${window.location.origin}/home/${token}` }) }).catch(() => {})
    await loadData()
  }

  async function handleWithdraw(eventId, eventName, eventDate, eventRegion) {
    if (!window.confirm(`Withdraw from ${eventName}? This will notify your coordinator.`)) return
    const fullName = `${person.fname} ${person.lname}`
    await supabase.rpc('picker_unassign', { p_token: token, p_event_id: eventId })
    const msg = `❌ I need to withdraw from ${eventName} (${eventDate}). I'm sorry I can't make it.`
    await supabase.from('messages').insert({ recipient: fullName, from_coord: false, message: msg })
    fetch('/api/notify-cancellation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ personName: fullName, personEmail: person.email, eventName, eventDate, eventRegion: eventRegion || person.region, hubUrl: `${window.location.origin}/hub?tab=bench` }) }).catch(() => {})
    await loadData()
  }

  async function sendReply() {
    if (!reply.trim() || sending || !person) return
    const msg = reply.trim()
    const fullName = `${person.fname} ${person.lname}`
    setSending(true); setReply('')
    await supabase.from('messages').insert({ recipient: fullName, from_coord: false, message: msg })
    fetch('/api/notify-reply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fromName: fullName, message: msg, direction: 'applicant_to_coordinator', region: person.region, chatUrl: `${window.location.origin}/home/${token}` }) })
      .catch(err => console.error('[sendReply] notify-reply failed:', err))
    setSending(false)
  }

  if (loading) return <div className={s.screen}><div className={s.loadingCard}><div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div><p>Loading your hub...</p></div></div>
  if (error) return <div className={s.screen}><div className={s.errorCard}><div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div><h2>Link not valid</h2><p>{error}</p></div></div>

  const fullName = `${person.fname} ${person.lname}`
  const selectedDayCount = signupModal ? Object.keys(signupModal.daySchedule).length : 0

  // Filter out events already signed up / assigned
  const signedUpIds = new Set(events.map(e => e.id))
  const openEvents = availableEvents.filter(e => !signedUpIds.has(e.id))

  return (
    <>
      {/* Request modal */}
      {signupModal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:100, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}
          onClick={() => !signupModal.submitting && setSignupModal(null)}>
          <div style={{ background:'#fff', borderRadius:16, width:'100%', maxWidth:520, padding:'28px 24px 36px', maxHeight:'90vh', overflowY:'auto' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
              <div>
                <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', color:'#f59e0b', marginBottom:4 }}>Request to Work This Event</div>
                <div style={{ fontSize:18, fontWeight:700, color:'#253C32' }}>{signupModal.ev.name}</div>
                <div style={{ fontSize:13, color:'#888', marginTop:2 }}>{signupModal.ev.date} &middot; {signupModal.ev.location}</div>
              </div>
              <button onClick={() => setSignupModal(null)} style={{ background:'none', border:'none', fontSize:22, color:'#aaa', cursor:'pointer', lineHeight:1, padding:'0 0 0 12px' }}>&#x2715;</button>
            </div>
            <div style={{ height:1, background:'#f0f0ec', margin:'16px 0' }} />
            <p style={{ fontSize:14, color:'#555', margin:'0 0 16px', lineHeight:1.6 }}>
              Select the days you're available and enter your hours. Your coordinator will review your request and get back to you shortly.
            </p>
            {signupModal.days.length === 0 && <p style={{ fontSize:13, color:'#888' }}>Could not parse event days. Please message your coordinator directly.</p>}
            <div style={{ display:'flex', flexDirection:'column', gap:12, marginBottom:24 }}>
              {signupModal.days.map(({ key, label }) => {
                const checked = !!signupModal.daySchedule[key]
                const sched = signupModal.daySchedule[key]
                return (
                  <div key={key} style={{ border:`2px solid ${checked ? '#02c874' : '#e8e8e4'}`, borderRadius:12, padding:'14px 16px', background:checked ? '#f0fdf7' : '#fafaf8', transition:'all 0.15s' }}>
                    <label style={{ display:'flex', alignItems:'center', gap:10, cursor:'pointer', fontWeight:600, color:'#253C32', fontSize:15 }}>
                      <input type="checkbox" checked={checked} onChange={() => toggleDay(key, label)} style={{ width:18, height:18, accentColor:'#02c874', flexShrink:0 }} />
                      {label}
                    </label>
                    {checked && (
                      <div style={{ display:'flex', gap:12, marginTop:12, alignItems:'center' }}>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:11, fontWeight:600, color:'#999', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:4 }}>Start</div>
                          <select value={sched.start} onChange={e => updateTime(key, 'start', e.target.value)} style={{ width:'100%', padding:'8px 10px', borderRadius:8, border:'1px solid #e8e8e4', fontSize:14, color:'#253C32', background:'#fff' }}>
                            {HOURS.slice(0,-1).map(h => <option key={h} value={h}>{h}</option>)}
                          </select>
                        </div>
                        <div style={{ fontSize:13, color:'#aaa', paddingTop:18 }}>to</div>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:11, fontWeight:600, color:'#999', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:4 }}>End</div>
                          <select value={sched.end} onChange={e => updateTime(key, 'end', e.target.value)} style={{ width:'100%', padding:'8px 10px', borderRadius:8, border:'1px solid #e8e8e4', fontSize:14, color:'#253C32', background:'#fff' }}>
                            {HOURS.slice(1).map(h => <option key={h} value={h}>{h}</option>)}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            <button onClick={submitRequest} disabled={selectedDayCount === 0 || signupModal.submitting}
              style={{ width:'100%', padding:15, background:selectedDayCount > 0 ? '#02c874' : '#e8e8e4', color:selectedDayCount > 0 ? '#fff' : '#aaa', border:'none', borderRadius:12, fontSize:16, fontWeight:700, cursor:selectedDayCount > 0 ? 'pointer' : 'default', transition:'all 0.15s' }}>
              {signupModal.submitting ? 'Sending request...' : selectedDayCount > 0 ? `Submit Request — ${selectedDayCount} day${selectedDayCount !== 1 ? 's' : ''}` : 'Select at least one day'}
            </button>
          </div>
        </div>
      )}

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
          <div className={s.stat}><div className={s.statVal}>{events.length}</div><div className={s.statLabel}>Events signed up</div></div>
          <div className={s.stat}><div className={s.statVal}>{messages.length}</div><div className={s.statLabel}>Messages</div></div>
          <div className={s.stat}><div className={s.statVal}>{person.region || '—'}</div><div className={s.statLabel}>Your region</div></div>
        </div>
      </div>

      <div className={hs.outerLayout}>

        {/* Main column: Your Events + Messages */}
        <div className={hs.mainCol}>

          <div className={hs.sectionLabel}>Your Events</div>
          {!events.length && <div className={hs.emptySection}>No events yet. Your coordinator will reach out when there's a fit.</div>}
          {events.map(ev => (
            <div key={ev.id} className={`${s.eventCard} ${s.eventCardActive}`}>
              <div className={s.eventTop}>
                <div style={{ flex:1 }}>
                  <div className={s.eventName}>{ev.name}</div>
                  <div className={s.eventMeta}><span>{ev.date}</span><span>{ev.time}</span><span>{ev.location}</span></div>
                  <div className={s.eventTags}><span className={s.tag}>{ev.sport}</span><span className={s.tag}>$15/hr</span></div>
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
                  {ev.confirmation_status === 'requested' && (
                    <div className={hs.confirmBanner}>
                      <div className={hs.confirmQuestion}>📋 Can you confirm you're still coming?</div>
                      <div style={{ display:'flex', gap:8, marginTop:8 }}>
                        <button className={hs.confirmBtn} onClick={() => handleConfirm(ev.id, ev.name, 'confirmed')}>✓ I'll be there</button>
                        <button className={hs.declineBtn} onClick={() => handleConfirm(ev.id, ev.name, 'declined')}>✗ Can't make it</button>
                      </div>
                    </div>
                  )}
                </div>
                <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:8 }}>
                  {ev.confirmation_status === 'confirmed'
                    ? <div className={hs.signedUpBadge} style={{ background:'#e6f9f0', color:'#02c874', borderColor:'rgba(2,200,116,0.3)' }}>✓ Confirmed</div>
                    : ev.confirmation_status === 'declined'
                    ? <div className={hs.signedUpBadge} style={{ background:'#fff5f5', color:'#e74c3c', borderColor:'#fca5a5' }}>✗ Declined</div>
                    : <div className={hs.signedUpBadge}>✓ Signed up</div>}
                  <button onClick={() => handleWithdraw(ev.id, ev.name, ev.date, ev.region)} className={hs.withdrawBtn}>Withdraw</button>
                </div>
              </div>
            </div>
          ))}

          <div className={hs.sectionLabel} style={{ marginTop:'2rem' }}>Messages</div>
          <div className={hs.messageCard}>
            <div className={hs.thread} ref={threadRef}>
              {!messages.length && <div className={hs.noMessages}>No messages yet. Your coordinator will reach out here.</div>}
              {(() => {
                const groups = []
                messages.forEach(m => {
                  const last = groups[groups.length - 1]
                  if (last && last.from_coord === m.from_coord) last.msgs.push(m)
                  else groups.push({ from_coord: m.from_coord, msgs: [m] })
                })
                return groups.map((group, gi) => (
                  <div key={gi} className={group.from_coord ? hs.msgGroupCoord : hs.msgGroupApplicant}>
                    <div className={hs.msgSender}>{group.from_coord ? regionLabel(person.region) : 'You'}</div>
                    <div className={hs.msgBubbles}>
                      {group.msgs.map(m => (
                        <div key={m.id}>
                          <div className={group.from_coord ? hs.msgCoord : hs.msgApplicant}>{m.message}</div>
                          {m.created_at && (
                            <div style={{ fontSize: 10, color: '#bbb', marginTop: 3, paddingLeft: 2, textAlign: group.from_coord ? 'left' : 'right' }}>
                              {new Date(m.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                            </div>
                          )}
                          {group.from_coord && m.message.startsWith('📅') && openEvents.length > 0 && (
                            <button
                              onClick={() => {
                                openEventsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                                setHighlightSidebar(true)
                                setTimeout(() => setHighlightSidebar(false), 2000)
                              }}
                              style={{ marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6, background: '#02c874', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}
                            >
                              📋 View &amp; request open events →
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              })()}
            </div>
            <div className={hs.replyRow}>
              <input className={hs.replyInput} value={reply} onChange={e => setReply(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendReply()} placeholder="Reply to your coordinator..." disabled={sending} />
              <button className={hs.replyBtn} onClick={sendReply} disabled={!reply.trim() || sending}>Send</button>
            </div>
          </div>

          <div className={s.footer}>Questions? Email us at <strong>events@sidelineswap.com</strong></div>
        </div>{/* end mainCol */}

        {/* Right sidebar: Open Events */}
        <div className={hs.sidebarCol} ref={openEventsRef} style={highlightSidebar ? { transition: 'all 0.3s' } : {}}>
          <div className={hs.sectionLabel}>Open Events</div>
          <div className={hs.openEventsCard} style={highlightSidebar ? { boxShadow: '0 0 0 3px #02c874', transition: 'box-shadow 0.3s' } : { transition: 'box-shadow 0.6s' }}>
            {openEvents.length === 0 ? (
              <div className={hs.notifyCard} style={{ border: 'none', padding: 0, background: 'transparent' }}>
                <div className={hs.notifyText}>No upcoming events in your region right now.</div>
                {notifyRequested ? (
                  <div className={hs.notifySuccess}>✓ You're on the list! We'll reach out when something opens up.</div>
                ) : (
                  <button className={hs.notifyBtn} onClick={requestNotification} disabled={notifyBusy}>
                    {notifyBusy ? 'Sending...' : '🔔 Notify me when events open up'}
                  </button>
                )}
              </div>
            ) : (
              <div className={hs.openEventsList}>
                {openEvents.map(ev => {
                  const isPending = avPending.has(ev.id)
                  return (
                    <div key={ev.id} className={hs.openEventCard}>
                      <div className={hs.openEventName}>{ev.name}</div>
                      <div className={hs.openEventDate}>{ev.date}</div>
                      {ev.location && <div className={hs.openEventLocation}>{ev.location}</div>}
                      <button
                        onClick={() => !isPending && openSignupModal(ev)}
                        disabled={isPending}
                        className={isPending ? hs.openEventBtnPending : hs.openEventBtn}
                      >
                        {isPending ? '⏳ Requested' : 'Request to work'}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>{/* end sidebarCol */}

      </div>{/* end outerLayout */}
    </>
  )
}
