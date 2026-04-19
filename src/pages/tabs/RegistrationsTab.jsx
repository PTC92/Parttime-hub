import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import { getParentRegion } from '../../constants/regions'
import { acceptMessage } from '../../lib/messageTemplates'
import s from '../HubPage.module.css'

export default function RegistrationsTab({ registrations, coordRegion = null }) {
  const [acceptModal, setAcceptModal] = useState(null)
  const [viewModal, setViewModal] = useState(null) // full application view
  const [acceptMsg, setAcceptMsg] = useState('')
  const [search, setSearch] = useState('')

  const pending = registrations.filter(r => {
    if (r.status !== 'pending') return false
    if (coordRegion) return getParentRegion(r.region) === coordRegion
    return true
  })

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
      const inboxUrl = `${window.location.origin}/home/${token}`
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
                <div className={s.appRow}><span>Zip code</span><span>{viewModal.zip_code}</span></div>
                <div className={s.appRow}><span>Region</span><span>{viewModal.region}</span></div>
              </div>
              <div className={s.appSection}>
                <div className={s.appSectionTitle}>Availability</div>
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
            </div>
            <div className={s.btnRow} style={{ marginTop: '1rem' }}>
              <button className={`${s.btn} ${s.btnSm} ${s.btnSuccess}`} onClick={() => { setViewModal(null); openAccept(viewModal) }}>Accept</button>
              <button className={`${s.btn} ${s.btnSm} ${s.btnDanger}`} onClick={() => { decline(viewModal.id); setViewModal(null) }}>Decline</button>
            </div>
          </div>
        </div>
      )}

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
                <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={() => setViewModal(r)}>View application</button>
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
