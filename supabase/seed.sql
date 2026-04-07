-- Clear old seed events
delete from events;

-- ============================================================
-- 2026 TRADE-IN EVENTS — Apr 10 through Jun 28
-- Source: Master Event Schedule
-- ============================================================

-- WEEK 15: Apr 10–12
insert into events (name, date, time, location, region, sport, pay, spots) values
  ('DSG Frederick Trade-In',             'Fri–Sun, Apr 10–12', '10:00 AM', 'Dick''s Sporting Goods #614, Frederick, MD',                  'Baltimore / DMV (MD, DC, VA)',          'Multi-sport', 20, 2),
  ('DSG Orland Park Trade-In',           'Fri–Sun, Apr 10–12', '10:00 AM', 'Dick''s Sporting Goods #454, Orland Park, IL',                'Chicago (IL, NW Indiana)',              'Multi-sport', 20, 2),
  ('South Suburban Sports Complex',      'Fri–Sun, Apr 10–12', '10:00 AM', 'South Suburban Sports Complex, Highlands Ranch, CO',          'Colorado',                              'Multi-sport', 20, 2),
  ('Perani''s Bloomfield Hills',         'Sat–Sun, Apr 11–12', '10:00 AM', 'Perani''s Hockey World, Bloomfield Hills, MI',                'Detroit / Toledo (MI, N. Ohio)',         'Hockey',      20, 2),
  ('HOS Katy Trade-In',                  'Fri–Sun, Apr 10–12', '10:00 AM', 'House of Sport #1586, Katy, TX',                              'Houston / DFW (TX)',                    'Multi-sport', 20, 2),
  ('DSG West Nyack Trade-In',            'Fri–Sun, Apr 10–12', '10:00 AM', 'Dick''s Sporting Goods #1083, West Nyack, NY',                'Long Island / NY Metro (NY, NJ, CT)',   'Multi-sport', 20, 2),
  ('DSG East Hanover Trade-In',          'Fri–Sun, Apr 10–12', '10:00 AM', 'Dick''s Sporting Goods #157, East Hanover, NJ',               'New Jersey (NJ)',         'Multi-sport', 20, 2),
  ('DSG Princeton Trade-In',             'Fri–Sun, Apr 10–12', '10:00 AM', 'Dick''s Sporting Goods #105, Princeton, NJ',                  'Philadelphia (PA, S. NJ, DE)',          'Multi-sport', 20, 2),
  ('DSG El Segundo Trade-In',            'Fri–Sun, Apr 10–12', '10:00 AM', 'Dick''s Sporting Goods #924, El Segundo, CA',                 'Southern California (LA, OC)',           'Multi-sport', 20, 2),
  ('MNKY Dollard-des-Ormeaux',           'Sat–Sun, Apr 11–12', '10:00 AM', 'MonkeySports, Dollard-des-Ormeaux, QC',                       'Montreal / Quebec (QC)',                 'Hockey',      20, 2),
  ('SLG Markham',                        'Sat–Sun, Apr 11–12', '10:00 AM', 'SidelineSwap / SLG, Markham, ON',                             'Toronto / Ontario (ON)',                 'Multi-sport', 20, 2);

-- WEEK 16: Apr 17–19
insert into events (name, date, time, location, region, sport, pay, spots) values
  ('DSG Bel Air Trade-In',               'Fri–Sun, Apr 17–19', '10:00 AM', 'Dick''s Sporting Goods #1534, Bel Air, MD',                   'Baltimore / DMV (MD, DC, VA)',          'Multi-sport', 20, 2),
  ('DSG Orland Park Trade-In',           'Fri–Sun, Apr 17–19', '10:00 AM', 'Dick''s Sporting Goods #454, Orland Park, IL',                'Chicago (IL, NW Indiana)',              'Multi-sport', 20, 2),
  ('DSG Littleton Trade-In',             'Fri–Sun, Apr 17–19', '10:00 AM', 'Dick''s Sporting Goods #298 "SW Plaza", Littleton, CO',       'Colorado',                              'Multi-sport', 20, 2),
  ('DSG Portage Trade-In',               'Fri–Sun, Apr 17–19', '10:00 AM', 'Dick''s Sporting Goods #1006, Portage, MI',                   'Detroit / Toledo (MI, N. Ohio)',         'Multi-sport', 20, 2),
  ('HOS Katy Trade-In',                  'Fri–Sun, Apr 17–19', '10:00 AM', 'House of Sport #1586, Katy, TX',                              'Houston / DFW (TX)',                    'Multi-sport', 20, 2),
  ('Lifestyles Sports / DSG Garden City','Fri–Sun, Apr 17–19', '10:00 AM', 'Lifestyles Sports / Dick''s #464, Garden City, NY',           'Long Island / NY Metro (NY, NJ, CT)',   'Multi-sport', 20, 2),
  ('DSG Nashua Trade-In',                'Fri–Sun, Apr 17–19', '10:00 AM', 'Dick''s Sporting Goods #616, Nashua, NH',                     'New England (MA, NH, RI, VT, CT)',      'Multi-sport', 20, 2),
  ('DSG East Hanover Trade-In',          'Fri–Sun, Apr 17–19', '10:00 AM', 'Dick''s Sporting Goods #157, East Hanover, NJ',               'New Jersey (NJ)',         'Multi-sport', 20, 2),
  ('DSG Princeton Trade-In',             'Fri–Sun, Apr 17–19', '10:00 AM', 'Dick''s Sporting Goods #105, Princeton, NJ',                  'Philadelphia (PA, S. NJ, DE)',          'Multi-sport', 20, 2),
  ('DSG El Segundo Trade-In',            'Fri–Sun, Apr 17–19', '10:00 AM', 'Dick''s Sporting Goods #924, El Segundo, CA',                 'Southern California (LA, OC)',           'Multi-sport', 20, 2),
  ('TTS Mississauga',                    'Sat–Sun, Apr 18–19', '10:00 AM', 'TTS, Mississauga, ON',                                        'Toronto / Ontario (ON)',                 'Hockey',      20, 2),
  ('SEC London Trade-In',                'Sat–Sun, Apr 18–19', '10:00 AM', 'Sports Excellence, London, ON',                               'Toronto / Ontario (ON)',                 'Hockey',      20, 2);

-- WEEK 17: Apr 24–26
insert into events (name, date, time, location, region, sport, pay, spots) values
  ('DSG Bel Air Trade-In',               'Fri–Sun, Apr 24–26', '10:00 AM', 'Dick''s Sporting Goods #1534, Bel Air, MD',                   'Baltimore / DMV (MD, DC, VA)',          'Multi-sport', 20, 2),
  ('DSG Orland Park Trade-In',           'Fri–Sun, Apr 24–26', '10:00 AM', 'Dick''s Sporting Goods #454, Orland Park, IL',                'Chicago (IL, NW Indiana)',              'Multi-sport', 20, 2),
  ('DSG Colorado Springs Trade-In',      'Fri–Sun, Apr 24–26', '10:00 AM', 'Dick''s Sporting Goods #431, Colorado Springs, CO',           'Colorado',                              'Multi-sport', 20, 2),
  ('DSG Portage Trade-In',               'Fri–Sun, Apr 24–26', '10:00 AM', 'Dick''s Sporting Goods #1006, Portage, MI',                   'Detroit / Toledo (MI, N. Ohio)',         'Multi-sport', 20, 2),
  ('HOS Katy Trade-In',                  'Fri–Sun, Apr 24–26', '10:00 AM', 'House of Sport #1586, Katy, TX',                              'Houston / DFW (TX)',                    'Multi-sport', 20, 2),
  ('DSG Garden City Trade-In',           'Fri–Sun, Apr 24–26', '10:00 AM', 'Dick''s Sporting Goods #464, Garden City, NY',                'Long Island / NY Metro (NY, NJ, CT)',   'Multi-sport', 20, 2),
  ('DSG Nashua Trade-In',                'Fri–Sun, Apr 24–26', '10:00 AM', 'Dick''s Sporting Goods #616, Nashua, NH',                     'New England (MA, NH, RI, VT, CT)',      'Multi-sport', 20, 2),
  ('DSG East Hanover Trade-In',          'Fri–Sun, Apr 24–26', '10:00 AM', 'Dick''s Sporting Goods #157, East Hanover, NJ',               'New Jersey (NJ)',         'Multi-sport', 20, 2),
  ('DSG Princeton Trade-In',             'Fri–Sun, Apr 24–26', '10:00 AM', 'Dick''s Sporting Goods #105, Princeton, NJ',                  'Philadelphia (PA, S. NJ, DE)',          'Multi-sport', 20, 2),
  ('DSG Encinitas Trade-In',             'Fri–Sun, Apr 24–26', '10:00 AM', 'Dick''s Sporting Goods #1412, Encinitas, CA',                 'Southern California (LA, OC)',           'Multi-sport', 20, 2),
  ('TTS Mississauga',                    'Sat–Sun, Apr 25–26', '10:00 AM', 'TTS, Mississauga, ON',                                        'Toronto / Ontario (ON)',                 'Hockey',      20, 2),
  ('SEC Duguy Sports Gatineau',          'Sat–Sun, Apr 25–26', '10:00 AM', 'Duguy Sports Excellence, Gatineau, QC',                       'Montreal / Quebec (QC)',                 'Hockey',      20, 2),
  ('SFS London Trade-In',               'Sat–Sun, Apr 25–26', '10:00 AM', 'Source for Sports, London, ON',                               'Toronto / Ontario (ON)',                 'Hockey',      20, 2);

-- WEEK 18: May 1–3
insert into events (name, date, time, location, region, sport, pay, spots) values
  ('DSG Falls Church Trade-In',          'Fri–Sun, May 1–3',   '10:00 AM', 'Dick''s Sporting Goods #1596 "Bailey''s Crossroad", Falls Church, VA', 'Baltimore / DMV (MD, DC, VA)',  'Multi-sport', 20, 2),
  ('DSG Geneva Trade-In',                'Fri–Sun, May 1–3',   '10:00 AM', 'Dick''s Sporting Goods #442, Geneva, IL',                     'Chicago (IL, NW Indiana)',              'Multi-sport', 20, 2),
  ('DSG Colorado Springs Trade-In',      'Fri–Sun, May 1–3',   '10:00 AM', 'Dick''s Sporting Goods #432, Colorado Springs, CO',           'Colorado',                              'Multi-sport', 20, 2),
  ('DSG Portage Trade-In',               'Fri–Sun, May 1–3',   '10:00 AM', 'Dick''s Sporting Goods #1006, Portage, MI',                   'Detroit / Toledo (MI, N. Ohio)',         'Multi-sport', 20, 2),
  ('DSG Houston Galleria Trade-In',      'Fri–Sun, May 1–3',   '10:00 AM', 'Dick''s Sporting Goods #1325 "Houston Galleria", Houston, TX','Houston / DFW (TX)',                    'Multi-sport', 20, 2),
  ('DSG Garden City Trade-In',           'Fri–Sun, May 1–3',   '10:00 AM', 'Dick''s Sporting Goods #464, Garden City, NY',                'Long Island / NY Metro (NY, NJ, CT)',   'Multi-sport', 20, 2),
  ('Alpine Shop S. Burlington',          'Thu–Fri, Apr 30–May 1','10:00 AM','Alpine Shop, S. Burlington, VT',                             'New England (MA, NH, RI, VT, CT)',      'Multi-sport', 20, 2),
  ('DSG Deptford Trade-In',              'Fri–Sun, May 1–3',   '10:00 AM', 'Dick''s Sporting Goods #1379, Deptford, NJ',                  'Philadelphia (PA, S. NJ, DE)',          'Multi-sport', 20, 2),
  ('DSG Encinitas Trade-In',             'Fri–Sun, May 1–3',   '10:00 AM', 'Dick''s Sporting Goods #1412, Encinitas, CA',                 'Southern California (LA, OC)',           'Multi-sport', 20, 2);

-- WEEK 19: May 8–10
insert into events (name, date, time, location, region, sport, pay, spots) values
  ('DSG Falls Church Trade-In',          'Fri–Sun, May 8–10',  '10:00 AM', 'Dick''s Sporting Goods #1596 "Bailey''s Crossroad", Falls Church, VA', 'Baltimore / DMV (MD, DC, VA)',  'Multi-sport', 20, 2),
  ('DSG Geneva Trade-In',                'Fri–Sun, May 8–10',  '10:00 AM', 'Dick''s Sporting Goods #442, Geneva, IL',                     'Chicago (IL, NW Indiana)',              'Multi-sport', 20, 2),
  ('DSG Lakewood Trade-In',              'Fri–Sun, May 8–10',  '10:00 AM', 'Dick''s Sporting Goods #466, Lakewood, CO',                   'Colorado',                              'Multi-sport', 20, 2),
  ('HOS Strongsville Trade-In',          'Fri–Sun, May 8–10',  '10:00 AM', 'House of Sport #1569, Strongsville, OH',                      'Detroit / Toledo (MI, N. Ohio)',         'Multi-sport', 20, 2),
  ('DSG Houston Galleria Trade-In',      'Fri–Sun, May 8–10',  '10:00 AM', 'Dick''s Sporting Goods #1325 "Houston Galleria", Houston, TX','Houston / DFW (TX)',                    'Multi-sport', 20, 2),
  ('DSG Rockaway Trade-In',              'Fri–Sun, May 8–10',  '10:00 AM', 'Dick''s Sporting Goods #196, Rockaway, NJ',                   'Long Island / NY Metro (NY, NJ, CT)',   'Multi-sport', 20, 2),
  ('DSG Danvers Trade-In',               'Fri–Sun, May 8–10',  '10:00 AM', 'Dick''s Sporting Goods #435, Danvers, MA',                    'New England (MA, NH, RI, VT, CT)',      'Multi-sport', 20, 2),
  ('DSG Pittsburgh South Hills',         'Fri–Sun, May 8–10',  '10:00 AM', 'Dick''s Sporting Goods #638 "South Hills", Pittsburgh, PA',   'Pittsburgh (W. PA, E. Ohio)',           'Multi-sport', 20, 2),
  ('SEC Duguy Sports Gatineau',          'Sat–Sun, May 9–10',  '10:00 AM', 'Duguy Sports Excellence, Gatineau, QC',                       'Montreal / Quebec (QC)',                 'Hockey',      20, 2),
  ('SFS Corbetts Oakville',              'Sat–Sun, May 9–10',  '10:00 AM', 'Corbetts Source for Sports, Oakville, ON',                    'Toronto / Ontario (ON)',                 'Hockey',      20, 2);

-- WEEK 20: May 15–17
insert into events (name, date, time, location, region, sport, pay, spots) values
  ('DSG Falls Church Trade-In',          'Fri–Sun, May 15–17', '10:00 AM', 'Dick''s Sporting Goods #1596 "Bailey''s Crossroad", Falls Church, VA', 'Baltimore / DMV (MD, DC, VA)',  'Multi-sport', 20, 2),
  ('DSG Geneva Trade-In',                'Fri–Sun, May 15–17', '10:00 AM', 'Dick''s Sporting Goods #442, Geneva, IL',                     'Chicago (IL, NW Indiana)',              'Multi-sport', 20, 2),
  ('DSG Lakewood Trade-In',              'Fri–Sun, May 15–17', '10:00 AM', 'Dick''s Sporting Goods #466, Lakewood, CO',                   'Colorado',                              'Multi-sport', 20, 2),
  ('HOS Strongsville Trade-In',          'Fri–Sun, May 15–17', '10:00 AM', 'House of Sport #1569, Strongsville, OH',                      'Detroit / Toledo (MI, N. Ohio)',         'Multi-sport', 20, 2),
  ('DSG Houston Galleria Trade-In',      'Fri–Sun, May 15–17', '10:00 AM', 'Dick''s Sporting Goods #1325 "Houston Galleria", Houston, TX','Houston / DFW (TX)',                    'Multi-sport', 20, 2),
  ('DSG Rockaway Trade-In',              'Fri–Sun, May 15–17', '10:00 AM', 'Dick''s Sporting Goods #196, Rockaway, NJ',                   'Long Island / NY Metro (NY, NJ, CT)',   'Multi-sport', 20, 2),
  ('DSG Danvers Trade-In',               'Fri–Sun, May 15–17', '10:00 AM', 'Dick''s Sporting Goods #435, Danvers, MA',                    'New England (MA, NH, RI, VT, CT)',      'Multi-sport', 20, 2),
  ('DSG Deptford Trade-In',              'Fri–Sun, May 15–17', '10:00 AM', 'Dick''s Sporting Goods #1379, Deptford, NJ',                  'Philadelphia (PA, S. NJ, DE)',          'Multi-sport', 20, 2),
  ('DSG Pittsburgh South Hills',         'Fri–Sun, May 15–17', '10:00 AM', 'Dick''s Sporting Goods #638 "South Hills", Pittsburgh, PA',   'Pittsburgh (W. PA, E. Ohio)',           'Multi-sport', 20, 2),
  ('DSG Mission Viejo Trade-In',         'Fri–Sun, May 15–17', '10:00 AM', 'Dick''s Sporting Goods #1502, Mission Viejo, CA',             'Southern California (LA, OC)',           'Multi-sport', 20, 2),
  ('MNKY Dollard-des-Ormeaux',           'Sat–Sun, May 16–17', '10:00 AM', 'MonkeySports, Dollard-des-Ormeaux, QC',                       'Montreal / Quebec (QC)',                 'Hockey',      20, 2),
  ('SEC London Trade-In',                'Sat–Sun, May 16–17', '10:00 AM', 'Sports Excellence, London, ON',                               'Toronto / Ontario (ON)',                 'Hockey',      20, 2),
  ('HOS Snyder Trade-In',                'Sat–Sun, May 16–17', '10:00 AM', 'House of Sport, Snyder, NY',                                  'Toronto / Ontario (ON)',                 'Multi-sport', 20, 2);

-- WEEK 22: May 29–31 (Memorial Day Weekend)
insert into events (name, date, time, location, region, sport, pay, spots) values
  ('DSG Camp Hill Trade-In',             'Fri–Sun, May 29–31', '10:00 AM', 'Dick''s Sporting Goods #1333 "West Harrisburg", Camp Hill, PA','Baltimore / DMV (MD, DC, VA)',          'Multi-sport', 20, 2),
  ('DSG Schaumburg Trade-In',            'Fri–Sun, May 29–31', '10:00 AM', 'Dick''s Sporting Goods #412, Schaumburg, IL',                 'Chicago (IL, NW Indiana)',              'Multi-sport', 20, 2),
  ('DSG Lakewood Trade-In',              'Fri–Sun, May 29–31', '10:00 AM', 'Dick''s Sporting Goods #466, Lakewood, CO',                   'Colorado',                              'Multi-sport', 20, 2),
  ('D-BAT Troy Trade-In',                'Fri–Sun, May 29–31', '10:00 AM', 'D-BAT, Troy, MI',                                            'Detroit / Toledo (MI, N. Ohio)',         'Baseball',    20, 2),
  ('DSG Summerwood Trade-In',            'Fri–Sun, May 29–31', '10:00 AM', 'Dick''s Sporting Goods #1329 "Summerwood", Houston, TX',      'Houston / DFW (TX)',                    'Multi-sport', 20, 2),
  ('Lifestyles Sports Wantagh',          'Fri–Sun, May 29–31', '10:00 AM', 'Lifestyles Sports, Wantagh, NY',                              'Long Island / NY Metro (NY, NJ, CT)',   'Multi-sport', 20, 2),
  ('Sports Etc Arlington Trade-In',      'Fri–Sun, May 29–31', '10:00 AM', 'Sports Etc, Arlington, MA',                                   'New England (MA, NH, RI, VT, CT)',      'Multi-sport', 20, 2),
  ('DSG Rockaway Trade-In',              'Fri–Sun, May 29–31', '10:00 AM', 'Dick''s Sporting Goods #196, Rockaway, NJ',                   'New Jersey (NJ)',         'Multi-sport', 20, 2),
  ('DSG Newark Trade-In',                'Fri–Sun, May 29–31', '10:00 AM', 'Dick''s Sporting Goods #34 "Christiana", Newark, DE',         'Philadelphia (PA, S. NJ, DE)',          'Multi-sport', 20, 2),
  ('DSG Pittsburgh South Hills',         'Fri–Sun, May 29–31', '10:00 AM', 'Dick''s Sporting Goods #638 "South Hills", Pittsburgh, PA',   'Pittsburgh (W. PA, E. Ohio)',           'Multi-sport', 20, 2),
  ('DSG Mission Viejo Trade-In',         'Fri–Sun, May 29–31', '10:00 AM', 'Dick''s Sporting Goods #1502, Mission Viejo, CA',             'Southern California (LA, OC)',           'Multi-sport', 20, 2),
  ('MNKY Dollard-des-Ormeaux',           'Sat–Sun, May 23–24', '10:00 AM', 'MonkeySports, Dollard-des-Ormeaux, QC',                       'Montreal / Quebec (QC)',                 'Hockey',      20, 2),
  ('SFS Corbetts Oakville',              'Sat–Sun, May 23–24', '10:00 AM', 'Corbetts Source for Sports, Oakville, ON',                    'Toronto / Ontario (ON)',                 'Hockey',      20, 2);

-- WEEK 23: Jun 5–7
insert into events (name, date, time, location, region, sport, pay, spots) values
  ('DSG Camp Hill Trade-In',             'Fri–Sun, Jun 5–7',   '10:00 AM', 'Dick''s Sporting Goods #1333 "West Harrisburg", Camp Hill, PA','Baltimore / DMV (MD, DC, VA)',          'Multi-sport', 20, 2),
  ('DSG Schaumburg Trade-In',            'Fri–Sun, Jun 5–7',   '10:00 AM', 'Dick''s Sporting Goods #412, Schaumburg, IL',                 'Chicago (IL, NW Indiana)',              'Multi-sport', 20, 2),
  ('MonkeySports Greenwood Village',     'Sat–Sun, Jun 6–7',   '10:00 AM', 'MonkeySports, Greenwood Village, CO',                         'Colorado',                              'Hockey',      20, 2),
  ('MonkeySports Allen',                 'Sat–Sun, Jun 6–7',   '10:00 AM', 'MonkeySports, Allen, TX',                                     'Houston / DFW (TX)',                    'Hockey',      20, 3),
  ('MonkeySports Farmingdale',           'Sat–Sun, Jun 6–7',   '10:00 AM', 'MonkeySports, Farmingdale, NY',                               'Long Island / NY Metro (NY, NJ, CT)',   'Hockey',      20, 2),
  ('MonkeySports Derry',                 'Sat–Sun, Jun 6–7',   '10:00 AM', 'MonkeySports, Derry, NH',                                     'New England (MA, NH, RI, VT, CT)',      'Hockey',      20, 2),
  ('MonkeySports Norwood',               'Sat–Sun, Jun 6–7',   '10:00 AM', 'MonkeySports, Norwood, MA',                                   'New England (MA, NH, RI, VT, CT)',      'Hockey',      20, 2),
  ('MonkeySports Woodbridge Twp',        'Sat–Sun, Jun 6–7',   '10:00 AM', 'MonkeySports, Woodbridge Twp, NJ',                            'New Jersey (NJ)',         'Hockey',      20, 3),
  ('MonkeySports Irvine',                'Sat–Sun, Jun 6–7',   '10:00 AM', 'MonkeySports, Irvine, CA',                                    'Southern California (LA, OC)',           'Hockey',      20, 2),
  ('SEC London Trade-In',                'Sat–Sun, Jun 6–7',   '10:00 AM', 'Sports Excellence, London, ON',                               'Toronto / Ontario (ON)',                 'Hockey',      20, 2),
  ('SEC Duguy Sports Gatineau',          'Sat–Sun, Jun 6–7',   '10:00 AM', 'Duguy Sports Excellence, Gatineau, QC',                       'Montreal / Quebec (QC)',                 'Hockey',      20, 2);

-- WEEK 24: Jun 12–14
insert into events (name, date, time, location, region, sport, pay, spots) values
  ('DSG Camp Hill Trade-In',             'Fri–Sun, Jun 12–14', '10:00 AM', 'Dick''s Sporting Goods #1333 "West Harrisburg", Camp Hill, PA','Baltimore / DMV (MD, DC, VA)',          'Multi-sport', 20, 2),
  ('DSG Schaumburg Trade-In',            'Fri–Sun, Jun 12–14', '10:00 AM', 'Dick''s Sporting Goods #412, Schaumburg, IL',                 'Chicago (IL, NW Indiana)',              'Multi-sport', 20, 2),
  ('MonkeySports Greenwood Village',     'Sat–Sun, Jun 13–14', '10:00 AM', 'MonkeySports, Greenwood Village, CO',                         'Colorado',                              'Hockey',      20, 2),
  ('MonkeySports Allen',                 'Sat–Sun, Jun 13–14', '10:00 AM', 'MonkeySports, Allen, TX',                                     'Houston / DFW (TX)',                    'Hockey',      20, 2),
  ('MonkeySports Derry',                 'Sat–Sun, Jun 13–14', '10:00 AM', 'MonkeySports, Derry, NH',                                     'New England (MA, NH, RI, VT, CT)',      'Hockey',      20, 2),
  ('MonkeySports Norwood',               'Sat–Sun, Jun 13–14', '10:00 AM', 'MonkeySports, Norwood, MA',                                   'New England (MA, NH, RI, VT, CT)',      'Hockey',      20, 2),
  ('MonkeySports Woodbridge Twp',        'Sat–Sun, Jun 13–14', '10:00 AM', 'MonkeySports, Woodbridge Twp, NJ',                            'Philadelphia (PA, S. NJ, DE)',          'Hockey',      20, 3),
  ('MonkeySports Irvine',                'Sat–Sun, Jun 13–14', '10:00 AM', 'MonkeySports, Irvine, CA',                                    'Southern California (LA, OC)',           'Hockey',      20, 2);

-- WEEK 25: Jun 19–21
insert into events (name, date, time, location, region, sport, pay, spots) values
  ('DSG Springfield Trade-In',           'Fri–Sun, Jun 19–21', '10:00 AM', 'Dick''s Sporting Goods #1141, Springfield, VA',                'Baltimore / DMV (MD, DC, VA)',          'Multi-sport', 20, 2),
  ('DSG Tinley Park Trade-In',           'Fri–Sun, Jun 19–21', '10:00 AM', 'Dick''s Sporting Goods #313, Tinley Park, IL',                'Chicago (IL, NW Indiana)',              'Multi-sport', 20, 2),
  ('MonkeySports Greenwood Village',     'Sat–Sun, Jun 20–21', '10:00 AM', 'MonkeySports, Greenwood Village, CO',                         'Colorado',                              'Hockey',      20, 2),
  ('MonkeySports Allen',                 'Sat–Sun, Jun 20–21', '10:00 AM', 'MonkeySports, Allen, TX',                                     'Houston / DFW (TX)',                    'Hockey',      20, 2),
  ('MonkeySports Farmingdale',           'Sat–Sun, Jun 20–21', '10:00 AM', 'MonkeySports, Farmingdale, NY',                               'Long Island / NY Metro (NY, NJ, CT)',   'Hockey',      20, 2),
  ('MonkeySports N. Andover',            'Sat–Sun, Jun 20–21', '10:00 AM', 'MonkeySports, N. Andover, MA',                                'New England (MA, NH, RI, VT, CT)',      'Hockey',      20, 2),
  ('MonkeySports Norwood',               'Sat–Sun, Jun 20–21', '10:00 AM', 'MonkeySports, Norwood, MA',                                   'New England (MA, NH, RI, VT, CT)',      'Hockey',      20, 2),
  ('MonkeySports Woodbridge Twp',        'Sat–Sun, Jun 20–21', '10:00 AM', 'MonkeySports, Woodbridge Twp, NJ',                            'New Jersey (NJ)',         'Hockey',      20, 3),
  ('MonkeySports Irvine',                'Sat–Sun, Jun 20–21', '10:00 AM', 'MonkeySports, Irvine, CA',                                    'Southern California (LA, OC)',           'Hockey',      20, 3),
  ('MNKY Dollard-des-Ormeaux',           'Sat–Sun, Jun 20–21', '10:00 AM', 'MonkeySports, Dollard-des-Ormeaux, QC',                       'Montreal / Quebec (QC)',                 'Hockey',      20, 2),
  ('SEC Duguy Sports Gatineau',          'Sat–Sun, Jun 20–21', '10:00 AM', 'Duguy Sports Excellence, Gatineau, QC',                       'Montreal / Quebec (QC)',                 'Hockey',      20, 2);

-- WEEK 26: Jun 26–28
insert into events (name, date, time, location, region, sport, pay, spots) values
  ('DSG Springfield Trade-In',           'Fri–Sun, Jun 26–28', '10:00 AM', 'Dick''s Sporting Goods #1141, Springfield, VA',                'Baltimore / DMV (MD, DC, VA)',          'Multi-sport', 20, 2),
  ('DSG Tinley Park Trade-In',           'Fri–Sun, Jun 26–28', '10:00 AM', 'Dick''s Sporting Goods #313, Tinley Park, IL',                'Chicago (IL, NW Indiana)',              'Multi-sport', 20, 2),
  ('MonkeySports Allen',                 'Sat–Sun, Jun 27–28', '10:00 AM', 'MonkeySports, Allen, TX',                                     'Houston / DFW (TX)',                    'Hockey',      20, 3),
  ('Amity Harbor Amityville',            'Sat–Sun, Jun 27–28', '10:00 AM', 'Amity Harbor, Amityville, NY',                                'Long Island / NY Metro (NY, NJ, CT)',   'Multi-sport', 20, 2),
  ('MonkeySports N. Andover',            'Sat–Sun, Jun 27–28', '10:00 AM', 'MonkeySports, N. Andover, MA',                                'New England (MA, NH, RI, VT, CT)',      'Hockey',      20, 2),
  ('MonkeySports Woodbridge Twp',        'Sat–Sun, Jun 27–28', '10:00 AM', 'MonkeySports, Woodbridge Twp, NJ',                            'New Jersey (NJ)',         'Hockey',      20, 3),
  ('DSG Boardman Trade-In',              'Fri–Sun, Jun 26–28', '10:00 AM', 'Dick''s Sporting Goods #686, Boardman, OH',                   'Pittsburgh (W. PA, E. Ohio)',           'Multi-sport', 20, 2),
  ('MonkeySports Irvine',                'Sat–Sun, Jun 27–28', '10:00 AM', 'MonkeySports, Irvine, CA',                                    'Southern California (LA, OC)',           'Hockey',      20, 3),
  ('HSM Etobicoke',                      'Sat–Sun, Jun 27–28', '10:00 AM', 'Hockey Shop Marketplace, Etobicoke, ON',                      'Toronto / Ontario (ON)',                 'Hockey',      20, 2),
  ('HSM Belleville',                     'Sat–Sun, Jun 27–28', '10:00 AM', 'Hockey Shop Marketplace, Belleville, ON',                     'Toronto / Ontario (ON)',                 'Hockey',      20, 2),
  ('MNKY Dollard-des-Ormeaux',           'Sat–Sun, Jun 27–28', '10:00 AM', 'MonkeySports, Dollard-des-Ormeaux, QC',                       'Montreal / Quebec (QC)',                 'Hockey',      20, 2);
