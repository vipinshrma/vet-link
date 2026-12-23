import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types';
import {
  serviceRequestService,
  ServiceRequest,
  ServiceType,
  RequestContacts,
  RequestAnimal,
} from '../../services/serviceRequestService';
import ScreenHeader from '../../components/serviceRequest/ScreenHeader';
import { formatNpr } from '../../components/serviceRequest/requestUi';
import { openDirections } from '../../utils/mapsUtils';
import { callPhone } from '../../utils/phone';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'TechnicianJob'>;

const BACK_OUT_REASONS = ['Vehicle problem', 'Another emergency came up', 'Too far for me', 'Cannot reach the farmer'];

/** The one button that moves the job forward, per status. */
const NEXT_STEP: Partial<Record<ServiceRequest['status'], { label: string; to: 'en_route' | 'in_service' | 'completed'; icon: React.ComponentProps<typeof Ionicons>['name'] }>> = {
  accepted: { label: 'Start trip', to: 'en_route', icon: 'navigate' },
  en_route: { label: 'I have arrived, start treatment', to: 'in_service', icon: 'medkit' },
  in_service: { label: 'Finish visit', to: 'completed', icon: 'checkmark-circle' },
};

const BANNER: Partial<Record<ServiceRequest['status'], { title: string; text: string }>> = {
  accepted: { title: 'Job accepted', text: 'Call the farmer if you need directions, then start your trip.' },
  en_route: { title: 'On the way', text: 'The farmer can see that you are coming.' },
  in_service: { title: 'Treating the animal', text: 'When you finish, add your notes and the medicine cost.' },
  completed: { title: 'Visit completed', text: 'Collect the total in cash, then tap Cash received.' },
  paid: { title: 'Paid', text: 'You and the farmer both confirmed the cash payment.' },
  rated: { title: 'Done', text: 'Paid and rated. This job is closed.' },
  cancelled: { title: 'Cancelled by the farmer', text: 'You do not need to go.' },
  disputed: { title: 'Issue reported', text: 'The farmer reported a problem with this visit. Call them to sort it out.' },
};

const time = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';

const dayAndTime = (iso: string) =>
  new Date(iso).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Cow · Jersey · 4 years · Female", skipping whatever the farmer left empty. */
const animalDetails = (a: RequestAnimal) =>
  [
    capitalize(a.species),
    a.breed,
    a.age != null ? `${a.age} ${a.age === 1 ? 'year' : 'years'}` : null,
    a.gender ? capitalize(a.gender) : null,
  ]
    .filter(Boolean)
    .join(' · ');

/** Technician side of one accepted request: reach the farmer, then start, treat and finish. */
const TechnicianJobScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { requestId } = useRoute<Route>().params;

  const [job, setJob] = useState<ServiceRequest | null>(null);
  const [service, setService] = useState<ServiceType | null>(null);
  const [contacts, setContacts] = useState<RequestContacts | null>(null);
  const [animal, setAnimal] = useState<RequestAnimal | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [backOutOpen, setBackOutOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const [medicine, setMedicine] = useState('');

  const back = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Main'));

  const refresh = useCallback(async () => {
    try {
      setJob(await serviceRequestService.get(requestId));
      setLoadError(null);
    } catch (e: any) {
      setLoadError(e?.message ?? 'Could not load the job');
    }
  }, [requestId]);

  useEffect(() => {
    refresh();
    serviceRequestService.getContacts(requestId).then(setContacts).catch(() => setContacts(null));
    serviceRequestService.getAnimal(requestId).then(setAnimal).catch(() => setAnimal(null));
    return serviceRequestService.watch(requestId, setJob);
  }, [requestId, refresh]);

  useEffect(() => {
    if (!job) return;
    serviceRequestService
      .listServiceTypes()
      .then((all) => setService(all.find((s) => s.code === job.service_code) ?? null))
      .catch(() => {});
  }, [job?.service_code]);

  const advance = async (to: 'en_route' | 'in_service') => {
    setWorking(true);
    try {
      setJob(await serviceRequestService.advance(requestId, to));
    } catch (e: any) {
      Alert.alert('Could not update', e?.message ?? 'Please try again.');
      refresh();
    } finally {
      setWorking(false);
    }
  };

  const medicineCost = medicine.trim() === '' ? 0 : Number(medicine.replace(/[^0-9]/g, ''));
  const canFinish = notes.trim().length >= 3 && Number.isFinite(medicineCost);

  const finish = async () => {
    setWorking(true);
    try {
      setJob(await serviceRequestService.advance(requestId, 'completed', { notes: notes.trim(), medicineCostNpr: medicineCost }));
      setFinishOpen(false);
    } catch (e: any) {
      Alert.alert('Could not finish the visit', e?.message ?? 'Please try again.');
      refresh();
    } finally {
      setWorking(false);
    }
  };

  const confirmCash = (amount: number) =>
    Alert.alert('Cash received?', `Confirm the farmer paid you ${formatNpr(amount)}.`, [
      { text: 'Not yet', style: 'cancel' },
      {
        text: 'Yes, received',
        onPress: async () => {
          setWorking(true);
          try {
            setJob(await serviceRequestService.confirmCashPayment(requestId));
          } catch (e: any) {
            Alert.alert('Could not save', e?.message ?? 'Please try again.');
            refresh();
          } finally {
            setWorking(false);
          }
        },
      },
    ]);

  const backOut = async (reason: string) => {
    setWorking(true);
    try {
      await serviceRequestService.cancel(requestId, reason);
      setBackOutOpen(false);
      back(); // the request goes back to other technicians and is no longer ours to read
    } catch (e: any) {
      Alert.alert('Could not leave the job', e?.message ?? 'Please try again.');
      refresh();
    } finally {
      setWorking(false);
    }
  };

  if (!job) {
    return (
      <SafeAreaView className="flex-1 bg-secondary-50" edges={['top']}>
        <ScreenHeader accent="#059669" title="Job" onBack={back} />
        <View className="flex-1 items-center justify-center px-8">
          {loadError ? (
            <>
              <Text className="text-base font-inter text-secondary-600 text-center">{loadError}</Text>
              <TouchableOpacity onPress={refresh} className="mt-4 bg-emerald-600 rounded-xl px-6 justify-center" style={{ minHeight: 48 }}>
                <Text className="text-white font-inter-semibold">Try again</Text>
              </TouchableOpacity>
            </>
          ) : (
            <ActivityIndicator size="large" color="#059669" />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const next = NEXT_STEP[job.status];
  const banner = BANNER[job.status];
  const cancelled = job.status === 'cancelled';
  const disputed = job.status === 'disputed';
  const canBackOut = job.status === 'accepted' || job.status === 'en_route';
  const total = job.fee_npr + (job.medicine_cost_npr ?? 0);
  const visitDone = ['completed', 'paid', 'rated', 'disputed'].includes(job.status);
  const awaitingCash = visitDone && !job.technician_paid_at;
  const bannerText =
    job.status === 'completed' && job.technician_paid_at
      ? job.farmer_paid_at
        ? 'You and the farmer both confirmed the cash payment.'
        : 'You confirmed the cash. Waiting for the farmer to confirm too.'
      : banner?.text;

  return (
    <SafeAreaView className="flex-1 bg-secondary-50" edges={['top', 'bottom']}>
      <ScreenHeader
        accent="#059669"
        title={service?.name ?? 'Job'}
        subtitle={
          job.completed_at
            ? `Completed at ${time(job.completed_at)}`
            : job.accepted_at
            ? `Accepted at ${time(job.accepted_at)}`
            : undefined
        }
        onBack={back}
      />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        {banner && (
          <View
            className={`rounded-2xl p-5 mb-4 ${cancelled ? 'bg-secondary-100' : disputed ? 'bg-amber-50' : 'bg-emerald-50'}`}
            accessibilityLiveRegion="polite"
          >
            <Text className={`text-xl font-inter-bold ${cancelled ? 'text-secondary-700' : disputed ? 'text-amber-800' : 'text-emerald-800'}`}>
              {banner.title}
            </Text>
            <Text className="text-sm font-inter text-secondary-600 mt-1">
              {cancelled && job.cancel_reason ? `Reason: ${job.cancel_reason}. ${bannerText}` : bannerText}
            </Text>
            {job.scheduled_for && !cancelled && !visitDone && (
              <Text className="text-sm font-inter-semibold text-emerald-800 mt-2">
                Visit time: {dayAndTime(job.scheduled_for)}
              </Text>
            )}
            {job.urgency === 'emergency' && !cancelled && !visitDone && (
              <View className="self-start bg-red-100 rounded-full px-2.5 py-1 mt-3">
                <Text className="text-xs font-inter-semibold text-red-700">Urgent</Text>
              </View>
            )}
          </View>
        )}

        {/* Farmer */}
        <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4 flex-row items-center">
          <View className="bg-emerald-50 rounded-full items-center justify-center" style={{ width: 48, height: 48 }}>
            <Ionicons name="person" size={24} color="#059669" />
          </View>
          <View className="flex-1 ml-3">
            <Text className="text-base font-inter-semibold text-secondary-800">{contacts?.farmerName || 'Farmer'}</Text>
            <Text className="text-sm font-inter text-secondary-500">{contacts?.farmerPhone ?? 'No phone number on file'}</Text>
          </View>
          {contacts?.farmerPhone && !cancelled ? (
            <TouchableOpacity
              onPress={() => callPhone(contacts.farmerPhone)}
              className="bg-green-600 rounded-full items-center justify-center"
              style={{ width: 48, height: 48 }}
              accessibilityRole="button"
              accessibilityLabel="Call the farmer"
            >
              <Ionicons name="call" size={22} color="#ffffff" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Animal */}
        {animal && (
          <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4">
            <Text className="text-sm font-inter-semibold text-secondary-500 mb-1">Animal</Text>
            <Text className="text-base font-inter-semibold text-secondary-800">{animal.name}</Text>
            <Text className="text-sm font-inter text-secondary-500">{animalDetails(animal)}</Text>
          </View>
        )}

        {/* Where */}
        <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4">
          <Text className="text-sm font-inter-semibold text-secondary-500 mb-1">Where</Text>
          <Text className="text-base font-inter text-secondary-800">{job.address ?? 'Pinned location'}</Text>
          <Text className="text-xs font-inter text-secondary-400 mt-0.5">
            {job.latitude.toFixed(4)}, {job.longitude.toFixed(4)}
          </Text>
          {!cancelled && !visitDone && (
            <TouchableOpacity
              onPress={() => openDirections(job.latitude, job.longitude)}
              className="flex-row items-center justify-center rounded-xl border border-emerald-600 mt-3"
              style={{ minHeight: 44 }}
              accessibilityRole="button"
            >
              <Ionicons name="map-outline" size={18} color="#059669" />
              <Text className="text-base font-inter-semibold text-emerald-700 ml-2">Directions</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* What the farmer said */}
        {job.description || job.photo_urls.length > 0 ? (
          <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4">
            <Text className="text-sm font-inter-semibold text-secondary-500 mb-1">Farmer's note</Text>
            {job.description ? <Text className="text-base font-inter text-secondary-800">{job.description}</Text> : null}
            {job.photo_urls.length > 0 && (
              <View className="flex-row flex-wrap mt-3" style={{ gap: 8 }}>
                {job.photo_urls.map((uri) => (
                  <TouchableOpacity key={uri} onPress={() => Linking.openURL(uri)} accessibilityLabel="Open photo from the farmer">
                    <Image source={{ uri }} style={{ width: 88, height: 88, borderRadius: 10, backgroundColor: '#e2e8f0' }} contentFit="cover" />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        ) : null}

        {/* Money */}
        <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4">
          <View className="flex-row justify-between mb-1">
            <Text className="text-base font-inter text-secondary-600">Visit fee</Text>
            <Text className="text-base font-inter-semibold text-secondary-800">{formatNpr(job.fee_npr)}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-base font-inter text-secondary-600">Medicine</Text>
            <Text className="text-base font-inter text-secondary-800">
              {job.medicine_cost_npr != null ? formatNpr(job.medicine_cost_npr) : 'Add when you finish'}
            </Text>
          </View>
          {job.medicine_cost_npr != null && (
            <View className="flex-row justify-between border-t border-secondary-100 mt-2 pt-2">
              <Text className="text-base font-inter-semibold text-secondary-800">
                {job.technician_paid_at ? 'Total collected' : 'Total to collect'}
              </Text>
              <Text className="text-base font-inter-bold text-secondary-800">{formatNpr(total)}</Text>
            </View>
          )}
        </View>

        {job.visit_notes ? (
          <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4">
            <Text className="text-sm font-inter-semibold text-secondary-500 mb-1">Your visit notes</Text>
            <Text className="text-base font-inter text-secondary-800">{job.visit_notes}</Text>
          </View>
        ) : null}

        {visitDone && (
          <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4">
            <Text className="text-sm font-inter-semibold text-secondary-500 mb-2">Payment</Text>
            <View className="flex-row items-center">
              <Ionicons
                name={job.technician_paid_at ? 'checkmark-circle' : 'time'}
                size={20}
                color={job.technician_paid_at ? '#15803d' : '#b45309'}
              />
              <Text className="flex-1 text-base font-inter text-secondary-800 ml-2">
                {job.technician_paid_at
                  ? `You received ${formatNpr(total)} in cash at ${time(job.technician_paid_at)}`
                  : `Waiting for you to confirm ${formatNpr(total)} in cash`}
              </Text>
            </View>
            <View className="flex-row items-center mt-2">
              <Ionicons
                name={job.farmer_paid_at ? 'checkmark-circle' : 'time'}
                size={20}
                color={job.farmer_paid_at ? '#15803d' : '#94a3b8'}
              />
              <Text className="flex-1 text-base font-inter text-secondary-800 ml-2">
                {job.farmer_paid_at ? `Farmer marked it paid at ${time(job.farmer_paid_at)}` : 'Farmer has not marked it paid yet'}
              </Text>
            </View>
            {job.rating != null && (
              <View className="border-t border-secondary-100 mt-3 pt-3">
                <Text className="text-sm font-inter-semibold text-secondary-500 mb-1">Farmer's rating</Text>
                <View className="flex-row" style={{ gap: 2 }} accessibilityLabel={`${job.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Ionicons key={n} name={n <= job.rating! ? 'star' : 'star-outline'} size={20} color="#f59e0b" />
                  ))}
                </View>
                {job.rating_comment ? <Text className="text-base font-inter text-secondary-800 mt-1">{job.rating_comment}</Text> : null}
              </View>
            )}
          </View>
        )}

        {canBackOut && (
          <TouchableOpacity
            onPress={() => setBackOutOpen(true)}
            className="items-center justify-center"
            style={{ minHeight: 48 }}
            accessibilityRole="button"
          >
            <Text className="text-base font-inter-semibold text-red-600">I can't make it</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {!next && awaitingCash && (
        <View className="px-4 pt-3 pb-2 bg-white border-t border-secondary-100">
          <TouchableOpacity
            onPress={() => confirmCash(total)}
            disabled={working}
            className={`rounded-xl flex-row items-center justify-center ${working ? 'bg-emerald-400' : 'bg-emerald-600'}`}
            style={{ minHeight: 52 }}
            accessibilityRole="button"
          >
            {working ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Ionicons name="cash-outline" size={20} color="#ffffff" />
                <Text className="text-base font-inter-semibold text-white ml-2">Cash received · {formatNpr(total)}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {next && (
        <View className="px-4 pt-3 pb-2 bg-white border-t border-secondary-100">
          <TouchableOpacity
            onPress={() => (next.to === 'completed' ? setFinishOpen(true) : advance(next.to))}
            disabled={working}
            className={`rounded-xl flex-row items-center justify-center ${working ? 'bg-emerald-400' : 'bg-emerald-600'}`}
            style={{ minHeight: 52 }}
            accessibilityRole="button"
          >
            {working ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Ionicons name={next.icon} size={20} color="#ffffff" />
                <Text className="text-base font-inter-semibold text-white ml-2">{next.label}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Finish visit */}
      <Modal visible={finishOpen} transparent animationType="slide" onRequestClose={() => !working && setFinishOpen(false)}>
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable className="flex-1 bg-black/40" onPress={() => !working && setFinishOpen(false)} accessibilityLabel="Close" />
          <View className="bg-white rounded-t-3xl px-4 pt-5 pb-10">
            <Text className="text-lg font-inter-bold text-secondary-800 mb-4">Finish visit</Text>

            <Text className="text-sm font-inter-semibold text-secondary-700 mb-1">What did you do?</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="E.g. treated for fever, gave antibiotic injection, check again in 3 days"
              placeholderTextColor="#94a3b8"
              multiline
              className="border border-secondary-200 rounded-xl px-3 py-3 text-base font-inter text-secondary-800 mb-4"
              style={{ minHeight: 96, textAlignVertical: 'top' }}
              accessibilityLabel="Visit notes"
            />

            <Text className="text-sm font-inter-semibold text-secondary-700 mb-1">Medicine cost (Rs)</Text>
            <TextInput
              value={medicine}
              onChangeText={(t) => setMedicine(t.replace(/[^0-9]/g, ''))}
              placeholder="0"
              placeholderTextColor="#94a3b8"
              keyboardType="number-pad"
              className="border border-secondary-200 rounded-xl px-3 text-base font-inter text-secondary-800"
              style={{ minHeight: 48 }}
              accessibilityLabel="Medicine cost in rupees"
            />
            <Text className="text-sm font-inter text-secondary-500 mt-2 mb-4">
              Total to collect: {formatNpr(job.fee_npr + (Number.isFinite(medicineCost) ? medicineCost : 0))}
            </Text>

            <TouchableOpacity
              onPress={finish}
              disabled={!canFinish || working}
              className={`rounded-xl items-center justify-center ${!canFinish || working ? 'bg-emerald-300' : 'bg-emerald-600'}`}
              style={{ minHeight: 52 }}
              accessibilityRole="button"
            >
              {working ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text className="text-base font-inter-semibold text-white">Complete visit</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Back out */}
      <Modal visible={backOutOpen} transparent animationType="slide" onRequestClose={() => !working && setBackOutOpen(false)}>
        <Pressable className="flex-1 bg-black/40" onPress={() => !working && setBackOutOpen(false)} accessibilityLabel="Close" />
        <View className="bg-white rounded-t-3xl px-4 pt-5 pb-10">
          <Text className="text-lg font-inter-bold text-secondary-800 mb-1">Leave this job?</Text>
          <Text className="text-sm font-inter text-secondary-500 mb-4">The request goes back to other technicians nearby.</Text>
          {BACK_OUT_REASONS.map((reason) => (
            <TouchableOpacity
              key={reason}
              onPress={() => backOut(reason)}
              disabled={working}
              className="border border-secondary-200 rounded-xl px-4 mb-2 justify-center"
              style={{ minHeight: 48 }}
              accessibilityRole="button"
            >
              <Text className="text-base font-inter text-secondary-800">{reason}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            onPress={() => setBackOutOpen(false)}
            disabled={working}
            className="items-center justify-center mt-2"
            style={{ minHeight: 48 }}
            accessibilityRole="button"
          >
            {working ? <ActivityIndicator color="#059669" /> : <Text className="text-base font-inter-semibold text-emerald-700">Keep the job</Text>}
          </TouchableOpacity>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default TechnicianJobScreen;
