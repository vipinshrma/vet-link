import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Modal, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types';
import { enablePush } from '../../services/pushService';
import { newerRequest, serviceRequestService, ServiceRequest, ServiceType, RequestContacts } from '../../services/serviceRequestService';
import ScreenHeader from '../../components/serviceRequest/ScreenHeader';
import { formatNpr, STATUS_DISPLAY, TONE_CLASSES, isOpenStatus } from '../../components/serviceRequest/requestUi';
import VisitCloseout from '../../components/serviceRequest/VisitCloseout';
import { callPhone } from '../../utils/phone';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'RequestStatus'>;

const STEPS: { status: ServiceRequest['status']; label: string; at: keyof ServiceRequest }[] = [
  { status: 'matching', label: 'Request sent', at: 'created_at' },
  { status: 'accepted', label: 'Technician accepted', at: 'accepted_at' },
  { status: 'en_route', label: 'On the way', at: 'en_route_at' },
  { status: 'in_service', label: 'Treating your animal', at: 'started_at' },
  { status: 'completed', label: 'Visit completed', at: 'completed_at' },
];

const CANCEL_REASONS = ['Animal is better now', 'Found help elsewhere', 'Taking too long', 'Sent by mistake'];

// The database marks a request "unmatched" when someone reads it after 10 minutes,
// so the screen re-reads while it waits instead of relying on live updates alone.
const MATCHING_POLL_MS = 30_000;

const time = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';

/** Step 3: live status of one request, from "finding a technician" to "visit completed". */
const RequestStatusScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { requestId } = useRoute<Route>().params;

  const [request, setRequest] = useState<ServiceRequest | null>(null);
  const [service, setService] = useState<ServiceType | null>(null);
  const [contacts, setContacts] = useState<RequestContacts | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [preferredName, setPreferredName] = useState<string | null>(null);
  const [, setHoldEnded] = useState(0);

  const refresh = useCallback(async () => {
    try {
      setRequest(await serviceRequestService.get(requestId));
      setLoadError(null);
    } catch (e: any) {
      setLoadError(e?.message ?? 'Could not load the request');
    }
  }, [requestId]);

  // listMine() also marks requests older than 10 minutes unmatched, so the
  // waiting screen uses it; every other read is a single-row get().
  const sweepAndRefresh = useCallback(async () => {
    try {
      const mine = await serviceRequestService.listMine();
      const found = mine.find((r) => r.id === requestId);
      if (found) setRequest(newerRequest(found));
    } catch {
      // The next poll tries again.
    }
  }, [requestId]);

  useEffect(() => {
    refresh();
    return serviceRequestService.watch(requestId, (r) => setRequest(newerRequest(r)));
  }, [requestId, refresh]);

  useEffect(() => {
    if (!request) return;
    serviceRequestService
      .listServiceTypes()
      .then((all) => setService(all.find((s) => s.code === request.service_code) ?? null))
      .catch(() => {});
  }, [request?.service_code]);

  useEffect(() => {
    if (request?.status !== 'matching') return;
    const timer = setInterval(sweepAndRefresh, MATCHING_POLL_MS);
    return () => clearInterval(timer);
  }, [request?.status, sweepAndRefresh]);

  useEffect(() => {
    if (!request?.technician_id) {
      setContacts(null);
      return;
    }
    serviceRequestService.getContacts(requestId).then(setContacts).catch(() => setContacts(null));
  }, [requestId, request?.technician_id]);

  // The best moment to ask: they just sent a request and want to hear the answer.
  const waiting = request?.status === 'matching';
  useEffect(() => {
    if (waiting) enablePush(true);
  }, [waiting]);

  const preferredId = request?.preferred_technician_id;
  useEffect(() => {
    if (!preferredId) return;
    serviceRequestService
      .getVet(preferredId)
      .then((vet) => setPreferredName(vet?.name ?? null))
      .catch(() => setPreferredName(null));
  }, [preferredId]);

  // Nothing changes in the database when the chosen vet's 5 minutes run out,
  // so redraw then to switch the wording to "all vets nearby".
  const holdEndsAt = request?.preferred_until ? new Date(request.preferred_until).getTime() : 0;
  useEffect(() => {
    const left = holdEndsAt - Date.now();
    if (left <= 0) return;
    const timer = setTimeout(() => setHoldEnded(holdEndsAt), left + 500);
    return () => clearTimeout(timer);
  }, [holdEndsAt]);

  const cancel = async (reason: string) => {
    setCancelling(true);
    try {
      setRequest(await serviceRequestService.cancel(requestId, reason));
      setCancelOpen(false);
    } catch (e: any) {
      Alert.alert('Could not cancel', e?.message ?? 'Please try again.');
    } finally {
      setCancelling(false);
    }
  };

  const back = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Main'));

  if (!request) {
    return (
      <SafeAreaView className="flex-1 bg-secondary-50" edges={['top']}>
        <ScreenHeader title="Your request" onBack={back} />
        <View className="flex-1 items-center justify-center px-8">
          {loadError ? (
            <>
              <Text className="text-base font-inter text-secondary-600 text-center">{loadError}</Text>
              <TouchableOpacity onPress={refresh} className="mt-4 bg-primary-600 rounded-xl px-6 justify-center" style={{ minHeight: 48 }}>
                <Text className="text-white font-inter-semibold">Try again</Text>
              </TouchableOpacity>
            </>
          ) : (
            <ActivityIndicator size="large" color="#0369a1" />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const technician = contacts?.technicianName
    ? {
        name: contacts.technicianName,
        phone: contacts.technicianPhone,
        photoUrl: contacts.technicianPhotoUrl,
        role: contacts.technicianRole === 'vet' ? 'Verified vet' : 'Verified technician',
      }
    : null;
  const display = STATUS_DISPLAY[request.status];
  const vetName = preferredName ?? 'your vet';
  const waitingForVet = request.status === 'matching' && holdEndsAt > Date.now();
  const tone = TONE_CLASSES[display.tone];
  const stepIndex = STEPS.findIndex((s) => s.status === request.status);
  // 'disputed' is only reachable after the visit was completed.
  const finishedFlow = ['completed', 'paid', 'rated', 'disputed'].includes(request.status);
  const canCancel = ['matching', 'accepted', 'en_route', 'unmatched'].includes(request.status);

  return (
    <SafeAreaView className="flex-1 bg-secondary-50" edges={['top']}>
      <ScreenHeader title={service?.name ?? 'Your request'} subtitle={`Sent at ${time(request.created_at)}`} onBack={back} />

      {/* "handled" also covers the rating and report sheets inside this scroll view:
          without it the first tap on their buttons only closes the keyboard. */}
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        {/* Current status */}
        <View className={`${tone.bg} rounded-2xl p-5 mb-4`} accessibilityLiveRegion="polite">
          <View className="flex-row items-center">
            {request.status === 'matching' ? (
              <ActivityIndicator color="#0369a1" />
            ) : (
              <Ionicons
                name={
                  display.tone === 'success'
                    ? 'checkmark-circle'
                    : display.tone === 'warning'
                    ? 'time'
                    : display.tone === 'neutral'
                    ? 'close-circle'
                    : request.status === 'in_service'
                    ? 'medkit'
                    : request.status === 'accepted'
                    ? 'person-circle'
                    : 'navigate-circle'
                }
                size={26}
                color={display.tone === 'success' ? '#15803d' : display.tone === 'warning' ? '#b45309' : display.tone === 'neutral' ? '#64748b' : '#0369a1'}
              />
            )}
            <Text className={`text-xl font-inter-bold ml-3 ${tone.text}`}>{waitingForVet ? `Asking ${vetName}` : display.label}</Text>
          </View>
          {request.status === 'matching' && (
            <Text className="text-sm font-inter text-secondary-600 mt-2">
              {waitingForVet
                ? `If they do not accept by ${time(request.preferred_until)}, we ask all vets nearby.`
                : request.urgency === 'emergency'
                ? 'Alerting technicians within 15 km. Most accept within a few minutes.'
                : `${preferredName ? `${preferredName} is not free right now. ` : ''}Alerting technicians within 5 km. The search widens after 5 minutes.`}
            </Text>
          )}
          {request.status === 'unmatched' && (
            <>
              <Text className="text-sm font-inter text-amber-800 mt-2">
                No technician accepted in time. Send it again, or call a vet yourself.
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('RequestDetails', { serviceCode: request.service_code })}
                className="bg-primary-600 rounded-xl items-center justify-center mt-4"
                style={{ minHeight: 48 }}
                accessibilityRole="button"
              >
                <Text className="text-base font-inter-semibold text-white">Send again</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigation.navigate('VetList')}
                className="bg-white rounded-xl border border-secondary-200 items-center justify-center mt-2"
                style={{ minHeight: 48 }}
                accessibilityRole="button"
              >
                <Text className="text-base font-inter-semibold text-primary-700">Find a vet to call</Text>
              </TouchableOpacity>
            </>
          )}
          {request.status === 'cancelled' && request.cancel_reason && (
            <Text className="text-sm font-inter text-secondary-600 mt-2">Reason: {request.cancel_reason}</Text>
          )}
        </View>

        {/* Technician */}
        {/* Kept after the visit so the farmer can call about follow-up care. */}
        {technician && (isOpenStatus(request.status) || finishedFlow) && (
          <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4 flex-row items-center">
            {technician.photoUrl ? (
              <Image source={{ uri: technician.photoUrl }} style={{ width: 52, height: 52, borderRadius: 26 }} />
            ) : (
              <View className="bg-primary-50 rounded-full items-center justify-center" style={{ width: 52, height: 52 }}>
                <Ionicons name="person" size={26} color="#0369a1" />
              </View>
            )}
            <View className="flex-1 ml-3">
              <Text className="text-base font-inter-semibold text-secondary-800">{technician.name}</Text>
              <Text className="text-sm font-inter text-secondary-500">{technician.role}</Text>
            </View>
            {technician.phone ? (
              <TouchableOpacity
                onPress={() => callPhone(technician.phone)}
                className="bg-green-600 rounded-full items-center justify-center"
                style={{ width: 48, height: 48 }}
                accessibilityRole="button"
                accessibilityLabel={`Call ${technician.name}`}
              >
                <Ionicons name="call" size={22} color="#ffffff" />
              </TouchableOpacity>
            ) : null}
          </View>
        )}

        {/* Timeline */}
        {request.status !== 'cancelled' && request.status !== 'unmatched' && (
          <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4">
            {STEPS.map((step, i) => {
              const done = finishedFlow || i < stepIndex;
              const current = !finishedFlow && i === stepIndex;
              const stamp = request[step.at] as string | null;
              return (
                <View key={step.status} className="flex-row" style={{ minHeight: 44 }}>
                  <View className="items-center mr-3" style={{ width: 24 }}>
                    <View
                      className={`rounded-full items-center justify-center ${
                        done ? 'bg-green-600' : current ? 'bg-primary-600' : 'bg-secondary-200'
                      }`}
                      style={{ width: 22, height: 22 }}
                    >
                      {done ? <Ionicons name="checkmark" size={14} color="#ffffff" /> : null}
                    </View>
                    {i < STEPS.length - 1 && <View className={`flex-1 w-0.5 ${done ? 'bg-green-600' : 'bg-secondary-200'}`} />}
                  </View>
                  <View className="flex-1 flex-row justify-between pb-4">
                    <Text
                      className={`text-base ${
                        current ? 'font-inter-semibold text-secondary-800' : done ? 'font-inter text-secondary-700' : 'font-inter text-secondary-400'
                      }`}
                    >
                      {step.label}
                    </Text>
                    <Text className="text-sm font-inter text-secondary-400">{done || current ? time(stamp) : ''}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Cost */}
        <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4">
          <View className="flex-row justify-between mb-1">
            <Text className="text-base font-inter text-secondary-600">Visit fee</Text>
            <Text className="text-base font-inter-semibold text-secondary-800">{formatNpr(request.fee_npr)}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-base font-inter text-secondary-600">Medicine</Text>
            <Text className="text-base font-inter text-secondary-800">
              {request.medicine_cost_npr != null ? formatNpr(request.medicine_cost_npr) : 'Billed at the visit'}
            </Text>
          </View>
          {request.medicine_cost_npr != null && (
            <View className="flex-row justify-between border-t border-secondary-100 mt-2 pt-2">
              <Text className="text-base font-inter-semibold text-secondary-800">Total</Text>
              <Text className="text-base font-inter-bold text-secondary-800">{formatNpr(request.fee_npr + request.medicine_cost_npr)}</Text>
            </View>
          )}
        </View>

        {finishedFlow && <VisitCloseout request={request} onChange={setRequest} />}

        {request.visit_notes ? (
          <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4">
            <Text className="text-sm font-inter-semibold text-secondary-500 mb-1">Technician's notes</Text>
            <Text className="text-base font-inter text-secondary-800">{request.visit_notes}</Text>
          </View>
        ) : null}

        {request.description || request.photo_urls.length > 0 ? (
          <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4">
            <Text className="text-sm font-inter-semibold text-secondary-500 mb-1">Your note</Text>
            {request.description ? <Text className="text-base font-inter text-secondary-800">{request.description}</Text> : null}
            {request.photo_urls.length > 0 && (
              <View className="flex-row flex-wrap mt-3" style={{ gap: 8 }}>
                {request.photo_urls.map((uri) => (
                  <Image
                    key={uri}
                    source={{ uri }}
                    style={{ width: 72, height: 72, borderRadius: 10, backgroundColor: '#e2e8f0' }}
                    contentFit="cover"
                    accessibilityLabel="Photo you sent"
                  />
                ))}
              </View>
            )}
          </View>
        ) : null}

        {canCancel && (
          <TouchableOpacity
            onPress={() => setCancelOpen(true)}
            className="rounded-xl border border-red-200 bg-white items-center justify-center"
            style={{ minHeight: 48 }}
            accessibilityRole="button"
          >
            <Text className="text-base font-inter-semibold text-red-600">Cancel request</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Cancel reasons */}
      <Modal visible={cancelOpen} transparent animationType="slide" onRequestClose={() => setCancelOpen(false)}>
        <Pressable className="flex-1 bg-black/40" onPress={() => !cancelling && setCancelOpen(false)} accessibilityLabel="Close" />
        <View className="bg-white rounded-t-3xl px-4 pt-5 pb-10">
          <Text className="text-lg font-inter-bold text-secondary-800 mb-1">Cancel this request?</Text>
          <Text className="text-sm font-inter text-secondary-500 mb-4">{request?.technician_id ? 'Tell us why. Your technician is told.' : 'Tell us why. No technician has been assigned yet.'}</Text>
          {CANCEL_REASONS.map((reason) => (
            <TouchableOpacity
              key={reason}
              onPress={() => cancel(reason)}
              disabled={cancelling}
              className="border border-secondary-200 rounded-xl px-4 mb-2 justify-center"
              style={{ minHeight: 48 }}
              accessibilityRole="button"
            >
              <Text className="text-base font-inter text-secondary-800">{reason}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            onPress={() => setCancelOpen(false)}
            disabled={cancelling}
            className="items-center justify-center mt-2"
            style={{ minHeight: 48 }}
            accessibilityRole="button"
          >
            {cancelling ? <ActivityIndicator color="#0369a1" /> : <Text className="text-base font-inter-semibold text-primary-700">Keep request</Text>}
          </TouchableOpacity>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default RequestStatusScreen;
