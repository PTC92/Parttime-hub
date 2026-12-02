import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

// Map parent regions to coordinator email addresses
// Update these with real coordinator emails
const COORDINATOR_EMAILS = {
  'New England (MA, NH, RI, VT, CT)': 'owen.harding@sidelineswap.com',
  'New Jersey (NJ)': 'allen.melick@sidelineswap.com',
  'Long Island / NY Metro (NY, NJ, CT)': 'andrew.kiesecker@sidelineswap.com',
  'Baltimore / DMV (MD, DC, VA)': 'chris.craven@sidelineswap.com',
  'Philadelphia + South Jersey': 'sophia.szelag@sidelineswap.com',
  'Pittsburgh (W. PA, E. Ohio)': 'pat@sidelineswap.com',
  'Detroit / Toledo (MI, N. Ohio)': 'justin.cross@sidelineswap.com',
  'Chicago (IL, NW Indiana)': 'boris.panich@sidelineswap.com',
  'Houston / DFW (TX)': 'lily.christiansen@sidelineswap.com',
  'Colorado': '',
  'Southern California (LA, OC)': 'tyler.mort@sidelineswap.com',
  'San Diego': '',
  'Northern California (SF Bay Area)': '',
  'Toronto / Ontario (ON)': 'evan.brooks@sidelineswap.com',
  'Montreal / Quebec (QC)': 'brett.everson@sidelineswap.com',
}

// Fallback email if region coordinator not set
const FALLBACK_EMAIL = 'events@sidelineswap.com'
// Admins always get CC'd on every application
const ADMIN_EMAILS = ['pat@sidelineswap.com', 'parker.swartz@sidelineswap.com', 'brendan@sidelineswap.com']

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { fname, lname, email, phone, region, parentRegion, sports, availability, drivingDistance, sportsBackground, soldOnline } = req.body
  if (!fname || !region) return res.status(400).json({ error: 'Missing fields' })

  const coordinatorEmail = COORDINATOR_EMAILS[parentRegion] || FALLBACK_EMAIL
  if (!coordinatorEmail) return res.status(200).json({ skipped: true, reason: 'No coordinator email set' })

  const sportsStr = Array.isArray(sports) ? sports.join(', ') : sports || 'None selected'

  try {
    const recipients = [coordinatorEmail]
    for (const admin of ADMIN_EMAILS) {
      if (!recipients.includes(admin)) recipients.push(admin)
    }

    await resend.emails.send({
      from: 'SidelineSwap Hub <events@sidelineswap.com>',
      to: recipients,
      subject: `New applicant in ${parentRegion}: ${fname} ${lname}`,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1a1a1a;">
          <div style="background: #253C32; padding: 28px 24px; border-radius: 10px 10px 0 0;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #02c874; margin-right: 6px; vertical-align: middle;"></span>
            <span style="font-size: 16px; font-weight: 800; letter-spacing: 0.05em; color: #fff; vertical-align: middle;">SIDELINESWAP</span>
            <span style="float: right; font-size: 11px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; background: rgba(2,200,116,0.15); color: #02c874; padding: 4px 12px; border-radius: 100px; border: 1px solid rgba(2,200,116,0.3);">New Applicant</span>
          </div>
          <div style="background: #fff; border: 1px solid #e8e8e4; border-top: none; border-radius: 0 0 10px 10px; padding: 24px;">
            <h1 style="font-size: 20px; font-weight: 700; margin: 0 0 4px; color: #253C32;">${fname} ${lname}</h1>
            <p style="font-size: 13px; color: #02c874; font-weight: 600; margin: 0 0 20px;">${parentRegion} &mdash; ${region}</p>

            <table style="width: 100%; font-size: 14px; border-collapse: collapse;">
              <tr style="border-bottom: 1px solid #f0f0ec;">
                <td style="padding: 10px 0; color: #888; width: 120px;">Email</td>
                <td style="padding: 10px 0; font-weight: 500;"><a href="mailto:${email}" style="color: #253C32;">${email}</a></td>
              </tr>
              <tr style="border-bottom: 1px solid #f0f0ec;">
                <td style="padding: 10px 0; color: #888;">Phone</td>
                <td style="padding: 10px 0; font-weight: 500;">${phone || '—'}</td>
              </tr>
              <tr style="border-bottom: 1px solid #f0f0ec;">
                <td style="padding: 10px 0; color: #888;">Sports</td>
                <td style="padding: 10px 0; font-weight: 500;">${sportsStr}</td>
              </tr>
              <tr style="border-bottom: 1px solid #f0f0ec;">
                <td style="padding: 10px 0; color: #888;">Availability</td>
                <td style="padding: 10px 0; font-weight: 500;">${availability || '—'}</td>
              </tr>
              <tr style="border-bottom: 1px solid #f0f0ec;">
                <td style="padding: 10px 0; color: #888;">Driving</td>
                <td style="padding: 10px 0; font-weight: 500;">${drivingDistance || '—'}</td>
              </tr>
              <tr style="border-bottom: 1px solid #f0f0ec;">
                <td style="padding: 10px 0; color: #888;">Sold online</td>
                <td style="padding: 10px 0; font-weight: 500;">${soldOnline || '—'}</td>
              </tr>
              ${sportsBackground ? `
              <tr>
                <td style="padding: 10px 0; color: #888; vertical-align: top;">Background</td>
                <td style="padding: 10px 0; font-weight: 500; font-style: italic;">"${sportsBackground}"</td>
              </tr>` : ''}
            </table>

            <div style="margin-top: 20px; padding: 14px; background: #e6f9f0; border-radius: 8px; font-size: 13px; color: #253C32; text-align: center;">
              <strong>Action needed:</strong> Reach out to screen this applicant before adding to the bench.
            </div>

            <div style="margin-top: 16px; text-align: center;">
              <a href="https://sidelineswap-hub.vercel.app/hub" style="display: inline-block; background: #02c874; color: #fff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 14px; font-weight: 700; letter-spacing: 0.03em;">Open Coordinator Hub</a>
            </div>
          </div>
        </div>
      `,
    })

    console.log(`[notify-coordinator] Sent to: ${recipients.join(', ')} | Region: ${parentRegion}`)
    return res.status(200).json({ success: true })
  } catch (err) {
    console.error('notify-coordinator Resend error:', err)
    return res.status(500).json({ error: 'Failed to send email' })
  }
}
