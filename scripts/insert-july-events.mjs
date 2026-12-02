import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  'https://ucdidknytlzuoaytkimd.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVjZGlka255dGx6dW9heXRraW1kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NjYzNzQsImV4cCI6MjA5MTE0MjM3NH0.mhYD1T9uG2lF9vTISpHkAZE4ajoZPz9Yw1zo8IDobtg'
)

// Helper to expand store codes
function expandName(raw) {
  return raw
    .replace(/^\*/, '')
    .replace(/^DSG-/, "Dick's Sporting Goods – ")
    .replace(/^MNKY-/, 'MonkeySports – ')
    .replace(/^HOS-/, 'House of Sports – ')
    .replace(/^OTHR-/, '')
    .replace(/^TSR-/, 'TSR – ')
    .replace(/^SLS-/, 'SLS – ')
    .replace(/ #\d+$/, '')
    .replace(/ #\d+ ".+"$/, '')
    .replace(/ #\d+"[^"]*"$/, '')
    .trim()
}

const events = [
  // ── Week 28: Fri Jul 10 – Sun Jul 12 ──────────────────────────────────
  { name: "Dick's Sporting Goods – Annapolis",      date: 'Fri, Jul 10–12', time: '10:00 AM', location: "Dick's Sporting Goods, Annapolis, MD",              region: 'Baltimore / DMV (MD, DC, VA)',            sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – Tinley Park",    date: 'Fri, Jul 10–12', time: '10:00 AM', location: "Dick's Sporting Goods, Tinley Park, IL",            region: 'Chicago (IL, NW Indiana)',                 sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – Cherry Creek",   date: 'Fri, Jul 10–12', time: '10:00 AM', location: "Dick's Sporting Goods, Glendale, CO (Cherry Creek)",region: 'Colorado',                                 sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'Lake Forest Country Club',               date: 'Fri, Jul 10–12', time: '10:00 AM', location: 'Lake Forest Country Club, Hudson, OH',              region: 'Detroit / Toledo (MI, N. Ohio)',            sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'Leisuretime Sports – Southbury',         date: 'Fri, Jul 10–12', time: '10:00 AM', location: 'Leisuretime Sports, Southbury, CT',                 region: 'Long Island / NY Metro (NY, NJ, CT)',      sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'MonkeySports – North Andover',           date: 'Fri, Jul 10–12', time: '10:00 AM', location: 'MonkeySports, North Andover, MA',                   region: 'New England (MA, NH, RI, VT, CT)',          sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'XHockeyProducts – Green Brook',          date: 'Fri, Jul 10–12', time: '10:00 AM', location: 'XHockeyProducts, Green Brook, NJ',                  region: 'New Jersey (NJ)',                           sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – Boardman",       date: 'Fri, Jul 10–12', time: '10:00 AM', location: "Dick's Sporting Goods, Boardman, OH",               region: 'Pittsburgh (W. PA, E. Ohio)',               sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'Ice Box Hockey',                         date: 'Fri, Jul 10–12', time: '10:00 AM', location: 'Ice Box Hockey, Southern California',               region: 'Southern California (LA, OC)',              sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'MonkeySports – Long Beach',              date: 'Fri, Jul 10–12', time: '10:00 AM', location: 'MonkeySports, Long Beach, CA',                      region: 'Southern California (LA, OC)',              sport: 'Hockey', pay: 20, spots: 2 },

  // ── Week 29: Fri Jul 17 – Sun Jul 19 ──────────────────────────────────
  { name: "Dick's Sporting Goods – Annapolis",      date: 'Fri, Jul 17–19', time: '10:00 AM', location: "Dick's Sporting Goods, Annapolis, MD",              region: 'Baltimore / DMV (MD, DC, VA)',             sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Gunzo's – Morton Grove",                 date: 'Fri, Jul 17–19', time: '10:00 AM', location: "Gunzo's, Morton Grove, IL",                         region: 'Chicago (IL, NW Indiana)',                  sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – Cherry Creek",   date: 'Fri, Jul 17–19', time: '10:00 AM', location: "Dick's Sporting Goods, Glendale, CO (Cherry Creek)",region: 'Colorado',                                  sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'Wesco Sports – Brookfield',              date: 'Fri, Jul 17–19', time: '10:00 AM', location: 'Wesco Sports, Brookfield, CT',                      region: 'Long Island / NY Metro (NY, NJ, CT)',       sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – Northborough",   date: 'Fri, Jul 17–19', time: '10:00 AM', location: "Dick's Sporting Goods, Northborough, MA",           region: 'New England (MA, NH, RI, VT, CT)',           sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – Hanover",        date: 'Fri, Jul 17–19', time: '10:00 AM', location: "Dick's Sporting Goods, Hanover, MA",                region: 'New England (MA, NH, RI, VT, CT)',           sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'Home Run Tournament – Union',            date: 'Fri, Jul 17–19', time: '10:00 AM', location: 'Union, NJ',                                         region: 'New Jersey (NJ)',                            sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – Thousand Oaks",  date: 'Fri, Jul 17–19', time: '10:00 AM', location: "Dick's Sporting Goods, Thousand Oaks, CA",          region: 'Southern California (LA, OC)',               sport: 'Hockey', pay: 20, spots: 2 },

  // ── Week 30: Fri Jul 24 – Sun Jul 26 ──────────────────────────────────
  { name: "Dick's Sporting Goods – Gaithersburg",   date: 'Fri, Jul 24–26', time: '10:00 AM', location: "Dick's Sporting Goods, Gaithersburg, MD (Washingtonian Center)", region: 'Baltimore / DMV (MD, DC, VA)', sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Gunzo's – River Forest",                 date: 'Fri, Jul 24–26', time: '10:00 AM', location: "Gunzo's, River Forest, IL",                         region: 'Chicago (IL, NW Indiana)',                   sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – Cherry Creek",   date: 'Fri, Jul 24–26', time: '10:00 AM', location: "Dick's Sporting Goods, Glendale, CO (Cherry Creek)",region: 'Colorado',                                   sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – The Woodlands",  date: 'Fri, Jul 24–26', time: '10:00 AM', location: "Dick's Sporting Goods, The Woodlands, TX",          region: 'Houston / DFW (TX)',                         sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'House of Sports – Freehold',        date: 'Fri, Jul 24–26', time: '10:00 AM', location: 'House of Sports, Freehold, NJ',                region: 'Long Island / NY Metro (NY, NJ, CT)',        sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – Northborough",   date: 'Fri, Jul 24–26', time: '10:00 AM', location: "Dick's Sporting Goods, Northborough, MA",           region: 'New England (MA, NH, RI, VT, CT)',            sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – Hanover",        date: 'Fri, Jul 24–26', time: '10:00 AM', location: "Dick's Sporting Goods, Hanover, MA",                region: 'New England (MA, NH, RI, VT, CT)',            sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – Thousand Oaks",  date: 'Fri, Jul 24–26', time: '10:00 AM', location: "Dick's Sporting Goods, Thousand Oaks, CA",          region: 'Southern California (LA, OC)',                sport: 'Hockey', pay: 20, spots: 2 },

  // ── Week 31: Fri Jul 31 – Sun Aug 2 ───────────────────────────────────
  { name: "Dick's Sporting Goods – Gaithersburg",   date: 'Fri, Jul 31 – Sun, Aug 2', time: '10:00 AM', location: "Dick's Sporting Goods, Gaithersburg, MD (Washingtonian Center)", region: 'Baltimore / DMV (MD, DC, VA)', sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'South Suburban Sports Complex',          date: 'Fri, Jul 31 – Sun, Aug 2', time: '10:00 AM', location: 'South Suburban Sports Complex, Highlands Ranch, CO',            region: 'Colorado',                     sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'SLS – Operation Drop Gloves',            date: 'Fri, Jul 31 – Sun, Aug 2', time: '10:00 AM', location: 'Detroit / Toledo Area',                                        region: 'Detroit / Toledo (MI, N. Ohio)',sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – The Woodlands",  date: 'Fri, Jul 31 – Sun, Aug 2', time: '10:00 AM', location: "Dick's Sporting Goods, The Woodlands, TX",                    region: 'Houston / DFW (TX)',            sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'House of Sports – Johnson City',    date: 'Fri, Jul 31 – Sun, Aug 2', time: '10:00 AM', location: 'House of Sports, Johnson City, NY',                       region: 'Long Island / NY Metro (NY, NJ, CT)', sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – Northborough",   date: 'Fri, Jul 31 – Sun, Aug 2', time: '10:00 AM', location: "Dick's Sporting Goods, Northborough, MA",                     region: 'New England (MA, NH, RI, VT, CT)',   sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'TSR – Salem',                            date: 'Fri, Jul 31 – Sun, Aug 2', time: '10:00 AM', location: 'TSR, Salem, NH',                                               region: 'New England (MA, NH, RI, VT, CT)',   sport: 'Hockey', pay: 20, spots: 2 },
  { name: 'House of Sports – Freehold',        date: 'Fri, Jul 31 – Sun, Aug 2', time: '10:00 AM', location: 'House of Sports, Freehold, NJ',                          region: 'New Jersey (NJ)',                    sport: 'Hockey', pay: 20, spots: 2 },
  { name: "Dick's Sporting Goods – Tustin",         date: 'Fri, Jul 31 – Sun, Aug 2', time: '10:00 AM', location: "Dick's Sporting Goods, Tustin, CA",                           region: 'Southern California (LA, OC)',       sport: 'Hockey', pay: 20, spots: 2 },
]

console.log(`Inserting ${events.length} July events...`)

const { data, error } = await supabase.from('events').insert(events).select('id, name, date, region')

if (error) {
  console.error('Error:', error.message)
  process.exit(1)
}

console.log(`\n✅ Inserted ${data.length} events:\n`)
data.forEach(e => console.log(`  [${e.region}] ${e.name} — ${e.date}`))
