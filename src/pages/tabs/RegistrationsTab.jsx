import { useState } from 'react'
import { supabase } from '../../supabaseClient'
import { acceptMessage } from '../../lib/messageTemplates'
import s from '../HubPage.module.css'

export default function RegistrationsTab({ registrations }) {
  const [acceptModal, setAcceptModal] = useState(null) // { id, name, firstName }
  const [acceptMsg, setAcceptMsg] = useState('')

  const pending = registrations.filter(r => r.status === 'pending')
  const nonPending = registrations.filter(r => r.status !== 'pending')
  const all = [...pending, ...nonPending]

  function openAccept(reg) {
    const name = `${reg.fname} ${reg.lname}`
    setAcceptModal({ id: reg.id, name, firstName: reg.fname })
    setAcceptMsg(acceptMessage(reg.fname))
  }

  async function confirmAccept() {
    if (!acceptModal) return
    await Promise.all([
      supabase.from('registrations').update({ status: 'accepted' }).eq('id', acceptModal.id),
      acceptMsg.trim() && supabase.from('messages').insert({
        recipient: acceptModal.name,
        from_coord: true,
        message: acceptMsg.trim(),
      }),
    ])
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
        {!all.length && <div className={s.empty}>No registrations yet.</div>}
        {all.map(r => {
          const name = `${r.fname} ${r.lname}`
          const sports = Array.isArray(r.sports) ? r.sports.join(', ') : r.sports
          const statusBadge = r.status === 'pending'
            ? <span className={`${s.badge} ${s.bPending}`} style={{ marginLeft: 8 }}>Pending</span>
            : r.status === 'accepted'
            ? <span className={`${s.badge} ${s.bActive}`} style={{ marginLeft: 8 }}>On Bench</span>
            : <span className={`${s.badge} ${s.bDeclined}`} style={{ marginLeft: 8 }}>Declined</span>

          return (
            <div key={r.id} className={s.personRow}>
              <div className={s.personInfo}>
                <div className={s.personName}>{name}{statusBadge}</div>
                <div className={s.personDetail}>
                  {[r.region, sports, r.email, r.phone].filter(Boolean).join(' \u00B7 ')}
                </div>
                {(r.zip_code || r.availability || r.driving_distance) && (
                  <div className={s.personDetail}>
                    {[
                      r.zip_code && `Zip: ${r.zip_code}`,
                      r.availability,
                      r.driving_distance && `Drives ${r.driving_distance.toLowerCase()}`,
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
                {r.status === 'pending' ? (
                  <>
                    <button className={`${s.btn} ${s.btnSm} ${s.btnSuccess}`} onClick={() => openAccept(r)}>Accept</button>
                    <button className={`${s.btn} ${s.btnSm} ${s.btnDanger}`} onClick={() => decline(r.id)}>Decline</button>
                  </>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
