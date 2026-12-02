import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../supabaseClient'
import { REGIONS, getParentRegion, COORDINATOR_REGION_MAP } from '../../constants/regions'
import { useMessages } from '../../hooks/useMessages'
import { useAuth } from '../../hooks/useAuth'
import s from '../HubPage.module.css'

const MONTHS = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 }
function parseEventStartDate(dateStr) {
  if (!dateStr) return new Date(9999, 0)
  const match = dateStr.match(/([A-Z][a-z]+)\s+(\d+)/)
  if (!match) return new Date(9999, 0)
  const [, month, day] = match
  const monthIdx = MONTHS[month]
  if (monthIdx === undefined) return new Date(9999, 0)
  const year = new Date().getFullYear()
  return new Date(year, monthIdx, parseInt(day))
}
function parseEventEndDate(dateStr) {
  if (!dateStr) return new Date(0)
  const multi = dateStr.match(/([A-Z][a-z]+)\s+\d+[-–](\d+)/)
  if (multi) {
    const [, month, endDay] = multi
    const monthIdx = MONTHS[month]
    if (monthIdx !== undefined) return new Date(new Date().getFullYear(), monthIdx, parseInt(endDay))
  }
  return parseEventStartDate(dateStr)
}

function regionLabel(region) {
  if (!region) return 'SidelineSwap Coordinator'
  const parent = getParentRegion(region)
  const short = parent.replace(/\s*\(.*?\)/, '').trim()
  return `${short} Coordinator`
}

function StarDisplay({ value }) {
  if (!value) return null
  return (
    <span style={{ color: '#f59e0b', fontWeight: 700, fontSize: 12 }}>
      {'★'.repeat(Math.round(value))}{'☆'.repeat(5 - Math.round(value))} {parseFloat(value).toFixed(1)}
    </span>
  )
}

function MessageModal({ name, email, pickerToken, coordRegion, applicantRegion, onClose }) {
  const messages = useMessages(name)
  const [input, setInput] = useState('')
  const threadRef = useRef(null)

  useEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight
  }, [messages])

  async function send() {
    if (!input.trim()) return
    const msg = input.trim()
    await supabase.from('messages').insert({ recipient: name, from_coord: true, message: msg })
    setInput('')

    // Clear "Needs outreach" badge since we've now contacted them
    if (pickerToken) {
      supabase.from('registrations')
        .update({ last_offered_at: new Date().toISOString() })
        .eq('picker_token', pickerToken)
        .then(() => {})
    }

    if (email && pickerToken) {
      fetch('/api/notify-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: email,
          fromName: 'SidelineSwap',
          message: msg,
          chatUrl: `${window.location.origin}/home/${pickerToken}`,
          direction: 'coordinator_to_applicant',
        }),
      }).catch(() => {})
    }
  }

  return (
    <div className={s.overlay} onClick={onClose}>
      <div className={s.overlayCard} onClick={e => e.stopPropagation()}>
        <div className={s.modalHeader}>
          <h3>Message &mdash; {name}</h3>
          <button className={`${s.btn} ${s.btnSm}`} onClick={onClose}>Close</button>
        </div>
        <div className={s.msgThread} ref={threadRef}>
          {!messages.length && (
            <div style={{ fontSize: 12, color: 'var(--gray-text)', textAlign: 'center', padding: '.5rem' }}>No messages yet.</div>
          )}
          {messages.map(m => (
            <div key={m.id}>
              <div className={s.msgSender}>{m.from_coord ? regionLabel(applicantRegion || coordRegion) : name}</div>
              <div className={`${s.msg} ${m.from_coord ? s.msgCoord : s.msgStaff}`}>{m.message}</div>
              {m.created_at && (
                <div style={{ fontSize: 10, color: 'var(--gray-text)', marginTop: 3, paddingLeft: 2 }}>
                  {new Date(m.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className={s.msgInputRow} style={{ alignItems: 'flex-end' }}>
          <textarea
            value={input}
            onChange={e => {
              setInput(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = e.target.scrollHeight + 'px'
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
            }}
            placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
            rows={1}
            style={{ flex: 1, resize: 'none', overflow: 'hidden', lineHeight: '1.5', fontFamily: 'inherit', fontSize: 13, padding: '8px 10px', border: '1px solid var(--gray-border)', borderRadius: 8, background: 'var(--hub-bg)', color: 'var(--black)', outline: 'none', minWidth: 0 }}
          />
          <button className={`${s.btn} ${s.btnPrimary} ${s.btnSm}`} onClick={send}>Send</button>
        </div>
      </div>
    </div>
  )
}

export default function BenchTab({ registrations, events, unreadByRecipient = {}, markRead = () => {}, initialRegion = '', coordRegion: coordRegionProp = null, onGoToEvents = () => {} }) {
  const { session } = useAuth()
  const sessionEmail = session?.user?.email || ''
  const coordRegion = COORDINATOR_REGION_MAP[sessionEmail] || coordRegionProp || null

  const confirmed = registrations.filter(r => {
    if (r.status !== 'accepted') return false
    if (coordRegion) return getParentRegion(r.region) === coordRegion
    return true
  })

  const [msgTarget, setMsgTarget] = useState(null)
  const [assignModal, setAssignModal] = useState(null) // { reg, events }
  const [assignBusy, setAssignBusy] = useState(false)
  const [viewModal, setViewModal] = useState(null)
  const [offerModal, setOfferModal] = useState(null)
  const [offerRegionFilter, setOfferRegionFilter] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [showRegionsModal, setShowRegionsModal] = useState(false)
  const [showStaffedModal, setShowStaffedModal] = useState(false)
  const [regionFilter, setRegionFilter] = useState(initialRegion)
  const [pickerCopied, setPickerCopied] = useState(false)
  const [search, setSearch] = useState('')

  // Coordinator notes
  const [notesText, setNotesText] = useState('')
  const [notesSaving, setNotesSaving] = useState(false)

  // Bulk message
  const [bulkModal, setBulkModal] = useState(null) // { region, message, sending, sent }

  // Broadcast open events to all bench staff
  const [broadcastModal, setBroadcastModal] = useState(null) // { openEvents, selectedIds, sending, sent }
  const [broadcastRegion, setBroadcastRegion] = useState('')

  // Attendance / reliability
  const [attendance, setAttendance] = useState([])

  useEffect(() => {
    supabase.from('event_attendance').select('*')
      .then(({ data }) => { if (data) setAttendance(data) })
  }, [])

  function reliabilityFor(name) {
    const records = attendance.filter(a => a.person_name === name)
    if (!records.length) return null
    const showed = records.filter(a => a.attended).length
    const ratings = records.filter(a => a.rating !== null && a.rating !== undefined).map(a => a.rating)
    const avgRating = ratings.length
      ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)
      : null
    return { pct: Math.round((showed / records.length) * 100), avgRating, total: records.length }
  }

  function needsReEngagement(reg) {
    if (!reg.last_offered_at) return true
    const days = (Date.now() - new Date(reg.last_offered_at).getTime()) / (1000 * 60 * 60 * 24)
    return days > 30
  }

  const nowDay = new Date(); nowDay.setHours(0,0,0,0)
  const benchMemberNames = new Set(confirmed.map(r => `${r.fname} ${r.lname}`))
  const staffedEvents = events.filter(e =>
    Array.isArray(e.assigned) &&
    e.assigned.some(n => benchMemberNames.has(n)) &&
    (!coordRegion || getParentRegion(e.region) === coordRegion) &&
    parseEventEndDate(e.date) >= nowDay
  )

  const searched = confirmed.filter(r => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    const name = `${r.fname} ${r.lname}`.toLowerCase()
    return name.includes(q) || (r.email && r.email.toLowerCase().includes(q)) || (r.region && r.region.toLowerCase().includes(q))
  })

  const grouped = {}
  searched.forEach(r => {
    const parent = getParentRegion(r.region)
    if (!grouped[parent]) grouped[parent] = []
    grouped[parent].push(r)
  })

  // Only count regions that have staff currently visible in the list
  const regions = new Set(
    searched
      .filter(r => !regionFilter || getParentRegion(r.region) === regionFilter)
      .map(r => getParentRegion(r.region))
  )

  // Base on grouped so staff with any region format are always shown
  const visibleRegions = regionFilter
    ? Object.keys(grouped).filter(p => p === regionFilter)
    : Object.keys(grouped).sort()

  async function openOfferModal(reg) {
    setPickerCopied(false)
    const applicantRegion = getParentRegion(reg.region)
    setOfferRegionFilter(applicantRegion)
    const openEvents = events
      .filter(e => e.needs_staff && getParentRegion(e.region) === applicantRegion)
      .sort((a, b) => parseEventStartDate(a.date) - parseEventStartDate(b.date))
    const currentIds = Array.isArray(reg.offered_event_ids) ? reg.offered_event_ids : []

    let token = reg.picker_token
    if (!token) {
      token = crypto.randomUUID()
      await supabase.from('registrations').update({ picker_token: token }).eq('id', reg.id)
    }

    setOfferModal({ reg, token, openEvents, selectedIds: currentIds, link: null })
  }

  function toggleOfferEvent(id) {
    setOfferModal(prev => {
      const selected = prev.selectedIds.includes(id)
        ? prev.selectedIds.filter(i => i !== id)
        : [...prev.selectedIds, id]
      return { ...prev, selectedIds: selected, link: null }
    })
  }

  async function saveAndSendOffer() {
    if (!offerModal) return
    setOfferModal(prev => ({ ...prev, emailSending: true }))

    await supabase.from('registrations')
      .update({
        offered_event_ids: offerModal.selectedIds,
        last_offered_at: new Date().toISOString(),
      })
      .eq('id', offerModal.reg.id)

    const url = `${window.location.origin}/pick-events/${offerModal.token}`
    const recipientName = `${offerModal.reg.fname} ${offerModal.reg.lname}`
    const offeredNames = offerModal.openEvents
      .filter(e => offerModal.selectedIds.includes(e.id))
      .map(e => `• ${e.name} (${e.date})`).join('\n')

    await supabase.from('messages').insert({
      recipient: recipientName,
      from_coord: true,
      message: `📅 We've sent you a list of upcoming events to sign up for:\n\n${offeredNames}\n\nClick the link in your email or visit your hub to pick your events.`,
    })

    try {
      await fetch('/api/send-events-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fname: offerModal.reg.fname,
          lname: offerModal.reg.lname,
          email: offerModal.reg.email,
          pickerUrl: url,
          eventCount: offerModal.selectedIds.length,
          inboxUrl: offerModal.token ? `${window.location.origin}/home/${offerModal.token}` : null,
        }),
      })
      setOfferModal(prev => ({ ...prev, link: url, emailSent: true, emailSending: false }))
    } catch {
      setOfferModal(prev => ({ ...prev, link: url, emailSending: false }))
      alert('Email failed to send. Use the link below to share manually.')
    }
  }

  function copyOfferLink() {
    if (!offerModal?.link) return
    navigator.clipboard.writeText(offerModal.link)
    setPickerCopied(true)
    setTimeout(() => setPickerCopied(false), 2000)
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    const name = `${deleteTarget.fname} ${deleteTarget.lname}`
    // Remove from any events they're assigned to
    const assignedTo = events.filter(e => Array.isArray(e.assigned) && e.assigned.includes(name))
    for (const ev of assignedTo) {
      await supabase.from('events').update({ assigned: ev.assigned.filter(n => n !== name) }).eq('id', ev.id)
    }
    await supabase.from('registrations').delete().eq('id', deleteTarget.id)
    setDeleteTarget(null)
  }

  async function saveNotes() {
    if (!viewModal) return
    setNotesSaving(true)
    await supabase.from('registrations').update({ coordinator_notes: notesText }).eq('id', viewModal.id)
    setNotesSaving(false)
  }

  async function sendBulkMessage() {
    if (!bulkModal?.message.trim() || bulkModal.sending) return
    setBulkModal(prev => ({ ...prev, sending: true }))

    const staffInRegion = confirmed.filter(r =>
      !bulkModal.region || getParentRegion(r.region) === bulkModal.region
    )

    await Promise.all(staffInRegion.map(r =>
      supabase.from('messages').insert({
        recipient: `${r.fname} ${r.lname}`,
        from_coord: true,
        message: bulkModal.message.trim(),
      })
    ))

    const recipients = staffInRegion
      .filter(r => r.email)
      .map(r => ({
        fname: r.fname,
        email: r.email,
        hubUrl: r.picker_token ? `${window.location.origin}/home/${r.picker_token}` : null,
      }))

    fetch('/api/notify-bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipients, message: bulkModal.message.trim() }),
    }).catch(() => {})

    setBulkModal(prev => ({ ...prev, sending: false, sent: true }))
  }

  function openBroadcastModal() {
    const today = new Date(); today.setHours(0,0,0,0)
    const openEvents = events
      .filter(e => e.needs_staff && (!coordRegion || getParentRegion(e.region) === coordRegion) && parseEventEndDate(e.date) >= today)
      .sort((a, b) => parseEventStartDate(a.date) - parseEventStartDate(b.date))
    setBroadcastRegion(coordRegion || '')
    setBroadcastModal({ openEvents, selectedIds: openEvents.map(e => e.id), sending: false, sent: false })
  }

  async function sendBroadcast() {
    if (!broadcastModal || broadcastModal.sending || !broadcastModal.selectedIds.length) return
    setBroadcastModal(prev => ({ ...prev, sending: true }))

    const selectedEvents = broadcastModal.openEvents.filter(e => broadcastModal.selectedIds.includes(e.id))
    const eventLines = selectedEvents.map(e => `• ${e.name} (${e.date})`).join('\n')
    const msgText = `📅 Hey! We have some upcoming events and wanted to check if you're available to work:\n\n${eventLines}\n\nVisit your hub to view details and request to work an event.`

    const effectiveRegion = coordRegion || broadcastRegion
    const staffToNotify = confirmed.filter(r =>
      !effectiveRegion || getParentRegion(r.region) === effectiveRegion
    )

    const recipients = []
    for (const r of staffToNotify) {
      let token = r.picker_token
      if (!token) {
        token = crypto.randomUUID()
        await supabase.from('registrations').update({ picker_token: token }).eq('id', r.id)
      }
      await supabase.from('registrations')
        .update({ offered_event_ids: broadcastModal.selectedIds, last_offered_at: new Date().toISOString() })
        .eq('id', r.id)

      await supabase.from('messages').insert({
        recipient: `${r.fname} ${r.lname}`,
        from_coord: true,
        message: msgText,
      })

      if (r.email) {
        recipients.push({ fname: r.fname, email: r.email, hubUrl: `${window.location.origin}/home/${token}` })
      }
    }

    fetch('/api/notify-bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipients, message: msgText }),
    }).catch(() => {})

    setBroadcastModal(prev => ({ ...prev, sending: false, sent: true }))
  }

  function openAssignModal(reg) {
    const name = `${reg.fname} ${reg.lname}`
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const personRegion = getParentRegion(reg.region)
    const available = events.filter(e =>
      parseEventEndDate(e.date) >= today &&
      (!personRegion || getParentRegion(e.region) === personRegion) &&
      !(Array.isArray(e.assigned) && e.assigned.includes(name))
    ).sort((a, b) => parseEventStartDate(a.date) - parseEventStartDate(b.date))
    setAssignModal({ reg, events: available })
  }

  async function confirmAssign(ev) {
    if (!assignModal || assignBusy) return
    setAssignBusy(true)
    const { reg } = assignModal
    const name = `${reg.fname} ${reg.lname}`
    const currentAssigned = Array.isArray(ev.assigned) ? ev.assigned : []
    await supabase.from('events').update({ assigned: [...currentAssigned, name] }).eq('id', ev.id)
    const msg = `Hey ${reg.fname}! We've gone ahead and marked you as confirmed for ${ev.name} on ${ev.date}. We'll be in touch with more details before the event. See you there! 🎉`
    await supabase.from('messages').insert({ recipient: name, from_coord: true, message: msg })
    if (reg.email && reg.picker_token) {
      fetch('/api/notify-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: reg.email,
          fromName: 'SidelineSwap',
          message: msg,
          chatUrl: `${window.location.origin}/home/${reg.picker_token}`,
          direction: 'coordinator_to_applicant',
        }),
      }).catch(() => {})
    }
    setAssignBusy(false)
    setAssignModal(null)
  }

  return (
    <div>
      {/* Stat cards */}
      <div className={s.statGrid}>
        <div className={s.statCard} style={{ cursor: 'pointer' }} onClick={() => setShowRegionsModal(true)}>
          <div className={s.statLabel}>Regions covered ↗</div>
          <div className={s.statVal}>{regions.size}</div>
        </div>
        <div className={s.statCard} style={{ cursor: 'pointer' }} onClick={() => setShowStaffedModal(true)}>
          <div className={s.statLabel}>Events staffed ↗</div>
          <div className={s.statVal}>{staffedEvents.length}</div>
        </div>
      </div>

      {/* Regions covered modal */}
      {showRegionsModal && (
        <div className={s.overlay} onClick={() => setShowRegionsModal(false)}>
          <div className={s.overlayCard} style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Active regions ({regions.size})</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setShowRegionsModal(false)}>Close</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[...regions].sort().map(region => {
                const staff = confirmed.filter(r => getParentRegion(r.region) === region)
                return (
                  <div key={region} style={{ border: '1px solid var(--gray-border)', borderRadius: 10, padding: '12px 16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontWeight: 700, fontSize: 13 }}>{region}</span>
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--green)', background: 'var(--mint)', border: '1px solid rgba(2,200,116,0.2)', borderRadius: 100, padding: '2px 10px' }}>
                        {staff.length} staff
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {staff.map(r => (
                        <span key={r.id} style={{ fontSize: 11, background: 'var(--gray-bg)', border: '1px solid var(--gray-border)', borderRadius: 100, padding: '2px 9px', color: 'var(--gray-text)' }}>
                          {r.fname} {r.lname}
                        </span>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Events staffed modal */}
      {showStaffedModal && (
        <div className={s.overlay} onClick={() => setShowStaffedModal(false)}>
          <div className={s.overlayCard} style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Staffed events ({staffedEvents.length})</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setShowStaffedModal(false)}>Close</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {staffedEvents.map(e => {
                const assigned = Array.isArray(e.assigned) ? e.assigned : []
                const filled = assigned.length >= e.spots
                return (
                  <div key={e.id} style={{ border: `1px solid ${filled ? 'rgba(2,200,116,0.3)' : 'var(--gray-border)'}`, borderRadius: 10, padding: '12px 16px', background: filled ? 'var(--mint)' : 'var(--white)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 8 }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--black)' }}>{e.name}</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#253C32', margin: '3px 0 2px' }}>📅 {e.date}</div>
                        <div style={{ fontSize: 12, color: 'var(--gray-text)' }}>{e.location}</div>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap', color: filled ? 'var(--turf)' : 'var(--gray-text)', background: filled ? 'rgba(2,200,116,0.2)' : 'var(--gray-bg)', border: `1px solid ${filled ? 'rgba(2,200,116,0.3)' : 'var(--gray-border)'}`, borderRadius: 100, padding: '3px 10px' }}>
                        {assigned.length}/{e.spots} filled
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {assigned.map(name => {
                        const reg = registrations.find(r => `${r.fname} ${r.lname}`.trim() === name.trim())
                        return (
                          <button
                            key={name}
                            type="button"
                            onClick={ev => { ev.stopPropagation(); setViewModal(reg || { fname: name, lname: '', email: '—', phone: '—', region: e.region }) }}
                            style={{ fontSize: 11, fontWeight: 500, background: 'var(--white)', border: '1px solid var(--gray-border)', borderRadius: 100, padding: '3px 11px', color: 'var(--turf)', cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'underline', textDecorationColor: 'rgba(2,200,116,0.4)' }}
                          >
                            {name} ↗
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Assign to event modal */}
      {assignModal && (
        <div className={s.overlay} onClick={() => setAssignModal(null)}>
          <div className={s.overlayCard} style={{ maxWidth: 'min(95vw, 480px)' }} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Assign {assignModal.reg.fname} to event</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setAssignModal(null)}>Close</button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--gray-text)', margin: '0 0 14px', lineHeight: 1.5 }}>
              Select an upcoming event. They'll be marked as assigned and receive a message automatically.
            </p>
            {!assignModal.events.length && (
              <div className={s.empty}>No upcoming events available in their region.</div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {assignModal.events.map(ev => (
                <div key={ev.id} style={{ border: '1px solid var(--gray-border)', borderRadius: 10, padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--black)' }}>{ev.name}</div>
                    <div style={{ fontSize: 12, color: '#253C32', fontWeight: 600, marginTop: 2 }}>📅 {ev.date}</div>
                    <div style={{ fontSize: 11, color: 'var(--gray-text)', marginTop: 1 }}>{ev.location}</div>
                  </div>
                  <button
                    className={`${s.btn} ${s.btnSm} ${s.btnSuccess}`}
                    onClick={() => confirmAssign(ev)}
                    disabled={assignBusy}
                  >
                    {assignBusy ? 'Saving...' : 'Assign'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* View application modal */}
      {viewModal && (
        <div className={s.overlay} onClick={() => setViewModal(null)}>
          <div className={s.overlayCard} style={{ maxWidth: 560, width: '100%' }} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>{viewModal.fname} {viewModal.lname} &mdash; Application</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setViewModal(null)}>Close</button>
            </div>
            <div className={s.appDetailGrid}>
              <div className={s.appSection}>
                <div className={s.appSectionTitle}>Contact</div>
                <div className={s.appRow}><span>Email</span><span>{viewModal.email}</span></div>
                <div className={s.appRow}><span>Phone</span><span>{viewModal.phone}</span></div>
                <div className={s.appRow}><span>City</span><span>{[viewModal.city, viewModal.state].filter(Boolean).join(', ') || '—'}</span></div>
                <div className={s.appRow}><span>Zip code</span><span>{viewModal.zip_code}</span></div>
                <div className={s.appRow}><span>Region</span><span>{viewModal.region}</span></div>
              </div>
              <div className={s.appSection}>
                <div className={s.appSectionTitle}>Weekend Availability</div>
                <div className={s.appRow}><span>Schedule</span><span>{viewModal.availability || '—'}</span></div>
                <div className={s.appRow}><span>Willing to drive</span><span>{viewModal.driving_distance || '—'}</span></div>
              </div>
              <div className={s.appSection}>
                <div className={s.appSectionTitle}>Experience</div>
                <div className={s.appRow}><span>Sports</span><span>{Array.isArray(viewModal.sports) ? viewModal.sports.join(', ') : (viewModal.sports || '—')}</span></div>
                <div className={s.appRow}><span>Sold online before</span><span>{viewModal.sold_online || '—'}</span></div>
                {viewModal.sports_background && (
                  <div className={s.appRow} style={{ flexDirection: 'column', gap: 4 }}>
                    <span>Sports background</span>
                    <span style={{ color: 'var(--black)', fontStyle: 'italic' }}>&ldquo;{viewModal.sports_background}&rdquo;</span>
                  </div>
                )}
              </div>
              {viewModal.cover_letter && (
                <div className={s.appSection}>
                  <div className={s.appSectionTitle}>Cover letter</div>
                  <div className={s.appCoverLetter}>{viewModal.cover_letter}</div>
                </div>
              )}
              <div className={s.appSection}>
                <div className={s.appSectionTitle}>Other</div>
                <div className={s.appRow}><span>Heard about us</span><span>{viewModal.referral_source || '—'}</span></div>
                {viewModal.resume_url && (
                  <div className={s.appRow}>
                    <span>Resume</span>
                    <a href={viewModal.resume_url} target="_blank" rel="noopener noreferrer" className={s.resumeLink}>View resume &rarr;</a>
                  </div>
                )}
              </div>
              {/* Coordinator notes */}
              <div className={s.appSection}>
                <div className={s.appSectionTitle}>Coordinator notes <span style={{ fontWeight: 400, textTransform: 'none', fontSize: 10, color: '#bbb' }}>(private)</span></div>
                <textarea
                  rows={3}
                  value={notesText}
                  onChange={e => setNotesText(e.target.value)}
                  placeholder="e.g. Great with customers, very reliable. Do not rebook."
                  style={{ width: '100%', padding: '10px 12px', fontSize: 13, border: '1px solid var(--gray-border)', borderRadius: 8, resize: 'vertical', fontFamily: 'inherit', color: 'var(--black)', background: '#fafaf8', outline: 'none', boxSizing: 'border-box' }}
                />
                <div style={{ marginTop: 6, display: 'flex', justifyContent: 'flex-end' }}>
                  <button className={`${s.btn} ${s.btnSm}`} onClick={saveNotes} disabled={notesSaving}>
                    {notesSaving ? 'Saving...' : 'Save notes'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Offer events modal */}
      {offerModal && (
        <div className={s.overlay} onClick={() => setOfferModal(null)}>
          <div className={s.overlayCard} style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Send open events — {offerModal.reg.fname}</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setOfferModal(null)}>Close</button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--gray-text)', marginBottom: 12, lineHeight: 1.6 }}>
              Select events to offer <strong>{offerModal.reg.fname} {offerModal.reg.lname}</strong>. They'll see only these events and can choose which to sign up for.
            </p>
            {!offerModal.openEvents.length && (
              <div style={{ textAlign: 'center', padding: '20px 16px', background: 'var(--hub-bg)', borderRadius: 10, border: '1px solid var(--gray-border)', marginBottom: 16 }}>
                <div style={{ fontSize: 13, color: 'var(--gray-text)', marginBottom: 12, lineHeight: 1.6 }}>
                  No events in <strong>{getParentRegion(offerModal.reg.region)}</strong> are marked as "Needs staff" yet.
                </div>
                <button
                  className={`${s.btn} ${s.btnPrimary} ${s.btnSm}`}
                  onClick={() => { setOfferModal(null); onGoToEvents() }}
                >
                  Go to Events tab →
                </button>
              </div>
            )}
            {offerModal.openEvents.length > 0 && (() => {
              const visibleEvents = offerModal.openEvents.filter(ev => !offerRegionFilter || getParentRegion(ev.region) === offerRegionFilter)
              const visibleIds = visibleEvents.map(ev => ev.id)
              const allVisibleSelected = visibleIds.every(id => offerModal.selectedIds.includes(id))
              return (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                    <select className={s.filterSelect} value={offerRegionFilter} onChange={e => setOfferRegionFilter(e.target.value)} style={{ flex: 1 }}>
                      <option value="">All regions ({offerModal.openEvents.length})</option>
                      {Object.keys(REGIONS)
                        .filter(parent => offerModal.openEvents.some(ev => getParentRegion(ev.region) === parent))
                        .map(parent => {
                          const count = offerModal.openEvents.filter(ev => getParentRegion(ev.region) === parent).length
                          return <option key={parent} value={parent}>{parent} ({count})</option>
                        })}
                    </select>
                    <button className={`${s.btn} ${s.btnSm}`}
                      onClick={() => {
                        if (allVisibleSelected)
                          setOfferModal(prev => ({ ...prev, selectedIds: prev.selectedIds.filter(id => !visibleIds.includes(id)) }))
                        else
                          setOfferModal(prev => ({ ...prev, selectedIds: [...new Set([...prev.selectedIds, ...visibleIds])] }))
                      }}
                    >
                      {allVisibleSelected ? 'Deselect all' : 'Select all'}
                    </button>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--gray-text)' }}>
                    {offerModal.selectedIds.length} event{offerModal.selectedIds.length !== 1 ? 's' : ''} selected
                  </div>
                </div>
              )
            })()}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
              {offerModal.openEvents.filter(ev => !offerRegionFilter || getParentRegion(ev.region) === offerRegionFilter).map(ev => {
                const checked = offerModal.selectedIds.includes(ev.id)
                return (
                  <label key={ev.id} className={s.offerEventRow} style={{ background: checked ? 'var(--mint)' : '' }}>
                    <input type="checkbox" checked={checked} onChange={() => toggleOfferEvent(ev.id)} style={{ accentColor: 'var(--green)', width: 15, height: 15, flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{ev.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--gray-text)' }}>{ev.date} &middot; {ev.location}</div>
                    </div>
                  </label>
                )
              })}
            </div>
            {!offerModal.emailSent ? (
              <div className={s.btnRow}>
                <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={saveAndSendOffer} disabled={!offerModal.selectedIds.length || offerModal.emailSending}>
                  {offerModal.emailSending ? 'Sending...' : `Send to ${offerModal.reg.fname} (${offerModal.reg.email})`}
                </button>
                <button className={`${s.btn} ${s.btnSm}`} onClick={() => setOfferModal(null)}>Cancel</button>
              </div>
            ) : (
              <div>
                <div style={{ background: '#e6f9f0', border: '1px solid #a5d6a7', borderRadius: 8, padding: '12px 16px', marginBottom: 12, fontSize: 13, color: '#253C32', fontWeight: 500 }}>
                  ✓ Email sent to {offerModal.reg.fname} at {offerModal.reg.email}
                </div>
                <p style={{ fontSize: 12, color: 'var(--gray-text)', marginBottom: 6 }}>Share the link manually if needed:</p>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input readOnly value={offerModal.link} style={{ flex: 1, padding: '8px 10px', fontSize: 12, border: '1px solid var(--gray-border)', borderRadius: 8, background: 'var(--hub-bg)', fontFamily: 'monospace' }} onClick={e => e.target.select()} />
                  <button className={`${s.btn} ${s.btnSm}`} onClick={copyOfferLink}>{pickerCopied ? 'Copied!' : 'Copy'}</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Broadcast open events modal */}
      {broadcastModal && (
        <div className={s.overlay} onClick={() => !broadcastModal.sending && setBroadcastModal(null)}>
          <div className={s.overlayCard} style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Send open events to all staff</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setBroadcastModal(null)}>Close</button>
            </div>
            {broadcastModal.sent ? (
              <div style={{ background: '#e6f9f0', border: '1px solid #a5d6a7', borderRadius: 8, padding: '16px', fontSize: 14, color: '#253C32', fontWeight: 500, textAlign: 'center' }}>
                ✓ Open events sent to all {confirmed.filter(r => !coordRegion || getParentRegion(r.region) === coordRegion).length} staff members
              </div>
            ) : (
              <>
                <p style={{ fontSize: 13, color: 'var(--gray-text)', marginBottom: 16, lineHeight: 1.6 }}>
                  Select the events to broadcast. Every confirmed staff member{coordRegion ? ` in ${coordRegion}` : ''} will receive a message in their hub + an email with these events.
                </p>
                {!broadcastModal.openEvents.length ? (
                  <div style={{ background: 'var(--hub-bg)', border: '1px solid var(--gray-border)', borderRadius: 10, padding: '20px 16px', textAlign: 'center', marginBottom: 16 }}>
                    <div style={{ fontSize: 13, color: 'var(--gray-text)', lineHeight: 1.6 }}>
                      No events are currently marked as "Needs staff."<br />Go to the Events tab to open events for staffing.
                    </div>
                  </div>
                ) : (
                  <>
                    {!coordRegion && (() => {
                      const broadcastRegions = [...new Set(broadcastModal.openEvents.map(e => getParentRegion(e.region)))].sort()
                      return (
                        <div className={s.modalField} style={{ marginBottom: 12 }}>
                          <label>Filter by region</label>
                          <select value={broadcastRegion} onChange={e => { setBroadcastRegion(e.target.value); setBroadcastModal(prev => ({ ...prev, selectedIds: [] })) }}>
                            <option value="">All regions ({broadcastModal.openEvents.length} events)</option>
                            {broadcastRegions.map(r => {
                              const count = broadcastModal.openEvents.filter(e => getParentRegion(e.region) === r).length
                              return <option key={r} value={r}>{r} ({count})</option>
                            })}
                          </select>
                        </div>
                      )
                    })()}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      {(() => {
                        const visibleEvents = broadcastModal.openEvents.filter(e => !broadcastRegion || getParentRegion(e.region) === broadcastRegion)
                        const allSelected = visibleEvents.length > 0 && visibleEvents.every(e => broadcastModal.selectedIds.includes(e.id))
                        return (
                          <>
                            <span style={{ fontSize: 12, color: 'var(--gray-text)' }}>
                              {broadcastModal.selectedIds.length} event{broadcastModal.selectedIds.length !== 1 ? 's' : ''} selected
                            </span>
                            <button className={`${s.btn} ${s.btnSm}`} onClick={() => {
                              const visibleIds = visibleEvents.map(e => e.id)
                              setBroadcastModal(prev => ({
                                ...prev,
                                selectedIds: allSelected
                                  ? prev.selectedIds.filter(id => !visibleIds.includes(id))
                                  : [...new Set([...prev.selectedIds, ...visibleIds])],
                              }))
                            }}>
                              {allSelected ? 'Deselect all' : 'Select all'}
                            </button>
                          </>
                        )
                      })()}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
                      {broadcastModal.openEvents.filter(ev => !broadcastRegion || getParentRegion(ev.region) === broadcastRegion).map(ev => {
                        const checked = broadcastModal.selectedIds.includes(ev.id)
                        return (
                          <label key={ev.id} className={s.offerEventRow} style={{ background: checked ? 'var(--mint)' : '' }}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => setBroadcastModal(prev => ({
                                ...prev,
                                selectedIds: checked
                                  ? prev.selectedIds.filter(id => id !== ev.id)
                                  : [...prev.selectedIds, ev.id],
                              }))}
                              style={{ accentColor: 'var(--green)', width: 15, height: 15, flexShrink: 0 }}
                            />
                            <div>
                              <div style={{ fontSize: 13, fontWeight: 600 }}>{ev.name}</div>
                              <div style={{ fontSize: 12, color: 'var(--gray-text)' }}>{ev.date} · {ev.location}</div>
                            </div>
                          </label>
                        )
                      })}
                    </div>
                    {(() => {
                      const effectiveRegion = coordRegion || broadcastRegion
                      const count = confirmed.filter(r => !effectiveRegion || getParentRegion(r.region) === effectiveRegion).length
                      return (
                        <div style={{ fontSize: 12, color: 'var(--gray-text)', marginBottom: 16 }}>
                          Will send to <strong>{count} staff member{count !== 1 ? 's' : ''}</strong>{effectiveRegion ? ` in ${effectiveRegion}` : ''}
                        </div>
                      )
                    })()}
                    <div className={s.btnRow}>
                      <button
                        className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`}
                        onClick={sendBroadcast}
                        disabled={!broadcastModal.selectedIds.length || broadcastModal.sending}
                      >
                        {broadcastModal.sending ? 'Sending...' : `📣 Send to all staff`}
                      </button>
                      <button className={`${s.btn} ${s.btnSm}`} onClick={() => setBroadcastModal(null)}>Cancel</button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Bulk message modal */}
      {bulkModal && (
        <div className={s.overlay} onClick={() => !bulkModal.sending && setBulkModal(null)}>
          <div className={s.overlayCard} style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Message region</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setBulkModal(null)}>Close</button>
            </div>
            {bulkModal.sent ? (
              <div style={{ background: '#e6f9f0', border: '1px solid #a5d6a7', borderRadius: 8, padding: '16px', fontSize: 14, color: '#253C32', fontWeight: 500, textAlign: 'center' }}>
                ✓ Message sent to all staff in {bulkModal.region || 'all regions'}
              </div>
            ) : (
              <>
                <p style={{ fontSize: 13, color: 'var(--gray-text)', marginBottom: 16, lineHeight: 1.6 }}>
                  Send a message to all accepted staff in a region. They'll see it in their hub and receive an email.
                </p>
                <div className={s.modalField} style={{ marginBottom: 12 }}>
                  <label>Region</label>
                  <select value={bulkModal.region} onChange={e => setBulkModal(prev => ({ ...prev, region: e.target.value }))}>
                    <option value="">All regions ({confirmed.length} staff)</option>
                    {[...regions].sort().map(r => {
                      const count = confirmed.filter(c => getParentRegion(c.region) === r).length
                      return <option key={r} value={r}>{r} ({count} staff)</option>
                    })}
                  </select>
                </div>
                <div className={s.modalField} style={{ marginBottom: 16 }}>
                  <label>Message</label>
                  <textarea
                    rows={4}
                    value={bulkModal.message}
                    onChange={e => setBulkModal(prev => ({ ...prev, message: e.target.value }))}
                    placeholder="e.g. Hey team! Just a reminder that events are coming up this weekend. Please make sure you've confirmed your availability..."
                  />
                </div>
                <div style={{ fontSize: 12, color: 'var(--gray-text)', marginBottom: 12 }}>
                  Will send to {confirmed.filter(r => !bulkModal.region || getParentRegion(r.region) === bulkModal.region).length} staff member{confirmed.filter(r => !bulkModal.region || getParentRegion(r.region) === bulkModal.region).length !== 1 ? 's' : ''}
                </div>
                <div className={s.btnRow}>
                  <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={sendBulkMessage} disabled={!bulkModal.message.trim() || bulkModal.sending}>
                    {bulkModal.sending ? 'Sending...' : 'Send message'}
                  </button>
                  <button className={`${s.btn} ${s.btnSm}`} onClick={() => setBulkModal(null)}>Cancel</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Message modal */}
      {msgTarget && <MessageModal name={msgTarget.name} email={msgTarget.email} pickerToken={msgTarget.pickerToken} coordRegion={coordRegion} applicantRegion={msgTarget.region} onClose={() => setMsgTarget(null)} />}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className={s.overlay} onClick={() => setDeleteTarget(null)}>
          <div className={s.overlayCard} style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Remove from bench?</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setDeleteTarget(null)}>Cancel</button>
            </div>
            <p style={{ fontSize: 14, color: 'var(--gray-text)', lineHeight: 1.6, margin: '0 0 20px' }}>
              This will permanently remove <strong>{deleteTarget.fname} {deleteTarget.lname}</strong> and all their data. This cannot be undone.
            </p>
            <div className={s.btnRow}>
              <button className={`${s.btn} ${s.btnSm} ${s.btnDanger}`} onClick={confirmDelete}>Yes, remove them</button>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setDeleteTarget(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 8, marginBottom: '0.75rem', flexWrap: 'wrap' }}>
        <input
          className={s.searchInput}
          style={{ flex: 1, minWidth: 0 }}
          type="text"
          placeholder="Search by name, email, or region..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <button className={`${s.btn} ${s.btnSm}`} onClick={() => setBulkModal({ region: coordRegion || '', message: '', sending: false, sent: false })}>
          💬 Message region
        </button>
        <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={openBroadcastModal}>
          📣 Send open events to all
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.875rem' }}>
        <span className={s.secTitle} style={{ marginBottom: 0 }}>Staff by region</span>
        <select className={s.filterSelect} value={regionFilter} onChange={e => setRegionFilter(e.target.value)}>
          <option value="">All regions</option>
          {Object.keys(REGIONS).map(parent => {
            const count = grouped[parent] ? grouped[parent].length : 0
            return <option key={parent} value={parent}>{parent} ({count})</option>
          })}
        </select>
      </div>

      <div className={s.card}>
        {!confirmed.length && <div className={s.empty}>No confirmed staff yet. Accept registrations to build your bench.</div>}
        {regionFilter && !grouped[regionFilter] && confirmed.length > 0 && (
          <div className={s.empty}>No staff in this region yet.</div>
        )}
        {visibleRegions.map(parent => {
          if (!grouped[parent]) return null
          return (
            <div key={parent}>
              <div className={s.regionGroupHeader}>{parent}</div>
              {grouped[parent].map(r => {
                const name = `${r.fname} ${r.lname}`
                const sports = Array.isArray(r.sports) ? r.sports.join(', ') : r.sports
                const today = new Date(); today.setHours(0,0,0,0)
                const assignedEvents = events.filter(e => Array.isArray(e.assigned) && e.assigned.includes(name) && parseEventEndDate(e.date) >= today)
                const reliability = reliabilityFor(name)
                const reEngage = needsReEngagement(r)

                return (
                  <div key={r.id} className={s.personRow}>
                    <div className={s.personInfo}>
                      <div className={s.personName} style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {name}
                        {reEngage && (
                          <span title="No events offered in 30+ days" style={{ fontSize: 10, fontWeight: 700, background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', borderRadius: 100, padding: '2px 8px', cursor: 'default' }}>
                            Needs outreach
                          </span>
                        )}
                      </div>
                      {reliability && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, fontSize: 12 }}>
                          {reliability.avgRating && <StarDisplay value={reliability.avgRating} />}
                          <span style={{ color: reliability.pct >= 80 ? 'var(--green)' : reliability.pct >= 60 ? '#f59e0b' : '#e74c3c', fontWeight: 600 }}>
                            {reliability.pct}% reliable
                          </span>
                          <span style={{ color: 'var(--gray-text)' }}>({reliability.total} event{reliability.total !== 1 ? 's' : ''})</span>
                        </div>
                      )}
                      {assignedEvents.length > 0 ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                          {assignedEvents.map(e => (
                            <span key={e.id} style={{ fontSize: 11, fontWeight: 500, background: 'var(--mint)', color: 'var(--turf)', border: '1px solid rgba(2,200,116,0.25)', borderRadius: 100, padding: '2px 10px' }}>
                              {e.name} · {e.date}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div style={{ fontSize: 11, color: 'var(--gray-text)', marginTop: 4 }}>No events assigned yet</div>
                      )}
                    </div>
                    <div className={s.personActions}>
                      <button className={`${s.btn} ${s.btnSm}`} onClick={() => { setNotesText(r.coordinator_notes || ''); setViewModal(r) }}>View application</button>
                      <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={() => openOfferModal(r)}>Send open events</button>
                      <button className={`${s.btn} ${s.btnSm} ${s.btnSuccess}`} onClick={() => openAssignModal(r)}>Assign to event</button>
                      <button
                        className={`${s.btn} ${s.btnSm} ${unreadByRecipient[name] ? s.btnUnread : ''}`}
                        onClick={() => { markRead(name); setMsgTarget({ name, email: r.email, pickerToken: r.picker_token, region: r.region }) }}
                      >
                        {unreadByRecipient[name] ? `Message (${unreadByRecipient[name]})` : 'Message'}
                      </button>
                      <button className={`${s.btn} ${s.btnSm} ${s.btnDanger}`} onClick={() => setDeleteTarget(r)}>Remove</button>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
