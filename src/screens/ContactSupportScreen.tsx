import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, Alert, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { RootStackParamList } from '../types';
import { SUPPORT } from '../config/support';
import { callPhone } from '../utils/phone';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const ContactSupportScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const isVet = useSelector((state: RootState) => state.auth.user?.userType === 'veterinarian');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  // The message is sent from the user's own mail app, so nothing is lost
  // and nothing claims to be sent when it was not.
  const handleSubmit = async () => {
    if (!SUPPORT.email) return;
    if (!subject.trim() || !message.trim()) {
      Alert.alert('Missing details', 'Please fill in the subject and the message.');
      return;
    }
    const url = `mailto:${SUPPORT.email}?subject=${encodeURIComponent(subject.trim())}&body=${encodeURIComponent(message.trim())}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('No mail app', `Please email ${SUPPORT.email} from another device.`);
    }
  };

  const hasContacts = !!SUPPORT.phone || !!SUPPORT.email;

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="bg-white px-4 py-3 border-b border-gray-200 flex-row items-center">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="mr-4"
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>
        <Text className="text-lg font-semibold text-gray-900">Contact Support</Text>
      </View>

      <ScrollView className="flex-1">
        {/* Farmers report a problem on the request itself. Vets have no report button, so they get different help. */}
        <View className="bg-white mx-4 mt-4 rounded-xl p-4 border border-gray-100">
          <Text className="text-base font-semibold text-gray-900">Problem with a visit?</Text>
          <Text className="text-sm text-gray-600 mt-1 leading-5">
            {isVet
              ? "Open the visit in Jobs to call the farmer. If you cannot go, tap I can't make it before you start treatment. Paid visits are listed in Earnings."
              : 'Open the request in My requests and tap Report a problem. It is linked to that visit, so it is handled fastest.'}
          </Text>
        </View>

        {hasContacts ? (
          <View className="bg-white mx-4 mt-4 rounded-xl p-4 border border-gray-100">
            <Text className="text-lg font-semibold text-gray-900 mb-2">Quick Contact</Text>
            {SUPPORT.phone ? (
              <TouchableOpacity
                onPress={() => callPhone(SUPPORT.phone)}
                className="flex-row items-center justify-between py-3"
                accessibilityRole="button"
              >
                <View className="flex-row items-center">
                  <Ionicons name="call" size={20} color="#0284c7" />
                  <Text className="text-base font-medium text-gray-900 ml-3">Call Us</Text>
                </View>
                <Text className="text-sm text-gray-600">{SUPPORT.phone}</Text>
              </TouchableOpacity>
            ) : null}
            {SUPPORT.email ? (
              <TouchableOpacity
                onPress={() => Linking.openURL(`mailto:${SUPPORT.email}`)}
                className="flex-row items-center justify-between py-3"
                accessibilityRole="button"
              >
                <View className="flex-row items-center">
                  <Ionicons name="mail" size={20} color="#0284c7" />
                  <Text className="text-base font-medium text-gray-900 ml-3">Email Us</Text>
                </View>
                <Text className="text-sm text-gray-600">{SUPPORT.email}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : (
          <View className="bg-white mx-4 mt-4 rounded-xl p-4 border border-gray-100">
            <Text className="text-base font-semibold text-gray-900">Other questions</Text>
            <Text className="text-sm text-gray-600 mt-1 leading-5">
              Phone and email support are being set up and will appear here.
            </Text>
          </View>
        )}

        {SUPPORT.email ? (
          <View className="bg-white mx-4 mt-4 rounded-xl p-4 border border-gray-100">
            <Text className="text-lg font-semibold text-gray-900 mb-4">Send a Message</Text>

            <View className="mb-4">
              <Text className="text-sm font-medium text-gray-700 mb-2">Subject</Text>
              <TextInput
                value={subject}
                onChangeText={setSubject}
                placeholder="Enter subject"
                className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-gray-900"
                placeholderTextColor="#9ca3af"
              />
            </View>

            <View className="mb-4">
              <Text className="text-sm font-medium text-gray-700 mb-2">Message</Text>
              <TextInput
                value={message}
                onChangeText={setMessage}
                placeholder="Enter your message"
                multiline
                numberOfLines={6}
                className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-gray-900"
                placeholderTextColor="#9ca3af"
                textAlignVertical="top"
              />
            </View>

            <TouchableOpacity
              onPress={handleSubmit}
              className="bg-primary-600 py-4 rounded-lg flex-row items-center justify-center"
              accessibilityRole="button"
            >
              <Ionicons name="send" size={20} color="white" />
              <Text className="text-white font-semibold ml-2">Open in mail app</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <View className="h-8" />
      </ScrollView>
    </SafeAreaView>
  );
};

export default ContactSupportScreen;
