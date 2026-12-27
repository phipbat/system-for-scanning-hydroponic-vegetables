import * as Device from 'expo-device';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { API_BASE_URL } from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Expo Go ตัดฟีเจอร์ Push Notification (remote) ออกตั้งแต่ SDK 53
// ต้องใช้ Development Build เท่านั้น → เช็คไว้เพื่อไม่ให้เรียกแล้ว error เปล่าๆ
export const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/**
 * โหลด expo-notifications แบบ lazy
 *
 * แค่ `import 'expo-notifications'` เฉยๆ ก็พังใน Expo Go แล้ว
 * เพราะข้างในมีโมดูล DevicePushTokenAutoRegistration.fx ที่เรียก addPushTokenListener
 * ตั้งแต่ตอนโหลดไฟล์ ซึ่ง Expo Go ตั้งแต่ SDK 53 จะโยน error ทันที
 * แอปเลยดับตั้งแต่ยังไม่ขึ้นจอ ("runtime not ready") ต้องเลี่ยงไม่ให้ import เลย
 */
let notifications: typeof import('expo-notifications') | null = null;

const getNotifications = () => {
  if (isExpoGo) return null;
  if (!notifications) {
    try {
      notifications = require('expo-notifications');
    } catch (error) {
      console.log('โหลดโมดูลแจ้งเตือนไม่ได้:', error);
      return null;
    }
  }
  return notifications;
};

const setupHandler = () => {
  const api = getNotifications();
  if (!api) return;
  try {
    api.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch (error) {
    console.log('ตั้งค่าการแจ้งเตือนไม่สำเร็จ ข้ามไปก่อน:', error);
  }
};

setupHandler();

// ดึง EAS projectId (ได้มาหลังรัน `eas init`) — ถ้าไม่มีจะขอ Push Token ไม่ได้
const getProjectId = (): string | undefined =>
  (Constants.expoConfig as any)?.extra?.eas?.projectId ?? (Constants as any)?.easConfig?.projectId;

export const registerForPushNotificationsAsync = async () => {
  const Notifications = getNotifications();
  if (!Notifications) {
    console.log('ข้ามการตั้งค่าแจ้งเตือน: Expo Go ไม่รองรับแล้ว ให้ใช้ Development Build');
    return;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  if (!Device.isDevice) {
    console.log('Push Notification ต้องใช้เครื่องจริงเท่านั้น (Emulator ไม่รองรับ)');
    return;
  }

  const projectId = getProjectId();
  if (!projectId) {
    console.log('ข้ามการขอ Push Token: ยังไม่มี EAS projectId ใน app.json — ให้รัน `eas init` ก่อน');
    return;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') {
    console.log('ผู้ใช้ไม่อนุญาตให้ส่งการแจ้งเตือน');
    return;
  }

  try {
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    console.log('Expo Push Token ในเครื่องคือ:', token);
    return token;
  } catch (e) {
    console.log('ยังไม่สามารถรับ Token ได้:', e);
  }
};

/**
 * ส่ง Token ไปเก็บที่ Laravel Backend
 */
export const updatePushTokenOnServer = async (token: string) => {
    try {
        // ตอนนี้ปิดระบบล็อกอิน ไม่มี token ก็ยังต้องส่ง เซิร์ฟเวอร์จะผูกกับบัญชีกลางให้
        const userToken = await AsyncStorage.getItem('@auth_token');
        const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
        if (userToken) headers.Authorization = `Bearer ${userToken}`;

        const response = await fetch(`${API_BASE_URL}/api/user/push-token`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ push_token: token }),
        });

        if (response.ok) {
            console.log('Push token updated on server successfully');
        } else {
            console.error('Failed to update push token on server');
        }
    } catch (error) {
        console.error('Error updating push token on server:', error);
    }
};

/**
 * ฟังการแตะแจ้งเตือน (รวมกรณีแอปถูกเปิดขึ้นมาจากการแตะ) ส่ง data ของแจ้งเตือนให้ callback
 * คืนฟังก์ชันยกเลิกการฟัง
 */
export const onNotificationTap = (callback: (data: Record<string, any>) => void) => {
  const api = getNotifications();
  if (!api) return () => {};
  try {
    api.getLastNotificationResponseAsync?.()
      .then(response => {
        const data = response?.notification?.request?.content?.data;
        if (data) callback(data as Record<string, any>);
      })
      .catch(() => {});
    const sub = api.addNotificationResponseReceivedListener(response => {
      const data = response?.notification?.request?.content?.data;
      if (data) callback(data as Record<string, any>);
    });
    return () => sub.remove();
  } catch (error) {
    console.log('ฟังการแตะแจ้งเตือนไม่ได้:', error);
    return () => {};
  }
};
