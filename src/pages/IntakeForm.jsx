import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { REGIONS } from '../constants/regions'
import { SPORTS } from '../constants/sports'
import { DRIVING_OPTIONS, REFERRAL_SOURCES } from '../constants/options'
import SuccessView from './SuccessView'
import s from './IntakeForm.module.css'

export default function IntakeForm() {
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({})
  const [inboxEmail, setInboxEmail] = useState('')
  const [inboxSending, setInboxSending] = useState(false)
  const [inboxSent, setInboxSent] = useState(false)

  const [fname, setFname] = useState('')
  const [lname, setLname] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [stateAbbr, setStateAbbr] = useState('')
  const [zipCode, setZipCode] = useState('')
  const [parentRegion, setParentRegion] = useState('')
  const [region, setRegion] = useState('')
  const [sports, setSports] = useState([])
  const [sportsBackground, setSportsBackground] = useState('')
  const [availability, setAvailability] = useState('')
  const [drivingDistance, setDrivingDistance] = useState('')
  const [soldOnline, setSoldOnline] = useState('')
  const [soldWhat, setSoldWhat] = useState('')
  const [soldWhere, setSoldWhere] = useState('')
  const [referralSource, setReferralSource] = useState('')
  const [coverLetter, setCoverLetter] = useState('')
  const [resumeFile, setResumeFile] = useState(null)
  const [resumeError, setResumeError] = useState('')

  async function sendInboxLink() {
    if (!inboxEmail.trim() || inboxSending) return
    setInboxSending(true)
    await fetch('/api/send-inbox-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: inboxEmail.trim() }),
    }).catch(() => {})
    setInboxSending(false)
    setInboxSent(true)
  }

  function toggleSport(sport) {
    setSports(prev => prev.includes(sport) ? prev.filter(s => s !== sport) : [...prev, sport])
  }

  function validate() {
    const errs = {}
    if (!fname.trim()) errs.fname = true
    if (!lname.trim()) errs.lname = true
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = true
    if (!phone.trim()) errs.phone = true
    if (!city.trim()) errs.city = true
    if (!stateAbbr.trim()) errs.stateAbbr = true
    if (!zipCode.trim()) errs.zipCode = true
    if (!region) errs.region = true
    if (!availability) errs.availability = true
    if (!drivingDistance) errs.drivingDistance = true
    if (!coverLetter.trim()) errs.coverLetter = true
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  function handleResumeChange(e) {
    const file = e.target.files[0]
    if (!file) return
    const allowed = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    if (!allowed.includes(file.type)) {
      setResumeError('Please upload a PDF or Word document.')
      setResumeFile(null)
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setResumeError('File must be under 5MB.')
      setResumeFile(null)
      return
    }
    setResumeError('')
    setResumeFile(file)
  }

  async function handleSubmit() {
    if (!validate()) return
    setSubmitting(true)

    // Upload resume if provided
    let resumeUrl = null
    if (resumeFile) {
      const ext = resumeFile.name.split('.').pop()
      const path = `${crypto.randomUUID()}.${ext}`
      const { error: uploadError } = await supabase.storage.from('resumes').upload(path, resumeFile)
      if (!uploadError) {
        const { data: urlData } = supabase.storage.from('resumes').getPublicUrl(path)
        resumeUrl = urlData?.publicUrl || null
      }
    }

    const { error } = await supabase.from('registrations').insert({
      fname: fname.trim(),
      lname: lname.trim(),
      email: email.trim(),
      phone: phone.trim(),
      city: city.trim(),
      state: stateAbbr.trim().toUpperCase(),
      zip_code: zipCode.trim(),
      region,
      sports,
      availability,
      driving_distance: drivingDistance,
      sports_background: sportsBackground.trim(),
      sold_online: soldOnline === 'Yes' ? `Yes — ${soldWhat} on ${soldWhere}` : soldOnline,
      referral_source: referralSource,
      cover_letter: coverLetter.trim() || null,
      resume_url: resumeUrl,
    })

    if (error) {
      setSubmitting(false)
      alert('Something went wrong. Please try again.')
      return
    }

    // Send emails in background (don't block the success screen)
    fetch('/api/send-welcome', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fname: fname.trim(), email: email.trim() }),
    }).catch(() => {})

    fetch('/api/notify-coordinator', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fname: fname.trim(),
        lname: lname.trim(),
        email: email.trim(),
        phone: phone.trim(),
        region,
        parentRegion,
        sports,
        availability,
        drivingDistance,
        sportsBackground: sportsBackground.trim(),
        soldOnline,
      }),
    }).catch(() => {})

    setSubmitted(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (submitted) {
    return (
      <>
        <div className={s.heroWrap}>
          <div className={s.heroInner}>
            <div className={s.top}>
              <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
              <span className={s.badge}>Event Crew Registration</span>
            </div>
          </div>
        </div>
        <div className={s.page}>
          <SuccessView />
        </div>
      </>
    )
  }

  return (
    <>
      <div className={s.heroWrap}>
        <div className={s.heroInner}>
          <div className={s.top}>
            <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
            <span className={s.badge}>Event Crew Registration</span>
          </div>

          <div className={s.hero}>
            <h1>Work <span>trade-in events.</span></h1>
            <p>Pick up weekend trade-in events at retail partners across the country. Flexible, gig-based work, paid per event. Apply below and we'll reach out when an event pops up near you.</p>
            <button className={s.applyBtn} onClick={() => document.getElementById('form-start').scrollIntoView({ behavior: 'smooth' })}>
              Apply now &darr;
            </button>
          </div>
        </div>
      </div>

      <div className={s.statsBar}>
        <div className={s.statsInner}>
          <div className={s.stat}>
            <div className={s.statVal}>$15–$20/hr</div>
            <div className={s.statLabel}>Starting pay</div>
          </div>
          <div className={s.stat}>
            <div className={s.statVal}>10+</div>
            <div className={s.statLabel}>Regions</div>
          </div>
          <div className={s.stat}>
            <div className={s.statVal}>100+</div>
            <div className={s.statLabel}>Events</div>
          </div>
          <div className={s.stat}>
            <div className={s.statVal}>1099</div>
            <div className={s.statLabel}>Paid per event</div>
          </div>
        </div>
      </div>

      <div className={s.page}>

      <div className={s.aboutCard}>
        <h3>About the role</h3>
        <p>Join the SidelineSwap event crew and help power the circular economy in sports. You'll work weekend trade-in events at major retail partners, photograph gear for our marketplace, and help customers turn old equipment into store credit.</p>

        <div className={s.jobSection}>
          <h4>What you'll do</h4>
          <ul className={s.bulletList}>
            <li>Staff trade-in events at retail partners (Dick's Sporting Goods, MonkeySports, etc.)</li>
            <li>Photograph traded-in gear for the SidelineSwap marketplace</li>
            <li>Provide a great customer experience and answer product questions</li>
            <li>Manage event setup, signage, and breakdown</li>
          </ul>
        </div>

        <div className={s.jobSection}>
          <h4>Qualifications</h4>
          <ul className={s.bulletList}>
            <li>Current or former athlete with strong sports gear knowledge</li>
            <li>High school or college student looking for flexible weekend gig work</li>
            <li>Reliable, personable, and comfortable talking to customers</li>
            <li>Able to lift and organize gear (up to 30 lbs)</li>
            <li>Has reliable transportation to event locations</li>

          </ul>
        </div>

        <p style={{ fontSize: 13, color: 'var(--gray-text)', lineHeight: 1.6, margin: '0 0 12px' }}>Heads up on how this works: you're engaged as a 1099 independent contractor on a per-event basis. You pick up the events you want, and you're paid for each one you work.</p>
        <div className={s.payLine}>$15–$20/hr &middot; Paid per event &middot; Weekends &middot; 1099</div>
      </div>

      {/* Personal Info */}
      <div id="form-start" className={s.secLabel}>Your information</div>
      <div className={s.formCard}>
        <div className={s.row}>
          <div className={`${s.field} ${errors.fname ? s.invalid : ''}`}>
            <label>First name</label>
            <input value={fname} onChange={e => setFname(e.target.value)} placeholder="Jordan" />
            {errors.fname && <div className={s.err}>Required</div>}
          </div>
          <div className={`${s.field} ${errors.lname ? s.invalid : ''}`}>
            <label>Last name</label>
            <input value={lname} onChange={e => setLname(e.target.value)} placeholder="Clarke" />
            {errors.lname && <div className={s.err}>Required</div>}
          </div>
        </div>
        <div className={`${s.field} ${errors.email ? s.invalid : ''}`}>
          <label>Email</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="jordan@email.com" />
          {errors.email && <div className={s.err}>Valid email required</div>}
        </div>
        <div className={`${s.field} ${errors.phone ? s.invalid : ''}`}>
          <label>Phone</label>
          <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(555) 000-0000" />
          {errors.phone && <div className={s.err}>Required</div>}
        </div>
        <div className={s.row}>
          <div className={`${s.field} ${errors.city ? s.invalid : ''}`} style={{ flex: 2 }}>
            <label>City</label>
            <input value={city} onChange={e => setCity(e.target.value)} placeholder="Boston" />
            {errors.city && <div className={s.err}>Required</div>}
          </div>
          <div className={`${s.field} ${errors.stateAbbr ? s.invalid : ''}`} style={{ flex: 1 }}>
            <label>State</label>
            <input value={stateAbbr} onChange={e => setStateAbbr(e.target.value)} placeholder="MA" maxLength={2} style={{ textTransform: 'uppercase' }} />
            {errors.stateAbbr && <div className={s.err}>Required</div>}
          </div>
        </div>
        <div className={s.row}>
          <div className={`${s.field} ${errors.zipCode ? s.invalid : ''}`}>
            <label>Zip code</label>
            <input inputMode="numeric" maxLength={10} value={zipCode} onChange={e => setZipCode(e.target.value)} placeholder="02459" />
            {errors.zipCode && <div className={s.err}>Required</div>}
          </div>
          <div className={`${s.field} ${errors.region ? s.invalid : ''}`}>
            <label>Your region</label>
            <select
              value={parentRegion}
              onChange={e => { setParentRegion(e.target.value); setRegion('') }}
            >
              <option value="">Select your region...</option>
              {Object.keys(REGIONS).map(parent => (
                <option key={parent} value={parent}>{parent}</option>
              ))}
            </select>
            {parentRegion && (
              <select
                value={region}
                onChange={e => setRegion(e.target.value)}
                style={{ marginTop: 8 }}
              >
                <option value="">Select your county...</option>
                <option value={parentRegion}>📍 All of {parentRegion}</option>
                <option disabled>──────────────</option>
                {REGIONS[parentRegion].map(sub => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            )}
            {errors.region && <div className={s.err}>Required</div>}
          </div>
        </div>
      </div>

      {/* Tell us more — moved up, resume first */}
      <div className={s.secLabel}>Tell us more</div>
      <div className={s.formCard}>
        <div className={s.field}>
          <label>Resume <span className={s.optionalTag}>(PDF or Word, max 5MB — optional)</span></label>
          <div className={s.fileUploadWrap}>
            <label className={s.fileUploadLabel} htmlFor="resume-upload">
              {resumeFile ? resumeFile.name : 'Choose file...'}
            </label>
            <input
              id="resume-upload"
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={handleResumeChange}
              className={s.fileInput}
            />
          </div>
          {resumeError && <div className={s.err}>{resumeError}</div>}
        </div>
        <div className={`${s.field} ${errors.coverLetter ? s.invalid : ''}`}>
          <label>Why are you a good fit for this role?</label>
          <textarea
            value={coverLetter}
            onChange={e => setCoverLetter(e.target.value)}
            placeholder="Tell us a bit about yourself and why you're interested in working trade-in events..."
            rows={5}
          />
          {errors.coverLetter && <div className={s.err}>Please tell us why you're a good fit.</div>}
        </div>
      </div>

      {/* Sports */}
      <div className={s.secLabel}>Sports background</div>
      <div className={s.formCard}>
        <div className={s.field}>
          <label>Sports you're comfortable with</label>
          <div className={s.chips}>
            {SPORTS.map(sport => (
              <button
                key={sport}
                type="button"
                className={`${s.chip} ${sports.includes(sport) ? s.chipOn : ''}`}
                onClick={() => toggleSport(sport)}
              >
                {sport}
              </button>
            ))}
          </div>
        </div>
        <div className={s.field}>
          <label>Brief sports background (optional)</label>
          <textarea
            value={sportsBackground}
            onChange={e => setSportsBackground(e.target.value)}
            placeholder="Playing experience, coaching, gear knowledge, retail — anything relevant"
          />
        </div>
      </div>

      {/* Availability */}
      <div className={s.secLabel}>Availability</div>
      <div className={s.formCard}>
        <div className={s.field}>
          <label>How many weekends a month are you available?</label>
          <div className={s.radioGroup}>
            {['1–2 a month', '2–4 a month', 'Most weekends'].map(opt => (
              <label key={opt} className={s.radioOption}>
                <input
                  type="radio"
                  name="availability"
                  value={opt}
                  checked={availability === opt}
                  onChange={() => setAvailability(opt)}
                />
                {opt}
              </label>
            ))}
          </div>
          {errors.availability && <div className={s.radioErr}>Please select your availability.</div>}
        </div>
        <div className={s.field}>
          <label>How far are you willing to drive to an event?</label>
          <div className={s.radioGroup}>
            {DRIVING_OPTIONS.map(opt => (
              <label key={opt} className={s.radioOption}>
                <input
                  type="radio"
                  name="driving_distance"
                  value={opt}
                  checked={drivingDistance === opt}
                  onChange={() => setDrivingDistance(opt)}
                />
                {opt}
              </label>
            ))}
          </div>
          {errors.drivingDistance && <div className={s.radioErr}>Please select how far you're willing to drive.</div>}
        </div>
      </div>

      {/* Selling experience */}
      <div className={s.secLabel}>Experience</div>
      <div className={s.formCard}>
        <div className={s.field}>
          <label>Have you ever sold anything online? (SidelineSwap, eBay, Poshmark, FBM, etc.)</label>
          <div className={s.radioGroup}>
            {['Yes', 'No'].map(opt => (
              <label key={opt} className={s.radioOption}>
                <input
                  type="radio"
                  name="sold_online"
                  value={opt}
                  checked={soldOnline === opt}
                  onChange={() => { setSoldOnline(opt); if (opt === 'No') { setSoldWhat(''); setSoldWhere('') } }}
                />
                {opt}
              </label>
            ))}
          </div>
        </div>
        {soldOnline === 'Yes' && (
          <div className={s.followUp}>
            <div className={s.field}>
              <label>What did you sell?</label>
              <input
                value={soldWhat}
                onChange={e => setSoldWhat(e.target.value)}
                placeholder="e.g. hockey gear, baseball equipment, sneakers..."
              />
            </div>
            <div className={s.field}>
              <label>Where did you sell it?</label>
              <input
                value={soldWhere}
                onChange={e => setSoldWhere(e.target.value)}
                placeholder="e.g. SidelineSwap, eBay, Facebook Marketplace..."
              />
            </div>
          </div>
        )}
      </div>

      {/* Referral */}
      <div className={s.secLabel}>One more thing</div>
      <div className={s.formCard}>
        <div className={s.field}>
          <label>How did you hear about us?</label>
          <select value={referralSource} onChange={e => setReferralSource(e.target.value)}>
            <option value="">Select...</option>
            {REFERRAL_SOURCES.map(src => <option key={src} value={src}>{src}</option>)}
          </select>
        </div>
      </div>

      <button className={s.submitBtn} onClick={handleSubmit} disabled={submitting}>
        {submitting ? 'Submitting\u2026' : 'Submit registration \u2192'}
      </button>

      <div className={s.eventsLink}>
        <a href="https://sidelineswap.com/trade-in-events" target="_blank" rel="noopener noreferrer">
          View upcoming trade-in events &rarr;
        </a>
      </div>

      <div className={s.inboxLookup}>
        <div className={s.inboxLookupTitle}>Already on the crew?</div>
        <p>Enter your email to get a link to your message inbox.</p>
        {inboxSent ? (
          <div className={s.inboxSentMsg}>If you have an account, a link has been sent to your email.</div>
        ) : (
          <div className={s.inboxLookupRow}>
            <input
              type="email"
              placeholder="your@email.com"
              value={inboxEmail}
              onChange={e => setInboxEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendInboxLink()}
            />
            <button onClick={sendInboxLink} disabled={inboxSending || !inboxEmail.trim()}>
              {inboxSending ? 'Sending...' : 'Send link'}
            </button>
          </div>
        )}
      </div>
      </div>
    </>
  )
}
