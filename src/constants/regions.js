export const REGIONS = {
  'New England (MA, NH, RI, VT, CT)': [
    'Newton / Needham',
    'Framingham / Natick',
    'Boston Metro',
    'South Shore',
    'North Shore',
    'Worcester Area',
    'Rhode Island',
    'Connecticut',
    'Southern NH',
    'Vermont',
  ],
  'New Jersey (NJ)': [
    'Hoboken / Jersey City',
    'Bergen County',
    'Morris / Essex County',
    'Central NJ',
    'Woodbridge / Edison',
  ],
  'Long Island / NY Metro (NY, NJ, CT)': [
    'Long Island',
    'Westchester / Rockland',
    'White Plains / West Nyack',
    'Fairfield County, CT',
    'New Haven Area, CT',
  ],
  'Baltimore / DMV (MD, DC, VA)': [
    'Baltimore Metro',
    'Frederick / Western MD',
    'Annapolis',
    'Northern Virginia',
    'DC Metro',
    'Central PA (Camp Hill / Harrisburg)',
  ],
  'Philadelphia (PA, S. NJ, DE)': [
    'Center City / South Philly',
    'Main Line / West Suburbs',
    'Bucks County',
    'Delaware County',
    'South Jersey / Cherry Hill',
    'Princeton / Central NJ',
    'Wilmington / Delaware',
  ],
  'Pittsburgh (W. PA, E. Ohio)': [
    'Downtown Pittsburgh',
    'South Hills',
    'North Hills',
    'East Suburbs (Monroeville)',
    'West Suburbs (Robinson)',
    'Boardman / Youngstown, OH',
  ],
  'Detroit / Toledo (MI, N. Ohio)': [
    'Detroit Metro',
    'Ann Arbor',
    'Grand Rapids / W. Michigan',
    'Toledo / NW Ohio',
    'Strongsville / Cleveland, OH',
  ],
  'Chicago (IL, NW Indiana)': [
    'Downtown Chicago',
    'North Suburbs (Evanston / Skokie)',
    'West Suburbs (Naperville / Schaumburg)',
    'South Suburbs (Orland Park / Tinley Park)',
    'NW Indiana',
  ],
  'Houston / DFW (TX)': [
    'Houston Metro',
    'Katy / West Houston',
    'Sugar Land / SW Houston',
    'The Woodlands / North Houston',
    'Allen / DFW',
  ],
  'Colorado': [
    'Denver Metro',
    'Boulder',
    'Colorado Springs',
    'Fort Collins',
    'Littleton / Highlands Ranch',
  ],
  'Southern California (LA, OC)': [
    'LA Metro',
    'Orange County (Irvine / Mission Viejo)',
    'El Segundo / South Bay',
    'Encinitas / North County SD',
  ],
  'San Diego': [
    'San Diego Metro',
    'North County',
  ],
  'Toronto / Ontario (ON)': [
    'Toronto Metro / GTA',
    'Mississauga / GTA West',
    'Markham / GTA North',
    'Oakville / Burlington',
    'London / SW Ontario',
    'Belleville / Eastern Ontario',
  ],
  'Montreal / Quebec (QC)': [
    'Montreal Metro',
    'Dollard-des-Ormeaux',
    'Gatineau / Ottawa',
  ],
}

export function getParentRegion(subRegion) {
  for (const parent in REGIONS) {
    if (REGIONS[parent].includes(subRegion)) return parent
  }
  return subRegion
}
