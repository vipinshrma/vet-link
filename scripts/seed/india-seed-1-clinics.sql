-- VetLink: sample clinics in India (development data), part 1 of 2.
-- Run in the Supabase SQL editor of the project the app uses
-- (check the project ref in the dashboard URL matches SUPABASE_URL in .env).
-- Run the WHOLE file (no text selected). Safe to run more than once.
-- Remove everything again with scripts/seed/india-seed-cleanup.sql.
--
-- IDs: clinics c1a1c000-0000-4000-8000-0000000000NN

-- 1. Clinics
INSERT INTO clinics (id, name, address, city, state, zip_code, phone, email, latitude, longitude, services, rating, review_count, description)
VALUES
  ('c1a1c000-0000-4000-8000-000000000001', 'Paws & Claws Pet Clinic', '14 Hauz Khas Village', 'New Delhi', 'Delhi', '110016', '+91 90000 10000', 'clinic01@vetlink-seed.test', 28.5535, 77.1942, ARRAY['General Practice', 'Vaccinations', 'Dental Care']::TEXT[], 4.6, 212, 'Sample clinic in New Delhi for development.'),
  ('c1a1c000-0000-4000-8000-000000000002', 'Capital 24x7 Animal Hospital', 'B-22 Lajpat Nagar II', 'New Delhi', 'Delhi', '110024', '+91 90000 10111', 'clinic02@vetlink-seed.test', 28.5677, 77.2433, ARRAY['24/7 Emergency Care', 'Surgery', 'Critical Care']::TEXT[], 4.8, 389, 'Sample clinic in New Delhi for development.'),
  ('c1a1c000-0000-4000-8000-000000000003', 'Bandra Pet Wellness Centre', 'Hill Road, Bandra West', 'Mumbai', 'Maharashtra', '400050', '+91 90000 10222', 'clinic03@vetlink-seed.test', 19.0544, 72.834, ARRAY['General Practice', 'Dermatology', 'Grooming']::TEXT[], 4.5, 174, 'Sample clinic in Mumbai for development.'),
  ('c1a1c000-0000-4000-8000-000000000004', 'Andheri Emergency Vet Hospital', 'Veera Desai Road, Andheri West', 'Mumbai', 'Maharashtra', '400053', '+91 90000 10333', 'clinic04@vetlink-seed.test', 19.1307, 72.837, ARRAY['Emergency Care', 'Surgery', 'Orthopedics']::TEXT[], 4.7, 301, 'Sample clinic in Mumbai for development.'),
  ('c1a1c000-0000-4000-8000-000000000005', 'Indiranagar Animal Clinic', '100 Feet Road, Indiranagar', 'Bengaluru', 'Karnataka', '560038', '+91 90000 10444', 'clinic05@vetlink-seed.test', 12.9719, 77.6412, ARRAY['General Practice', 'Cardiology', 'Vaccinations']::TEXT[], 4.7, 256, 'Sample clinic in Bengaluru for development.'),
  ('c1a1c000-0000-4000-8000-000000000006', 'Koramangala Pet Specialty Hospital', '80 Feet Road, Koramangala 4th Block', 'Bengaluru', 'Karnataka', '560034', '+91 90000 10555', 'clinic06@vetlink-seed.test', 12.9352, 77.6245, ARRAY['Surgery', 'Oncology', 'Ophthalmology']::TEXT[], 4.8, 198, 'Sample clinic in Bengaluru for development.'),
  ('c1a1c000-0000-4000-8000-000000000007', 'Jubilee Hills Vet Care', 'Road No. 36, Jubilee Hills', 'Hyderabad', 'Telangana', '500033', '+91 90000 10666', 'clinic07@vetlink-seed.test', 17.4309, 78.4073, ARRAY['General Practice', 'Dental Care', 'Exotic Animals']::TEXT[], 4.4, 143, 'Sample clinic in Hyderabad for development.'),
  ('c1a1c000-0000-4000-8000-000000000008', 'Adyar Animal Hospital', 'LB Road, Adyar', 'Chennai', 'Tamil Nadu', '600020', '+91 90000 10777', 'clinic08@vetlink-seed.test', 13.0012, 80.2565, ARRAY['Urgent Care', 'Internal Medicine', 'Surgery']::TEXT[], 4.6, 167, 'Sample clinic in Chennai for development.'),
  ('c1a1c000-0000-4000-8000-000000000009', 'Koregaon Park Pet Clinic', 'North Main Road, Koregaon Park', 'Pune', 'Maharashtra', '411001', '+91 90000 10888', 'clinic09@vetlink-seed.test', 18.5362, 73.893, ARRAY['General Practice', 'Behavioral Medicine', 'Nutrition']::TEXT[], 4.5, 121, 'Sample clinic in Pune for development.'),
  ('c1a1c000-0000-4000-8000-000000000010', 'Salt Lake Veterinary Centre', 'Sector V, Salt Lake', 'Kolkata', 'West Bengal', '700091', '+91 90000 10999', 'clinic10@vetlink-seed.test', 22.5726, 88.432, ARRAY['General Practice', 'Dermatology', 'Vaccinations']::TEXT[], 4.3, 96, 'Sample clinic in Kolkata for development.'),
  ('c1a1c000-0000-4000-8000-000000000011', 'Tricity Pet Hospital', 'Phase 7, Industrial Area', 'Mohali', 'Punjab', '160055', '+91 90000 11110', 'clinic11@vetlink-seed.test', 30.7046, 76.7179, ARRAY['Emergency Care', 'Surgery', 'Physical Therapy']::TEXT[], 4.6, 154, 'Sample clinic in Mohali for development.'),
  ('c1a1c000-0000-4000-8000-000000000012', 'Pink City Animal Clinic', 'C-Scheme, Ashok Nagar', 'Jaipur', 'Rajasthan', '302001', '+91 90000 11221', 'clinic12@vetlink-seed.test', 26.9124, 75.7873, ARRAY['General Practice', 'Large Animals', 'Vaccinations']::TEXT[], 4.4, 88, 'Sample clinic in Jaipur for development.')
ON CONFLICT (id) DO NOTHING;

-- Check: should return 12
SELECT count(*) AS seed_clinics FROM clinics WHERE id::text LIKE 'c1a1c000-0000-4000-8000-%';
