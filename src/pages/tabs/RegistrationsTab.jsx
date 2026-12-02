import { useState, useRef, useEffect } from 'react'
import { supabase } from '../../supabaseClient'
import { getParentRegion } from '../../constants/regions'
import { acceptMessage } from '../../lib/messageTemplates'
import { useMessages } from '../../hooks/useMessages'
import s from '../HubPage.module.css'

function PreAcceptMessageModal({ reg, onClose }) {
  const name = `${reg.fname} ${reg.lname}`
  const messages = useMessages(name)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const threadRef = useRef(null)

  useEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight
  }, [messages])

  async function send() {
    if (!input.trim() || sending) return
    const msg = input.trim()
    setSending(true)
    setInput('')

    // Generate picker_token if not set so they can view their hub
    let token = reg.picker_token
    if (!token) {
      token = crypto.randomUUID()
      await supabase.from('registrations').update({ picker_token: token }).eq('id', reg.id)
    }

    await supabase.from('messages').insert({ recipient: name, from_coord: true, message: msg })

    if (reg.email) {
      fetch('/api/notify-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: reg.email,
          fromName: 'SidelineSwap',
          message: msg,
          chatUrl: `${window.location.origin}/home/${token}`,
          direction: 'coordinator_to_applicant',
        }),
      }).catch(() => {})
    }

    setSending(false)
  }

  return (
    <div className={s.overlay} onClick={onClose}>
      <div className={s.overlayCard} onClick={e => e.stopPropagation()}>
        <div className={s.modalHeader}>
          <h3>Message &mdash; {name}</h3>
          <button className={`${s.btn} ${s.btnSm}`} onClick={onClose}>Close</button>
        </div>
        <p style={{ fontSize: 13, color: 'var(--gray-text)', margin: '0 0 12px', lineHeight: 1.5 }}>
          Send a message before accepting. They'll receive an email and can reply from their hub.
        </p>
        <div className={s.msgThread} ref={threadRef}>
          {!messages.length && (
            <div style={{ fontSize: 12, color: 'var(--gray-text)', textAlign: 'center', padding: '.5rem' }}>No messages yet.</div>
          )}
          {messages.map(m => (
            <div key={m.id}>
              <div className={s.msgSender}>{m.from_coord ? 'You' : name}</div>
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
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
            rows={1}
            style={{ flex: 1, resize: 'none', overflow: 'hidden', lineHeight: '1.5', fontFamily: 'inherit', fontSize: 13, padding: '8px 10px', border: '1px solid var(--gray-border)', borderRadius: 8, background: 'var(--hub-bg)', color: 'var(--black)', outline: 'none', minWidth: 0 }}
            disabled={sending}
          />
          <button className={`${s.btn} ${s.btnPrimary} ${s.btnSm}`} onClick={send} disabled={!input.trim() || sending}>
            {sending ? 'Sending...' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function RegistrationsTab({ registrations, coordRegion = null }) {
  const [acceptModal, setAcceptModal] = useState(null)
  const [viewModal, setViewModal] = useState(null)
  const [msgModal, setMsgModal] = useState(null) // reg object
  const [acceptMsg, setAcceptMsg] = useState('')
  const [search, setSearch] = useState('')
  const [showDeclined, setShowDeclined] = useState(false)

  const pending = registrations.filter(r => {
    if (r.status !== 'pending') return false
    if (coordRegion) return getParentRegion(r.region) === coordRegion
    return true
  })

  const declined = registrations.filter(r => {
    if (r.status !== 'declined') return false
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

  async function restore(id) {
    await supabase.from('registrations').update({ status: 'pending' }).eq('id', id)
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

      {/* Pre-accept message modal */}
      {msgModal && <PreAcceptMessageModal reg={msgModal} onClose={() => setMsgModal(null)} />}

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

          return (
            <div key={r.id} className={s.personRow}>
              <div className={s.personInfo}>
                <div className={s.personName}>{name}<span className={`${s.badge} ${s.bPending}`} style={{ marginLeft: 8 }}>Pending</span></div>
                <div className={s.personDetail}>
                  {[r.region, r.phone].filter(Boolean).join(' \u00B7 ')}
                </div>
              </div>
              <div className={s.personActions}>
                <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={() => setViewModal(r)}>View application</button>
                <button className={`${s.btn} ${s.btnSm}`} onClick={() => setMsgModal(r)}>Message</button>
                <button className={`${s.btn} ${s.btnSm} ${s.btnSuccess}`} onClick={() => openAccept(r)}>Accept</button>
                <button className={`${s.btn} ${s.btnSm} ${s.btnDanger}`} onClick={() => decline(r.id)}>Decline</button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Declined section */}
      {declined.length > 0 && (
        <div style={{ marginTop: '1.5rem' }}>
          <button
            className={`${s.btn} ${s.btnSm}`}
            onClick={() => setShowDeclined(v => !v)}
            style={{ marginBottom: '0.75rem' }}
          >
            {showDeclined ? 'Hide' : 'Show'} declined ({declined.length})
          </button>
          {showDeclined && (
            <div className={s.card}>
              {declined.map(r => {
                const name = `${r.fname} ${r.lname}`
                return (
                  <div key={r.id} className={s.personRow}>
                    <div className={s.personInfo}>
                      <div className={s.personName} style={{ color: 'var(--gray-text)' }}>{name}<span className={`${s.badge} ${s.bDeclined}`} style={{ marginLeft: 8 }}>Declined</span></div>
                      <div className={s.personDetail}>
                        {[r.region, r.phone].filter(Boolean).join(' \u00B7 ')}
                      </div>
                    </div>
                    <div className={s.personActions}>
                      <button className={`${s.btn} ${s.btnSm} ${s.btnPrimary}`} onClick={() => setViewModal(r)}>View application</button>
                      <button className={`${s.btn} ${s.btnSm} ${s.btnSuccess}`} onClick={() => restore(r.id)}>Restore</button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
