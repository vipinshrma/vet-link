import React, { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { enablePush, PushData } from '../../services/pushService';

/** Refreshes this phone's address for alerts, and opens the right screen when one is tapped. */
const PushAlerts: React.FC<{ onOpen: (data: PushData) => void }> = ({ onOpen }) => {
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    enablePush(false);
  }, []);

  useEffect(() => {
    if (response?.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const data = response.notification.request.content.data as Partial<PushData>;
    // Otherwise the same tap opens its screen again on the next start.
    Notifications.clearLastNotificationResponse();
    if (data?.type && data.requestId) onOpen(data as PushData);
  }, [response]);

  return null;
};

export default PushAlerts;
