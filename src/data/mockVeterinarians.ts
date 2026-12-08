import { Veterinarian, TimeSlot } from '../types';

// ---------------------------------------------------------------------------
// Fallback provider data for the Nepal pilot (Bharatpur / Chitwan).
//
// The IDs and clinic_id values match scripts/seed/nepal-seed-2-providers.sql
// and nepal-seed-1-clinics.sql, so a fallback render still joins to the right
// clinic and never points at a placeholder like 'clinic-1'.
//
// Used only when the Supabase query throws (see VetListScreen). The live list
// comes from the database; keep this file in step with the seed, or delete it
// once every screen reads from the API.
// ---------------------------------------------------------------------------

const generateTimeSlots = (start: number, end: number, prefix: string, interval: number = 30): TimeSlot[] => {
  const slots: TimeSlot[] = [];
  let slotId = 1;

  for (let hour = start; hour < end; hour++) {
    for (let minute = 0; minute < 60; minute += interval) {
      const startTime = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      const endMinute = minute + interval;
      const endHour = endMinute >= 60 ? hour + 1 : hour;
      const adjustedEndMinute = endMinute >= 60 ? 0 : endMinute;
      const endTime = `${endHour.toString().padStart(2, '0')}:${adjustedEndMinute.toString().padStart(2, '0')}`;

      slots.push({
        id: `${prefix}-${slotId++}-${startTime.replace(':', '')}`,
        startTime,
        endTime,
        isAvailable: true
      });
    }
  }

  return slots;
};

const fieldSlots = generateTimeSlots(8, 17, 'field');
const emergencySlots = generateTimeSlots(0, 24, 'emergency', 60);

type ProviderSeed = {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialties: string[];
  experience: number;
  rating: number;
  reviewCount: number;
  clinic_id: string;
  emergency?: boolean;
};

// 10 veterinarians and 8 technicians, mirroring the seed file.
const providers: ProviderSeed[] = [
  { id: '7e7e0000-0000-4000-8000-000000000001', name: 'Dr. Suman Adhikari',        email: 'seed-provider-01@vetlink-seed.test', phone: '+977 9851010101', specialties: ['Large Animals', 'Dairy', 'General Practice'],                  experience: 12, rating: 4.8, reviewCount: 104, clinic_id: 'c4e0a000-0000-4000-8000-000000000001' },
  { id: '7e7e0000-0000-4000-8000-000000000002', name: 'Dr. Bimala Gurung',         email: 'seed-provider-02@vetlink-seed.test', phone: '+977 9851010102', specialties: ['Reproduction', 'Artificial Insemination', 'Dairy'],           experience:  9, rating: 4.7, reviewCount:  87, clinic_id: 'c4e0a000-0000-4000-8000-000000000001' },
  { id: '7e7e0000-0000-4000-8000-000000000003', name: 'Dr. Prakash Shrestha',      email: 'seed-provider-03@vetlink-seed.test', phone: '+977 9851010103', specialties: ['General Practice', 'Vaccinations', 'Poultry'],                experience: 15, rating: 4.9, reviewCount: 163, clinic_id: 'c4e0a000-0000-4000-8000-000000000002' },
  { id: '7e7e0000-0000-4000-8000-000000000004', name: 'Dr. Sabina Maharjan',       email: 'seed-provider-04@vetlink-seed.test', phone: '+977 9851010104', specialties: ['Poultry', 'General Practice'],                                experience:  7, rating: 4.5, reviewCount:  62, clinic_id: 'c4e0a000-0000-4000-8000-000000000002' },
  { id: '7e7e0000-0000-4000-8000-000000000005', name: 'Dr. Rajesh Thapa',          email: 'seed-provider-05@vetlink-seed.test', phone: '+977 9851010105', specialties: ['Surgery', 'Emergency Care', 'General Practice'],              experience: 11, rating: 4.6, reviewCount: 118, clinic_id: 'c4e0a000-0000-4000-8000-000000000003', emergency: true },
  { id: '7e7e0000-0000-4000-8000-000000000006', name: 'Dr. Nirmala Tamang',        email: 'seed-provider-06@vetlink-seed.test', phone: '+977 9851010106', specialties: ['Dairy', 'Nutrition', 'Large Animals'],                        experience:  8, rating: 4.4, reviewCount:  71, clinic_id: 'c4e0a000-0000-4000-8000-000000000004' },
  { id: '7e7e0000-0000-4000-8000-000000000007', name: 'Dr. Dipak Karki',           email: 'seed-provider-07@vetlink-seed.test', phone: '+977 9851010107', specialties: ['Large Animals', 'Reproduction', 'Dairy'],                     experience: 14, rating: 4.8, reviewCount: 132, clinic_id: 'c4e0a000-0000-4000-8000-000000000005' },
  { id: '7e7e0000-0000-4000-8000-000000000008', name: 'Dr. Sarita Poudel',         email: 'seed-provider-08@vetlink-seed.test', phone: '+977 9851010108', specialties: ['Pet Care', 'Vaccinations', 'General Practice'],               experience:  6, rating: 4.6, reviewCount:  54, clinic_id: 'c4e0a000-0000-4000-8000-000000000006' },
  { id: '7e7e0000-0000-4000-8000-000000000009', name: 'Dr. Hari Bahadur KC',       email: 'seed-provider-09@vetlink-seed.test', phone: '+977 9851010109', specialties: ['Emergency Care', 'Surgery', 'Large Animals'],                 experience: 18, rating: 4.9, reviewCount: 176, clinic_id: 'c4e0a000-0000-4000-8000-000000000007', emergency: true },
  { id: '7e7e0000-0000-4000-8000-000000000010', name: 'Dr. Anjali Bhattarai',      email: 'seed-provider-10@vetlink-seed.test', phone: '+977 9851010110', specialties: ['General Practice', 'Dairy'],                                  experience:  5, rating: 4.3, reviewCount:  41, clinic_id: 'c4e0a000-0000-4000-8000-000000000008' },
  { id: '7e7e0000-0000-4000-8000-000000000011', name: 'Ram Bahadur Yadav',         email: 'seed-provider-11@vetlink-seed.test', phone: '+977 9851010111', specialties: ['Vaccinations', 'Deworming', 'Large Animals'],                 experience: 10, rating: 4.6, reviewCount:  95, clinic_id: 'c4e0a000-0000-4000-8000-000000000001' },
  { id: '7e7e0000-0000-4000-8000-000000000012', name: 'Sita Kumari Chaudhary',     email: 'seed-provider-12@vetlink-seed.test', phone: '+977 9851010112', specialties: ['Artificial Insemination', 'Reproduction'],                    experience:  8, rating: 4.7, reviewCount:  88, clinic_id: 'c4e0a000-0000-4000-8000-000000000003' },
  { id: '7e7e0000-0000-4000-8000-000000000013', name: 'Bishnu Prasad Ghimire',     email: 'seed-provider-13@vetlink-seed.test', phone: '+977 9851010113', specialties: ['Large Animals', 'Deworming', 'Nutrition'],                    experience: 12, rating: 4.5, reviewCount:  79, clinic_id: 'c4e0a000-0000-4000-8000-000000000004' },
  { id: '7e7e0000-0000-4000-8000-000000000014', name: 'Kamala Tharu',              email: 'seed-provider-14@vetlink-seed.test', phone: '+977 9851010114', specialties: ['Vaccinations', 'Poultry'],                                    experience:  6, rating: 4.4, reviewCount:  37, clinic_id: 'c4e0a000-0000-4000-8000-000000000005' },
  { id: '7e7e0000-0000-4000-8000-000000000015', name: 'Mina Kumari Mahato',        email: 'seed-provider-15@vetlink-seed.test', phone: '+977 9851010115', specialties: ['General Practice', 'Vaccinations', 'Pet Care'],               experience:  4, rating: 4.3, reviewCount:  29, clinic_id: 'c4e0a000-0000-4000-8000-000000000006' },
  { id: '7e7e0000-0000-4000-8000-000000000016', name: 'Tek Bahadur Praja',         email: 'seed-provider-16@vetlink-seed.test', phone: '+977 9851010116', specialties: ['Artificial Insemination', 'Large Animals'],                   experience:  9, rating: 4.6, reviewCount:  84, clinic_id: 'c4e0a000-0000-4000-8000-000000000002' },
  { id: '7e7e0000-0000-4000-8000-000000000017', name: 'Sanjaya Chaudhary',         email: 'seed-provider-17@vetlink-seed.test', phone: '+977 9851010117', specialties: ['Deworming', 'Nutrition', 'Dairy'],                            experience:  7, rating: 4.4, reviewCount:  48, clinic_id: 'c4e0a000-0000-4000-8000-000000000007' },
  { id: '7e7e0000-0000-4000-8000-000000000018', name: 'Rita Kumari Bhandari',      email: 'seed-provider-18@vetlink-seed.test', phone: '+977 9851010118', specialties: ['Pet Care', 'Vaccinations'],                                   experience:  3, rating: 4.2, reviewCount:  18, clinic_id: 'c4e0a000-0000-4000-8000-000000000008' }
];

export const mockVeterinarians: Veterinarian[] = providers.map((p): Veterinarian => ({
  id: p.id,
  name: p.name,
  email: p.email,
  phone: p.phone,
  specialties: p.specialties,
  experience: p.experience,
  rating: p.rating,
  reviewCount: p.reviewCount,
  clinic_id: p.clinic_id,
  availableSlots: p.emergency ? emergencySlots : fieldSlots,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z'
}));

// ---------------------------------------------------------------------------
// Lookups (same API as before the Nepal rewrite)
// ---------------------------------------------------------------------------

export const getVeterinarianById = (vetId: string): Veterinarian | undefined => {
  return mockVeterinarians.find(vet => vet.id === vetId);
};

// Was filtering on `vet.clinicId`, which the Veterinarian type does not have,
// so it always returned []. Filter on clinic_id instead.
export const getVeterinariansByClinic = (clinicId: string): Veterinarian[] => {
  return mockVeterinarians.filter(vet => vet.clinic_id === clinicId);
};

export const getVeterinariansBySpecialty = (specialty: string): Veterinarian[] => {
  return mockVeterinarians.filter(vet =>
    vet.specialties.some(s => s.toLowerCase().includes(specialty.toLowerCase()))
  );
};

export const getEmergencyVeterinarians = (): Veterinarian[] => {
  return mockVeterinarians.filter(vet =>
    vet.specialties.some(specialty =>
      specialty.toLowerCase().includes('emergency') ||
      specialty.toLowerCase().includes('urgent') ||
      specialty.toLowerCase().includes('critical') ||
      specialty.toLowerCase().includes('trauma')
    )
  );
};

export const getTopRatedVeterinarians = (limit: number = 5): Veterinarian[] => {
  return [...mockVeterinarians]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, limit);
};

export const getAvailableVeterinarians = (timeSlot?: string): Veterinarian[] => {
  if (!timeSlot) {
    return mockVeterinarians.filter(vet =>
      vet.availableSlots.some(slot => slot.isAvailable)
    );
  }

  return mockVeterinarians.filter(vet =>
    vet.availableSlots.some(slot =>
      slot.isAvailable &&
      (slot.startTime === timeSlot || slot.startTime <= timeSlot)
    )
  );
};
