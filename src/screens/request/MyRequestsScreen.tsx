import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types';
import { serviceRequestService, ServiceRequest } from '../../services/serviceRequestService';
import ScreenHeader from '../../components/serviceRequest/ScreenHeader';
import { formatNpr, serviceIcon, STATUS_DISPLAY, TONE_CLASSES } from '../../components/serviceRequest/requestUi';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const when = (iso: string) =>
  new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Step 4: every request the farmer has sent, newest first. */
const MyRequestsScreen: React.FC<{ asTab?: boolean }> = ({ asTab = false }) => {
  const navigation = useNavigation<Nav>();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [mine, types] = await Promise.all([serviceRequestService.listMine(), serviceRequestService.listServiceTypes()]);
      setRequests(mine);
      setNames(Object.fromEntries(types.map((t) => [t.code, t.name])));
      setError(null);
    } catch (e: any) {
      setError(e?.message ?? 'Could not load your requests');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <SafeAreaView className="flex-1 bg-secondary-50" edges={['top']}>
      <ScreenHeader title="My requests" onBack={asTab ? undefined : navigation.goBack} />
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#0369a1" />
        </View>
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ padding: 16, flexGrow: 1 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
            />
          }
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center px-8">
              <Ionicons name={error ? 'cloud-offline-outline' : 'document-text-outline'} size={40} color="#94a3b8" />
              <Text className="text-base font-inter text-secondary-600 text-center mt-3">
                {error ?? 'No requests yet. When an animal needs help, request a technician from Home.'}
              </Text>
              {!error && (
                <TouchableOpacity
                  onPress={() => navigation.navigate('RequestService')}
                  className="mt-4 bg-primary-600 rounded-xl px-6 justify-center"
                  style={{ minHeight: 48 }}
                  accessibilityRole="button"
                >
                  <Text className="text-white font-inter-semibold">Request a technician</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          renderItem={({ item }) => {
            const display = STATUS_DISPLAY[item.status];
            const tone = TONE_CLASSES[display.tone];
            return (
              <TouchableOpacity
                onPress={() => navigation.navigate('RequestStatus', { requestId: item.id })}
                className="bg-white rounded-xl border border-secondary-100 p-4 mb-3 flex-row items-center"
                style={{ minHeight: 72 }}
                accessibilityRole="button"
                accessibilityLabel={`${names[item.service_code] ?? item.service_code}, ${display.label}, ${when(item.created_at)}`}
              >
                <View
                  className={`${item.urgency === 'emergency' ? 'bg-red-50' : 'bg-primary-50'} rounded-lg items-center justify-center mr-3`}
                  style={{ width: 44, height: 44 }}
                >
                  <Ionicons name={serviceIcon(item.service_code)} size={22} color={item.urgency === 'emergency' ? '#dc2626' : '#0369a1'} />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-inter-semibold text-secondary-800" numberOfLines={1}>
                    {names[item.service_code] ?? item.service_code}
                  </Text>
                  <Text className="text-sm font-inter text-secondary-500">
                    {when(item.created_at)} · {formatNpr(item.fee_npr)}
                  </Text>
                </View>
                <View className={`${tone.bg} rounded-full px-3 py-1 ml-2`}>
                  <Text className={`text-xs font-inter-semibold ${tone.text}`}>{display.label}</Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
};

export const MyRequestsTab: React.FC = () => <MyRequestsScreen asTab />;

export default MyRequestsScreen;
