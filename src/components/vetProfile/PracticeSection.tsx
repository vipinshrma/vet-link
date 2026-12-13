import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { locationService } from '../../services/locationService';
import { PracticeForm, ProviderRole, WorkType } from '../../services/vetPracticeService';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface PracticeSectionProps {
  value: PracticeForm;
  onChange: (next: PracticeForm) => void;
  /** Shows the note that changing role or registration needs a new check. */
  verified: boolean;
}

const ROLES: { value: ProviderRole; title: string; text: string; icon: IconName }[] = [
  { value: 'vet', title: 'Veterinary doctor', text: 'Registered vet (B.V.Sc. & A.H. or higher)', icon: 'medkit-outline' },
  { value: 'technician', title: 'Animal health technician', text: 'JTA, JT or livestock technician', icon: 'bandage-outline' },
];

const WORK_TYPES: { value: WorkType; title: string; text: string; icon: IconName }[] = [
  { value: 'clinic', title: 'I have a clinic', text: 'Farmers can also find your clinic', icon: 'business-outline' },
  { value: 'farm_visits', title: 'I only visit farms', text: 'No clinic, you travel to the animal', icon: 'car-outline' },
];

/** Role, registration and where the vet works: a clinic, or a base area for farm visits. */
const PracticeSection: React.FC<PracticeSectionProps> = ({ value, onChange, verified }) => {
  const [locating, setLocating] = useState(false);
  const clinic = value.workType === 'clinic';

  // Typing a new place drops a location taken earlier, so the two never disagree.
  const setPlace = (patch: Partial<PracticeForm>) => onChange({ ...value, ...patch, pickedCoordinates: null });

  const useCurrentLocation = async () => {
    setLocating(true);
    try {
      const here = await locationService.refreshLocation();
      const found = await locationService.reverseGeocode(here.coordinates);
      onChange({
        ...value,
        municipality: value.municipality || found.city || '',
        district: value.district || found.state || '',
        pickedCoordinates: here.coordinates,
      });
    } catch (e: any) {
      Alert.alert(
        'Could not get your location',
        e?.message ?? 'Allow location access in Settings, or type the municipality and district.'
      );
    } finally {
      setLocating(false);
    }
  };

  return (
    <View>
      <Card title="Your role" subtitle="Required">
        {ROLES.map((r) => (
          <Choice
            key={r.value}
            selected={value.role === r.value}
            onPress={() => onChange({ ...value, role: r.value })}
            {...r}
          />
        ))}
        <Field
          label="Nepal Veterinary Council registration number"
          helper="Our team checks this before you get farmer requests."
          value={value.registrationNumber}
          onChangeText={(registrationNumber) => onChange({ ...value, registrationNumber })}
          placeholder="e.g. 1234"
          autoCapitalize="characters"
        />
        {verified ? (
          <Text className="text-xs font-inter text-amber-700 mt-2">
            You are verified. Changing your role or registration number sends your profile for checking again.
          </Text>
        ) : null}
      </Card>

      <Card title="How do you work?" subtitle="Required">
        {WORK_TYPES.map((w) => (
          <Choice
            key={w.value}
            selected={value.workType === w.value}
            onPress={() => onChange({ ...value, workType: w.value })}
            {...w}
          />
        ))}
      </Card>

      <Card
        title={clinic ? 'Your clinic' : 'Where are you based?'}
        subtitle={
          clinic
            ? 'Farmers and pet owners see this.'
            : 'We use this to send you requests nearby when your phone location is not available.'
        }
      >
        {clinic ? (
          <Field
            label="Clinic name *"
            value={value.clinicName}
            onChangeText={(clinicName) => onChange({ ...value, clinicName })}
            placeholder="e.g. Chitwan Pashu Clinic"
          />
        ) : null}
        {clinic ? (
          <Field
            label="Tole or street"
            value={value.street}
            onChangeText={(street) => setPlace({ street })}
            placeholder="e.g. Narayangarh Chowk, Ward 4"
          />
        ) : null}
        <View className="flex-row" style={{ gap: 12 }}>
          <View className="flex-1">
            <Field
              label="Municipality *"
              value={value.municipality}
              onChangeText={(municipality) => setPlace({ municipality })}
              placeholder="e.g. Bharatpur"
            />
          </View>
          <View className="flex-1">
            <Field
              label="District *"
              value={value.district}
              onChangeText={(district) => setPlace({ district })}
              placeholder="e.g. Chitwan"
            />
          </View>
        </View>

        <TouchableOpacity
          onPress={useCurrentLocation}
          disabled={locating}
          className="flex-row items-center justify-center rounded-xl border-2 border-emerald-600 mt-4"
          style={{ minHeight: 48 }}
          accessibilityRole="button"
          accessibilityLabel={clinic ? 'Use my current location for the clinic' : 'Use my current location'}
        >
          {locating ? (
            <ActivityIndicator color="#059669" />
          ) : (
            <>
              <Ionicons name="locate" size={20} color="#059669" />
              <Text className="text-base font-inter-semibold text-emerald-700 ml-2">
                {clinic ? "I'm at my clinic, use this location" : 'Use my current location'}
              </Text>
            </>
          )}
        </TouchableOpacity>
        {value.pickedCoordinates ? (
          <View className="flex-row items-center mt-2">
            <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
            <Text className="text-sm font-inter text-secondary-600 ml-1.5">Location set on the map</Text>
          </View>
        ) : (
          <Text className="text-xs font-inter text-secondary-500 mt-2">
            Or type the place above and we will find it on the map.
          </Text>
        )}

        {clinic ? (
          <Field
            label="Clinic phone"
            value={value.clinicPhone}
            onChangeText={(clinicPhone) => onChange({ ...value, clinicPhone })}
            placeholder="e.g. 056-520000"
            keyboardType="phone-pad"
          />
        ) : null}
      </Card>
    </View>
  );
};

const Card: React.FC<{ title: string; subtitle: string; children: React.ReactNode }> = ({ title, subtitle, children }) => (
  <View className="bg-white rounded-2xl border border-secondary-100 p-5 mb-6">
    <Text className="text-lg font-inter-bold text-secondary-800" accessibilityRole="header">
      {title}
    </Text>
    <Text className="text-sm font-inter text-secondary-500 mt-0.5 mb-4">{subtitle}</Text>
    {children}
  </View>
);

const Choice: React.FC<{ selected: boolean; onPress: () => void; title: string; text: string; icon: IconName }> = ({
  selected,
  onPress,
  title,
  text,
  icon,
}) => (
  <TouchableOpacity
    onPress={onPress}
    className={`flex-row items-center rounded-xl border-2 p-3 mb-3 ${selected ? 'border-emerald-600 bg-emerald-50' : 'border-secondary-200 bg-white'}`}
    style={{ minHeight: 64 }}
    accessibilityRole="radio"
    accessibilityState={{ selected }}
    accessibilityLabel={`${title}. ${text}`}
  >
    <Ionicons name={icon} size={24} color={selected ? '#059669' : '#64748b'} />
    <View className="flex-1 ml-3">
      <Text className="text-base font-inter-semibold text-secondary-800">{title}</Text>
      <Text className="text-sm font-inter text-secondary-500">{text}</Text>
    </View>
    <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? '#059669' : '#94a3b8'} />
  </TouchableOpacity>
);

const Field: React.FC<
  React.ComponentProps<typeof TextInput> & { label: string; helper?: string }
> = ({ label, helper, ...input }) => (
  <View className="mt-3">
    <Text className="text-sm font-inter-semibold text-secondary-700 mb-1.5">{label}</Text>
    <TextInput
      autoCorrect={false}
      spellCheck={false}
      {...input}
      className="bg-secondary-50 border-2 border-secondary-200 rounded-xl px-4 text-base font-inter text-secondary-800"
      style={{ height: 52 }}
      placeholderTextColor="#94a3b8"
      accessibilityLabel={label.replace(' *', '')}
    />
    {helper ? <Text className="text-xs font-inter text-secondary-500 mt-1">{helper}</Text> : null}
  </View>
);

export default PracticeSection;
