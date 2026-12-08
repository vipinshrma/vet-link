import { Ionicons } from '@expo/vector-icons';
import { RequestStatus } from '../../services/serviceRequestService';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Picture for each service in the catalog (scripts/db/service-requests.sql). */
export const SERVICE_ICONS: Record<string, IconName> = {
  A1: 'clipboard-outline',
  A2: 'shield-checkmark-outline',
  A3: 'bug-outline',
  A4: 'medkit-outline',
  A5: 'water-outline',
  A6: 'bandage-outline',
  A7: 'thermometer-outline',
  A8: 'flask-outline',
  A9: 'search-outline',
  A10: 'heart-outline',
  B1: 'paw-outline',
  B2: 'shield-checkmark-outline',
  B3: 'bug-outline',
  B4: 'sparkles-outline',
  B5: 'alert-circle-outline',
  EMERGENCY: 'warning-outline',
};

export const serviceIcon = (code: string): IconName => SERVICE_ICONS[code] ?? 'medkit-outline';

export const formatNpr = (amount: number): string => `Rs ${amount.toLocaleString('en-IN')}`;

/** What the farmer reads for each status, with the colour of its badge. */
export const STATUS_DISPLAY: Record<RequestStatus, { label: string; tone: 'info' | 'success' | 'warning' | 'error' | 'neutral' }> = {
  matching: { label: 'Finding a technician', tone: 'info' },
  accepted: { label: 'Technician accepted', tone: 'info' },
  en_route: { label: 'On the way', tone: 'info' },
  in_service: { label: 'Treating your animal', tone: 'info' },
  completed: { label: 'Visit completed', tone: 'success' },
  paid: { label: 'Paid', tone: 'success' },
  rated: { label: 'Done', tone: 'success' },
  unmatched: { label: 'No technician free', tone: 'warning' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  disputed: { label: 'Issue reported', tone: 'error' },
};

export const TONE_CLASSES: Record<string, { bg: string; text: string }> = {
  info: { bg: 'bg-primary-50', text: 'text-primary-700' },
  success: { bg: 'bg-green-50', text: 'text-green-700' },
  warning: { bg: 'bg-amber-50', text: 'text-amber-700' },
  error: { bg: 'bg-red-50', text: 'text-red-700' },
  neutral: { bg: 'bg-secondary-100', text: 'text-secondary-600' },
};

/** Requests that are still in progress, so the farmer can return to them. */
export const isOpenStatus = (status: RequestStatus): boolean =>
  ['matching', 'accepted', 'en_route', 'in_service'].includes(status);
