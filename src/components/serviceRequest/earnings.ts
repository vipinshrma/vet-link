import { ServiceRequest } from '../../services/serviceRequestService';

/** What the farmer pays in cash for one visit: the service fee plus medicine. */
export const visitCash = (r: ServiceRequest): number => r.fee_npr + (r.medicine_cost_npr ?? 0);

/** Visits this technician has confirmed cash for, newest first. */
export const paidVisits = (mine: ServiceRequest[], technicianId: string): ServiceRequest[] =>
  mine
    .filter((r) => r.technician_id === technicianId && r.technician_paid_at)
    .sort((a, b) => b.technician_paid_at!.localeCompare(a.technician_paid_at!));

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Start of today, this week (weeks start on Sunday in Nepal) and this calendar month. */
export const periodStarts = (now = new Date()) => {
  const today = startOfDay(now);
  return {
    today,
    week: new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay()),
    month: new Date(today.getFullYear(), today.getMonth(), 1),
  };
};

/** Cash collected on visits confirmed at or after `since`. */
export const cashSince = (visits: ServiceRequest[], since: Date): number =>
  visits.filter((r) => new Date(r.technician_paid_at!) >= since).reduce((sum, r) => sum + visitCash(r), 0);
