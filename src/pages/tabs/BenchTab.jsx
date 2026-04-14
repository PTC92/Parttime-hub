import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../supabaseClient'
import { REGIONS, getParentRegion } from '../../constants/regions'
import { useMessages } from '../../hooks/useMessages'
import { assignMessage } from '../../lib/messageTemplates'
import s from '../HubPage.module.css'

function MessageModal({ name, email, pickerToken, onClose }) {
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

    // Notify applicant via email (fire-and-forget)
    if (email && pickerToken) {
      const inboxUrl = `${window.location.origin}/inbox/${pickerToken}`
      fetch('/api/notify-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: email,
          fromName: 'SidelineSwap',
          message: msg,
          chatUrl: inboxUrl,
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
              <div className={s.msgSender}>{m.from_coord ? 'You' : name}</div>
              <div className={`${s.msg} ${m.from_coord ? s.msgCoord : s.msgStaff}`}>{m.message}</div>
            </div>
          ))}
        </div>
        <div className={s.msgInputRow}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && send()}
            placeholder="Type a message..."
          />
          <button className={`${s.btn} ${s.btnPrimary} ${s.btnSm}`} onClick={send}>Send</button>
        </div>
      </div>
    </div>
  )
}

export default function BenchTab({ registrations, events }) {
  const confirmed = registrations.filter(r => r.status === 'accepted')
  const [msgTarget, setMsgTarget] = useState(null) // { name, email, pickerToken }
  const [assignModal, setAssignModal] = useState(null) // { name, firstName }
  const [assignEventId, setAssignEventId] = useState('')
  const [assignMsg, setAssignMsg] = useState('')
  const [regionFilter, setRegionFilter] = useState('')
  const [pickerLink, setPickerLink] = useState(null) // { name, url }
  const [pickerCopied, setPickerCopied] = useState(false)
  const [search, setSearch] = useState('')

  const regions = new Set(confirmed.map(r => getParentRegion(r.region)))
  const staffedEvents = events.filter(e => Array.isArray(e.assigned) && e.assigned.length > 0).length

  // Filter by search
  const searched = confirmed.filter(r => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    const name = `${r.fname} ${r.lname}`.toLowerCase()
    return name.includes(q) || (r.email && r.email.toLowerCase().includes(q)) || (r.region && r.region.toLowerCase().includes(q))
  })

  // Group by parent region
  const grouped = {}
  searched.forEach(r => {
    const parent = getParentRegion(r.region)
    if (!grouped[parent]) grouped[parent] = []
    grouped[parent].push(r)
  })

  // Filter to selected region
  const visibleRegions = regionFilter
    ? Object.keys(REGIONS).filter(p => p === regionFilter)
    : Object.keys(REGIONS)

  function openAssign(reg) {
    const name = `${reg.fname} ${reg.lname}`
    const parentRegion = getParentRegion(reg.region)
    const regionEvents = events.filter(e => e.region === parentRegion)
    setAssignModal({ name, firstName: reg.fname, parentRegion })
    if (regionEvents.length) {
      setAssignEventId(String(regionEvents[0].id))
      const ev = regionEvents[0]
      setAssignMsg(assignMessage(reg.fname, ev.name, ev.date, ev.time))
    }
  }

  function onEventChange(eid) {
    setAssignEventId(eid)
    const ev = events.find(e => String(e.id) === eid)
    if (ev && assignModal) {
      setAssignMsg(assignMessage(assignModal.firstName, ev.name, ev.date, ev.time))
    }
  }

  async function confirmAssign() {
    if (!assignModal || !assignEventId) return
    await Promise.all([
      supabase.rpc('assign_staff', { event_id: parseInt(assignEventId), staff_name: assignModal.name }),
      assignMsg.trim() && supabase.from('messages').insert({
        recipient: assignModal.name,
        from_coord: true,
        message: assignMsg.trim(),
      }),
    ])
    setAssignModal(null)
  }

  async function sendPickerLink(reg) {
    const name = `${reg.fname} ${reg.lname}`
    setPickerCopied(false)

    // If they already have a token, reuse it
    if (reg.picker_token) {
      const url = `${window.location.origin}/pick-events/${reg.picker_token}`
      setPickerLink({ name, url })
      return
    }

    // Generate a new token
    const token = crypto.randomUUID()
    const { error } = await supabase
      .from('registrations')
      .update({ picker_token: token })
      .eq('id', reg.id)

    if (error) {
      alert('Could not generate link. Please try again.')
      return
    }

    const url = `${window.location.origin}/pick-events/${token}`
    setPickerLink({ name, url })
  }

  function copyPickerLink() {
    if (!pickerLink) return
    navigator.clipboard.writeText(pickerLink.url)
    setPickerCopied(true)
    setTimeout(() => setPickerCopied(false), 2000)
  }

  return (
    <div>
      <div className={s.statGrid}>
        <div className={s.statCard}><div className={s.statLabel}>On the bench</div><div className={s.statVal}>{confirmed.length}</div></div>
        <div className={s.statCard}><div className={s.statLabel}>Regions covered</div><div className={s.statVal}>{regions.size}</div></div>
        <div className={s.statCard}><div className={s.statLabel}>Events staffed</div><div className={s.statVal}>{staffedEvents}</div></div>
      </div>

      {/* Assign modal */}
      {assignModal && (
        <div className={s.modalWrap}>
          <div className={s.modalInner}>
            <div className={s.modalHeader}>
              <h3>Assign {assignModal.firstName} to event</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setAssignModal(null)}>Close</button>
            </div>
            <div className={s.modalField}>
              <label>Select event — {assignModal.parentRegion}</label>
              <select value={assignEventId} onChange={e => onEventChange(e.target.value)}>
                {events.filter(e => e.region === assignModal.parentRegion).map(ev => {
                  const filled = Array.isArray(ev.assigned) ? ev.assigned.length : 0
                  return <option key={ev.id} value={ev.id}>{ev.name} &mdash; {ev.date} ({filled}/{ev.spots} filled)</option>
                })}
              </select>
            </div>
            <div className={s.modalField}>
              <label>Message to staff</label>
              <textarea value={assignMsg} onChange={e => setAssignMsg(e.target.value)} rows={5} />
            </div>
            <div className={s.btnRow}>
              <button className={`${s.btn} ${s.btnSm} ${s.btnSuccess}`} onClick={confirmAssign}>Assign &amp; send message</button>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setAssignModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Picker link modal */}
      {pickerLink && (
        <div className={s.overlay} onClick={() => setPickerLink(null)}>
          <div className={s.overlayCard} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Event Picker Link</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setPickerLink(null)}>Close</button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--gray-text)', marginBottom: 12, lineHeight: 1.6 }}>
              Send this link to <strong>{pickerLink.name}</strong>. They'll see events in their region and can sign up directly.
            </p>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                readOnly
                value={pickerLink.url}
                style={{
                  flex: 1, padding: '8px 10px', fontSize: 12, border: '1px solid var(--gray-border)',
                  borderRadius: 8, background: 'var(--hub-bg)', color: 'var(--black)', outline: 'none',
                  fontFamily: 'monospace',
                }}
                onClick={e => e.target.select()}
              />
              <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={copyPickerLink}>
                {pickerCopied ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Message modal */}
      {msgTarget && <MessageModal name={msgTarget.name} email={msgTarget.email} pickerToken={msgTarget.pickerToken} onClose={() => setMsgTarget(null)} />}

      <div style={{ marginBottom: '0.75rem' }}>
        <input
          className={s.searchInput}
          type="text"
          placeholder="Search by name, email, or region..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.875rem' }}>
        <span className={s.secTitle} style={{ marginBottom: 0 }}>Staff by region</span>
        <select
          className={s.filterSelect}
          value={regionFilter}
          onChange={e => setRegionFilter(e.target.value)}
        >
          <option value="">All regions ({confirmed.length})</option>
          {Object.keys(REGIONS).map(parent => {
            const count = grouped[parent] ? grouped[parent].length : 0
            return (
              <option key={parent} value={parent}>{parent} ({count})</option>
            )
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
                const eventsWorked = events.filter(e => Array.isArray(e.assigned) && e.assigned.includes(name)).length

                return (
                  <div key={r.id} className={s.personRow}>
                    <div className={s.personInfo}>
                      <div className={s.personName}>{name}</div>
                      <div className={s.personDetail}>
                        {[r.region, sports, r.email, r.phone].filter(Boolean).join(' \u00B7 ')}
                      </div>
                      <div className={s.personDetail}>
                        {[
                          r.availability,
                          r.driving_distance && `Drives ${r.driving_distance.toLowerCase()}`,
                          `${eventsWorked} event${eventsWorked !== 1 ? 's' : ''} assigned`,
                        ].filter(Boolean).join(' \u00B7 ')}
                      </div>
                    </div>
                    <div className={s.personActions}>
                      <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={() => sendPickerLink(r)}>Send event picker</button>
                      <button className={`${s.btn} ${s.btnSm} ${s.btnSuccess}`} onClick={() => openAssign(r)}>Assign to event</button>
                      <button className={`${s.btn} ${s.btnSm}`} onClick={() => setMsgTarget({ name, email: r.email, pickerToken: r.picker_token })}>Message</button>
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
