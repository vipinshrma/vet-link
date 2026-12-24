import { AppState } from 'react-native';
import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../config/supabase';
import { RequestedVet } from '../types';

// Mirrors scripts/db/service-requests.sql. Every write goes through a database
// function, so the fee, the status order and the first-accept lock live there.

export type RequestStatus =
  | 'matching'
  | 'accepted'
  | 'en_route'
  | 'in_service'
  | 'completed'
  | 'paid'
  | 'rated'
  | 'unmatched'
  | 'cancelled'
  | 'disputed';

export type Urgency = 'emergency' | 'scheduled';

export interface ServiceType {
  code: string;
  name: string;
  name_ne: string | null;
  category: 'livestock' | 'pet' | 'emergency';
  base_fee_npr: number;
  allowed_roles: string[];
  sort_order: number;
}

export interface ServiceRequest {
  id: string;
  farmer_id: string;
  animal_id: number | null;
  service_code: string;
  urgency: Urgency;
  scheduled_for: string | null;
  description: string | null;
  photo_urls: string[];
  latitude: number;
  longitude: number;
  address: string | null;
  status: RequestStatus;
  technician_id: string | null;
  fee_npr: number;
  medicine_cost_npr: number | null;
  visit_notes: string | null;
  visit_photo_urls: string[];
  cancel_reason: string | null;
  cancelled_by: string | null;
  created_at: string;
  matching_since: string;
  accepted_at: string | null;
  en_route_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  closed_at: string | null;
  updated_at: string;
  /** Cash confirmations: the request moves to 'paid' once both are set. */
  farmer_paid_at: string | null;
  technician_paid_at: string | null;
  rating: number | null;
  rating_comment: string | null;
  rated_at: string | null;
  dispute_reason: string | null;
  disputed_at: string | null;
  /** The vet the farmer asked for. Only they see the request until `preferred_until`. */
  preferred_technician_id: string | null;
  preferred_until: string | null;
}

/** An open request as a technician sees it, nearest first. */
export interface AvailableRequest {
  id: string;
  service_code: string;
  service_name: string;
  urgency: Urgency;
  description: string | null;
  photo_urls: string[];
  address: string | null;
  latitude: number;
  longitude: number;
  fee_npr: number;
  created_at: string;
  distance_km: number;
  animal_species: string | null;
  /** The farmer picked this technician, and nobody else sees the request yet. */
  asked_for_you: boolean;
}

export type ProviderRole = 'vet' | 'technician';

export interface RequestContacts {
  farmerName: string | null;
  farmerPhone: string | null;
  technicianName: string | null;
  technicianPhone: string | null;
  technicianPhotoUrl: string | null;
  technicianRole: ProviderRole | null;
}

export interface RequestAnimal {
  name: string;
  species: string;
  breed: string | null;
  age: number | null;
  gender: string | null;
}

export interface ProviderStatus {
  userId: string;
  role: ProviderRole;
  isVerified: boolean;
  isOnline: boolean;
}

export interface NewServiceRequest {
  serviceCode: string;
  urgency: Urgency;
  latitude: number;
  longitude: number;
  animalId?: number;
  description?: string;
  photoUrls?: string[];
  address?: string;
  scheduledFor?: string;
  /** Ask this vet first. Ignored for urgent requests (scripts/db/request-preferred-vet.sql). */
  technicianId?: string;
}

/** Error codes the database functions raise, turned into words for the user. */
const ERROR_MESSAGES: Record<string, string> = {
  not_signed_in: 'Please sign in again.',
  unknown_service: 'That service is not available.',
  not_your_animal: 'Pick one of your own animals.',
  not_a_technician: 'Only technicians can go online.',
  already_taken: 'Another technician already accepted this request.',
  not_available: 'This request is no longer open to you.',
  wrong_state: 'This request has already moved on. Pull to refresh.',
  bad_status: 'That step is not allowed.',
  reason_required: 'Please give a reason.',
  bad_rating: 'Pick between 1 and 5 stars.',
  not_found: 'This request could not be found.',
  bad_location: 'We could not find your location. Update it and try again.',
  duplicate_request: 'You already have an open request for this. You can see it in My requests.',
  vet_unavailable: 'This vet is not available right now.',
  vet_wrong_service: 'This vet does not offer this service.',
  vet_too_far: 'This vet is more than 15 km away.',
};

export class ServiceRequestError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

function fail(error: { message: string }): never {
  const code = Object.keys(ERROR_MESSAGES).find((key) => error.message.includes(key));
  throw new ServiceRequestError(code ?? 'unknown', code ? ERROR_MESSAGES[code] : error.message);
}

const WATCH_BACKUP_MS = 30_000;

/** State updater: takes the incoming request unless the one on screen is newer. */
export const newerRequest =
  (incoming: ServiceRequest) =>
  (current: ServiceRequest | null): ServiceRequest =>
    current && new Date(current.updated_at).getTime() > new Date(incoming.updated_at).getTime() ? current : incoming;

export const serviceRequestService = {
  async listServiceTypes(): Promise<ServiceType[]> {
    const { data, error } = await supabase
      .from('service_types')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');
    if (error) fail(error);
    return data as ServiceType[];
  },

  async create(input: NewServiceRequest): Promise<ServiceRequest> {
    const { data, error } = await (supabase.rpc as any)('create_service_request', {
      p_service_code: input.serviceCode,
      p_urgency: input.urgency,
      p_latitude: input.latitude,
      p_longitude: input.longitude,
      p_animal_id: input.animalId ?? null,
      p_description: input.description ?? null,
      p_photo_urls: input.photoUrls ?? [],
      p_address: input.address ?? null,
      p_scheduled_for: input.scheduledFor ?? null,
      p_technician_id: input.technicianId ?? null,
    });
    if (error) fail(error);
    return data as ServiceRequest;
  },

  /** Requests where the signed-in user is the farmer or the technician, newest first. */
  async listMine(): Promise<ServiceRequest[]> {
    const { data, error } = await (supabase.rpc as any)('my_service_requests');
    if (error) fail(error);
    return data as ServiceRequest[];
  },

  async get(requestId: string): Promise<ServiceRequest> {
    const { data, error } = await supabase
      .from('service_requests' as any)
      .select('*')
      .eq('id', requestId)
      .single();
    if (error) fail(error);
    return data as unknown as ServiceRequest;
  },

  /**
   * Names and phones of the two people on a request. Only the farmer and the
   * assigned technician get a row; the farmer's phone appears once a technician
   * is assigned (scripts/db/request-contacts.sql).
   */
  async getContacts(requestId: string): Promise<RequestContacts | null> {
    const { data, error } = await (supabase.rpc as any)('service_request_contacts', { p_request_id: requestId });
    if (error) fail(error);
    const row = (data as any[])?.[0];
    if (!row) return null;
    return {
      farmerName: row.farmer_name,
      farmerPhone: row.farmer_phone,
      technicianName: row.technician_name,
      technicianPhone: row.technician_phone,
      technicianPhotoUrl: row.technician_photo_url,
      technicianRole: row.technician_role,
    };
  },

  /** The animal on a request, or null when the farmer chose "Not listed" (scripts/db/request-animal.sql). */
  async getAnimal(requestId: string): Promise<RequestAnimal | null> {
    const { data, error } = await (supabase.rpc as any)('service_request_animal', { p_request_id: requestId });
    if (error) fail(error);
    return (data as RequestAnimal[])?.[0] ?? null;
  },

  /** Name and role of a vet the farmer wants to ask, or null if they are gone or not verified. */
  async getVet(vetId: string): Promise<RequestedVet | null> {
    const { data, error } = await supabase
      .from('veterinarians')
      .select('id, provider_role, profiles!inner(name)')
      .eq('id', vetId)
      .eq('is_verified', true)
      .maybeSingle();
    if (error) fail(error);
    if (!data) return null;
    const row = data as any;
    return {
      id: row.id,
      name: row.profiles.name || 'This vet',
      role: row.provider_role === 'technician' ? 'technician' : 'vet',
    };
  },

  /** Online, and had the app open in the last 15 minutes. */
  async isVetReachable(vetId: string): Promise<boolean> {
    const { data, error } = await (supabase.rpc as any)('is_vet_reachable', { p_technician_id: vetId });
    if (error) fail(error);
    return !!data;
  },

  /** The signed-in provider's own matching settings (veterinarians rows are public). */
  async getMyProviderStatus(): Promise<ProviderStatus | null> {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return null;
    const { data, error } = await supabase
      .from('veterinarians')
      .select('provider_role, is_verified, is_online')
      .eq('id', auth.user.id)
      .maybeSingle();
    if (error) fail(error);
    if (!data) return null;
    const row = data as any;
    return {
      userId: auth.user.id,
      role: row.provider_role ?? 'vet',
      isVerified: !!row.is_verified,
      isOnline: !!row.is_online,
    };
  },

  async setOnline(online: boolean, position?: { latitude: number; longitude: number }): Promise<void> {
    const { error } = await (supabase.rpc as any)('set_technician_status', {
      p_online: online,
      p_latitude: position?.latitude ?? null,
      p_longitude: position?.longitude ?? null,
    });
    if (error) fail(error);
  },

  async listAvailable(): Promise<AvailableRequest[]> {
    const { data, error } = await (supabase.rpc as any)('available_service_requests');
    if (error) fail(error);
    return data as AvailableRequest[];
  },

  async accept(requestId: string): Promise<ServiceRequest> {
    const { data, error } = await (supabase.rpc as any)('accept_service_request', {
      p_request_id: requestId,
    });
    if (error) fail(error);
    return data as ServiceRequest;
  },

  /** The vet a farmer asked for says no, so the request opens to everyone nearby. */
  async decline(requestId: string): Promise<void> {
    const { error } = await (supabase.rpc as any)('decline_service_request', { p_request_id: requestId });
    if (error) fail(error);
  },

  async advance(
    requestId: string,
    status: 'en_route' | 'in_service' | 'completed',
    visit?: { notes?: string; medicineCostNpr?: number; photoUrls?: string[] }
  ): Promise<ServiceRequest> {
    const { data, error } = await (supabase.rpc as any)('advance_service_request', {
      p_request_id: requestId,
      p_status: status,
      p_visit_notes: visit?.notes ?? null,
      p_medicine_cost_npr: visit?.medicineCostNpr ?? null,
      p_visit_photo_urls: visit?.photoUrls ?? null,
    });
    if (error) fail(error);
    return data as ServiceRequest;
  },

  async cancel(requestId: string, reason: string): Promise<ServiceRequest> {
    const { data, error } = await (supabase.rpc as any)('cancel_service_request', {
      p_request_id: requestId,
      p_reason: reason,
    });
    if (error) fail(error);
    return data as ServiceRequest;
  },

  /** The farmer says they paid, or the technician says cash was received. */
  async confirmCashPayment(requestId: string): Promise<ServiceRequest> {
    const { data, error } = await (supabase.rpc as any)('confirm_cash_payment', { p_request_id: requestId });
    if (error) fail(error);
    return data as ServiceRequest;
  },

  /** The farmer rates a finished visit, once. */
  async rate(requestId: string, rating: number, comment?: string): Promise<ServiceRequest> {
    const { data, error } = await (supabase.rpc as any)('rate_service_request', {
      p_request_id: requestId,
      p_rating: rating,
      p_comment: comment ?? null,
    });
    if (error) fail(error);
    return data as ServiceRequest;
  },

  /** The farmer reports a problem, up to 7 days after the visit. */
  async reportProblem(requestId: string, reason: string): Promise<ServiceRequest> {
    const { data, error } = await (supabase.rpc as any)('report_service_problem', {
      p_request_id: requestId,
      p_reason: reason,
    });
    if (error) fail(error);
    return data as ServiceRequest;
  },

  /**
   * Live updates for one request (farmer watching status, technician on a job).
   * Live updates sent while the phone is locked or offline are lost, so this
   * also re-reads the request on (re)connect, when the app comes back, and
   * every 30 seconds. A slow read can arrive late: pass each request through
   * newerRequest. Returns an unsubscribe function.
   */
  watch(requestId: string, onChange: (request: ServiceRequest) => void): () => void {
    let stopped = false;
    const show = (request: ServiceRequest) => {
      if (!stopped) onChange(request);
    };
    const catchUp = () => {
      serviceRequestService.get(requestId).then(show).catch(() => {
        // The next check tries again.
      });
    };

    const channel: RealtimeChannel = supabase
      .channel(`service_request:${requestId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'service_requests', filter: `id=eq.${requestId}` },
        (payload) => show(payload.new as ServiceRequest)
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') catchUp();
      });
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') catchUp();
    });
    const timer = setInterval(catchUp, WATCH_BACKUP_MS);

    return () => {
      stopped = true;
      clearInterval(timer);
      appState.remove();
      supabase.removeChannel(channel);
    };
  },
};
