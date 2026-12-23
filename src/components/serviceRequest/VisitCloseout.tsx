import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { serviceRequestService, ServiceRequest } from '../../services/serviceRequestService';
import { formatNpr } from './requestUi';
import { visitCash } from './earnings';
import { SUPPORT } from '../../config/support';
import { callPhone } from '../../utils/phone';

// Mirrors the 7-day limit in report_service_problem (scripts/db/request-closeout.sql).
const REPORT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const PROBLEM_REASONS = [
  'Charged more than shown',
  'Animal got worse after the visit',
  'Animal was not treated properly',
  'Technician was rude',
];

const time = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';

const Stars: React.FC<{ value: number; size: number; onPick?: (n: number) => void }> = ({ value, size, onPick }) => (
  <View className="flex-row" style={{ gap: 4 }}>
    {[1, 2, 3, 4, 5].map((n) =>
      onPick ? (
        <TouchableOpacity
          key={n}
          onPress={() => onPick(n)}
          style={{ minWidth: 44, minHeight: 44 }}
          className="items-center justify-center"
          accessibilityRole="button"
          accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
          accessibilityState={{ selected: n === value }}
        >
          <Ionicons name={n <= value ? 'star' : 'star-outline'} size={size} color="#f59e0b" />
        </TouchableOpacity>
      ) : (
        <Ionicons key={n} name={n <= value ? 'star' : 'star-outline'} size={size} color="#f59e0b" />
      )
    )}
  </View>
);

type Props = {
  request: ServiceRequest;
  onChange: (request: ServiceRequest) => void;
};

/** Farmer side of a finished visit: confirm cash payment, rate, or report a problem. */
const VisitCloseout: React.FC<Props> = ({ request, onChange }) => {
  const [paying, setPaying] = useState(false);
  const [rateValue, setRateValue] = useState(0);
  const [rateOpen, setRateOpen] = useState(false);
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [otherReason, setOtherReason] = useState('');
  const [reporting, setReporting] = useState(false);

  const total = visitCash(request);
  const bothPaid = !!request.farmer_paid_at && !!request.technician_paid_at;
  const disputed = request.status === 'disputed';
  const canRate = request.rating == null && (request.status === 'completed' || request.status === 'paid');
  const canReport =
    !disputed && !!request.completed_at && Date.now() - new Date(request.completed_at).getTime() < REPORT_WINDOW_MS;

  const confirmPaid = () =>
    Alert.alert('Did you pay in cash?', `Confirm you gave the technician ${formatNpr(total)}.`, [
      { text: 'Not yet', style: 'cancel' },
      {
        text: 'Yes, I paid',
        onPress: async () => {
          setPaying(true);
          try {
            onChange(await serviceRequestService.confirmCashPayment(request.id));
          } catch (e: any) {
            Alert.alert('Could not save', e?.message ?? 'Please try again.');
          } finally {
            setPaying(false);
          }
        },
      },
    ]);

  const openRating = (n: number) => {
    setRateValue(n);
    setRateOpen(true);
  };

  const submitRating = async () => {
    setRating(true);
    try {
      onChange(await serviceRequestService.rate(request.id, rateValue, comment));
      setRateOpen(false);
    } catch (e: any) {
      Alert.alert('Could not send rating', e?.message ?? 'Please try again.');
    } finally {
      setRating(false);
    }
  };

  const report = async (reason: string) => {
    setReporting(true);
    try {
      onChange(await serviceRequestService.reportProblem(request.id, reason));
      setReportOpen(false);
    } catch (e: any) {
      Alert.alert('Could not send report', e?.message ?? 'Please try again.');
    } finally {
      setReporting(false);
    }
  };

  return (
    <>
      {/* Problem reported */}
      {disputed && (
        <View className="bg-amber-50 rounded-xl border border-amber-200 p-4 mb-4">
          <Text className="text-sm font-inter-semibold text-amber-800 mb-1">You reported a problem</Text>
          <Text className="text-base font-inter text-secondary-800">{request.dispute_reason}</Text>
          <Text className="text-sm font-inter text-secondary-600 mt-2">
            {SUPPORT.phone
              ? 'It is saved with this visit. You can also call us.'
              : 'It is saved with this visit. The technician sees that you reported a problem.'}
          </Text>
          {SUPPORT.phone ? (
            <TouchableOpacity
              onPress={() => callPhone(SUPPORT.phone)}
              className="flex-row items-center mt-2"
              style={{ minHeight: 44 }}
              accessibilityRole="button"
            >
              <Ionicons name="call" size={18} color="#0369a1" />
              <Text className="text-base font-inter-semibold text-primary-700 ml-2">Call VetLink</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      {/* Payment */}
      <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4">
        <Text className="text-sm font-inter-semibold text-secondary-500 mb-2">Payment</Text>
        {!request.farmer_paid_at ? (
          <>
            <Text className="text-base font-inter text-secondary-700 mb-3">
              Pay {formatNpr(total)} in cash to the technician, then tap below.
            </Text>
            <TouchableOpacity
              onPress={confirmPaid}
              disabled={paying}
              className="bg-green-600 rounded-xl items-center justify-center"
              style={{ minHeight: 48 }}
              accessibilityRole="button"
            >
              {paying ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text className="text-base font-inter-semibold text-white">I paid {formatNpr(total)} in cash</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <View className="flex-row items-center">
            <Ionicons name={bothPaid ? 'checkmark-circle' : 'time'} size={22} color={bothPaid ? '#15803d' : '#b45309'} />
            <Text className="flex-1 text-base font-inter text-secondary-800 ml-2">
              {bothPaid
                ? `Paid ${formatNpr(total)} in cash at ${time(request.closed_at)}`
                : 'You marked this paid. Waiting for the technician to confirm.'}
            </Text>
          </View>
        )}
      </View>

      {/* Rating */}
      {canRate && (
        <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4">
          <Text className="text-base font-inter-semibold text-secondary-800 mb-1">How was the visit?</Text>
          <Text className="text-sm font-inter text-secondary-500 mb-2">Your rating helps other farmers.</Text>
          <Stars value={0} size={30} onPick={openRating} />
        </View>
      )}
      {request.rating != null && (
        <View className="bg-white rounded-xl border border-secondary-100 p-4 mb-4">
          <Text className="text-sm font-inter-semibold text-secondary-500 mb-2">Your rating</Text>
          <Stars value={request.rating} size={22} />
          {request.rating_comment ? (
            <Text className="text-base font-inter text-secondary-800 mt-2">{request.rating_comment}</Text>
          ) : null}
        </View>
      )}

      {canReport && (
        <TouchableOpacity
          onPress={() => setReportOpen(true)}
          className="flex-row items-center justify-center mb-4"
          style={{ minHeight: 48 }}
          accessibilityRole="button"
        >
          <Ionicons name="flag-outline" size={18} color="#b91c1c" />
          <Text className="text-base font-inter-semibold text-red-700 ml-2">Report a problem</Text>
        </TouchableOpacity>
      )}

      {/* Rating sheet */}
      <Modal visible={rateOpen} transparent animationType="slide" onRequestClose={() => !rating && setRateOpen(false)}>
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable className="flex-1 bg-black/40" onPress={() => !rating && setRateOpen(false)} accessibilityLabel="Close" />
          <View className="bg-white rounded-t-3xl px-4 pt-5 pb-10">
            <Text className="text-lg font-inter-bold text-secondary-800 mb-3">Rate the visit</Text>
            <Stars value={rateValue} size={34} onPick={setRateValue} />
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Anything to add? (optional)"
              placeholderTextColor="#94a3b8"
              multiline
              maxLength={500}
              className="border border-secondary-200 rounded-xl px-4 py-3 mt-4 text-base font-inter text-secondary-800"
              style={{ minHeight: 88, textAlignVertical: 'top' }}
              accessibilityLabel="Comment"
            />
            <TouchableOpacity
              onPress={submitRating}
              disabled={rating || rateValue === 0}
              className={`rounded-xl items-center justify-center mt-4 ${rateValue === 0 ? 'bg-secondary-300' : 'bg-primary-600'}`}
              style={{ minHeight: 48 }}
              accessibilityRole="button"
            >
              {rating ? <ActivityIndicator color="#ffffff" /> : <Text className="text-base font-inter-semibold text-white">Send rating</Text>}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Report sheet */}
      <Modal visible={reportOpen} transparent animationType="slide" onRequestClose={() => !reporting && setReportOpen(false)}>
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable className="flex-1 bg-black/40" onPress={() => !reporting && setReportOpen(false)} accessibilityLabel="Close" />
          <View className="bg-white rounded-t-3xl px-4 pt-5 pb-10">
            <Text className="text-lg font-inter-bold text-secondary-800 mb-1">What went wrong?</Text>
            <Text className="text-sm font-inter text-secondary-500 mb-4">Your report is saved with this visit. The technician sees that you reported a problem.</Text>
            {PROBLEM_REASONS.map((reason) => (
              <TouchableOpacity
                key={reason}
                onPress={() => report(reason)}
                disabled={reporting}
                className="border border-secondary-200 rounded-xl px-4 mb-2 justify-center"
                style={{ minHeight: 48 }}
                accessibilityRole="button"
              >
                <Text className="text-base font-inter text-secondary-800">{reason}</Text>
              </TouchableOpacity>
            ))}
            <View className="flex-row items-center mt-2" style={{ gap: 8 }}>
              <TextInput
                value={otherReason}
                onChangeText={setOtherReason}
                placeholder="Something else"
                placeholderTextColor="#94a3b8"
                maxLength={300}
                className="flex-1 border border-secondary-200 rounded-xl px-4 text-base font-inter text-secondary-800"
                style={{ minHeight: 48 }}
                accessibilityLabel="Describe the problem"
              />
              <TouchableOpacity
                onPress={() => report(otherReason)}
                disabled={reporting || otherReason.trim() === ''}
                className={`rounded-xl px-4 items-center justify-center ${otherReason.trim() === '' ? 'bg-secondary-300' : 'bg-red-600'}`}
                style={{ minHeight: 48 }}
                accessibilityRole="button"
              >
                {reporting ? <ActivityIndicator color="#ffffff" /> : <Text className="text-base font-inter-semibold text-white">Send</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
};

export default VisitCloseout;
