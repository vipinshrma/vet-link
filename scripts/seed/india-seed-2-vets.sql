-- VetLink: sample veterinarians in India (development data), part 2 of 2.
-- Run in the Supabase SQL editor of the project the app uses
-- (check the project ref in the dashboard URL matches SUPABASE_URL in .env).
-- Run the WHOLE file (no text selected). Safe to run more than once.
-- Remove everything again with scripts/seed/india-seed-cleanup.sql.
-- Run india-seed-1-clinics.sql first: vets are linked to those clinics.
--
-- Seed vets get auth users with NO password, so nobody can sign in as them.
-- Their emails use the reserved .test domain: seed-vet-NN@vetlink-seed.test
-- IDs: vets 7e700000-0000-4000-8000-0000000000NN

-- 2. Auth users for the vets (no password: they cannot sign in)
INSERT INTO auth.users (id, instance_id, aud, role, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
VALUES
  ('7e700000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-01@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Ananya Sharma', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-02@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Rohan Mehta', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-03@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Kavita Rao', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-04@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Arjun Malhotra', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-05@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Priya Desai', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000006', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-06@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Siddharth Kulkarni', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000007', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-07@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Neha Iyer', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000008', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-08@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Vikram Singh', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000009', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-09@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Meera Nair', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000010', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-10@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Karthik Reddy', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000011', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-11@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Aisha Khan', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000012', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-12@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Rahul Bhat', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000013', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-13@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Sneha Patil', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000014', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-14@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Aditya Varma', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000015', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-15@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Lakshmi Subramanian', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000016', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-16@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Nikhil Joshi', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000017', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-17@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Riya Banerjee', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000018', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-18@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Harpreet Kaur', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000019', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-19@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Gurpreet Sandhu', 'userType', 'veterinarian'), NOW(), NOW(), NOW()),
  ('7e700000-0000-4000-8000-000000000020', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'seed-vet-20@vetlink-seed.test', '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('name', 'Dr. Manish Choudhary', 'userType', 'veterinarian'), NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- 3. Profiles (upsert, in case a signup trigger already created them)
INSERT INTO profiles (id, name, email, phone, user_type)
VALUES
  ('7e700000-0000-4000-8000-000000000001', 'Dr. Ananya Sharma', 'seed-vet-01@vetlink-seed.test', '+91 98000 20000', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000002', 'Dr. Rohan Mehta', 'seed-vet-02@vetlink-seed.test', '+91 98000 20123', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000003', 'Dr. Kavita Rao', 'seed-vet-03@vetlink-seed.test', '+91 98000 20246', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000004', 'Dr. Arjun Malhotra', 'seed-vet-04@vetlink-seed.test', '+91 98000 20369', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000005', 'Dr. Priya Desai', 'seed-vet-05@vetlink-seed.test', '+91 98000 20492', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000006', 'Dr. Siddharth Kulkarni', 'seed-vet-06@vetlink-seed.test', '+91 98000 20615', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000007', 'Dr. Neha Iyer', 'seed-vet-07@vetlink-seed.test', '+91 98000 20738', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000008', 'Dr. Vikram Singh', 'seed-vet-08@vetlink-seed.test', '+91 98000 20861', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000009', 'Dr. Meera Nair', 'seed-vet-09@vetlink-seed.test', '+91 98000 20984', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000010', 'Dr. Karthik Reddy', 'seed-vet-10@vetlink-seed.test', '+91 98000 21107', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000011', 'Dr. Aisha Khan', 'seed-vet-11@vetlink-seed.test', '+91 98000 21230', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000012', 'Dr. Rahul Bhat', 'seed-vet-12@vetlink-seed.test', '+91 98000 21353', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000013', 'Dr. Sneha Patil', 'seed-vet-13@vetlink-seed.test', '+91 98000 21476', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000014', 'Dr. Aditya Varma', 'seed-vet-14@vetlink-seed.test', '+91 98000 21599', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000015', 'Dr. Lakshmi Subramanian', 'seed-vet-15@vetlink-seed.test', '+91 98000 21722', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000016', 'Dr. Nikhil Joshi', 'seed-vet-16@vetlink-seed.test', '+91 98000 21845', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000017', 'Dr. Riya Banerjee', 'seed-vet-17@vetlink-seed.test', '+91 98000 21968', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000018', 'Dr. Harpreet Kaur', 'seed-vet-18@vetlink-seed.test', '+91 98000 22091', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000019', 'Dr. Gurpreet Sandhu', 'seed-vet-19@vetlink-seed.test', '+91 98000 22214', 'veterinarian'),
  ('7e700000-0000-4000-8000-000000000020', 'Dr. Manish Choudhary', 'seed-vet-20@vetlink-seed.test', '+91 98000 22337', 'veterinarian')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, user_type = 'veterinarian';

-- 4. Veterinarians, linked to clinics
INSERT INTO veterinarians (id, specialties, experience, rating, review_count, clinic_id)
VALUES
  ('7e700000-0000-4000-8000-000000000001', ARRAY['General Practice', 'Preventive Care']::TEXT[], 9, 4.7, 134, 'c1a1c000-0000-4000-8000-000000000001'),
  ('7e700000-0000-4000-8000-000000000002', ARRAY['Dental Care', 'Surgery']::TEXT[], 6, 4.5, 72, 'c1a1c000-0000-4000-8000-000000000001'),
  ('7e700000-0000-4000-8000-000000000003', ARRAY['Emergency Medicine', 'Critical Care']::TEXT[], 14, 4.9, 241, 'c1a1c000-0000-4000-8000-000000000002'),
  ('7e700000-0000-4000-8000-000000000004', ARRAY['Surgery', 'Orthopedics']::TEXT[], 11, 4.8, 187, 'c1a1c000-0000-4000-8000-000000000002'),
  ('7e700000-0000-4000-8000-000000000005', ARRAY['Dermatology', 'Allergology']::TEXT[], 8, 4.6, 98, 'c1a1c000-0000-4000-8000-000000000003'),
  ('7e700000-0000-4000-8000-000000000006', ARRAY['General Practice', 'Nutrition']::TEXT[], 5, 4.4, 51, 'c1a1c000-0000-4000-8000-000000000003'),
  ('7e700000-0000-4000-8000-000000000007', ARRAY['Emergency Medicine', 'Trauma Surgery']::TEXT[], 12, 4.8, 203, 'c1a1c000-0000-4000-8000-000000000004'),
  ('7e700000-0000-4000-8000-000000000008', ARRAY['Orthopedics', 'Rehabilitation']::TEXT[], 15, 4.7, 166, 'c1a1c000-0000-4000-8000-000000000004'),
  ('7e700000-0000-4000-8000-000000000009', ARRAY['Cardiology', 'Internal Medicine']::TEXT[], 13, 4.9, 178, 'c1a1c000-0000-4000-8000-000000000005'),
  ('7e700000-0000-4000-8000-000000000010', ARRAY['General Practice', 'Vaccinations']::TEXT[], 4, 4.3, 39, 'c1a1c000-0000-4000-8000-000000000005'),
  ('7e700000-0000-4000-8000-000000000011', ARRAY['Oncology', 'Pain Management']::TEXT[], 16, 4.9, 152, 'c1a1c000-0000-4000-8000-000000000006'),
  ('7e700000-0000-4000-8000-000000000012', ARRAY['Ophthalmology', 'Surgery']::TEXT[], 10, 4.7, 117, 'c1a1c000-0000-4000-8000-000000000006'),
  ('7e700000-0000-4000-8000-000000000013', ARRAY['Exotic Animals', 'Avian Medicine']::TEXT[], 7, 4.6, 84, 'c1a1c000-0000-4000-8000-000000000007'),
  ('7e700000-0000-4000-8000-000000000014', ARRAY['Dental Care', 'General Practice']::TEXT[], 6, 4.4, 62, 'c1a1c000-0000-4000-8000-000000000007'),
  ('7e700000-0000-4000-8000-000000000015', ARRAY['Internal Medicine', 'Geriatric Care']::TEXT[], 18, 4.8, 209, 'c1a1c000-0000-4000-8000-000000000008'),
  ('7e700000-0000-4000-8000-000000000016', ARRAY['Behavioral Medicine', 'Nutrition']::TEXT[], 8, 4.5, 73, 'c1a1c000-0000-4000-8000-000000000009'),
  ('7e700000-0000-4000-8000-000000000017', ARRAY['Dermatology', 'General Practice']::TEXT[], 7, 4.4, 58, 'c1a1c000-0000-4000-8000-000000000010'),
  ('7e700000-0000-4000-8000-000000000018', ARRAY['Emergency Medicine', 'Surgery']::TEXT[], 10, 4.7, 131, 'c1a1c000-0000-4000-8000-000000000011'),
  ('7e700000-0000-4000-8000-000000000019', ARRAY['Physical Therapy', 'Sports Medicine']::TEXT[], 9, 4.6, 94, 'c1a1c000-0000-4000-8000-000000000011'),
  ('7e700000-0000-4000-8000-000000000020', ARRAY['Large Animals', 'General Practice']::TEXT[], 12, 4.5, 77, 'c1a1c000-0000-4000-8000-000000000012')
ON CONFLICT (id) DO NOTHING;

-- 5. Weekly schedules: Mon-Sat 09:30-18:00, lunch 13:30-14:30, 30-min slots; Sunday off
INSERT INTO veterinarian_schedules (veterinarian_id, day_of_week, is_working, start_time, end_time, break_start_time, break_end_time, slot_duration)
SELECT v.id, d, d <> 0, '09:30', '18:00', '13:30', '14:30', 30
FROM veterinarians v
CROSS JOIN generate_series(0, 6) AS d
WHERE v.id::text LIKE '7e700000-0000-4000-8000-%'
  AND NOT EXISTS (
    SELECT 1 FROM veterinarian_schedules s
    WHERE s.veterinarian_id = v.id AND s.day_of_week = d
  );

-- Check: should return 20 and 140
SELECT
  (SELECT count(*) FROM veterinarians WHERE id::text LIKE '7e700000-0000-4000-8000-%') AS seed_vets,
  (SELECT count(*) FROM veterinarian_schedules WHERE veterinarian_id::text LIKE '7e700000-0000-4000-8000-%') AS seed_schedules;
