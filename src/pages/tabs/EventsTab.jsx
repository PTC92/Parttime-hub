import { useState, useEffect } from 'react'
import { supabase } from '../../supabaseClient'
import { REGIONS, getParentRegion } from '../../constants/regions'
import s from '../HubPage.module.css'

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
  const year = new Date().getFullYear()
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
  return new Date(new Date().getFullYear(), monthIdx, parseInt(day))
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

export default function EventsTab({ events }) {
  const [showAdd, setShowAdd] = useState(false)
  const [regionFilter, setRegionFilter] = useState('')
  const [form, setForm] = useState({
    name: '', date: '', time: '', region: '', location: '', sport: '', pay: '20', spots: '2',
  })

  // Signups & attendance data
  const [eventSignups, setEventSignups] = useState([])
  const [attendanceRecords, setAttendanceRecords] = useState([])

  // Confirmation modal
  const [confirmModal, setConfirmModal] = useState(null) // event
  const [confirmSending, setConfirmSending] = useState(false)
  const [confirmDone, setConfirmDone] = useState(null) // event id

  // Review modal
  const [reviewModal, setReviewModal] = useState(null) // { event, marks }
  const [reviewSaving, setReviewSaving] = useState(false)

  useEffect(() => {
    supabase.from('event_signups').select('event_id, person_name, picker_token, confirmation_status')
      .then(({ data }) => { if (data) setEventSignups(data) })
    supabase.from('event_attendance').select('*')
      .then(({ data }) => { if (data) setAttendanceRecords(data) })
  }, [events])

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

  async function addEvent() {
    const dateStr = form.date
      ? new Date(form.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
      : 'TBD'

    let timeStr = '9:00 AM'
    if (form.time) {
      const [h24, m] = form.time.split(':').map(Number)
      const ampm = h24 >= 12 ? 'PM' : 'AM'
      const h = h24 % 12 || 12
      timeStr = `${h}:${m < 10 ? '0' : ''}${m} ${ampm}`
    }

    await supabase.from('events').insert({
      name: form.name || 'New Event',
      date: dateStr, time: timeStr,
      location: form.location,
      region: form.region || 'New England',
      sport: form.sport || 'General',
      pay: parseFloat(form.pay) || 20,
      spots: parseInt(form.spots) || 2,
    })

    setShowAdd(false)
    setForm({ name: '', date: '', time: '', region: '', location: '', sport: '', pay: '20', spots: '2' })
  }

  return (
    <div>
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
          <select className={s.filterSelect} value={regionFilter} onChange={e => setRegionFilter(e.target.value)}>
            <option value="">All regions ({events.length})</option>
            {Object.keys(REGIONS).map(parent => {
              const count = events.filter(ev => getParentRegion(ev.region) === parent).length
              return count > 0 ? <option key={parent} value={parent}>{parent} ({count})</option> : null
            })}
          </select>
          <button className={`${s.btn} ${s.btnSm}`} onClick={markAllNeedsStaff}>Mark all</button>
          <button className={`${s.btn} ${s.btnSm}`} onClick={clearAllNeedsStaff}>Clear all</button>
          <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={() => setShowAdd(true)}>+ Add event</button>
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
              <div className={s.modalField}><label>Date</label><input type="date" value={form.date} onChange={e => updateForm('date', e.target.value)} /></div>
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

      {!filteredEvents.length && <div className={s.empty}>{regionFilter ? 'No events in this region.' : 'No events yet.'}</div>}

      {filteredEvents.map(e => {
        const assigned = Array.isArray(e.assigned) ? e.assigned : []
        const filled = assigned.length >= e.spots
        const past = isEventPast(e.date)
        const signupsForEvent = eventSignups.filter(s => s.event_id === e.id)
        const hasSignups = signupsForEvent.length > 0
        const alreadyReviewed = attendanceRecords.some(a => a.event_id === e.id)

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
                    const signup = signupsForEvent.find(s => s.person_name === name)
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
                {hasSignups && cs_legend(signupsForEvent)}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                <span className={`${s.badge} ${filled ? s.bConfirmed : s.bOpen}`}>
                  {assigned.length}/{e.spots} filled
                </span>
                {!past && (
                  <button
                    className={`${s.btn} ${s.btnSm} ${e.needs_staff ? s.btnSuccess : ''}`}
                    onClick={() => toggleNeedsStaff(e)}
                    title={e.needs_staff ? 'Click to close staffing' : 'Click to open for staffing'}
                  >
                    {e.needs_staff ? '✓ Open for staffing' : 'Needs staff?'}
                  </button>
                )}
                {!past && assigned.length > 0 && (
                  <button
                    className={`${s.btn} ${s.btnSm}`}
                    onClick={() => setConfirmModal(e)}
                    disabled={confirmDone === e.id}
                    title="Ask assigned staff to confirm attendance"
                  >
                    {confirmDone === e.id ? '✓ Sent!' : '📋 Confirm staff'}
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
          </div>
        )
      })}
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
