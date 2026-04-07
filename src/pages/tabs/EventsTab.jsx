import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import { REGIONS } from '../../constants/regions'
import s from '../HubPage.module.css'

export default function EventsTab({ events }) {
  const [showAdd, setShowAdd] = useState(false)
  const [regionFilter, setRegionFilter] = useState('')
  const [form, setForm] = useState({
    name: '', date: '', time: '', region: '', location: '', sport: '', pay: '20', spots: '2',
  })

  const filteredEvents = regionFilter
    ? events.filter(e => e.region === regionFilter)
    : events

  function updateForm(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function addEvent() {
    const dateVal = form.date
    const dateStr = dateVal
      ? new Date(dateVal + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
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
      date: dateStr,
      time: timeStr,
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.875rem', flexWrap: 'wrap', gap: 8 }}>
        <span className={s.secTitle} style={{ marginBottom: 0 }}>Upcoming events</span>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select
            className={s.filterSelect}
            value={regionFilter}
            onChange={e => setRegionFilter(e.target.value)}
          >
            <option value="">All regions ({events.length})</option>
            {Object.keys(REGIONS)
              .map(parent => {
                const count = events.filter(ev => ev.region === parent).length
                return count > 0 ? (
                  <option key={parent} value={parent}>{parent} ({count})</option>
                ) : null
              })
            }
          </select>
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
              <div className={s.modalField}>
                <label>Event name</label>
                <input value={form.name} onChange={e => updateForm('name', e.target.value)} placeholder="Newton Hockey Swap" />
              </div>
              <div className={s.modalField}>
                <label>Date</label>
                <input type="date" value={form.date} onChange={e => updateForm('date', e.target.value)} />
              </div>
            </div>
            <div className={s.fieldRow}>
              <div className={s.modalField}>
                <label>Start time</label>
                <input type="time" value={form.time} onChange={e => updateForm('time', e.target.value)} />
              </div>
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
              <div className={s.modalField}>
                <label>Location</label>
                <input value={form.location} onChange={e => updateForm('location', e.target.value)} placeholder="Newton Ice Arena, MA" />
              </div>
              <div className={s.modalField}>
                <label>Sport</label>
                <input value={form.sport} onChange={e => updateForm('sport', e.target.value)} placeholder="Hockey" />
              </div>
            </div>
            <div className={s.fieldRow}>
              <div className={s.modalField}>
                <label>Pay rate ($/hr)</label>
                <input type="number" value={form.pay} onChange={e => updateForm('pay', e.target.value)} placeholder="20" />
              </div>
              <div className={s.modalField}>
                <label>Spots needed</label>
                <input type="number" value={form.spots} onChange={e => updateForm('spots', e.target.value)} placeholder="2" />
              </div>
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

        return (
          <div key={e.id} className={s.eventCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div style={{ flex: 1 }}>
                <div className={s.eventName}>{e.name}</div>
                <div className={s.eventMeta}>
                  <span>{e.date} &middot; {e.time}</span>
                  <span>{e.location}</span>
                  <span>{e.region}</span>
                  <span>${e.pay}/hr &middot; {e.spots} spots</span>
                </div>
                <div style={{ marginTop: 4 }}>
                  {assigned.length > 0
                    ? assigned.map(a => <span key={a} className={s.assignChip}>{a}</span>)
                    : <span style={{ fontSize: 11, color: 'var(--gray-text)' }}>No staff assigned yet</span>
                  }
                </div>
              </div>
              <span className={`${s.badge} ${filled ? s.bConfirmed : s.bOpen}`}>
                {assigned.length}/{e.spots} filled
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
