import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import { getParentRegion } from '../../constants/regions'
import s from '../HubPage.module.css'

export default function PayTrackerTab({ payLog, registrations, events, coordRegion = null }) {
  const [showLog, setShowLog] = useState(false)
  const [logForm, setLogForm] = useState({ person: '', eventId: '', hours: '', rate: '20' })

  const confirmed = registrations
    .filter(r => r.status === 'accepted')
    .filter(r => !coordRegion || getParentRegion(r.region) === coordRegion)

  const regionEvents = coordRegion
    ? events.filter(e => getParentRegion(e.region) === coordRegion)
    : events

  const confirmedNames = new Set(confirmed.map(r => `${r.fname} ${r.lname}`))
  const filteredPayLog = coordRegion
    ? payLog.filter(p => confirmedNames.has(p.person))
    : payLog

  const totalHours = filteredPayLog.reduce((sum, p) => sum + parseFloat(p.hours), 0)
  const totalPaid = filteredPayLog.reduce((sum, p) => sum + parseFloat(p.total), 0)
  const staffPaid = new Set(filteredPayLog.map(p => p.person)).size

  function openLog() {
    setLogForm({
      person: confirmed.length ? `${confirmed[0].fname} ${confirmed[0].lname}` : '',
      eventId: regionEvents.length ? String(regionEvents[0].id) : '',
      hours: '',
      rate: '20',
    })
    setShowLog(true)
  }

  async function logHours() {
    const ev = regionEvents.find(e => String(e.id) === logForm.eventId)
    const hours = parseFloat(logForm.hours) || 0
    const rate = parseFloat(logForm.rate) || 20
    if (!logForm.person || !ev || !hours) return

    await supabase.from('pay_log').insert({
      person: logForm.person,
      event_name: ev.name,
      hours,
      rate,
      total: hours * rate,
    })

    setShowLog(false)
  }

  return (
    <div>
      <div className={s.statGrid}>
        <div className={s.statCard}><div className={s.statLabel}>Total hours</div><div className={s.statVal}>{totalHours.toFixed(1)}</div></div>
        <div className={s.statCard}><div className={s.statLabel}>Total paid out</div><div className={s.statVal}>${totalPaid.toFixed(0)}</div></div>
        <div className={s.statCard}><div className={s.statLabel}>Staff paid</div><div className={s.statVal}>{staffPaid}</div></div>
      </div>

      {/* Log hours modal */}
      {showLog && (
        <div className={s.overlay} onClick={() => setShowLog(false)}>
          <div className={s.overlayCard} onClick={e => e.stopPropagation()}>
            <div className={s.modalHeader}>
              <h3>Log hours</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setShowLog(false)}>Close</button>
            </div>
            <div className={s.modalField}>
              <label>Staff member</label>
              <select value={logForm.person} onChange={e => setLogForm(prev => ({ ...prev, person: e.target.value }))}>
                {confirmed.length
                  ? confirmed.map(r => {
                      const name = `${r.fname} ${r.lname}`
                      return <option key={r.id} value={name}>{name}</option>
                    })
                  : <option value="">No confirmed staff yet</option>
                }
              </select>
            </div>
            <div className={s.modalField}>
              <label>Event</label>
              <select value={logForm.eventId} onChange={e => setLogForm(prev => ({ ...prev, eventId: e.target.value }))}>
                {regionEvents.map(ev => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
              </select>
            </div>
            <div className={s.fieldRow}>
              <div className={s.modalField}>
                <label>Hours worked</label>
                <input type="number" value={logForm.hours} onChange={e => setLogForm(prev => ({ ...prev, hours: e.target.value }))} placeholder="6" />
              </div>
              <div className={s.modalField}>
                <label>Pay rate ($/hr)</label>
                <input type="number" value={logForm.rate} onChange={e => setLogForm(prev => ({ ...prev, rate: e.target.value }))} placeholder="20" />
              </div>
            </div>
            <div className={s.btnRow}>
              <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={logHours}>Save</button>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setShowLog(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className={s.card}>
        <div className={s.hoursHeader}>
          <span className={s.secTitle} style={{ marginBottom: 0 }}>Staff member</span>
          <span className={s.secTitle} style={{ marginBottom: 0 }}>Event</span>
          <span className={s.secTitle} style={{ marginBottom: 0 }}>Hours</span>
          <span className={s.secTitle} style={{ marginBottom: 0 }}>Total</span>
        </div>
        {!filteredPayLog.length && (
          <div className={s.empty}>No hours logged yet. Use &ldquo;+ Log hours&rdquo; to add entries.</div>
        )}
        {filteredPayLog.map(p => (
          <div key={p.id} className={s.hoursRow}>
            <div style={{ fontWeight: 500 }}>{p.person}</div>
            <div style={{ color: 'var(--gray-text)', fontSize: 12 }}>{p.event_name}</div>
            <div>{parseFloat(p.hours)}h</div>
            <div>${parseFloat(p.total).toFixed(0)}</div>
          </div>
        ))}
      </div>

      <div className={s.btnRow}>
        <button className={`${s.btn} ${s.btnSm}`} onClick={openLog}>+ Log hours</button>
      </div>
    </div>
  )
}
