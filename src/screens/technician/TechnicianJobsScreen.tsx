import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, ActivityIndicator, Alert, Platform, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types';
import {
  serviceRequestService,
  AvailableRequest,
  ProviderStatus,
  ServiceRequest,
} from '../../services/serviceRequestService';
import { locationService } from '../../services/locationService';
import { formatNpr, serviceIcon, STATUS_DISPLAY, isOpenStatus } from '../../components/serviceRequest/requestUi';
import { cashSince, paidVisits, periodStarts, visitCash } from '../../components/serviceRequest/earnings';

// iOS 26 draws a 63pt wide switch, but React Native 0.79 reserves only 51pt.
const WIDE_SWITCH_STYLE =
  Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) >= 26 ? { width: 63 } : undefined;

type Nav = NativeStackNavigationProp<RootStackParamList>;

// Open requests are hidden from technicians by row security, so live updates
// cannot announce new ones: the list re-reads while the screen is open.
const LIST_POLL_MS = 15_000;
// The server matches on last_latitude/longitude, so an online technician keeps it fresh.
const LOCATION_PING_MS = 2 * 60_000;

const ago = (iso: string) => {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  return minutes < 1 ? 'just now' : minutes === 1 ? '1 min ago' : `${minutes} min ago`;
};

const JOB_STATUS_LABEL: Partial<Record<ServiceRequest['status'], string>> = {
  accepted: 'Accepted, start your trip',
  en_route: 'On the way',
  in_service: 'Treating the animal',
  completed: 'Collect cash',
  disputed: 'Confirm cash received',
};

/** Technician home: go online, see open requests nearby, accept one, return to current jobs. */
const TechnicianJobsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();

  const [status, setStatus] = useState<ProviderStatus | null>(null);
  const [statusLoaded, setStatusLoaded] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [jobs, setJobs] = useState<ServiceRequest[]>([]);
  const [open, setOpen] = useState<AvailableRequest[]>([]);
  const [monthCash, setMonthCash] = useState(0);
  const [listError, setListError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const focused = useRef(false);

  const online = !!status?.isOnline;

  const load = useCallback(async () => {
    try {
      const me = await serviceRequestService.getMyProviderStatus();
      setStatus(me);
      if (!me) return;
      const [mine, available] = await Promise.all([
        serviceRequestService.listMine(),
        me.isOnline && me.isVerified ? serviceRequestService.listAvailable() : Promise.resolve([]),
      ]);
      // Finished visits stay listed until the technician confirms the cash.
      const needsCash = (r: ServiceRequest) =>
        ['completed', 'paid', 'rated', 'disputed'].includes(r.status) && !r.technician_paid_at;
      setJobs(mine.filter((r) => r.technician_id === me.userId && (isOpenStatus(r.status) || needsCash(r))));
      setOpen(available);
      setMonthCash(cashSince(paidVisits(mine, me.userId), periodStarts().month));
      setListError(null);
    } catch (e: any) {
      setListError(e?.message ?? 'Could not load requests');
    } finally {
      setStatusLoaded(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      load();
      return () => {
        focused.current = false;
      };
    }, [load])
  );

  useEffect(() => {
    if (!online) return;
    const timer = setInterval(() => focused.current && load(), LIST_POLL_MS);
    return () => clearInterval(timer);
  }, [online, load]);

  useEffect(() => {
    if (!online) return;
    const ping = async () => {
      try {
        // Without a GPS fix the server keeps the last known spot, but still
        // needs to hear from this phone: farmers can only pick active vets.
        const position = await locationService.quickCoordinates().catch(() => undefined);
        await serviceRequestService.setOnline(true, position);
      } catch {
        // The next ping tries again.
      }
    };
    const timer = setInterval(ping, LOCATION_PING_MS);
    return () => clearInterval(timer);
  }, [online]);

  const toggleOnline = async (next: boolean) => {
    setSwitching(true);
    try {
      if (next) {
        let position: { latitude: number; longitude: number } | undefined;
        try {
          position = await locationService.quickCoordinates();
        } catch {
          position = undefined; // the server falls back to the last spot or the clinic
        }
        await serviceRequestService.setOnline(true, position);
      } else {
        await serviceRequestService.setOnline(false);
      }
      await load();
    } catch (e: any) {
      Alert.alert(next ? 'Could not go online' : 'Could not go offline', e?.message ?? 'Please try again.');
    } finally {
      setSwitching(false);
    }
  };

  const accept = async (request: AvailableRequest) => {
    setAcceptingId(request.id);
    try {
      await serviceRequestService.accept(request.id);
      navigation.navigate('TechnicianJob', { requestId: request.id });
      load();
    } catch (e: any) {
      Alert.alert('Could not accept', e?.message ?? 'Please try again.');
      load();
    } finally {
      setAcceptingId(null);
    }
  };

  const decline = (request: AvailableRequest) =>
    Alert.alert('Decline this request?', 'It goes to other vets nearby, and you will not see it again.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Decline',
        style: 'destructive',
        onPress: async () => {
          try {
            await serviceRequestService.decline(request.id);
          } catch (e: any) {
            Alert.alert('Could not decline', e?.message ?? 'Please try again.');
          }
          load();
        },
      },
    ]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (!statusLoaded) {
    return (
      <SafeAreaView className="flex-1 bg-secondary-50 items-center justify-center" edges={['top']}>
        <ActivityIndicator size="large" color="#059669" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-secondary-50" edges={['top']}>
      <View className="px-4 pt-2 pb-3">
        <Text className="text-2xl font-inter-bold text-secondary-800" accessibilityRole="header">
          Jobs
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#059669" />}
      >
        {!status ? (
          <Notice icon="information-circle" text="Finish your vet profile to start receiving requests." />
        ) : !status.isVerified ? (
          <Notice
            icon="time"
            text="Your account is waiting for verification. Our team checks your registration before you get requests."
          />
        ) : (
          <View
            className={`rounded-2xl p-4 mb-4 flex-row items-center ${online ? 'bg-emerald-600' : 'bg-white border border-secondary-200'}`}
          >
            <View className="flex-1 pr-3">
              <Text className={`text-lg font-inter-bold ${online ? 'text-white' : 'text-secondary-800'}`}>
                {online ? 'You are online' : 'You are offline'}
              </Text>
              <Text className={`text-sm font-inter mt-0.5 ${online ? 'text-emerald-50' : 'text-secondary-500'}`}>
                {online ? 'Farmers nearby can reach you.' : 'Go online to see requests near you.'}
              </Text>
            </View>
            {switching ? (
              <ActivityIndicator color={online ? '#ffffff' : '#059669'} />
            ) : (
              <Switch
                value={online}
                onValueChange={toggleOnline}
                trackColor={{ false: '#cbd5e1', true: '#34d399' }}
                thumbColor="#ffffff"
                style={WIDE_SWITCH_STYLE}
                accessibilityLabel={online ? 'Go offline' : 'Go online'}
              />
            )}
          </View>
        )}

        {status && (
          <TouchableOpacity
            onPress={() => navigation.navigate('TechnicianEarnings')}
            className="bg-white rounded-xl border border-secondary-100 p-4 mb-4 flex-row items-center"
            style={{ minHeight: 56 }}
            accessibilityRole="button"
            accessibilityLabel={`Earnings. ${formatNpr(monthCash)} collected this month`}
          >
            <Ionicons name="wallet-outline" size={22} color="#059669" />
            <View className="flex-1 ml-3">
              <Text className="text-base font-inter-semibold text-secondary-800">Earnings</Text>
              <Text className="text-sm font-inter text-secondary-500">This month: {formatNpr(monthCash)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
          </TouchableOpacity>
        )}

        {jobs.length > 0 && (
          <>
            <Text className="text-base font-inter-semibold text-secondary-700 mb-2">Your current jobs</Text>
            {jobs.map((job) => (
              <TouchableOpacity
                key={job.id}
                onPress={() => navigation.navigate('TechnicianJob', { requestId: job.id })}
                className="bg-white rounded-xl border-2 border-emerald-500 p-4 mb-3 flex-row items-center"
                style={{ minHeight: 64 }}
                accessibilityRole="button"
              >
                <View className="bg-emerald-50 rounded-xl items-center justify-center mr-3" style={{ width: 44, height: 44 }}>
                  <Ionicons name={serviceIcon(job.service_code)} size={22} color="#059669" />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-inter-semibold text-secondary-800">
                    {JOB_STATUS_LABEL[job.status] ?? STATUS_DISPLAY[job.status].label}
                  </Text>
                  <Text className="text-sm font-inter text-secondary-500" numberOfLines={1}>
                    {job.address ?? 'Farmer location'} · {formatNpr(visitCash(job))}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
              </TouchableOpacity>
            ))}
          </>
        )}

        {status?.isVerified && online && (
          <>
            <Text className="text-base font-inter-semibold text-secondary-700 mt-2 mb-2">Requests near you</Text>
            {listError ? (
              <Notice icon="cloud-offline" text={listError} />
            ) : open.length === 0 ? (
              <View className="bg-white rounded-xl border border-secondary-100 p-6 items-center">
                <Ionicons name="checkmark-done-outline" size={32} color="#94a3b8" />
                <Text className="text-base font-inter text-secondary-600 mt-2 text-center">
                  No open requests near you right now. This list updates every 15 seconds.
                </Text>
              </View>
            ) : (
              open.map((r) => (
                <View
                  key={r.id}
                  className={`bg-white rounded-xl p-4 mb-3 ${
                    r.asked_for_you ? 'border-2 border-emerald-500' : 'border border-secondary-100'
                  }`}
                >
                  {r.asked_for_you && (
                    <View className="flex-row items-center mb-3">
                      <Ionicons name="star" size={16} color="#059669" />
                      <Text className="text-sm font-inter-semibold text-emerald-700 ml-2">This farmer asked for you</Text>
                    </View>
                  )}
                  <View className="flex-row items-start">
                    <View
                      className={`rounded-xl items-center justify-center mr-3 ${r.urgency === 'emergency' ? 'bg-red-50' : 'bg-emerald-50'}`}
                      style={{ width: 44, height: 44 }}
                    >
                      <Ionicons
                        name={serviceIcon(r.service_code)}
                        size={22}
                        color={r.urgency === 'emergency' ? '#dc2626' : '#059669'}
                      />
                    </View>
                    <View className="flex-1">
                      <View className="flex-row items-center flex-wrap">
                        <Text className="text-base font-inter-semibold text-secondary-800 mr-2">{r.service_name}</Text>
                        {r.urgency === 'emergency' && (
                          <View className="bg-red-50 rounded-full px-2 py-0.5">
                            <Text className="text-xs font-inter-semibold text-red-700">Urgent</Text>
                          </View>
                        )}
                      </View>
                      <Text className="text-sm font-inter text-secondary-500 mt-0.5">
                        {r.distance_km.toFixed(1)} km away · {ago(r.created_at)}
                        {r.animal_species ? ` · ${r.animal_species}` : ''}
                      </Text>
                      {r.description ? (
                        <Text className="text-sm font-inter text-secondary-700 mt-2" numberOfLines={2}>
                          {r.description}
                        </Text>
                      ) : null}
                    </View>
                    <Text className="text-base font-inter-bold text-secondary-800 ml-2">{formatNpr(r.fee_npr)}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => accept(r)}
                    disabled={acceptingId !== null}
                    className={`rounded-xl items-center justify-center mt-3 ${acceptingId === r.id ? 'bg-emerald-400' : 'bg-emerald-600'}`}
                    style={{ minHeight: 48 }}
                    accessibilityRole="button"
                    accessibilityLabel={`Accept ${r.service_name}, ${r.distance_km.toFixed(1)} kilometres away`}
                  >
                    {acceptingId === r.id ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <Text className="text-base font-inter-semibold text-white">Accept</Text>
                    )}
                  </TouchableOpacity>
                  {r.asked_for_you && (
                    <TouchableOpacity
                      onPress={() => decline(r)}
                      disabled={acceptingId !== null}
                      className="items-center justify-center mt-1"
                      style={{ minHeight: 44 }}
                      accessibilityRole="button"
                      accessibilityLabel={`Decline ${r.service_name}`}
                    >
                      <Text className="text-base font-inter-semibold text-secondary-600">Decline</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const Notice: React.FC<{ icon: React.ComponentProps<typeof Ionicons>['name']; text: string }> = ({ icon, text }) => (
  <View className="bg-amber-50 rounded-xl p-4 mb-4 flex-row items-start">
    <Ionicons name={icon} size={22} color="#b45309" />
    <Text className="flex-1 text-sm font-inter text-amber-800 ml-3">{text}</Text>
  </View>
);

export default TechnicianJobsScreen;
