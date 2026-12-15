import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, RefreshControl, SectionList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types';
import { serviceRequestService, ServiceRequest, ServiceType } from '../../services/serviceRequestService';
import ScreenHeader from '../../components/serviceRequest/ScreenHeader';
import { formatNpr, serviceIcon } from '../../components/serviceRequest/requestUi';
import { cashSince, paidVisits, periodStarts, visitCash } from '../../components/serviceRequest/earnings';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const dayLabel = (d: Date) => {
  const { today } = periodStarts();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (d >= today) return 'Today';
  if (d >= yesterday) return 'Yesterday';
  return d.toLocaleDateString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  });
};

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

/** Cash the technician has collected: totals for today, this week and this month, then each visit by day. */
const TechnicianEarningsScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [visits, setVisits] = useState<ServiceRequest[] | null>(null);
  const [services, setServices] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [me, mine, types] = await Promise.all([
        serviceRequestService.getMyProviderStatus(),
        serviceRequestService.listMine(),
        serviceRequestService.listServiceTypes().catch((): ServiceType[] => []),
      ]);
      setVisits(me ? paidVisits(mine, me.userId) : []);
      setServices(Object.fromEntries(types.map((t) => [t.code, t.name])));
      setError(null);
    } catch (e: any) {
      setError(e?.message ?? 'Could not load your earnings');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const header = <ScreenHeader accent="#059669" title="Earnings" subtitle="Cash you confirmed receiving" onBack={() => navigation.goBack()} />;

  if (!visits && !error) {
    return (
      <SafeAreaView className="flex-1 bg-secondary-50" edges={['top']}>
        {header}
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#059669" />
        </View>
      </SafeAreaView>
    );
  }

  const list = visits ?? [];
  const starts = periodStarts();
  const totals = [
    { label: 'Today', amount: cashSince(list, starts.today) },
    { label: 'This week', amount: cashSince(list, starts.week) },
    { label: 'This month', amount: cashSince(list, starts.month) },
  ];

  const sections: { title: string; total: number; data: ServiceRequest[] }[] = [];
  for (const visit of list) {
    const title = dayLabel(new Date(visit.technician_paid_at!));
    const last = sections[sections.length - 1];
    if (last?.title === title) {
      last.data.push(visit);
      last.total += visitCash(visit);
    } else {
      sections.push({ title, total: visitCash(visit), data: [visit] });
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-secondary-50" edges={['top']}>
      {header}
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#059669" />}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <>
            {error ? (
              <View className="bg-amber-50 rounded-xl p-4 mt-4 flex-row items-start">
                <Ionicons name="cloud-offline" size={22} color="#b45309" />
                <Text className="flex-1 text-sm font-inter text-amber-800 ml-3">{error}</Text>
              </View>
            ) : null}
            <View className="flex-row mt-4" style={{ gap: 8 }}>
              {totals.map((t) => (
                <View
                  key={t.label}
                  className="flex-1 bg-white rounded-xl border border-secondary-100 p-3"
                  accessible
                  accessibilityLabel={`${t.label}: ${formatNpr(t.amount)}`}
                >
                  <Text className="text-xs font-inter-medium text-secondary-500">{t.label}</Text>
                  <Text className="text-lg font-inter-bold text-secondary-800 mt-1" style={{ fontVariant: ['tabular-nums'] }}>
                    {formatNpr(t.amount)}
                  </Text>
                </View>
              ))}
            </View>
            <Text className="text-xs font-inter text-secondary-500 mt-2">
              Totals include the service fee and medicine cost the farmer paid you.
            </Text>
          </>
        }
        ListEmptyComponent={
          error ? null : (
            <View className="bg-white rounded-xl border border-secondary-100 p-6 items-center mt-4">
              <Ionicons name="wallet-outline" size={32} color="#94a3b8" />
              <Text className="text-base font-inter text-secondary-600 mt-2 text-center">
                No cash collected yet. Visits show here after you tap Cash received.
              </Text>
            </View>
          )
        }
        renderSectionHeader={({ section }) => (
          <View className="flex-row items-baseline justify-between mt-5 mb-2">
            <Text className="text-base font-inter-semibold text-secondary-700">{section.title}</Text>
            <Text className="text-sm font-inter-medium text-secondary-500" style={{ fontVariant: ['tabular-nums'] }}>
              {formatNpr(section.total)}
            </Text>
          </View>
        )}
        renderItem={({ item }) => {
          const name = services[item.service_code] ?? 'Visit';
          return (
            <TouchableOpacity
              onPress={() => navigation.navigate('TechnicianJob', { requestId: item.id })}
              className="bg-white rounded-xl border border-secondary-100 p-4 mb-2 flex-row items-center"
              style={{ minHeight: 64 }}
              accessibilityRole="button"
              accessibilityLabel={`${name}, ${formatNpr(visitCash(item))}, at ${time(item.technician_paid_at!)}`}
            >
              <View className="bg-emerald-50 rounded-xl items-center justify-center mr-3" style={{ width: 44, height: 44 }}>
                <Ionicons name={serviceIcon(item.service_code)} size={22} color="#059669" />
              </View>
              <View className="flex-1 pr-2">
                <Text className="text-base font-inter-semibold text-secondary-800" numberOfLines={1}>
                  {name}
                </Text>
                <Text className="text-sm font-inter text-secondary-500" numberOfLines={1}>
                  {time(item.technician_paid_at!)}
                  {item.medicine_cost_npr ? ` · medicine ${formatNpr(item.medicine_cost_npr)}` : ''}
                </Text>
                {item.status === 'disputed' ? (
                  <View className="self-start bg-amber-50 rounded-full px-2 py-0.5 mt-1">
                    <Text className="text-xs font-inter-semibold text-amber-800">Issue reported</Text>
                  </View>
                ) : item.rating ? (
                  <View className="flex-row items-center mt-1" accessibilityLabel={`Rated ${item.rating} out of 5`}>
                    <Ionicons name="star" size={14} color="#f59e0b" />
                    <Text className="text-xs font-inter-medium text-secondary-600 ml-1">{item.rating}</Text>
                  </View>
                ) : null}
              </View>
              <Text className="text-base font-inter-bold text-secondary-800" style={{ fontVariant: ['tabular-nums'] }}>
                {formatNpr(visitCash(item))}
              </Text>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
};

export default TechnicianEarningsScreen;
