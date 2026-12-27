import React from 'react';
import IntroSplash from './components/IntroSplash';
import { AppAlertHost } from './components/AppAlert';
import AutoResultCenter from './components/camera/AutoResultCenter';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  IBMPlexSansThaiLooped_400Regular,
  IBMPlexSansThaiLooped_500Medium,
  IBMPlexSansThaiLooped_600SemiBold,
  IBMPlexSansThaiLooped_700Bold,
} from '@expo-google-fonts/ibm-plex-sans-thai-looped';

import MainTabs from './navigation/MainTabs';
import { registerForPushNotificationsAsync, updatePushTokenOnServer } from './services/NotificationService';
import * as ScreenOrientation from 'expo-screen-orientation';

// Auth
// ปิดระบบผู้ใช้ชั่วคราว (ล็อกอิน / สมัคร / ลืมรหัส) เปิดแอปมาเห็นข้อมูลเลย
// เซิร์ฟเวอร์ใช้บัญชีกลางแทน (GUEST_USER_ID ใน cloud/wrangler.jsonc) จะเปิดกลับให้เอาคอมเมนต์ออก
// import LoginScreen from './screens/System_Login/LoginScreen';
// import RegisterScreen from './screens/System_Login/RegisterScreen';
// import ForgotPasswordScreen from './screens/System_Login/ForgotPasswordScreen';

// Main screens
import HistoryScreen from './screens/HistoryScreen';
import MonitorLiveScreen from './screens/MonitorLiveScreen';
import PlantDetailScreen from './screens/PlantDetailScreen';
import Scanvegetables from './screens/Camera_mobile/Scanvegetables';
import ChatScreen from './screens/ChatScreen';
import CameraAlertsScreen from './screens/CameraAlertsScreen';

// Camera
import CameraLens from './screens/Camera_mobile/CameraLens';
import CameraAnalyze from './screens/Camera_mobile/CameraAnalyze';
import HistoryDetail from './screens/Camera_mobile/HistoryDetail';

// Profile sub-screens
import AccountSettingsScreen from './screens/Profile_sub/AccountSettingsScreen';
import PersonalInfoScreen from './screens/Profile_sub/PersonalInfoScreen';
import SecurityScreen from './screens/Profile_sub/SecurityScreen';
import NotificationsSettingsScreen from './screens/Profile_sub/NotificationsSettingsScreen';
import ManageFarmScreen from './screens/Profile_sub/ManageFarmScreen';
import CameraSettingsScreen from './screens/Profile_sub/CameraSettingsScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  const [fontsLoaded] = useFonts({
    IBMPlexSansThaiLooped_400Regular,
    IBMPlexSansThaiLooped_500Medium,
    IBMPlexSansThaiLooped_600SemiBold,
    IBMPlexSansThaiLooped_700Bold,
  });

  // ปิดระบบผู้ใช้ชั่วคราว: เข้าหน้าหลักทันทีเสมอ
  const initialRoute = 'Main';

  // app.json ปลดล็อกแนวจอไว้เพื่อให้หน้ากล้องหมุนเป็นแนวนอนตอนดูเต็มจอได้
  // หน้าอื่นจึงต้องล็อกแนวตั้งเองตั้งแต่เปิดแอป ไม่งั้นทุกหน้าจะหมุนตามเครื่อง
  React.useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
  }, []);

  React.useEffect(() => {
    // ลงทะเบียนรับ Push Notifications ทันทีที่แอปเปิด
    const setupNotifications = async () => {
      // ห้ามให้เรื่องแจ้งเตือนทำแอปพังทั้งตัว โดยเฉพาะใน Expo Go ที่ไม่รองรับแล้ว
      try {
        const token = await registerForPushNotificationsAsync();
        if (token) {
          await updatePushTokenOnServer(token);
        }
      } catch (error) {
        console.log('ตั้งค่าการแจ้งเตือนไม่สำเร็จ แอปทำงานต่อได้ปกติ:', error);
      }
    };
    
    setupNotifications();
  }, []);

  // หน้า intro โลโก้ตอนเปิดแอป แสดงทับไว้จนโหลดฟอนต์เสร็จแล้วค่อยจางเข้าแอป
  const [showIntro, setShowIntro] = React.useState(true);

  return (
    <SafeAreaProvider>
      {fontsLoaded && (
      <NavigationContainer>
        <Stack.Navigator
          id={undefined}
          initialRouteName={initialRoute}
          screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#fff' }, animation: 'slide_from_right' }}
        >
          {/* ปิดระบบผู้ใช้ชั่วคราว
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          */}

          <Stack.Screen name="Main" component={MainTabs} />

          <Stack.Screen name="History" component={HistoryScreen} />
          {/* กล้องของฟาร์ม เปิดจากแท็บฟาร์ม (ส่ง cameraId มาเพื่อเปิดกล้องตัวนั้นเลย) */}
          <Stack.Screen name="LiveCamera" component={MonitorLiveScreen} />
          {/* ผลสแกนเดี่ยวและรายต้น เปิดจากเมนูหน้าหลัก */}
          <Stack.Screen name="Analyze" component={Scanvegetables} />
          {/* ต้นรายต้น (P-xxxx) เปิดจากหน้าผลวิเคราะห์ */}
          <Stack.Screen name="PlantDetail" component={PlantDetailScreen} />
          <Stack.Screen name="Chat" component={ChatScreen} />
          <Stack.Screen name="CameraAlerts" component={CameraAlertsScreen} />
          <Stack.Screen name="CameraLens" component={CameraLens} />
          <Stack.Screen name="CameraAnalyze" component={CameraAnalyze} />
          <Stack.Screen name="HistoryDetail" component={HistoryDetail} />

          <Stack.Screen name="AccountSettings" component={AccountSettingsScreen} />
          <Stack.Screen name="PersonalInfo" component={PersonalInfoScreen} />
          <Stack.Screen name="Security" component={SecurityScreen} />
          <Stack.Screen name="NotificationsSettings" component={NotificationsSettingsScreen} />
          <Stack.Screen name="ManageFarm" component={ManageFarmScreen} />
          <Stack.Screen name="CameraSettings" component={CameraSettingsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
      )}
      {showIntro && <IntroSplash ready={fontsLoaded} onFinish={() => setShowIntro(false)} />}
      {/* กล่องข้อความของแอป แทน Alert ของระบบทุกหน้า */}
      {/* แจ้งผลถ่ายภาพอัตโนมัติ แตะแล้วเปิดผลวิเคราะห์ได้จากทุกหน้า */}
      {fontsLoaded && !showIntro && <AutoResultCenter />}
      <AppAlertHost />
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
