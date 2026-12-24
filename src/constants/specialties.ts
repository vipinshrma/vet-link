/**
 * The one list of specialties. Vets pick from it and farmers filter by it, so a
 * name that is missing here can never be found. Farm work comes first.
 */
export const SPECIALTIES = [
  'General Practice',
  'Large Animals',
  'Dairy',
  'Poultry',
  'Vaccinations',
  'Deworming',
  'Artificial Insemination',
  'Reproduction',
  'Emergency Care',
  'Nutrition',
  'Surgery',
  'Pet Care',
  'Internal Medicine',
  'Dentistry',
  'Dermatology',
  'Orthopedics',
  'Ophthalmology',
  'Exotic Animals',
];

/** What counts as an emergency vet in searches. The older names stay for vets saved with them. */
export const EMERGENCY_SPECIALTIES = [
  'Emergency Care',
  'Emergency Medicine',
  'Critical Care',
  'Trauma Surgery',
  'Urgent Care',
];
