import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types';
import { serviceRequestService, ServiceType } from '../../services/serviceRequestService';
import ScreenHeader from '../../components/serviceRequest/ScreenHeader';
import { formatNpr, serviceIcon } from '../../components/serviceRequest/requestUi';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const SECTIONS: { category: ServiceType['category']; title: string }[] = [
  { category: 'livestock', title: 'Livestock' },
  { category: 'pet', title: 'Pets' },
];

/** Step 1 of a request: pick what the animal needs. Emergency sits on its own button. */
const RequestServiceScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const vet = useRoute<RouteProp<RootStackParamList, 'RequestService'>>().params?.vet;
  const [services, setServices] = useState<ServiceType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setServices(await serviceRequestService.listServiceTypes());
    } catch (e: any) {
      setError(e.message ?? 'Could not load services');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const emergency = services.find((s) => s.category === 'emergency');
  const choose = (code: string) => navigation.navigate('RequestDetails', { serviceCode: code, vet });

  return (
    <SafeAreaView className="flex-1 bg-secondary-50" edges={['top']}>
      <ScreenHeader
        title={vet ? `Request ${vet.name}` : 'Request a technician'}
        subtitle="What does your animal need?"
        onBack={navigation.goBack}
      />

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#0369a1" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-8">
          <Ionicons name="cloud-offline-outline" size={40} color="#64748b" />
          <Text className="text-base font-inter text-secondary-600 text-center mt-3">{error}</Text>
          <TouchableOpacity
            onPress={load}
            className="mt-4 bg-primary-600 rounded-xl px-6 justify-center"
            style={{ minHeight: 48 }}
            accessibilityRole="button"
          >
            <Text className="text-white font-inter-semibold">Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          {emergency && (
            <TouchableOpacity
              onPress={() => choose(emergency.code)}
              className="bg-red-600 rounded-2xl p-5 flex-row items-center mb-6"
              style={{ minHeight: 88 }}
              accessibilityRole="button"
              accessibilityLabel={`Emergency. ${emergency.name}, ${formatNpr(emergency.base_fee_npr)}`}
              accessibilityHint="Sends your request to technicians in a wider area right away"
            >
              <View className="bg-white/20 rounded-full items-center justify-center mr-4" style={{ width: 52, height: 52 }}>
                <Ionicons name="warning" size={28} color="#ffffff" />
              </View>
              <View className="flex-1">
                <Text className="text-xl font-inter-bold text-white">Emergency</Text>
                <Text className="text-sm font-inter text-red-50 mt-0.5">
                  {vet
                    ? 'Injury, difficult birth, poisoning. Goes to all vets nearby, not one.'
                    : 'Injury, difficult birth, poisoning. Searches wider, right now.'}
                </Text>
              </View>
              <Text className="text-base font-inter-semibold text-white ml-2">{formatNpr(emergency.base_fee_npr)}</Text>
            </TouchableOpacity>
          )}

          {SECTIONS.map(({ category, title }) => {
            const items = services.filter(
              (s) => s.category === category && (!vet || s.allowed_roles.includes(vet.role))
            );
            if (items.length === 0) return null;
            return (
              <View key={category} className="mb-6">
                <Text className="text-lg font-inter-semibold text-secondary-700 mb-3" accessibilityRole="header">
                  {title}
                </Text>
                <View className="flex-row flex-wrap -mx-1.5">
                  {items.map((service) => (
                    <View key={service.code} className="w-1/2 p-1.5">
                      <TouchableOpacity
                        onPress={() => choose(service.code)}
                        className="bg-white rounded-xl border border-secondary-100 p-4"
                        style={{ minHeight: 128 }}
                        accessibilityRole="button"
                        accessibilityLabel={`${service.name}, ${formatNpr(service.base_fee_npr)}`}
                      >
                        <View className="bg-primary-50 rounded-lg items-center justify-center mb-3" style={{ width: 44, height: 44 }}>
                          <Ionicons name={serviceIcon(service.code)} size={24} color="#0369a1" />
                        </View>
                        <Text className="text-base font-inter-semibold text-secondary-800 leading-5" numberOfLines={2}>
                          {service.name}
                        </Text>
                        <Text className="text-sm font-inter-medium text-primary-700 mt-1">
                          {formatNpr(service.base_fee_npr)}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            );
          })}

          <Text className="text-sm font-inter text-secondary-500 leading-5">
            Fees are for the visit. Medicine is billed separately by the technician.
          </Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

export default RequestServiceScreen;
