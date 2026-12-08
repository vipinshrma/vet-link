-- ===========================================================================
-- VetLink: providers in the launch area (Bharatpur / Chitwan, Nepal) — part 2 of 3
-- ===========================================================================
-- Run after nepal-seed-1-clinics.sql.
-- Run the WHOLE file (no text selected). Safe to run more than once.
--
-- IDs: providers 7e7e0000-0000-4000-8000-0000000000NN
--
-- Seed providers get auth users with NO password, so nobody can sign in as
-- them. Emails use the reserved .test domain: seed-provider-NN@vetlink-seed.test
-- Every provider is verified and online at their clinic's location, so the
-- matching function can find them immediately.
-- ===========================================================================

-- 1. Auth users (no password: they cannot sign in) ---------------------------
INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
VALUES
  ('7e7e0000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-01@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Suman Adhikari', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-02@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Bimala Gurung', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-03@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Prakash Shrestha', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-04@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Sabina Maharjan', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-05@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Rajesh Thapa', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000006', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-06@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Nirmala Tamang', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000007', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-07@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Dipak Karki', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000008', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-08@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Sarita Poudel', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000009', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-09@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Hari Bahadur KC', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000010', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-10@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Anjali Bhattarai', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000011', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-11@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Ram Bahadur Yadav', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000012', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-12@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Sita Kumari Chaudhary', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000013', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-13@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Bishnu Prasad Ghimire', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000014', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-14@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Kamala Tharu', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000015', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-15@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Mina Kumari Mahato', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000016', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-16@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Tek Bahadur Praja', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000017', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-17@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Sanjaya Chaudhary', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e7e0000-0000-4000-8000-000000000018', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-provider-18@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Rita Kumari Bhandari', 'userType', 'veterinarian'), NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- 2. Profiles ---------------------------------------------------------------
INSERT INTO profiles (id, name, email, phone, user_type)
VALUES
  ('7e7e0000-0000-4000-8000-000000000001', 'Dr. Suman Adhikari',      'seed-provider-01@vetlink-seed.test', '+977 9851010101', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000002', 'Dr. Bimala Gurung',       'seed-provider-02@vetlink-seed.test', '+977 9851010102', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000003', 'Dr. Prakash Shrestha',    'seed-provider-03@vetlink-seed.test', '+977 9851010103', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000004', 'Dr. Sabina Maharjan',     'seed-provider-04@vetlink-seed.test', '+977 9851010104', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000005', 'Dr. Rajesh Thapa',        'seed-provider-05@vetlink-seed.test', '+977 9851010105', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000006', 'Dr. Nirmala Tamang',      'seed-provider-06@vetlink-seed.test', '+977 9851010106', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000007', 'Dr. Dipak Karki',         'seed-provider-07@vetlink-seed.test', '+977 9851010107', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000008', 'Dr. Sarita Poudel',       'seed-provider-08@vetlink-seed.test', '+977 9851010108', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000009', 'Dr. Hari Bahadur KC',     'seed-provider-09@vetlink-seed.test', '+977 9851010109', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000010', 'Dr. Anjali Bhattarai',    'seed-provider-10@vetlink-seed.test', '+977 9851010110', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000011', 'Ram Bahadur Yadav',       'seed-provider-11@vetlink-seed.test', '+977 9851010111', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000012', 'Sita Kumari Chaudhary',   'seed-provider-12@vetlink-seed.test', '+977 9851010112', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000013', 'Bishnu Prasad Ghimire',   'seed-provider-13@vetlink-seed.test', '+977 9851010113', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000014', 'Kamala Tharu',            'seed-provider-14@vetlink-seed.test', '+977 9851010114', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000015', 'Mina Kumari Mahato',      'seed-provider-15@vetlink-seed.test', '+977 9851010115', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000016', 'Tek Bahadur Praja',       'seed-provider-16@vetlink-seed.test', '+977 9851010116', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000017', 'Sanjaya Chaudhary',       'seed-provider-17@vetlink-seed.test', '+977 9851010117', 'veterinarian'),
  ('7e7e0000-0000-4000-8000-000000000018', 'Rita Kumari Bhandari',    'seed-provider-18@vetlink-seed.test', '+977 9851010118', 'veterinarian')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name, phone = EXCLUDED.phone, user_type = 'veterinarian';

-- 3. Veterinarian rows ------------------------------------------------------
-- provider_role 'vet'        = registered veterinarian (Nepal Veterinary Council)
-- provider_role 'technician' = JTA / paravet (Animal Health and Livestock
--                              Service Professionals Council)
INSERT INTO veterinarians (id, specialties, experience, rating, review_count, clinic_id,
                           provider_role, registration_council, registration_number,
                           is_verified, is_online)
VALUES
  ('7e7e0000-0000-4000-8000-000000000001', ARRAY['Large Animals', 'Dairy', 'General Practice']::TEXT[],        12, 4.8, 104, 'c4e0a000-0000-4000-8000-000000000001', 'vet',        'Nepal Veterinary Council', 'NVC-2081-0412', true, true),
  ('7e7e0000-0000-4000-8000-000000000002', ARRAY['Reproduction', 'Artificial Insemination', 'Dairy']::TEXT[],    9, 4.7,  87, 'c4e0a000-0000-4000-8000-000000000001', 'vet',        'Nepal Veterinary Council', 'NVC-2081-0587', true, true),
  ('7e7e0000-0000-4000-8000-000000000003', ARRAY['General Practice', 'Vaccinations', 'Poultry']::TEXT[],       15, 4.9, 163, 'c4e0a000-0000-4000-8000-000000000002', 'vet',        'Nepal Veterinary Council', 'NVC-2078-0231', true, true),
  ('7e7e0000-0000-4000-8000-000000000004', ARRAY['Poultry', 'General Practice']::TEXT[],                        7, 4.5,  62, 'c4e0a000-0000-4000-8000-000000000002', 'vet',        'Nepal Veterinary Council', 'NVC-2082-0918', true, true),
  ('7e7e0000-0000-4000-8000-000000000005', ARRAY['Surgery', 'Emergency Care', 'General Practice']::TEXT[],       11, 4.6, 118, 'c4e0a000-0000-4000-8000-000000000003', 'vet',        'Nepal Veterinary Council', 'NVC-2079-0344', true, true),
  ('7e7e0000-0000-4000-8000-000000000006', ARRAY['Dairy', 'Nutrition', 'Large Animals']::TEXT[],               8, 4.4,  71, 'c4e0a000-0000-4000-8000-000000000004', 'vet',        'Nepal Veterinary Council', 'NVC-2081-0673', true, true),
  ('7e7e0000-0000-4000-8000-000000000007', ARRAY['Large Animals', 'Reproduction', 'Dairy']::TEXT[],              14, 4.8, 132, 'c4e0a000-0000-4000-8000-000000000005', 'vet',        'Nepal Veterinary Council', 'NVC-2077-0102', true, true),
  ('7e7e0000-0000-4000-8000-000000000008', ARRAY['Pet Care', 'Vaccinations', 'General Practice']::TEXT[],        6, 4.6,  54, 'c4e0a000-0000-4000-8000-000000000006', 'vet',        'Nepal Veterinary Council', 'NVC-2083-0459', true, true),
  ('7e7e0000-0000-4000-8000-000000000009', ARRAY['Emergency Care', 'Surgery', 'Large Animals']::TEXT[],          18, 4.9, 176, 'c4e0a000-0000-4000-8000-000000000007', 'vet',        'Nepal Veterinary Council', 'NVC-2076-0018', true, true),
  ('7e7e0000-0000-4000-8000-000000000010', ARRAY['General Practice', 'Dairy']::TEXT[],                          5, 4.3,  41, 'c4e0a000-0000-4000-8000-000000000008', 'vet',        'Nepal Veterinary Council', 'NVC-2084-0227', true, true),
  ('7e7e0000-0000-4000-8000-000000000011', ARRAY['Vaccinations', 'Deworming', 'Large Animals']::TEXT[],         10, 4.6,  95, 'c4e0a000-0000-4000-8000-000000000001', 'technician', 'Animal Health and Livestock Service Professionals Council', 'AHLSPC-2081-1104', true, true),
  ('7e7e0000-0000-4000-8000-000000000012', ARRAY['Artificial Insemination', 'Reproduction']::TEXT[],             8, 4.7,  88, 'c4e0a000-0000-4000-8000-000000000003', 'technician', 'Animal Health and Livestock Service Professionals Council', 'AHLSPC-2081-1187', true, true),
  ('7e7e0000-0000-4000-8000-000000000013', ARRAY['Large Animals', 'Deworming', 'Nutrition']::TEXT[],            12, 4.5,  79, 'c4e0a000-0000-4000-8000-000000000004', 'technician', 'Animal Health and Livestock Service Professionals Council', 'AHLSPC-2079-1042', true, true),
  ('7e7e0000-0000-4000-8000-000000000014', ARRAY['Vaccinations', 'Poultry']::TEXT[],                            6, 4.4,  37, 'c4e0a000-0000-4000-8000-000000000005', 'technician', 'Animal Health and Livestock Service Professionals Council', 'AHLSPC-2083-1215', true, true),
  ('7e7e0000-0000-4000-8000-000000000015', ARRAY['General Practice', 'Vaccinations', 'Pet Care']::TEXT[],        4, 4.3,  29, 'c4e0a000-0000-4000-8000-000000000006', 'technician', 'Animal Health and Livestock Service Professionals Council', 'AHLSPC-2084-1330', true, true),
  ('7e7e0000-0000-4000-8000-000000000016', ARRAY['Artificial Insemination', 'Large Animals']::TEXT[],             9, 4.6,  84, 'c4e0a000-0000-4000-8000-000000000002', 'technician', 'Animal Health and Livestock Service Professionals Council', 'AHLSPC-2080-1067', true, true),
  ('7e7e0000-0000-4000-8000-000000000017', ARRAY['Deworming', 'Nutrition', 'Dairy']::TEXT[],                     7, 4.4,  48, 'c4e0a000-0000-4000-8000-000000000007', 'technician', 'Animal Health and Livestock Service Professionals Council', 'AHLSPC-2082-1276', true, true),
  ('7e7e0000-0000-4000-8000-000000000018', ARRAY['Pet Care', 'Vaccinations']::TEXT[],                           3, 4.2,  18, 'c4e0a000-0000-4000-8000-000000000008', 'technician', 'Animal Health and Livestock Service Professionals Council', 'AHLSPC-2085-1409', true, true)
ON CONFLICT (id) DO UPDATE SET
  specialties         = EXCLUDED.specialties,
  experience          = EXCLUDED.experience,
  rating              = EXCLUDED.rating,
  review_count        = EXCLUDED.review_count,
  clinic_id           = EXCLUDED.clinic_id,
  provider_role       = EXCLUDED.provider_role,
  registration_council = EXCLUDED.registration_council,
  registration_number = EXCLUDED.registration_number,
  is_verified         = EXCLUDED.is_verified,
  is_online           = EXCLUDED.is_online;

-- 4. Put every provider near their clinic so matching works immediately -------
-- A deterministic offset of up to ~1.1 km, derived from the provider's id, so
-- re-running gives the same positions and the list does not show six people at
-- exactly 0.0 km. Change the 10000.0 to widen or tighten the spread.
UPDATE veterinarians v
SET last_latitude  = c.latitude  + ((hashtext(v.id::text)        % 201) - 100) / 10000.0,
    last_longitude = c.longitude + ((hashtext(v.id::text || 'x') % 201) - 100) / 10000.0,
    last_seen_at   = now()
FROM clinics c
WHERE c.id = v.clinic_id
  AND v.id::text LIKE '7e7e0000-0000-4000-8000-%';

-- 5. Weekly schedules: Mon-Sat 09:30-18:00, lunch 13:30-14:30, 30-min slots
INSERT INTO veterinarian_schedules (veterinarian_id, day_of_week, is_working, start_time, end_time, break_start_time, break_end_time, slot_duration)
SELECT v.id, d, d <> 0, '09:30', '18:00', '13:30', '14:30', 30
FROM veterinarians v
CROSS JOIN generate_series(0, 6) AS d
WHERE v.id::text LIKE '7e7e0000-0000-4000-8000-%'
  AND NOT EXISTS (
    SELECT 1 FROM veterinarian_schedules s
    WHERE s.veterinarian_id = v.id AND s.day_of_week = d
  );

-- Check: should return 18 providers, 10 vets, 8 technicians, 126 schedules,
-- and 0 providers without a location.
SELECT
  (SELECT count(*) FROM veterinarians WHERE id::text LIKE '7e7e0000-0000-4000-8000-%')                                  AS providers,
  (SELECT count(*) FROM veterinarians WHERE id::text LIKE '7e7e0000-%' AND provider_role = 'vet')                        AS vets,
  (SELECT count(*) FROM veterinarians WHERE id::text LIKE '7e7e0000-%' AND provider_role = 'technician')                 AS technicians,
  (SELECT count(*) FROM veterinarian_schedules WHERE veterinarian_id::text LIKE '7e7e0000-%')                            AS schedules,
  (SELECT count(*) FROM veterinarians WHERE id::text LIKE '7e7e0000-%' AND last_latitude IS NULL)                        AS missing_location;
