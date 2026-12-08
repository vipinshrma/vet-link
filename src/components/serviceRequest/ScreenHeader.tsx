import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
}

/** Back button and title used by the service request screens. */
const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, subtitle, onBack }) => (
  <View className="flex-row items-center px-4 pt-2 pb-4 bg-white border-b border-secondary-100">
    <TouchableOpacity
      onPress={onBack}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      className="items-center justify-center rounded-full -ml-2 mr-2"
      style={{ width: 44, height: 44 }}
    >
      <Ionicons name="chevron-back" size={26} color="#0369a1" />
    </TouchableOpacity>
    <View className="flex-1">
      <Text className="text-xl font-inter-bold text-secondary-800" accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text className="text-sm font-inter text-secondary-500 mt-0.5">{subtitle}</Text> : null}
    </View>
  </View>
);

export default ScreenHeader;
