import s from './IntakeForm.module.css'

export default function SuccessView() {
  return (
    <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
      <div style={{
        width: 60, height: 60, borderRadius: '50%', background: 'var(--green-light)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem'
      }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <h2 style={{
        fontFamily: "'Barlow Condensed', sans-serif", fontSize: 32, fontWeight: 800,
        textTransform: 'uppercase', marginBottom: '.75rem', color: 'var(--black)'
      }}>
        You're registered.
      </h2>
      <p style={{
        fontSize: 14, color: 'var(--gray-text)', maxWidth: 380, margin: '0 auto', lineHeight: 1.65
      }}>
        Thanks for taking the time to fill this out. Our team will review your availability and reach out within a few days. Keep an eye on your inbox.
        <br /><br />
        <strong>&mdash; The SidelineSwap Trade-In Team</strong>
      </p>
    </div>
  )
}
