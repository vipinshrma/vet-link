import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvailableRequest, ProviderStatus, serviceRequestService } from '../../services/serviceRequestService';
import { locationService } from '../../services/locationService';
import { formatNpr, serviceIcon } from './requestUi';

// Open requests are hidden from technicians by row security, so live updates
// cannot announce new ones: the list is re-read while the app is open.
const LIST_POLL_MS = 15_000;
// The server matches on last_latitude/longitude, so an online technician keeps it fresh.
const LOCATION_PING_MS = 2 * 60_000;

interface VetRequests {
  /** Null until loaded, and for accounts without a vet profile. */
  status: ProviderStatus | null;
  loaded: boolean;
  open: AvailableRequest[];
  error: string | null;
  /** Goes up after every check, so screens can refresh their own data in step. */
  checks: number;
  refresh: () => Promise<void>;
  /** While true (the Jobs list is on screen), requests count as seen and no banner shows. */
  setListVisible: (visible: boolean) => void;
}

const VetRequestsContext = createContext<VetRequests | null>(null);

export const useVetRequests = (): VetRequests => {
  const value = useContext(VetRequestsContext);
  if (!value) throw new Error('useVetRequests needs VetRequestsProvider above it');
  return value;
};

/** Number of open requests for the Jobs tab, or undefined when there are none. Safe for farmers. */
export const useOpenRequestCount = (): number | undefined =>
  useContext(VetRequestsContext)?.open.length || undefined;

/**
 * Keeps a signed-in vet reachable and tells them about new requests on every
 * screen. `onView` opens the Jobs tab.
 */
export const VetRequestsProvider: React.FC<{ onView: () => void; children: React.ReactNode }> = ({ onView, children }) => {
  const [status, setStatus] = useState<ProviderStatus | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState<AvailableRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [checks, setChecks] = useState(0);
  const [listVisible, setListVisible] = useState(false);
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const started = useRef(0);
  const shown = useRef(0);

  const refresh = useCallback(async () => {
    // A slow answer must not overwrite a newer one, e.g. right after going offline.
    // It still counts when nothing newer has arrived, so slow networks keep working.
    const turn = ++started.current;
    try {
      const me = await serviceRequestService.getMyProviderStatus();
      const available = me?.isOnline && me.isVerified ? await serviceRequestService.listAvailable() : [];
      if (turn < shown.current) return;
      shown.current = turn;
      setStatus(me);
      setOpen(available);
      setError(null);
    } catch (e: any) {
      if (turn < shown.current) return;
      shown.current = turn;
      setError(e?.message ?? 'Could not load requests');
    }
    setLoaded(true);
    setChecks((n) => n + 1);
  }, []);

  const online = !!status?.isOnline;
  // Opened without internet: keep trying until we know whether they are online.
  const statusUnknown = !status && !!error;

  useEffect(() => {
    refresh();
    // Timers stop while the phone is locked, so check at once when it comes back.
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    return () => subscription.remove();
  }, [refresh]);

  useEffect(() => {
    if (!online && !statusUnknown) return;
    const timer = setInterval(refresh, LIST_POLL_MS);
    return () => clearInterval(timer);
  }, [online, statusUnknown, refresh]);

  useEffect(() => {
    if (!online) return;
    let stopped = false;
    const ping = async () => {
      try {
        // Without a GPS fix the server keeps the last known spot, but still
        // needs to hear from this phone: farmers can only pick active vets.
        const position = await locationService.quickCoordinates().catch(() => undefined);
        // They may have gone offline while the GPS was working.
        if (!stopped) await serviceRequestService.setOnline(true, position);
      } catch {
        // The next ping tries again.
      }
    };
    const timer = setInterval(ping, LOCATION_PING_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [online]);

  const markSeen = useCallback(
    () => setSeen((old) => (open.every((r) => old.has(r.id)) ? old : new Set([...old, ...open.map((r) => r.id)]))),
    [open]
  );

  useEffect(() => {
    if (listVisible) markSeen();
  }, [listVisible, markSeen]);

  const unseen = listVisible ? [] : open.filter((r) => !seen.has(r.id));

  const value = useMemo(
    () => ({ status, loaded, open, error, checks, refresh, setListVisible }),
    [status, loaded, open, error, checks, refresh]
  );

  return (
    <VetRequestsContext.Provider value={value}>
      {children}
      {unseen.length > 0 && (
        <NewRequestBanner
          key={unseen[0].id}
          request={unseen[0]}
          more={unseen.length - 1}
          onView={() => {
            markSeen();
            onView();
          }}
          onDismiss={markSeen}
        />
      )}
    </VetRequestsContext.Provider>
  );
};

const NewRequestBanner: React.FC<{
  request: AvailableRequest;
  more: number;
  onView: () => void;
  onDismiss: () => void;
}> = ({ request, more, onView, onDismiss }) => {
  const insets = useSafeAreaInsets();
  const urgent = request.urgency === 'emergency';
  const title = urgent ? 'Urgent request' : request.asked_for_you ? 'A farmer asked for you' : 'New request';
  const details = `${request.service_name} · ${request.distance_km.toFixed(1)} km · ${formatNpr(request.fee_npr)}${
    more > 0 ? ` · ${more} more` : ''
  }`;

  useEffect(() => {
    Haptics.notificationAsync(
      urgent ? Haptics.NotificationFeedbackType.Warning : Haptics.NotificationFeedbackType.Success
    ).catch(() => {});
    AccessibilityInfo.announceForAccessibility(`${title}. ${details}`);
    // Once per request: the banner is keyed by request id.
  }, []);

  return (
    <View
      style={{ position: 'absolute', top: insets.top + 8, left: 12, right: 12 }}
      className={`rounded-2xl flex-row items-center pl-4 ${urgent ? 'bg-red-600' : 'bg-emerald-700'}`}
    >
      <TouchableOpacity
        onPress={onView}
        className="flex-1 flex-row items-center py-3"
        style={{ minHeight: 64 }}
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${details}. View`}
      >
        <Ionicons name={serviceIcon(request.service_code)} size={24} color="#ffffff" />
        <View className="flex-1 ml-3">
          <Text className="text-base font-inter-bold text-white">{title}</Text>
          <Text className="text-sm font-inter text-white" numberOfLines={2}>
            {details}
          </Text>
        </View>
        <Text className="text-base font-inter-semibold text-white ml-2">View</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onDismiss}
        className="items-center justify-center"
        style={{ width: 48, height: 64 }}
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
      >
        <Ionicons name="close" size={22} color="#ffffff" />
      </TouchableOpacity>
    </View>
  );
};
