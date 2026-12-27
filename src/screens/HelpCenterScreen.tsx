import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { RootState } from '../store';
import { RootStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Names in quotes must match the buttons in the app.
const SUPPORT_FAQ = {
  question: 'How do I contact support?',
  answer: 'Tap "Contact Support" below.',
};

const FARMER_FAQS = [
  {
    question: 'How do I get a vet to my farm?',
    answer:
      'On Home, tap "Request a technician" and pick what your animal needs. Check the location, then send. Vets nearby see it and one accepts.',
  },
  {
    question: 'What if it is an emergency?',
    answer: 'Tap the red "Emergency" button. Vets within 15 km see it first in their list.',
  },
  {
    question: 'Can I ask for one vet?',
    answer:
      'Yes. Open the vet from the Search tab and tap "Request this vet". It works when that vet is online and within 15 km. If they do not answer in 5 minutes, other vets nearby see the request.',
  },
  {
    question: 'What does it cost?',
    answer:
      'You see the visit fee before you send. Medicine is extra, and the vet adds it when the visit ends. You pay the vet in cash.',
  },
  {
    question: 'How do I cancel a request?',
    answer: 'Open it in the Requests tab and tap "Cancel request". You can cancel until the vet starts treating the animal.',
  },
  {
    question: 'Something went wrong with a visit',
    answer: 'Open the visit in the Requests tab and tap "Report a problem", within 7 days.',
  },
  {
    question: 'How do I change my animal\'s details?',
    answer: 'Open the Animals tab and tap the pencil next to the animal.',
  },
  SUPPORT_FAQ,
];

const VET_FAQS = [
  {
    question: 'How do I get requests?',
    answer:
      'Fill in your practice in the Practice tab. After our team verifies you, open the Jobs tab and turn on the switch to go online. Requests near you show there.',
  },
  {
    question: 'Will I be told about a new request?',
    answer:
      'Yes, while you are online, even when your phone is locked. Alerts need internet and must be allowed in your phone settings.',
  },
  {
    question: 'My alerts come late or not at all',
    answer:
      'Many Android phones stop alerts to save battery. In your phone settings open Apps, VetLink, Battery and choose "Unrestricted" or "No restrictions". On Xiaomi, Oppo, Vivo and Realme, also turn on "Autostart".',
  },
  {
    question: 'How does a visit work?',
    answer:
      'Tap "Accept", then "Start trip", "I have arrived, start treatment" and "Finish visit". Add your notes and the medicine cost, then collect the cash.',
  },
  {
    question: 'What if I cannot go after accepting?',
    answer: 'Open the job and tap "I can\'t make it" before you arrive. Other vets nearby then see the request.',
  },
  {
    question: 'Where are my earnings?',
    answer: 'Open the Jobs tab and tap "Earnings".',
  },
  SUPPORT_FAQ,
];

const HelpCenterScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();

  const isVet = useSelector((state: RootState) => state.auth.user?.userType === 'veterinarian');
  const faqs = isVet ? VET_FAQS : FARMER_FAQS;

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="bg-white px-4 py-3 border-b border-gray-200 flex-row items-center">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-4">
          <Ionicons name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>
        <Text className="text-lg font-semibold text-gray-900">Help Center</Text>
      </View>

      <ScrollView className="flex-1">
        <View className="bg-white mx-4 mt-4 rounded-xl p-4 border border-gray-100">
          <Text className="text-lg font-semibold text-gray-900 mb-4">Frequently Asked Questions</Text>

          {faqs.map((faq, index) => (
            <View key={index} className="mb-4 pb-4 border-b border-gray-100 last:border-0">
              <Text className="text-base font-medium text-gray-900 mb-2">{faq.question}</Text>
              <Text className="text-sm text-gray-600">{faq.answer}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate('ContactSupport')}
          className="bg-blue-500 mx-4 mt-6 py-4 rounded-lg flex-row items-center justify-center"
        >
          <Ionicons name="mail" size={20} color="white" />
          <Text className="text-white font-semibold ml-2">Contact Support</Text>
        </TouchableOpacity>

        <View className="h-8" />
      </ScrollView>
    </SafeAreaView>
  );
};

export default HelpCenterScreen;

