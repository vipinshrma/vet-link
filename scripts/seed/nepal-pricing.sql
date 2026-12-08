-- ===========================================================================
-- VetLink: service catalog with Nepal pricing — part 3 of 3
-- ===========================================================================
-- Run after nepal-seed-2-providers.sql. Safe to run more than once.
-- Run the WHOLE file (no text selected).
--
-- These are the launch fees in NPR for the Chitwan pilot: a fixed base fee per
-- visit, set below urban Kathmandu clinic prices because the technician travels
-- to the farm and most requests come from smallholders. Medicine is never
-- included; it is billed as a separate line at the visit.
--
-- Tune the numbers here, not in the app: the app reads base_fee_npr from this
-- table and formats it with formatNpr().
--
-- A distance-based travel fee on top of this is the documented v2 item. When
-- that lands, keep base_fee_npr as the service fee and add the travel charge as
-- its own line, so the farmer still sees one clear number per service.
-- ===========================================================================

INSERT INTO service_types (code, name, name_ne, category, base_fee_npr, allowed_roles, sort_order, is_active)
VALUES
  -- A. Livestock health
  ('A1',  'General health check-up',                     'सामान्य स्वास्थ्य जाँच',                  'livestock',  500, ARRAY['vet','technician'],  1, true),
  ('A2',  'Vaccination',                                 'खोप',                                     'livestock',  350, ARRAY['vet','technician'],  2, true),
  ('A3',  'Deworming',                                   'कृमिनाशक (जुका मार्ने)',                  'livestock',  300, ARRAY['vet','technician'],  3, true),
  ('A4',  'Treatment of sick animal',                    'बिरामी पशुको उपचार',                      'livestock',  700, ARRAY['vet','technician'],  4, true),
  ('A5',  'Mastitis diagnosis and treatment',            'थुन रोग (मास्टाइटिस) उपचार',             'livestock',  700, ARRAY['vet','technician'],  5, true),
  ('A6',  'Wound dressing / first aid',                  'घाउ उपचार / प्राथमिक उपचार',              'livestock',  500, ARRAY['vet','technician'],  6, true),
  ('A7',  'Fever, bloat, diarrhea or breathing problem', 'ज्वरो, अफारा, पखाला वा श्वास समस्या',       'livestock',  700, ARRAY['vet','technician'],  7, true),
  ('A8',  'Artificial insemination (AI)',                'कृत्रिम गर्भाधान (AI)',                    'livestock', 1200, ARRAY['vet','technician'],  8, true),
  ('A9',  'Pregnancy diagnosis (PD)',                    'गर्भ जाँच (PD)',                           'livestock',  500, ARRAY['vet','technician'],  9, true),
  ('A10', 'Birthing help',                               'ब्याउने क्रममा सहयोग',                     'livestock', 1500, ARRAY['vet','technician'], 10, true),

  -- B. Pets
  ('B1',  'General pet check-up',                        'घरपालुवा सामान्य जाँच',                    'pet',        600, ARRAY['vet'],              11, true),
  ('B2',  'Pet vaccination',                             'घरपालुवा खोप',                             'pet',        800, ARRAY['vet','technician'], 12, true),
  ('B3',  'Pet deworming',                               'घरपालुवा कृमिनाशक',                        'pet',        400, ARRAY['vet','technician'], 13, true),
  ('B4',  'Skin, mange, tick and flea treatment',        'छाला, लुतो, चुसी र उपियाँ उपचार',           'pet',        700, ARRAY['vet'],              14, true),
  ('B5',  'Pet emergency care / injury',                 'घरपालुवा आपतकालीन उपचार / चोटपटक',          'pet',       1500, ARRAY['vet'],              15, true),

  -- Emergency sits on its own button, not in the list
  ('EMERGENCY', 'Emergency visit',                       'आपतकालीन सेवा',                            'emergency', 1500, ARRAY['vet','technician'],  0, true)
ON CONFLICT (code) DO UPDATE SET
  name         = EXCLUDED.name,
  name_ne      = EXCLUDED.name_ne,
  category     = EXCLUDED.category,
  base_fee_npr = EXCLUDED.base_fee_npr,
  allowed_roles = EXCLUDED.allowed_roles,
  sort_order   = EXCLUDED.sort_order,
  is_active    = EXCLUDED.is_active;

-- Check: the full Nepal catalog, cheapest first
SELECT code, name, name_ne, category, base_fee_npr, allowed_roles
FROM service_types
ORDER BY sort_order;

-- Sanity: no fee left at an India-scale placeholder, no missing Nepali label
SELECT
  count(*)                                             AS services,
  count(*) FILTER (WHERE base_fee_npr < 250)           AS suspiciously_cheap,
  count(*) FILTER (WHERE name_ne IS NULL)               AS missing_nepali_name
FROM service_types;
