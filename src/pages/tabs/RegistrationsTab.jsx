import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import { acceptMessage } from '../../lib/messageTemplates'
import s from '../HubPage.module.css'

export default function RegistrationsTab({ registrations }) {
  const [acceptModal, setAcceptModal] = useState(null) // { id, name, firstName }
  const [acceptMsg, setAcceptMsg] = useState('')
  const [search, setSearch] = useState('')

  const pending = registrations.filter(r => r.status === 'pending')

  // Filter by search
  const filtered = pending.filter(r => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    const name = `${r.fname} ${r.lname}`.toLowerCase()
    return name.includes(q) || (r.email && r.email.toLowerCase().includes(q)) || (r.region && r.region.toLowerCase().includes(q))
  })

  function openAccept(reg) {
    const name = `${reg.fname} ${reg.lname}`
    setAcceptModal({ id: reg.id, name, firstName: reg.fname, email: reg.email, pickerToken: reg.picker_token })
    setAcceptMsg(acceptMessage(reg.fname))
  }

  async function confirmAccept() {
    if (!acceptModal) return

    // Generate picker_token if not yet set (needed for inbox link)
    let token = acceptModal.pickerToken
    if (!token) {
      token = crypto.randomUUID()
      await supabase.from('registrations').update({ picker_token: token }).eq('id', acceptModal.id)
    }

    await Promise.all([
      supabase.from('registrations').update({ status: 'accepted' }).eq('id', acceptModal.id),
      acceptMsg.trim() && supabase.from('messages').insert({
        recipient: acceptModal.name,
        from_coord: true,
        message: acceptMsg.trim(),
      }),
    ])

    // Send acceptance email with inbox link (fire-and-forget)
    if (acceptMsg.trim()) {
      const inboxUrl = `${window.location.origin}/inbox/${token}`
      fetch('/api/send-accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fname: acceptModal.firstName,
          email: acceptModal.email,
          message: acceptMsg.trim(),
          inboxUrl,
        }),
      }).catch(() => {})
    }

    setAcceptModal(null)
  }

  async function decline(id) {
    await supabase.from('registrations').update({ status: 'declined' }).eq('id', id)
  }

  return (
    <div>
      <div style={{ fontSize: 13, color: 'var(--gray-text)', marginBottom: '1rem' }}>
        New submissions from the staff registration form. Review and accept candidates to build your bench.
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <input
          className={s.searchInput}
          type="text"
          placeholder="Search by name, email, or region..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Accept modal */}
      {acceptModal && (
        <div className={s.modalWrap}>
          <div className={s.modalInner}>
            <div className={s.modalHeader}>
              <h3>Accept {acceptModal.firstName} to bench</h3>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setAcceptModal(null)}>Close</button>
            </div>
            <div style={{ fontSize: 13, color: 'var(--gray-text)', marginBottom: '1rem' }}>
              Accept <strong style={{ color: 'var(--black)' }}>{acceptModal.name}</strong> to the bench. Edit the confirmation message below if needed.
            </div>
            <div className={s.modalField}>
              <label>Confirmation message</label>
              <textarea value={acceptMsg} onChange={e => setAcceptMsg(e.target.value)} rows={4} />
            </div>
            <div className={s.btnRow}>
              <button className={`${s.btn} ${s.btnSm} ${s.btnSuccess}`} onClick={confirmAccept}>Accept &amp; send message</button>
              <button className={`${s.btn} ${s.btnSm}`} onClick={() => setAcceptModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className={s.card}>
        {!pending.length && <div className={s.empty}>No pending registrations. All caught up!</div>}
        {pending.length > 0 && !filtered.length && <div className={s.empty}>No results for "{search}"</div>}
        {filtered.map(r => {
          const name = `${r.fname} ${r.lname}`
          const sports = Array.isArray(r.sports) ? r.sports.join(', ') : r.sports

          return (
            <div key={r.id} className={s.personRow}>
              <div className={s.personInfo}>
                <div className={s.personName}>{name}<span className={`${s.badge} ${s.bPending}`} style={{ marginLeft: 8 }}>Pending</span></div>
                <div className={s.personDetail}>
                  {[r.region, sports, r.email, r.phone].filter(Boolean).join(' \u00B7 ')}
                </div>
                {(r.zip_code || r.availability || r.driving_distance) && (
                  <div className={s.personDetail}>
                    {[
                      r.zip_code && `Zip: ${r.zip_code}`,
                      r.availability,
                      r.driving_distance && `Drives ${r.driving_distance.toLowerCase()}`,
                      r.sold_online && `Sold online: ${r.sold_online}`,
                    ].filter(Boolean).join(' \u00B7 ')}
                  </div>
                )}
                {r.sports_background && (
                  <div className={s.personDetail} style={{ fontStyle: 'italic', marginTop: 2 }}>
                    &ldquo;{r.sports_background}&rdquo;
                  </div>
                )}
                {r.referral_source && (
                  <div className={s.personDetail}>Heard about us: {r.referral_source}</div>
                )}
              </div>
              <div className={s.personActions}>
                <button className={`${s.btn} ${s.btnSm} ${s.btnSuccess}`} onClick={() => openAccept(r)}>Accept</button>
                <button className={`${s.btn} ${s.btnSm} ${s.btnDanger}`} onClick={() => decline(r.id)}>Decline</button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
