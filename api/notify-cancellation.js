import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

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
  'Southern California (LA, OC)': 'tyler.mort@sidelineswap.com',
  'Toronto / Ontario (ON)': 'evan.brooks@sidelineswap.com',
  'Montreal / Quebec (QC)': 'brett.everson@sidelineswap.com',
}

const REGIONS = {
  'New England (MA, NH, RI, VT, CT)': ['Suffolk County MA','Middlesex County MA','Norfolk County MA','Essex County MA','Plymouth County MA','Worcester County MA','Bristol County MA','Providence County RI','Hartford County CT','Fairfield County CT (New England)','Rockingham County NH','Hillsborough County NH','Chittenden County VT'],
  'New Jersey (NJ)': ['Hudson County NJ','Bergen County NJ','Essex County NJ','Morris County NJ','Passaic County NJ','Union County NJ','Somerset County NJ','Middlesex County NJ','Richmond County NY (Staten Island)'],
  'Long Island / NY Metro (NY, NJ, CT)': ['Nassau County NY','Suffolk County NY','Westchester County NY','Rockland County NY','Putnam County NY','Fairfield County CT','New Haven County CT'],
  'Baltimore / DMV (MD, DC, VA)': ['Baltimore City MD','Baltimore County MD','Howard County MD','Anne Arundel County MD','Frederick County MD','Montgomery County MD','Prince George\'s County MD','Washington DC','Arlington County VA','Fairfax County VA','Loudoun County VA','Prince William County VA','York County PA','Cumberland County PA'],
  'Philadelphia + South Jersey': ['Philadelphia County PA','Delaware County PA','Chester County PA','Montgomery County PA','Bucks County PA','Camden County NJ','Burlington County NJ','Gloucester County NJ','Mercer County NJ','Monmouth County NJ','New Castle County DE'],
  'Pittsburgh (W. PA, E. Ohio)': ['Allegheny County PA','Westmoreland County PA','Washington County PA','Beaver County PA','Butler County PA','Lawrence County PA','Fayette County PA','Mahoning County OH','Columbiana County OH','Trumbull County OH'],
  'Detroit / Toledo (MI, N. Ohio)': ['Wayne County MI','Oakland County MI','Macomb County MI','Washtenaw County MI','Livingston County MI','Monroe County MI','Kent County MI','Ottawa County MI','Lucas County OH','Wood County OH','Cuyahoga County OH','Summit County OH'],
  'Chicago (IL, NW Indiana)': ['Cook County IL','DuPage County IL','Lake County IL','Kane County IL','Will County IL','McHenry County IL','Kendall County IL','Lake County IN','Porter County IN'],
  'Houston / DFW (TX)': ['Harris County TX','Fort Bend County TX','Montgomery County TX','Galveston County TX','Brazoria County TX','Dallas County TX','Collin County TX','Denton County TX','Tarrant County TX','Rockwall County TX','Williamson County TX','Travis County TX'],
  'Colorado': ['Denver County CO','Jefferson County CO','Arapahoe County CO','Adams County CO','Douglas County CO','Boulder County CO','Larimer County CO','El Paso County CO','Weld County CO','Broomfield County CO'],
  'Southern California (LA, OC)': ['Los Angeles County CA','Orange County CA','San Bernardino County CA','Riverside County CA','Ventura County CA'],
  'San Diego': ['San Diego County CA – North (Encinitas / Carlsbad)','San Diego County CA – Central (San Diego / La Mesa)','San Diego County CA – East (El Cajon / Santee)','San Diego County CA – South (Chula Vista / National City)'],
  'Northern California (SF Bay Area)': ['San Francisco County CA','San Mateo County CA','Santa Clara County CA','Alameda County CA','Contra Costa County CA','Marin County CA'],
  'Toronto / Ontario (ON)': ['City of Toronto ON','Peel Region ON (Mississauga / Brampton)','York Region ON (Markham / Vaughan)','Halton Region ON (Oakville / Burlington)','Durham Region ON (Oshawa / Pickering)','Hamilton-Wentworth ON','Middlesex County ON (London)','Hastings County ON (Belleville)'],
  'Montreal / Quebec (QC)': ['Island of Montreal QC','Laval QC','Longueuil / Rive-Sud QC','Montérégie QC','Gatineau QC','Ottawa ON'],
}

function getParentRegion(sub) {
  for (const parent in REGIONS) {
    if (REGIONS[parent].includes(sub)) return parent
  }
  return sub
}

const FALLBACK_EMAIL = 'events@sidelineswap.com'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { personName, personEmail, eventName, eventDate, eventRegion, hubUrl } = req.body
  if (!personName || !eventName) return res.status(400).json({ error: 'Missing fields' })

  const parentRegion = getParentRegion(eventRegion || '')
  const coordinatorEmail = COORDINATOR_EMAILS[parentRegion] || FALLBACK_EMAIL

  try {
    await resend.emails.send({
      from: 'SidelineSwap Trade-Ins <events@sidelineswap.com>',
      to: coordinatorEmail,
      subject: `${personName} withdrew from ${eventName}`,
      html: `
        <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1a1a1a;">
          <div style="background: #253C32; padding: 28px 24px; border-radius: 10px 10px 0 0; text-align: center;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #02c874; margin-right: 6px; vertical-align: middle;"></span>
            <span style="font-size: 16px; font-weight: 800; letter-spacing: 0.05em; color: #fff; vertical-align: middle;">SIDELINESWAP</span>
          </div>
          <div style="background: #fff; border: 1px solid #e8e8e4; border-top: none; border-radius: 0 0 10px 10px; padding: 32px 24px;">
            <h1 style="font-size: 20px; font-weight: 700; margin: 0 0 6px; color: #c0392b;">⚠️ Staff withdrawal</h1>
            <p style="font-size: 14px; color: #777; margin: 0 0 24px;">${eventDate ? `${eventDate} — ` : ''}${eventName}</p>
            <div style="background: #fff5f5; border: 1px solid #fca5a5; border-radius: 8px; padding: 16px 20px; margin-bottom: 20px;">
              <p style="font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #999; margin: 0 0 4px;">Withdrew</p>
              <p style="font-size: 16px; font-weight: 600; color: #253C32; margin: 0;">${personName}</p>
              ${personEmail ? `<p style="font-size: 13px; color: #777; margin: 4px 0 0;">${personEmail}</p>` : ''}
            </div>
            <p style="font-size: 14px; color: #555; line-height: 1.6; margin: 0 0 20px;">
              This spot is now open. You may want to reach out to waitlisted staff or send the event to additional bench members.
            </p>
            ${hubUrl ? `<div style="text-align: center;"><a href="${hubUrl}" style="display: inline-block; background: #253C32; color: #fff; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-size: 14px; font-weight: 600;">Open Coordinator Hub →</a></div>` : ''}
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
