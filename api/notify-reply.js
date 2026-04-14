import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

const COORDINATOR_EMAILS = {
  'New England (MA, NH, RI, VT, CT)': 'owen.harding@sidelineswap.com',
  'New Jersey (NJ)': 'allen.melick@sidelineswap.com',
  'Long Island / NY Metro (NY, NJ, CT)': 'andrew.kiesecker@sidelineswap.com',
  'Baltimore / DMV (MD, DC, VA)': 'chris.craven@sidelineswap.com',
  'Philadelphia (PA, S. NJ, DE)': 'sophia.szelag@sidelineswap.com',
  'Pittsburgh (W. PA, E. Ohio)': 'pat@sidelineswap.com',
  'Detroit / Toledo (MI, N. Ohio)': 'justin.cross@sidelineswap.com',
  'Chicago (IL, NW Indiana)': 'boris.panich@sidelineswap.com',
  'Houston / DFW (TX)': 'lily.christiansen@sidelineswap.com',
  'Colorado': '',
  'Southern California (LA, OC)': 'tyler.mort@sidelineswap.com',
  'San Diego': '',
  'Toronto / Ontario (ON)': 'evan.brooks@sidelineswap.com',
  'Montreal / Quebec (QC)': 'brett.everson@sidelineswap.com',
}

const FALLBACK_EMAIL = 'events@sidelineswap.com'

// Map sub-regions to parent regions (same as regions.js)
const REGIONS = {
  'New England (MA, NH, RI, VT, CT)': ['Newton / Needham','Framingham / Natick','Boston Metro','South Shore','North Shore','Worcester Area','Rhode Island','Connecticut','Southern NH','Vermont'],
  'New Jersey (NJ)': ['Hoboken / Jersey City','Bergen County','Morris / Essex County','Central NJ','Woodbridge / Edison'],
  'Long Island / NY Metro (NY, NJ, CT)': ['Long Island','Westchester / Rockland','White Plains / West Nyack','Fairfield County, CT','New Haven Area, CT'],
  'Baltimore / DMV (MD, DC, VA)': ['Baltimore Metro','Frederick / Western MD','Annapolis','Northern Virginia','DC Metro','Central PA (Camp Hill / Harrisburg)'],
  'Philadelphia (PA, S. NJ, DE)': ['Center City / South Philly','Main Line / West Suburbs','Bucks County','Delaware County','South Jersey / Cherry Hill','Princeton / Central NJ','Wilmington / Delaware'],
  'Pittsburgh (W. PA, E. Ohio)': ['Downtown Pittsburgh','South Hills','North Hills','East Suburbs (Monroeville)','West Suburbs (Robinson)','Boardman / Youngstown, OH'],
  'Detroit / Toledo (MI, N. Ohio)': ['Detroit Metro','Ann Arbor','Grand Rapids / W. Michigan','Toledo / NW Ohio','Strongsville / Cleveland, OH'],
  'Chicago (IL, NW Indiana)': ['Downtown Chicago','North Suburbs (Evanston / Skokie)','West Suburbs (Naperville / Schaumburg)','South Suburbs (Orland Park / Tinley Park)','NW Indiana'],
  'Houston / DFW (TX)': ['Houston Metro','Katy / West Houston','Sugar Land / SW Houston','The Woodlands / North Houston','Allen / DFW'],
  'Colorado': ['Denver Metro','Boulder','Colorado Springs','Fort Collins','Littleton / Highlands Ranch'],
  'Southern California (LA, OC)': ['LA Metro','Orange County (Irvine / Mission Viejo)','El Segundo / South Bay','Encinitas / North County SD'],
  'San Diego': ['San Diego Metro','North County'],
  'Toronto / Ontario (ON)': ['Toronto Metro / GTA','Mississauga / GTA West','Markham / GTA North','Oakville / Burlington','London / SW Ontario','Belleville / Eastern Ontario'],
  'Montreal / Quebec (QC)': ['Montreal Metro','Dollard-des-Ormeaux','Gatineau / Ottawa'],
}

function getParentRegion(subRegion) {
  for (const parent in REGIONS) {
    if (REGIONS[parent].includes(subRegion)) return parent
  }
  return subRegion
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { toEmail, fromName, message, chatUrl, direction, region } = req.body
  if (!fromName || !message) return res.status(400).json({ error: 'Missing fields' })

  const isFromApplicant = direction === 'applicant_to_coordinator'

  // Resolve recipient email
  let recipientEmail = toEmail
  if (isFromApplicant && !recipientEmail && region) {
    const parentRegion = getParentRegion(region)
    recipientEmail = COORDINATOR_EMAILS[parentRegion] || FALLBACK_EMAIL
  }
  if (!recipientEmail) return res.status(200).json({ skipped: true, reason: 'No recipient email' })

  const subject = isFromApplicant
    ? `New reply from ${fromName}`
    : `New message from SidelineSwap`

  const heading = isFromApplicant
    ? `${fromName} sent you a message`
    : `You have a new message, ${fromName.split(' ')[0]}!`

  const buttonText = isFromApplicant
    ? 'Open Coordinator Hub'
    : 'View Conversation'

  try {
    await resend.emails.send({
      from: 'SidelineSwap Trade-Ins <events@sidelineswap.com>',
      to: recipientEmail,
      subject,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1a1a1a;">
          <div style="background: #253C32; padding: 28px 24px; border-radius: 10px 10px 0 0; text-align: center;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #02c874; margin-right: 6px; vertical-align: middle;"></span>
            <span style="font-size: 16px; font-weight: 800; letter-spacing: 0.05em; color: #fff; vertical-align: middle;">SIDELINESWAP</span>
          </div>
          <div style="background: #fff; border: 1px solid #e8e8e4; border-top: none; border-radius: 0 0 10px 10px; padding: 32px 24px;">
            <h1 style="font-size: 20px; font-weight: 700; margin: 0 0 16px; color: #253C32;">${heading}</h1>
            <div style="background: #f7f7f5; border-left: 3px solid #02c874; padding: 16px 20px; border-radius: 0 8px 8px 0; margin-bottom: 20px;">
              <p style="font-size: 15px; line-height: 1.65; color: #333; margin: 0; white-space: pre-wrap;">${message}</p>
            </div>
            ${chatUrl ? `
            <div style="text-align: center;">
              <a href="${chatUrl}" style="display: inline-block; background: #02c874; color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 15px; font-weight: 700; letter-spacing: 0.03em;">${buttonText}</a>
            </div>` : ''}
          </div>
          <div style="text-align: center; padding: 20px 0 0; font-size: 12px; color: #999;">
            &mdash; The SidelineSwap Trade-In Team
          </div>
        </div>
      `,
    })

    return res.status(200).json({ success: true })
  } catch (err) {
    console.error('Resend error:', err)
    return res.status(500).json({ error: 'Failed to send email' })
  }
}
