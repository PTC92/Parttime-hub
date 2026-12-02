-- Dec 2026 – Feb 2027 events, from TI-Events_2026-12-02_to_2027-03-02.xlsx
-- Paste into the Supabase SQL Editor and run. Safe to run twice: rows that
-- already exist (same name + date) are skipped.

INSERT INTO events (name, date, time, location, region, sport, pay, spots)
SELECT v.name, v.date, v.time, v.location, v.region, v.sport, 20, 2
FROM (VALUES
  ('Dick''s Sporting Goods – Lombard', 'Fri–Sun, Dec 4–6', '10:00 AM', 'Dick''s Sporting Goods, 810 E Butterfield Rd, Lombard, IL, 60148-5687', 'Chicago (IL, NW Indiana)', 'Multi-sport / General'),
  ('Sport Chek – Barrie (Georgian Mall)', 'Fri–Sun, Dec 4–6', 'Fri 2:00 PM–7:00 PM · Sat 10:00 AM–6:00 PM · Sun 11:00 AM–5:00 PM', 'Sport Chek, Georgian Mall, HWY 26 & 27 , 509 Bayfield Street, Barrie, ON, L4M 4Z8, Canada', 'Toronto / Ontario (ON)', 'Multi-sport / General'),
  ('SLG – Markham (CF Markville)', 'Fri–Sun, Dec 4–6', 'Fri 2:00 PM–7:00 PM · Sat 10:00 AM–6:00 PM · Sun 10:00 AM–6:00 PM', 'SLG, CF Markville, 5000 Hwy 7, Markham, ON, L3R 4M9, Canada', 'Toronto / Ontario (ON)', 'Multi-sport / General'),
  ('Wesco Sports Center – Brookfield', 'Fri–Sun, Dec 4–6', '10:00 AM', 'Wesco Sports Center, 270 Federal Rd, Brookfield, CT, 06804', 'Long Island / NY Metro (NY, NJ, CT)', 'Multi-sport / General'),
  ('Ski Haus – Woburn', 'Fri–Sun, Dec 4–6', 'Fri 2:00 PM–7:00 PM · Sat 10:00 AM–6:00 PM · Sun 11:00 AM–4:00 PM', 'Ski Haus, 2 Elm St Unit B, Woburn, MA, 01801', 'New England (MA, NH, RI, VT, CT)', 'Ski / Snowboard'),
  ('D&Q Ski and Snowboard – Cherry Hill', 'Fri–Sun, Dec 4–6', 'Fri 12:00 PM–7:00 PM · Sat 11:00 AM–5:00 PM · Sun 11:00 AM–5:00 PM', 'D&Q Ski and Snowboard, 1409 NJ-70 Unit 200, Cherry Hill, NJ, 08034', 'Philadelphia + South Jersey', 'Ski / Snowboard'),
  ('Dick''s Sporting Goods – Daly City', 'Fri–Sun, Dec 4–6', '10:00 AM', 'Dick''s Sporting Goods, 64 Serramonte Center, Daly City, CA, 94015-2345', 'Northern California (SF Bay Area)', 'Multi-sport / General'),
  ('Dick''s Sporting Goods – Fairless Hills (Oxford Valley)', 'Fri–Sun, Dec 4–6', '10:00 AM', 'Dick''s Sporting Goods, 150 Commerce Blvd, Fairless Hills, PA, 19030-1022', 'Philadelphia + South Jersey', 'Multi-sport / General'),
  ('Burton – Santa Monica Flagship', 'Fri–Sun, Dec 4–6', 'Fri 2:00 PM–7:00 PM · Sat 11:00 AM–7:00 PM · Sun 11:00 AM–7:00 PM', 'Burton, 1460 4th St, Santa Monica, CA, 90401', 'Southern California (LA, OC)', 'Ski / Snowboard'),
  ('Dick''s Sporting Goods – San Diego', 'Fri–Sun, Dec 4–6', '10:00 AM', 'Dick''s Sporting Goods, San Diego, CA, 92109', 'San Diego', 'Multi-sport / General'),
  ('Cedar Park Youth League – Grinch Fest', 'Sat–Sun, Dec 5–6', 'Sat 9:00 AM–5:00 PM · Sun 9:00 AM–5:00 PM', 'Cedar Park Youth League, 1225 Cypress Creek Road, Cedar Park, TX, 78613', 'Houston / DFW (TX)', 'Multi-sport / General'),
  ('Just Hockey Source for Sports – North York', 'Wed–Thu, Dec 9–10', 'Wed 2:00 PM–7:00 PM · Thu 2:00 PM–7:00 PM', 'Just Hockey Source for Sports, 900 Don Mills Road, North York, ON, M3C 1V6, Canada', 'Toronto / Ontario (ON)', 'Hockey'),
  ('Amity Harbor Sports – Hauppauge (The Rinx Pro Shop)', 'Thu–Sun, Dec 10–13', 'Thu 5:00 PM–9:00 PM · Sat 10:00 AM–6:00 PM · Sun 10:00 AM–6:00 PM', 'The Rinx Pro Shop, 660 Terry Rd, Hauppauge, NY, 11788', 'Long Island / NY Metro (NY, NJ, CT)', 'Hockey'),
  ('Zimmermann''s Skis, Boards & More – Nashua', 'Thu, Dec 10', 'Thu 2:00 PM–7:00 PM', 'Zimmermann''s Skis, Boards & More, 314 Daniel Webster Hwy, Nashua, NH, 03060', 'New England (MA, NH, RI, VT, CT)', 'Ski / Snowboard'),
  ('On Your Game Pro Shop – Grand Rapids', 'Fri–Sun, Dec 11–13', 'Fri 4:00 PM–7:00 PM · Sat 9:00 AM–4:00 PM · Sun 11:00 AM–2:00 PM', 'On Your Game Pro Shop, 2550 Patterson Ave SE, Grand Rapids, MI, 49546', 'Detroit / Toledo (MI, N. Ohio)', 'Hockey'),
  ('Majer Hockey – North York', 'Fri–Sun, Dec 11–13', '10:00 AM', 'Majer Hockey, 4610 Dufferin St, North York, ON, M3H 5S4, Canada', 'Toronto / Ontario (ON)', 'Hockey'),
  ('Dick''s Sporting Goods – Prosper', 'Fri–Sun, Dec 11–13', '10:00 AM', 'Dick''s Sporting Goods, 700 Richland Blvd, Gates of Prosper, Prosper, TX, 75078', 'Houston / DFW (TX)', 'Multi-sport / General'),
  ('California Ski Company – Berkeley', 'Fri–Sun, Dec 11–13', 'Fri 2:00 PM–6:00 PM · Sat 10:00 AM–6:00 PM · Sun 10:00 AM–6:00 PM', 'California Ski Company, 843B Gilman Street, Berkeley, CA, 94710', 'Northern California (SF Bay Area)', 'Ski / Snowboard'),
  ('Burton – Santa Monica Flagship', 'Fri–Sun, Dec 11–13', 'Fri 2:00 PM–7:00 PM · Sat 11:00 AM–7:00 PM · Sun 11:00 AM–7:00 PM', 'Burton, 1460 4th St, Santa Monica, CA, 90401', 'Southern California (LA, OC)', 'Ski / Snowboard'),
  ('Charlie Rose Baseball Supply – San Diego', 'Fri–Sun, Dec 11–13', 'Fri 2:00 PM–6:00 PM · Sat 9:00 AM–4:00 PM · Sun 10:00 AM–3:00 PM', 'Charlie Rose Baseball Supply, 9353 Clairemont Mesa Blvd C, San Diego, CA, 92123', 'San Diego', 'Baseball'),
  ('MonkeySports – Dollard-des-Ormeaux (Montreal)', 'Fri–Sun, Jan 8–10', 'Fri 2:00 PM–7:00 PM · Sat 10:00 AM–5:00 PM · Sun 10:00 AM–5:00 PM', 'MonkeySports, 61 Brunswick Blvd, Dollard-Des Ormeaux, QC, H9B 2N4, Canada', 'Montreal / Quebec (QC)', 'Hockey'),
  ('SLG – Richmond Hill (Hillcrest Mall)', 'Fri–Sun, Jan 8–10', '10:00 AM', 'SLG, Hillcrest Mall, 9350 Yonge St, Richmond Hill, ON, L4C 5G2, Canada', 'Toronto / Ontario (ON)', 'Multi-sport / General'),
  ('MonkeySports – Dollard-des-Ormeaux (Montreal)', 'Fri–Sun, Jan 15–17', 'Fri 2:00 PM–7:00 PM · Sat 10:00 AM–5:00 PM · Sun 10:00 AM–5:00 PM', 'MonkeySports, 61 Brunswick Blvd, Dollard-Des Ormeaux, QC, H9B 2N4, Canada', 'Montreal / Quebec (QC)', 'Hockey')
) AS v(name, date, time, location, region, sport)
WHERE NOT EXISTS (SELECT 1 FROM events e WHERE e.name = v.name AND e.date = v.date);
