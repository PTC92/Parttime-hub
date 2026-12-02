import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../../supabaseClient'
import { REGIONS, getParentRegion } from '../../constants/regions'
import s from '../HubPage.module.css'
import { dateFor, yearFor } from '../../lib/eventDates'

const MONTHS = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 }

// Returns true if the event's last day has passed
function isEventPast(dateStr) {
  if (!dateStr) return false
  const match = dateStr.match(/(\w{3})\s+(\d+)[-–]?(\d+)?/)
  if (!match) return false
  const [, month, start, end] = match
  const monthIdx = MONTHS[month]
  if (monthIdx === undefined) return false
  const lastDay = parseInt(end || start)
  const year = yearFor(monthIdx, lastDay)
  return new Date(year, monthIdx, lastDay + 1) < new Date()
}

// Returns a Date for sorting by event start date
function parseEventStartDate(dateStr) {
  if (!dateStr) return new Date(9999, 0)
  const match = dateStr.match(/(\w{3})\s+(\d+)/)
  if (!match) return new Date(9999, 0)
  const [, month, day] = match
  const monthIdx = MONTHS[month]
  if (monthIdx === undefined) return new Date(9999, 0)
  return dateFor(monthIdx, parseInt(day))
}

function StarPicker({ value, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[1,2,3,4,5].map(n => (
        <button key={n} type="button" onClick={() => onChange(n === value ? null : n)}
          style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: n <= (value || 0) ? '#f59e0b' : '#d1d5db', padding: '0 1px', lineHeight: 1 }}>
          ★
        </button>
      ))}
    </div>
  )
}

export default function EventsTab({ events, coordRegion = null }) {
  const [searchParams] = useSearchParams()
  const isAdmin = coordRegion === null
  const [showAdd, setShowAdd] = useState(false)
  // Coordinators are locked to their region; admins use the URL param or no filter
  const [regionFilter, setRegionFilter] = useState(() => coordRegion || searchParams.get('region') || '')
  const [form, setForm] = useState({
    name: '', dateStart: '', dateEnd: '', time: '', region: '', location: '', sport: '', pay: '20', spots: '2',
  })
  const [editModal, setEditModal] = useState(null)
  const [editForm, setEditForm] = useState({})

  // Signups & attendance data
  const [eventSignups, setEventSignups] = useState([])
  const [attendanceRecords, setAttendanceRecords] = useState([])

  // Confirmation modal
  const [confirmModal, setConfirmModal] = useState(null) // event
  const [confirmSending, setConfirmSending] = useState(false)
  const [confirmDone, setConfirmDone] = useState(null) // event id

  // Staff application modal
  const [staffModal, setStaffModal] = useState(null) // { event, registrations }
  const [staffModalLoading, setStaffModalLoading] = useState(false)

  async function openStaffModal(ev) {
    setStaffModal({ event: ev, registrations: [] })
    setStaffModalLoading(true)
    const assigned = Array.isArray(ev.assigned) ? ev.assigned : []
    const { data } = await supabase
      .from('registrations')
      .select('*')
      .in('id', assigned.length ? assigned.map(() => 0) : [0]) // placeholder, use name lookup below
    // Look up by full name
    const regs = []
    for (const name of assigned) {
      const parts = name.trim().split(' ')
      const fname = parts[0]
      const lname = parts.slice(1).join(' ')
      const { data: r } = await supabase
        .from('registrations')
        .select('*')
        .ilike('fname', fname)
        .ilike('lname', lname)
        .limit(1)
        .single()
      if (r) regs.push(r)
    }
    setStaffModal({ event: ev, registrations: regs })
    setStaffModalLoading(false)
  }

  // Review modal
  const [reviewModal, setReviewModal] = useState(null) // { event, marks }
  const [reviewSaving, setReviewSaving] = useState(false)

  // Request accept/reject
  const [expandedRequestsId, setExpandedRequestsId] = useState(null) // event id with open requests panel
  const [acceptModal, setAcceptModal] = useState(null) // { signup, event, message }
  const [rejectModal, setRejectModal] = useState(null) // { signup, event, message }
  const [requestBusy, setRequestBusy] = useState(null) // signup id being processed

  const refreshSignups = useCallback(async () => {
    const { data } = await supabase
      .from('event_signups')
      .select('id, event_id, person_name, picker_token, confirmation_status, status, schedule')
    if (data) setEventSignups(data)
  }, [])

  useEffect(() => {
    refreshSignups()
    supabase.from('event_attendance').select('*')
      .then(({ data }) => { if (data) setAttendanceRecords(data) })
  }, [events])

  // Real-time: pick up new requests and status changes without page reload
  useEffect(() => {
    const sub = supabase
      .channel('event-signups-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'event_signups' }, () => refreshSignups())
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'event_signups' }, () => refreshSignups())
      .subscribe()
    return () => supabase.removeChannel(sub)
  }, [refreshSignups])

  async function confirmAccept() {
    if (!acceptModal) return
    const { signup, event: ev, message: msg } = acceptModal
    setRequestBusy(signup.id)
    await supabase.rpc('picker_assign', { p_token: signup.picker_token, p_event_id: ev.id })
    await supabase.from('event_signups').update({ status: 'accepted' }).eq('id', signup.id)
    await supabase.from('messages').insert({ recipient: signup.person_name, from_coord: true, message: msg })
    if (signup.picker_token) {
      const { data: reg } = await supabase.from('registrations').select('email, fname').eq('picker_token', signup.picker_token).single()
      if (reg?.email) {
        fetch('/api/notify-signup-accepted', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fname: reg.fname, email: reg.email, eventName: ev.name, eventDate: ev.date, eventLocation: ev.location, hubUrl: `${window.location.origin}/home/${signup.picker_token}` }),
        }).catch(() => {})
      }
    }
    await refreshSignups()
    setAcceptModal(null)
    setRequestBusy(null)
  }

  async function confirmReject() {
    if (!rejectModal) return
    const { signup, event: ev, message: msg } = rejectModal
    setRequestBusy(signup.id)
    await supabase.from('event_signups').update({ status: 'rejected' }).eq('id', signup.id)
    await supabase.from('messages').insert({ recipient: signup.person_name, from_coord: true, message: msg })
    if (signup.picker_token) {
      const { data: reg } = await supabase.from('registrations').select('email, fname').eq('picker_token', signup.picker_token).single()
      if (reg?.email) {
        fetch('/api/notify-signup-rejected', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fname: reg.fname, email: reg.email, eventName: ev.name, eventDate: ev.date, message: msg, hubUrl: `${window.location.origin}/home/${signup.picker_token}` }),
        }).catch(() => {})
      }
    }
    await refreshSignups()
    setRejectModal(null)
    setRequestBusy(null)
  }

  async function toggleNeedsStaff(e) {
    const { error } = await supabase.from('events').update({ needs_staff: !e.needs_staff }).eq('id', e.id)
    if (error) alert('Update failed: ' + error.message)
  }

  async function markAllNeedsStaff() {
    for (const e of filteredEvents) {
      const { error } = await supabase.from('events').update({ needs_staff: true }).eq('id', e.id)
      if (error) { alert('Update failed: ' + error.message); return }
    }
  }

  async function clearAllNeedsStaff() {
    for (const e of filteredEvents) {
      const { error } = await supabase.from('events').update({ needs_staff: false }).eq('id', e.id)
      if (error) { alert('Update failed: ' + error.message); return }
    }
  }

  async function sendConfirmations(ev) {
    setConfirmSending(true)
    const signupsForEvent = eventSignups.filter(s => s.event_id === ev.id)

    await supabase.from('event_signups')
      .update({ confirmation_status: 'requested' })
      .eq('event_id', ev.id)

    for (const signup of signupsForEvent) {
      await supabase.from('messages').insert({
        recipient: signup.person_name,
        from_coord: true,
        message: `📋 Quick check-in: can you confirm you're still coming to ${ev.name} on ${ev.date}? Visit your hub to confirm or let us know if your plans have changed.`,
      })

      if (signup.picker_token) {
        const { data: reg } = await supabase
          .from('registrations').select('email, fname')
          .eq('picker_token', signup.picker_token).single()

        if (reg?.email) {
          fetch('/api/send-confirmation', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fname: reg.fname,
              email: reg.email,
              eventName: ev.name,
              eventDate: ev.date,
              eventLocation: ev.location,
              hubUrl: `${window.location.origin}/home/${signup.picker_token}`,
            }),
          }).catch(() => {})
        }
      }
    }

    // Refresh signups
    const { data } = await supabase.from('event_signups')
      .select('event_id, person_name, picker_token, confirmation_status')
    if (data) setEventSignups(data)

    setConfirmSending(false)
    setConfirmModal(null)
    setConfirmDone(ev.id)
    setTimeout(() => setConfirmDone(null), 4000)
  }

  function openReview(ev) {
    const assigned = Array.isArray(ev.assigned) ? ev.assigned : []
    const existing = attendanceRecords.filter(a => a.event_id === ev.id)
    const marks = assigned.map(name => {
      const prev = existing.find(a => a.person_name === name)
      return { name, attended: prev ? prev.attended : true, rating: prev?.rating || null }
    })
    setReviewModal({ event: ev, marks })
  }

  function updateMark(name, field, value) {
    setReviewModal(prev => ({
      ...prev,
      marks: prev.marks.map(m => m.name === name ? { ...m, [field]: value } : m),
    }))
  }

  async function saveReview() {
    if (!reviewModal) return
    setReviewSaving(true)
    await supabase.from('event_attendance').upsert(
      reviewModal.marks.map(m => ({
        event_id: reviewModal.event.id,
        person_name: m.name,
        attended: m.attended,
        rating: m.attended ? (m.rating || null) : null,
      })),
      { onConflict: 'event_id,person_name' }
    )
    const { data } = await supabase.from('event_attendance').select('*')
    if (data) setAttendanceRecords(data)
    setReviewSaving(false)
    setReviewModal(null)
  }

  const filteredEvents = events
    .filter(e => !isEventPast(e.date))
    .filter(e => !regionFilter || getParentRegion(e.region) === regionFilter)
    .sort((a, b) => parseEventStartDate(a.date) - parseEventStartDate(b.date))

  function updateForm(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  function formatDateStr(startRaw, endRaw) {
    if (!startRaw) return 'TBD'
    const startDate = new Date(startRaw + 'T12:00:00')
    const startStr = startDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    if (!endRaw || endRaw === startRaw) return startStr
    const endDate = new Date(endRaw + 'T12:00:00')
    if (startDate.getMonth() === endDate.getMonth()) {
      return `${startStr}–${endDate.getDate()}`
    }
    const endStr = endDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    return `${startStr} – ${endStr}`
  }

  function formatTimeStr(raw) {
    if (!raw) return ''
    const [h24, m] = raw.split(':').map(Number)
    const ampm = h24 >= 12 ? 'PM' : 'AM'
    const h = h24 % 12 || 12
    return `${h}:${m < 10 ? '0' : ''}${m} ${ampm}`
  }

  // Parse stored display strings back to input values for pre-populating edit form
  function parseDateToInput(dateStr) {
    if (!dateStr) return ''
    const match = dateStr.match(/(\w{3})\s+(\d+)/)
    if (!match) return ''
    const monthIdx = MONTHS[match[1]]
    if (monthIdx === undefined) return ''
    const year = yearFor(monthIdx, parseInt(match[2]))
    return `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(parseInt(match[2])).padStart(2, '0')}`
  }

  // Parse end date from a range string like "Sat, May 3–4" or "Sat, May 31 – Sun, Jun 1"
  function parseDateEndToInput(dateStr) {
    if (!dateStr || !dateStr.includes('–')) return ''
    const parts = dateStr.split('–')
    const endPart = parts[parts.length - 1].trim()
    // Just a day number like "4"
    const endNum = parseInt(endPart)
    if (!isNaN(endNum) && String(endNum) === endPart) {
      const startMatch = dateStr.match(/(\w{3})\s+(\d+)/)
      if (!startMatch) return ''
      const monthIdx = MONTHS[startMatch[1]]
      if (monthIdx === undefined) return ''
      const year = yearFor(monthIdx, endNum)
      return `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(endNum).padStart(2, '0')}`
    }
    // Full date like "Sun, Jun 1"
    const fullMatch = endPart.match(/(\w{3})\s+(\d+)/)
    if (fullMatch) {
      const monthIdx = MONTHS[fullMatch[1]]
      if (monthIdx === undefined) return ''
      const year = yearFor(monthIdx, parseInt(fullMatch[2]))
      return `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(parseInt(fullMatch[2])).padStart(2, '0')}`
    }
    return ''
  }

  function parseTimeToInput(timeStr) {
    if (!timeStr) return ''
    const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i)
    if (!match) return ''
    let h = parseInt(match[1])
    const m = match[2]
    const ampm = match[3].toUpperCase()
    if (ampm === 'PM' && h !== 12) h += 12
    if (ampm === 'AM' && h === 12) h = 0
    return `${String(h).padStart(2, '0')}:${m}`
  }

  async function addEvent() {
    await supabase.from('events').insert({
      name: form.name || 'New Event',
      date: formatDateStr(form.dateStart, form.dateEnd),
      time: formatTimeStr(form.time) || '9:00 AM',
      location: form.location,
      region: form.region || 'New England',
      sport: form.sport || 'General',
      pay: parseFloat(form.pay) || 20,
      spots: parseInt(form.spots) || 2,
    })
    setShowAdd(false)
    setForm({ name: '', dateStart: '', dateEnd: '', time: '', region: '', location: '', sport: '', pay: '20', spots: '2' })
  }

  function openEdit(ev) {
    setEditForm({
      name: ev.name || '',
      dateStart: parseDateToInput(ev.date),
      dateEnd: parseDateEndToInput(ev.date),
      time: parseTimeToInput(ev.time),
      region: ev.region || '',
      location: ev.location || '',
      sport: ev.sport || '',
      pay: String(ev.pay || '20'),
      spots: String(ev.spots || '2'),
    })
    setEditModal(ev)
  }

  function updateEditForm(field, value) {
    setEditForm(prev => ({ ...prev, [field]: value }))
  }

  async function saveEdit() {
    if (!editModal) return
    await supabase.from('events').update({
      name: editForm.name,
      date: editForm.dateStart ? formatDateStr(editForm.dateStart, editForm.dateEnd) : editModal.date,
      time: editForm.time ? formatTimeStr(editForm.time) : editModal.time,
      region: editForm.region,
      location: editForm.location,
      sport: editForm.sport,
      pay: parseFloat(editForm.pay) || 20,
      spots: parseInt(editForm.spots) || 2,
    }).eq('id', editModal.id)
    setEditModal(null)
  }

  return (
    <div>
      {/* Accept request modal */}
      {acceptModal && (
        <div className={s.overlay} onClick={() => setAcceptModal(null)}>
          <div className={s.overlayCard} style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Accept — {acceptModal.signup.person_name}</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setAcceptModal(null)}>Close</button>
            </div>
            <p style={{ fontSize: 14, color: 'var(--gray-text)', lineHeight: 1.6, margin: '0 0 12px' }}>
              This message will be sent to <strong>{acceptModal.signup.person_name}</strong> and they'll receive an email confirmation.
            </p>
            <textarea
              value={acceptModal.message}
              onChange={e => setAcceptModal(prev => ({ ...prev, message: e.target.value }))}
              style={{ width: '100%', minHeight: 90, padding: '10px 14px', border: '1px solid var(--gray-border)', borderRadius: 8, fontSize: 14, color: 'var(--black)', fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box', outline: 'none', lineHeight: 1.5, marginBottom: 16 }}
            />
            <div className={s.btnRow}>
              <button
                className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`}
                onClick={confirmAccept}
                disabled={requestBusy === acceptModal.signup.id}
              >
                {requestBusy === acceptModal.signup.id ? 'Sending...' : '✓ Confirm & notify'}
              </button>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setAcceptModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Reject request modal */}
      {rejectModal && (
        <div className={s.overlay} onClick={() => setRejectModal(null)}>
          <div className={s.overlayCard} style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Decline — {rejectModal.signup.person_name}</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setRejectModal(null)}>Close</button>
            </div>
            <p style={{ fontSize: 14, color: 'var(--gray-text)', lineHeight: 1.6, margin: '0 0 12px' }}>
              This message will be sent to <strong>{rejectModal.signup.person_name}</strong>.
            </p>
            <textarea
              value={rejectModal.message}
              onChange={e => setRejectModal(prev => ({ ...prev, message: e.target.value }))}
              style={{ width: '100%', minHeight: 100, padding: '10px 14px', border: '1px solid var(--gray-border)', borderRadius: 8, fontSize: 14, color: 'var(--black)', fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box', outline: 'none', lineHeight: 1.5, marginBottom: 16 }}
            />
            <div className={s.btnRow}>
              <button
                className={`${s.btn} ${s.btnSm}`}
                style={{ background: '#fee2e2', color: '#b91c1c', borderColor: '#fca5a5' }}
                onClick={confirmReject}
                disabled={requestBusy === rejectModal.signup.id}
              >
                {requestBusy === rejectModal.signup.id ? 'Sending...' : 'Decline & notify'}
              </button>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setRejectModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Staff application modal */}
      {staffModal && (
        <div className={s.overlay} onClick={() => setStaffModal(null)}>
          <div className={s.overlayCard} style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Staff — {staffModal.event.name}</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setStaffModal(null)}>Close</button>
            </div>
            {staffModalLoading ? (
              <p style={{ fontSize: 14, color: 'var(--gray-text)', padding: '8px 0' }}>Loading...</p>
            ) : staffModal.registrations.length === 0 ? (
              <p style={{ fontSize: 14, color: 'var(--gray-text)' }}>No application data found.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {staffModal.registrations.map(r => (
                  <div key={r.id} style={{ border: '1px solid var(--gray-border)', borderRadius: 12, overflow: 'hidden' }}>
                    <div style={{ background: '#253C32', padding: '12px 16px' }}>
                      <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>{r.fname} {r.lname}</div>
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 }}>{r.region}</div>
                    </div>
                    <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {r.email && <Row label="Email" value={<a href={`mailto:${r.email}`} style={{ color: '#253C32' }}>{r.email}</a>} />}
                      {r.phone && <Row label="Phone" value={r.phone} />}
                      {r.sport && <Row label="Sport" value={r.sport} />}
                      {r.availability && <Row label="Availability" value={Array.isArray(r.availability) ? r.availability.join(', ') : r.availability} />}
                      {r.driving !== undefined && r.driving !== null && <Row label="Has car" value={r.driving ? 'Yes' : 'No'} />}
                      {r.notes && <Row label="Notes" value={r.notes} />}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirm modal */}
      {confirmModal && (
        <div className={s.overlay} onClick={() => !confirmSending && setConfirmModal(null)}>
          <div className={s.overlayCard} style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Send confirmation request</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setConfirmModal(null)}>Close</button>
            </div>
            <p style={{ fontSize: 14, color: 'var(--gray-text)', lineHeight: 1.6, margin: '0 0 16px' }}>
              This will send a message + email to all <strong>{(Array.isArray(confirmModal.assigned) ? confirmModal.assigned : []).length} assigned staff</strong> for <strong>{confirmModal.name}</strong> asking them to confirm attendance from their hub.
            </p>
            <div style={{ background: 'var(--mint)', border: '1px solid rgba(2,200,116,0.2)', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: 'var(--turf)', marginBottom: 20 }}>
              {(Array.isArray(confirmModal.assigned) ? confirmModal.assigned : []).map(name => (
                <div key={name}>· {name}</div>
              ))}
            </div>
            <div className={s.btnRow}>
              <button
                className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`}
                onClick={() => sendConfirmations(confirmModal)}
                disabled={confirmSending}
              >
                {confirmSending ? 'Sending...' : 'Send confirmation request'}
              </button>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setConfirmModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Review modal */}
      {reviewModal && (
        <div className={s.overlay} onClick={() => !reviewSaving && setReviewModal(null)}>
          <div className={s.overlayCard} style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Review — {reviewModal.event.name}</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setReviewModal(null)}>Close</button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--gray-text)', marginBottom: 16, lineHeight: 1.6 }}>
              Mark who showed up and rate their performance. This builds each person's reliability score on the bench.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
              {reviewModal.marks.map(m => (
                <div key={m.name} style={{ border: '1px solid var(--gray-border)', borderRadius: 10, padding: '12px 16px', background: m.attended ? 'var(--mint)' : 'var(--hub-bg)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: m.attended ? 10 : 0 }}>
                    <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--black)' }}>{m.name}</span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => updateMark(m.name, 'attended', true)}
                        style={{ fontSize: 12, fontWeight: 600, padding: '4px 12px', borderRadius: 100, border: '1px solid', cursor: 'pointer', background: m.attended ? 'var(--green)' : 'var(--white)', color: m.attended ? '#fff' : 'var(--gray-text)', borderColor: m.attended ? 'var(--green)' : 'var(--gray-border)' }}
                      >
                        ✓ Showed up
                      </button>
                      <button
                        type="button"
                        onClick={() => updateMark(m.name, 'attended', false)}
                        style={{ fontSize: 12, fontWeight: 600, padding: '4px 12px', borderRadius: 100, border: '1px solid', cursor: 'pointer', background: !m.attended ? '#e74c3c' : 'var(--white)', color: !m.attended ? '#fff' : 'var(--gray-text)', borderColor: !m.attended ? '#e74c3c' : 'var(--gray-border)' }}
                      >
                        ✗ No-show
                      </button>
                    </div>
                  </div>
                  {m.attended && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 12, color: 'var(--gray-text)' }}>Rating (optional):</span>
                      <StarPicker value={m.rating} onChange={v => updateMark(m.name, 'rating', v)} />
                      {m.rating && <span style={{ fontSize: 12, color: '#f59e0b', fontWeight: 600 }}>{m.rating}/5</span>}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className={s.btnRow}>
              <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={saveReview} disabled={reviewSaving}>
                {reviewSaving ? 'Saving...' : 'Save review'}
              </button>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setReviewModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.875rem', flexWrap: 'wrap', gap: 8 }}>
        <span className={s.secTitle} style={{ marginBottom: 0 }}>Upcoming events</span>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {isAdmin ? (
            <select className={s.filterSelect} value={regionFilter} onChange={e => setRegionFilter(e.target.value)}>
              <option value="">All regions</option>
              {Object.keys(REGIONS).map(parent => {
                const count = events.filter(ev => getParentRegion(ev.region) === parent).length
                return count > 0 ? <option key={parent} value={parent}>{parent} ({count})</option> : null
              })}
            </select>
          ) : (
            <span style={{ fontSize: 12, fontWeight: 700, background: '#f0fdf7', color: '#253C32', border: '1px solid rgba(2,200,116,0.3)', borderRadius: 100, padding: '4px 14px' }}>
              {coordRegion}
            </span>
          )}
          <button className={`${s.btn} ${s.btnSm}`} onClick={markAllNeedsStaff}>Mark all</button>
          <button className={`${s.btn} ${s.btnSm}`} onClick={clearAllNeedsStaff}>Clear all</button>
          {isAdmin && (
            <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={() => setShowAdd(true)}>+ Add event</button>
          )}
        </div>
      </div>

      {/* Add event modal */}
      {showAdd && (
        <div className={s.overlay} onClick={() => setShowAdd(false)}>
          <div className={s.overlayCard} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>New event</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setShowAdd(false)}>Close</button>
            </div>
            <div className={s.fieldRow}>
              <div className={s.modalField}><label>Event name</label><input value={form.name} onChange={e => updateForm('name', e.target.value)} placeholder="Newton Hockey Swap" /></div>
            </div>
            <div className={s.fieldRow}>
              <div className={s.modalField}><label>Start date</label><input type="date" value={form.dateStart} onChange={e => updateForm('dateStart', e.target.value)} /></div>
              <div className={s.modalField}><label>End date <span style={{ fontWeight: 400, color: 'var(--gray-text)' }}>(optional)</span></label><input type="date" value={form.dateEnd} onChange={e => updateForm('dateEnd', e.target.value)} min={form.dateStart} /></div>
            </div>
            <div className={s.fieldRow}>
              <div className={s.modalField}><label>Start time</label><input type="time" value={form.time} onChange={e => updateForm('time', e.target.value)} /></div>
              <div className={s.modalField}>
                <label>Region</label>
                <select value={form.region} onChange={e => updateForm('region', e.target.value)}>
                  <option value="">Select region...</option>
                  {Object.entries(REGIONS).map(([parent, subs]) => (
                    <optgroup key={parent} label={parent}>
                      {subs.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>
            <div className={s.fieldRow}>
              <div className={s.modalField}><label>Location</label><input value={form.location} onChange={e => updateForm('location', e.target.value)} placeholder="Newton Ice Arena, MA" /></div>
              <div className={s.modalField}><label>Sport</label><input value={form.sport} onChange={e => updateForm('sport', e.target.value)} placeholder="Hockey" /></div>
            </div>
            <div className={s.fieldRow}>
              <div className={s.modalField}><label>Pay rate ($/hr)</label><input type="number" value={form.pay} onChange={e => updateForm('pay', e.target.value)} placeholder="20" /></div>
              <div className={s.modalField}><label>Spots needed</label><input type="number" value={form.spots} onChange={e => updateForm('spots', e.target.value)} placeholder="2" /></div>
            </div>
            <div className={s.btnRow}>
              <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={addEvent}>Post event</button>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setShowAdd(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit event modal */}
      {editModal && (
        <div className={s.overlay} onClick={() => setEditModal(null)}>
          <div className={s.overlayCard} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Edit event</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setEditModal(null)}>Close</button>
            </div>
            <div className={s.fieldRow}>
              <div className={s.modalField}><label>Event name</label><input value={editForm.name} onChange={e => updateEditForm('name', e.target.value)} /></div>
            </div>
            <div className={s.fieldRow}>
              <div className={s.modalField}><label>Start date</label><input type="date" value={editForm.dateStart} onChange={e => updateEditForm('dateStart', e.target.value)} /></div>
              <div className={s.modalField}><label>End date <span style={{ fontWeight: 400, color: 'var(--gray-text)' }}>(optional)</span></label><input type="date" value={editForm.dateEnd} onChange={e => updateEditForm('dateEnd', e.target.value)} min={editForm.dateStart} /></div>
            </div>
            <div className={s.fieldRow}>
              <div className={s.modalField}><label>Start time</label><input type="time" value={editForm.time} onChange={e => updateEditForm('time', e.target.value)} /></div>
              <div className={s.modalField}>
                <label>Region</label>
                <select value={editForm.region} onChange={e => updateEditForm('region', e.target.value)}>
                  <option value="">Select region...</option>
                  {Object.entries(REGIONS).map(([parent, subs]) => (
                    <optgroup key={parent} label={parent}>
                      {subs.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>
            <div className={s.fieldRow}>
              <div className={s.modalField}><label>Location</label><input value={editForm.location} onChange={e => updateEditForm('location', e.target.value)} /></div>
              <div className={s.modalField}><label>Sport</label><input value={editForm.sport} onChange={e => updateEditForm('sport', e.target.value)} /></div>
            </div>
            <div className={s.fieldRow}>
              <div className={s.modalField}><label>Pay rate ($/hr)</label><input type="number" value={editForm.pay} onChange={e => updateEditForm('pay', e.target.value)} /></div>
              <div className={s.modalField}><label>Spots needed</label><input type="number" value={editForm.spots} onChange={e => updateEditForm('spots', e.target.value)} /></div>
            </div>
            <div className={s.btnRow}>
              <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={saveEdit}>Save changes</button>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setEditModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {!filteredEvents.length && <div className={s.empty}>{regionFilter ? 'No events in this region.' : 'No events yet.'}</div>}

      {filteredEvents.map(e => {
        const assigned = Array.isArray(e.assigned) ? e.assigned : []
        const filled = assigned.length >= e.spots
        const past = isEventPast(e.date)
        const signupsForEvent = eventSignups.filter(s => s.event_id === e.id)
        // Pending = status is 'pending', OR (no status column) person not yet in assigned array
        const pendingSignups = signupsForEvent.filter(s =>
          s.status === 'pending' || (s.status == null && !assigned.includes(s.person_name))
        )
        const acceptedSignups = signupsForEvent.filter(s =>
          s.status === 'accepted' || (s.status == null && assigned.includes(s.person_name))
        )
        const hasSignups = acceptedSignups.length > 0
        const alreadyReviewed = attendanceRecords.some(a => a.event_id === e.id)
        const requestsOpen = expandedRequestsId === e.id

        return (
          <div key={e.id} className={s.eventCard} style={{ opacity: past ? 0.85 : 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <div className={s.eventName}>{e.name}</div>
                  {past && <span style={{ fontSize: 10, fontWeight: 700, background: '#f3f4f6', color: '#6b7280', borderRadius: 100, padding: '2px 8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Past</span>}
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#253C32', marginBottom: 5, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 14 }}>📅</span>
                  {e.date}
                  {e.time && <span style={{ fontWeight: 400, color: '#888', fontSize: 13 }}>&middot; {e.time}</span>}
                </div>
                <div className={s.eventMeta}>
                  <span>{e.location}</span>
                  <span>{e.region}</span>
                  <span>${e.pay}/hr &middot; {e.spots} spots</span>
                </div>
                <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {assigned.length > 0 ? assigned.map(name => {
                    const signup = acceptedSignups.find(s => s.person_name === name)
                    const cs = signup?.confirmation_status
                    const dot = cs === 'confirmed' ? { color: '#02c874', title: 'Confirmed' }
                      : cs === 'declined' ? { color: '#e74c3c', title: 'Declined' }
                      : cs === 'requested' ? { color: '#f59e0b', title: 'Pending response' }
                      : null
                    return (
                      <span key={name} className={s.assignChip} title={dot?.title || ''}>
                        {name}
                        {dot && <span style={{ marginLeft: 4, color: dot.color, fontWeight: 700 }}>●</span>}
                      </span>
                    )
                  }) : <span style={{ fontSize: 11, color: 'var(--gray-text)' }}>No staff assigned yet</span>}
                </div>
                {hasSignups && cs_legend(acceptedSignups)}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span className={`${s.badge} ${filled ? s.bConfirmed : s.bOpen}`}>
                    {assigned.length}/{e.spots} filled
                  </span>
                  <button
                    className={`${s.btn} ${s.btnSm}`}
                    onClick={() => openEdit(e)}
                    title="Edit event details"
                    style={{ fontSize: 11 }}
                  >
                    ✎ Edit
                  </button>
                </div>
                {!past && assigned.length === 0 && (
                  <button
                    className={`${s.btn} ${s.btnSm} ${e.needs_staff ? s.btnSuccess : ''}`}
                    onClick={() => toggleNeedsStaff(e)}
                    title={e.needs_staff ? 'Click to close staffing' : 'Click to open for staffing'}
                  >
                    {e.needs_staff ? '✓ Open for staffing' : 'Needs staff?'}
                  </button>
                )}
                {pendingSignups.length > 0 && (
                  <button
                    onClick={() => setExpandedRequestsId(requestsOpen ? null : e.id)}
                    style={{
                      fontSize: 12, fontWeight: 700, padding: '5px 12px', borderRadius: 8, cursor: 'pointer', transition: 'all 0.15s',
                      background: requestsOpen ? '#fef3c7' : '#fffbeb',
                      color: '#92400e',
                      border: '1px solid #fcd34d',
                    }}
                  >
                    ⏳ Requested ({pendingSignups.length})
                  </button>
                )}
                {!past && assigned.length > 0 && (
                  <button
                    className={`${s.btn} ${s.btnSm} ${s.btnSuccess}`}
                    onClick={() => openStaffModal(e)}
                    title="View assigned staff applications"
                  >
                    ✓ Event staffed
                  </button>
                )}
                {past && assigned.length > 0 && (
                  <button
                    className={`${s.btn} ${s.btnSm} ${alreadyReviewed ? '' : s.btnPrimary}`}
                    onClick={() => openReview(e)}
                    title="Mark attendance and rate staff"
                  >
                    {alreadyReviewed ? '✎ Edit review' : '⭐ Review staff'}
                  </button>
                )}
              </div>
            </div>

            {/* Expandable pending requests panel */}
            {requestsOpen && pendingSignups.length > 0 && (
              <div style={{ marginTop: 14, borderTop: '2px solid #fcd34d', paddingTop: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#92400e', marginBottom: 10 }}>
                  Pending requests — {e.name}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {pendingSignups.map(signup => (
                    <div key={signup.id} style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 10, padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, color: '#253C32', marginBottom: 4 }}>{signup.person_name}</div>
                        {Array.isArray(signup.schedule) && signup.schedule.length > 0 && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            {signup.schedule.map((sh, i) => (
                              <div key={i} style={{ fontSize: 12, color: '#777', display: 'flex', gap: 8 }}>
                                <span style={{ fontWeight: 600, color: '#253C32', minWidth: 160 }}>{sh.day}</span>
                                <span>{sh.start} – {sh.end}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                        <button
                          onClick={() => setAcceptModal({
                            signup,
                            event: e,
                            message: `Great news, ${signup.person_name.split(' ')[0]}! We're so excited to have you working with us at ${e.name} on ${e.date}. We'll be in touch with all the details before the event. See you there! 🎉`,
                          })}
                          disabled={requestBusy === signup.id}
                          style={{ fontSize: 13, fontWeight: 700, padding: '7px 16px', borderRadius: 8, border: '1px solid #02c874', background: '#02c874', color: '#fff', cursor: 'pointer' }}
                        >
                          ✓ Accept
                        </button>
                        <button
                          onClick={() => setRejectModal({
                            signup,
                            event: e,
                            message: `Hey ${signup.person_name.split(' ')[0]}, thanks for requesting to work this weekend! Unfortunately we don't need any additional help at ${e.name}. Are there any other weekends you're available? We'd love to find a good fit for you.`,
                          })}
                          disabled={requestBusy === signup.id}
                          style={{ fontSize: 13, fontWeight: 700, padding: '7px 16px', borderRadius: 8, border: '1px solid #fca5a5', background: '#fff', color: '#e74c3c', cursor: 'pointer' }}
                        >
                          ✗ Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div style={{ display: 'flex', gap: 8, fontSize: 13 }}>
      <span style={{ fontWeight: 600, color: '#555', minWidth: 90, flexShrink: 0 }}>{label}</span>
      <span style={{ color: '#1a1a1a' }}>{value}</span>
    </div>
  )
}

function cs_legend(signups) {
  const confirmed = signups.filter(s => s.confirmation_status === 'confirmed').length
  const declined = signups.filter(s => s.confirmation_status === 'declined').length
  const pending = signups.filter(s => s.confirmation_status === 'requested').length
  if (!confirmed && !declined && !pending) return null
  return (
    <div style={{ display: 'flex', gap: 10, marginTop: 6, fontSize: 11, color: 'var(--gray-text)' }}>
      {confirmed > 0 && <span style={{ color: '#02c874', fontWeight: 600 }}>● {confirmed} confirmed</span>}
      {pending > 0 && <span style={{ color: '#f59e0b', fontWeight: 600 }}>● {pending} pending</span>}
      {declined > 0 && <span style={{ color: '#e74c3c', fontWeight: 600 }}>● {declined} declined</span>}
    </div>
  )
}
