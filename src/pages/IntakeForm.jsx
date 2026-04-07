import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { REGIONS } from '../constants/regions'
import { SPORTS } from '../constants/sports'
import { AVAILABILITY_OPTIONS, DRIVING_OPTIONS, REFERRAL_SOURCES } from '../constants/options'
import SuccessView from './SuccessView'
import s from './IntakeForm.module.css'

export default function IntakeForm() {
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({})

  const [fname, setFname] = useState('')
  const [lname, setLname] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [zipCode, setZipCode] = useState('')
  const [region, setRegion] = useState('')
  const [sports, setSports] = useState([])
  const [sportsBackground, setSportsBackground] = useState('')
  const [availability, setAvailability] = useState('')
  const [drivingDistance, setDrivingDistance] = useState('')
  const [referralSource, setReferralSource] = useState('')

  function toggleSport(sport) {
    setSports(prev => prev.includes(sport) ? prev.filter(s => s !== sport) : [...prev, sport])
  }

  function validate() {
    const errs = {}
    if (!fname.trim()) errs.fname = true
    if (!lname.trim()) errs.lname = true
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = true
    if (!phone.trim()) errs.phone = true
    if (!zipCode.trim()) errs.zipCode = true
    if (!region) errs.region = true
    if (!availability) errs.availability = true
    if (!drivingDistance) errs.drivingDistance = true
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  async function handleSubmit() {
    if (!validate()) return
    setSubmitting(true)

    const { error } = await supabase.from('registrations').insert({
      fname: fname.trim(),
      lname: lname.trim(),
      email: email.trim(),
      phone: phone.trim(),
      zip_code: zipCode.trim(),
      region,
      sports,
      availability,
      driving_distance: drivingDistance,
      sports_background: sportsBackground.trim(),
      referral_source: referralSource,
    })

    if (error) {
      setSubmitting(false)
      alert('Something went wrong. Please try again.')
      return
    }

    setSubmitted(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (submitted) {
    return (
      <div className={s.page}>
        <div className={s.top}>
          <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
          <span className={s.badge}>Staff Registration</span>
        </div>
        <SuccessView />
      </div>
    )
  }

  return (
    <div className={s.page}>
      <div className={s.top}>
        <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
        <span className={s.badge}>Staff Registration</span>
      </div>

      <div className={s.hero}>
        <h1>Join the <span>team.</span></h1>
        <p>We're looking for part-time Trade-In Event Assistants across the country. Fill out the form below and we'll be in touch.</p>
      </div>

      <div className={s.aboutCard}>
        <h3>About the role</h3>
        <p>Join SidelineSwap as a <span className={s.highlight}>Trade-In Event Assistant</span> and help power the circular economy of sports!</p>
        <p>We're looking for high school and college athletes who know the gear, love the game, and want to gain real-world experience in a fast-growing sports tech company.</p>
        <p>In this role, you'll play a hands-on part in SidelineSwap's Trade-In Events &mdash; hosted at retail partner locations like Dick's Sporting Goods and Monkey Sports &mdash; where customers trade in their old sports gear in exchange for store credit.</p>
        <p>You'll gain experience in: <span className={s.highlight}>event management, customer service, account management</span> (including product photography for the SidelineSwap marketplace), <span className={s.highlight}>sales &amp; marketing,</span> and <span className={s.highlight}>retail analytics.</span></p>
        <div className={s.payLine}>$20/hr &middot; Flexible scheduling &middot; Weekends &amp; select weekdays</div>
      </div>

      {/* Personal Info */}
      <div className={s.secLabel}>Your information</div>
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
          <div className={`${s.field} ${errors.zipCode ? s.invalid : ''}`}>
            <label>Zip code</label>
            <input inputMode="numeric" maxLength={10} value={zipCode} onChange={e => setZipCode(e.target.value)} placeholder="02459" />
            {errors.zipCode && <div className={s.err}>Required</div>}
          </div>
          <div className={`${s.field} ${errors.region ? s.invalid : ''}`}>
            <label>Your region</label>
            <select value={region} onChange={e => setRegion(e.target.value)}>
              <option value="">Select your area...</option>
              {Object.entries(REGIONS).map(([parent, subs]) => (
                <optgroup key={parent} label={parent}>
                  {subs.map(sub => <option key={sub} value={sub}>{sub}</option>)}
                </optgroup>
              ))}
            </select>
            {errors.region && <div className={s.err}>Required</div>}
          </div>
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
          <label>How often are you available?</label>
          <div className={s.radioGroup}>
            {AVAILABILITY_OPTIONS.map(opt => (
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
    </div>
  )
}
