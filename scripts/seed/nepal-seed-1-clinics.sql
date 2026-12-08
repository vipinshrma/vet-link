-- ===========================================================================
-- VetLink: clinics in the launch area (Bharatpur / Chitwan, Nepal) — part 1 of 3
-- ===========================================================================
-- Run in the Supabase SQL editor of the project the app uses.
-- Run the WHOLE file (no text selected). Safe to run more than once.
-- Run nepal-reset.sql first if you want a clean slate.
-- Then nepal-seed-2-providers.sql and nepal-pricing.sql.
--
-- IDs: clinics c4e0a000-0000-4000-8000-0000000000NN
-- Addresses, phone numbers and coordinates are realistic development data,
-- not verified real businesses. Replace before any public launch.
-- ===========================================================================

INSERT INTO clinics (id, name, address, city, state, zip_code, phone, email, latitude, longitude, services, rating, review_count, description)
VALUES
  ('c4e0a000-0000-4000-8000-000000000001',
   'Bharatpur Pashu Aspatal', 'Bharatpur-10, Narayangadh', 'Bharatpur', 'Bagmati', '44200',
   '+977 56 520 101', 'bharatpur@vetlink-seed.test', 27.6833, 84.4333,
   ARRAY['General Practice', 'Large Animals', 'Vaccinations']::TEXT[], 4.7, 148,
   'Livestock and pet clinic in central Bharatpur.'),

  ('c4e0a000-0000-4000-8000-000000000002',
   'Chitwan Livestock Service Centre', 'Bharatpur-11, Narayangadh', 'Bharatpur', 'Bagmati', '44200',
   '+977 56 520 202', 'livestock.chitwan@vetlink-seed.test', 27.6760, 84.4290,
   ARRAY['Large Animals', 'Reproduction', 'Nutrition']::TEXT[], 4.5, 96,
   'Cooperative-backed livestock service centre for dairy and buffalo farms.'),

  ('c4e0a000-0000-4000-8000-000000000003',
   'Narayangadh Animal Health Clinic', 'Narayangadh-5, Lions Chowk', 'Bharatpur', 'Bagmati', '44200',
   '+977 56 520 303', 'narayangadh@vetlink-seed.test', 27.6900, 84.4400,
   ARRAY['Emergency Care', 'Surgery', 'General Practice']::TEXT[], 4.6, 112,
   'Walk-in clinic with emergency cover during market hours.'),

  ('c4e0a000-0000-4000-8000-000000000004',
   'Ratnanagar Pashu Sewa Kendra', 'Tandi, Ratnanagar-6', 'Ratnanagar', 'Bagmati', '44204',
   '+977 56 520 404', 'ratnanagar@vetlink-seed.test', 27.6130, 84.5010,
   ARRAY['Vaccinations', 'Deworming', 'Poultry']::TEXT[], 4.4, 71,
   'Field service point for Tandi and the eastern poultry belt.'),

  ('c4e0a000-0000-4000-8000-000000000005',
   'Khairahani Veterinary Clinic', 'Khairahani-4, Chitwan', 'Khairahani', 'Bagmati', '44206',
   '+977 56 520 505', 'khairahani@vetlink-seed.test', 27.6500, 84.4500,
   ARRAY['Large Animals', 'Reproduction', 'Dairy']::TEXT[], 4.5, 83,
   'Dairy-focused clinic serving Khairahani and Chainpur.'),

  ('c4e0a000-0000-4000-8000-000000000006',
   'Meghauli Livestock Cooperative', 'Meghauli-5, Chitwan', 'Meghauli', 'Bagmati', '44207',
   '+977 56 520 606', 'meghauli@vetlink-seed.test', 27.5830, 84.4160,
   ARRAY['Vaccinations', 'Deworming', 'Large Animals']::TEXT[], 4.3, 44,
   'Cooperative clinic; the closest option for western Chitwan.'),

  ('c4e0a000-0000-4000-8000-000000000007',
   'Gaindakot Animal Hospital', 'Gaindakot-4, Nawalpur', 'Gaindakot', 'Gandaki', '33000',
   '+977 78 590 707', 'gaindakot@vetlink-seed.test', 27.7000, 84.4160,
   ARRAY['Emergency Care', 'Surgery', 'Pet Care']::TEXT[], 4.6, 129,
   'Hospital across the bridge from Narayangadh, open late.'),

  ('c4e0a000-0000-4000-8000-000000000008',
   'Kawasoti Veterinary Clinic', 'Kawasoti-3, Nawalpur', 'Kawasoti', 'Gandaki', '33000',
   '+977 78 590 808', 'kawasoti@vetlink-seed.test', 27.6500, 84.1330,
   ARRAY['General Practice', 'Dairy', 'Poultry']::TEXT[], 4.2, 58,
   'Western edge of the trial area.')
ON CONFLICT (id) DO UPDATE SET
  name        = EXCLUDED.name,
  address     = EXCLUDED.address,
  city        = EXCLUDED.city,
  state       = EXCLUDED.state,
  zip_code    = EXCLUDED.zip_code,
  phone       = EXCLUDED.phone,
  email       = EXCLUDED.email,
  latitude    = EXCLUDED.latitude,
  longitude   = EXCLUDED.longitude,
  services    = EXCLUDED.services,
  rating      = EXCLUDED.rating,
  review_count = EXCLUDED.review_count,
  description = EXCLUDED.description;

-- Check: should return 8
SELECT count(*) AS nepal_clinics FROM clinics WHERE id::text LIKE 'c4e0a000-0000-4000-8000-%';
