import { Clinic, OpeningHours } from '../types';

// ---------------------------------------------------------------------------
// Fallback clinic data for the Nepal pilot (Bharatpur / Chitwan).
//
// The IDs match the rows created by scripts/seed/nepal-seed-1-clinics.sql on
// purpose: SearchScreen and AdvancedSearchScreen look clinics up by
// `clinic_id` coming from the database, so the IDs have to agree or the join
// silently returns undefined.
//
// This file is a fallback only — the live list comes from Supabase. Keep it in
// step with the seed file, or delete it once every screen reads from the API.
// ---------------------------------------------------------------------------

// Nepal week: Sunday to Friday are working days, Saturday is the weekly holiday.
const nepalHours: OpeningHours = {
  sunday:    { isOpen: true,  openTime: '08:00', closeTime: '17:00', breakStart: '12:00', breakEnd: '13:00' },
  monday:    { isOpen: true,  openTime: '08:00', closeTime: '17:00', breakStart: '12:00', breakEnd: '13:00' },
  tuesday:   { isOpen: true,  openTime: '08:00', closeTime: '17:00', breakStart: '12:00', breakEnd: '13:00' },
  wednesday: { isOpen: true,  openTime: '08:00', closeTime: '17:00', breakStart: '12:00', breakEnd: '13:00' },
  thursday:  { isOpen: true,  openTime: '08:00', closeTime: '17:00', breakStart: '12:00', breakEnd: '13:00' },
  friday:    { isOpen: true,  openTime: '08:00', closeTime: '17:00', breakStart: '12:00', breakEnd: '13:00' },
  saturday:  { isOpen: false }
};

const nepalEmergencyHours: OpeningHours = {
  sunday:    { isOpen: true, openTime: '00:00', closeTime: '23:59' },
  monday:    { isOpen: true, openTime: '00:00', closeTime: '23:59' },
  tuesday:   { isOpen: true, openTime: '00:00', closeTime: '23:59' },
  wednesday: { isOpen: true, openTime: '00:00', closeTime: '23:59' },
  thursday:  { isOpen: true, openTime: '00:00', closeTime: '23:59' },
  friday:    { isOpen: true, openTime: '00:00', closeTime: '23:59' },
  saturday:  { isOpen: true, openTime: '00:00', closeTime: '23:59' }
};

const payments = ['Cash', 'eSewa', 'Khalti'];

// The Clinic type declares `hours`, but the screens read `openingHours`
// (VetProfileScreen, accessibilityUtils). Carry both so neither path breaks.
export type ClinicWithHours = Clinic & { openingHours: OpeningHours };

const clinic = (
  id: string,
  name: string,
  address: string,
  city: string,
  state: string,
  zip_code: string,
  phone: string,
  email: string,
  latitude: number,
  longitude: number,
  services: string[],
  rating: number,
  reviewCount: number,
  description: string,
  hours: OpeningHours = nepalHours
): ClinicWithHours => ({
  id,
  name,
  address,
  city,
  state,
  zip_code,
  phone,
  email,
  description,
  coordinates: { latitude, longitude },
  latitude,
  longitude,
  services,
  insuranceAccepted: [],
  paymentMethods: payments,
  hours,
  openingHours: hours,
  photos: [],
  rating,
  reviewCount,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z'
});

export const mockClinics: ClinicWithHours[] = [
  clinic(
    'c4e0a000-0000-4000-8000-000000000001', 'Bharatpur Pashu Aspatal',
    'Bharatpur-10, Narayangadh', 'Bharatpur', 'Bagmati', '44200',
    '+977 56 520 101', 'bharatpur@vetlink-seed.test', 27.6833, 84.4333,
    ['General Practice', 'Large Animals', 'Vaccinations'], 4.7, 148,
    'Livestock and pet clinic in central Bharatpur.'
  ),
  clinic(
    'c4e0a000-0000-4000-8000-000000000002', 'Chitwan Livestock Service Centre',
    'Bharatpur-11, Narayangadh', 'Bharatpur', 'Bagmati', '44200',
    '+977 56 520 202', 'livestock.chitwan@vetlink-seed.test', 27.6760, 84.4290,
    ['Large Animals', 'Reproduction', 'Nutrition'], 4.5, 96,
    'Cooperative-backed livestock service centre for dairy and buffalo farms.'
  ),
  clinic(
    'c4e0a000-0000-4000-8000-000000000003', 'Narayangadh Animal Health Clinic',
    'Narayangadh-5, Lions Chowk', 'Bharatpur', 'Bagmati', '44200',
    '+977 56 520 303', 'narayangadh@vetlink-seed.test', 27.6900, 84.4400,
    ['Emergency Care', 'Surgery', 'General Practice'], 4.6, 112,
    'Walk-in clinic with emergency cover during market hours.',
    nepalEmergencyHours
  ),
  clinic(
    'c4e0a000-0000-4000-8000-000000000004', 'Ratnanagar Pashu Sewa Kendra',
    'Tandi, Ratnanagar-6', 'Ratnanagar', 'Bagmati', '44204',
    '+977 56 520 404', 'ratnanagar@vetlink-seed.test', 27.6130, 84.5010,
    ['Vaccinations', 'Deworming', 'Poultry'], 4.4, 71,
    'Field service point for Tandi and the eastern poultry belt.'
  ),
  clinic(
    'c4e0a000-0000-4000-8000-000000000005', 'Khairahani Veterinary Clinic',
    'Khairahani-4, Chitwan', 'Khairahani', 'Bagmati', '44206',
    '+977 56 520 505', 'khairahani@vetlink-seed.test', 27.6500, 84.4500,
    ['Large Animals', 'Reproduction', 'Dairy'], 4.5, 83,
    'Dairy-focused clinic serving Khairahani and Chainpur.'
  ),
  clinic(
    'c4e0a000-0000-4000-8000-000000000006', 'Meghauli Livestock Cooperative',
    'Meghauli-5, Chitwan', 'Meghauli', 'Bagmati', '44207',
    '+977 56 520 606', 'meghauli@vetlink-seed.test', 27.5830, 84.4160,
    ['Vaccinations', 'Deworming', 'Large Animals'], 4.3, 44,
    'Cooperative clinic; the closest option for western Chitwan.'
  ),
  clinic(
    'c4e0a000-0000-4000-8000-000000000007', 'Gaindakot Animal Hospital',
    'Gaindakot-4, Nawalpur', 'Gaindakot', 'Gandaki', '33000',
    '+977 78 590 707', 'gaindakot@vetlink-seed.test', 27.7000, 84.4160,
    ['Emergency Care', 'Surgery', 'Pet Care'], 4.6, 129,
    'Hospital across the bridge from Narayangadh, open late.',
    nepalEmergencyHours
  ),
  clinic(
    'c4e0a000-0000-4000-8000-000000000008', 'Kawasoti Veterinary Clinic',
    'Kawasoti-3, Nawalpur', 'Kawasoti', 'Gandaki', '33000',
    '+977 78 590 808', 'kawasoti@vetlink-seed.test', 27.6500, 84.1330,
    ['General Practice', 'Dairy', 'Poultry'], 4.2, 58,
    'Western edge of the trial area.'
  )
];

// ---------------------------------------------------------------------------
// Lookups (same API as before the Nepal rewrite)
// ---------------------------------------------------------------------------

export const getClinicById = (clinicId: string): Clinic | undefined => {
  return mockClinics.find(clinic => clinic.id === clinicId);
};

export const getClinicsByService = (service: string): Clinic[] => {
  return mockClinics.filter(clinic =>
    clinic.services.some(s => s.toLowerCase().includes(service.toLowerCase()))
  );
};

export const getEmergencyClinics = (): Clinic[] => {
  return mockClinics.filter(clinic =>
    clinic.services.some(service =>
      service.toLowerCase().includes('emergency') ||
      service.toLowerCase().includes('urgent')
    )
  );
};
