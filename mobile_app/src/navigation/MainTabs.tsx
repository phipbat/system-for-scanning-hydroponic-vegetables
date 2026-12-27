import React from 'react';
import CustomBottomTab from './CustomBottomTab';

// หน้าจอทั้งหมดที่ใช้ใน Tab Navigation
import HomeScreen from '../screens/HomeScreen';

// ปุ่มสแกนไม่มีหน้าของตัวเอง กดแล้วเปิดกล้องทันที (ดู utils/scanCamera)
const ScanPlaceholder = () => null;
import MonitorLiveScreen from '../screens/MonitorLiveScreen';
import GrowthScreen from '../screens/GrowthScreen';
import ProfileScreen from '../screens/ProfileScreen';

// 5 แท็บหลัก เน้นงานหลักของแอป: ติดตามการเติบโตทั้งแปลง และกล้องของแปลง
// - การเติบโต: ฟาร์ม -> แปลง -> กราฟการเติบโตทั้งแปลง
// - กล้อง: รายการกล้อง ดูสด ตั้งเวลาถ่าย
// ปุ่มกลางเปิดกล้องสแกนทันที (ไม่ผ่านหน้าเมนู)
// ฟังก์ชันรอง (ผลสแกนเดี่ยว แชทบอท ฯลฯ) อยู่ในเมนูหน้าหลัก
// ชื่อ route เดิม (Growth, Scanner) คงไว้ ปุ่มที่ navigate อยู่แล้วจะได้ไม่พัง
const tabScreens = [
    {
        name: 'Home',
        component: HomeScreen,
        title: 'หน้าหลัก',
        iconName: 'home',
        iconType: 'Ionicons' as const,
    },
    {
        name: 'Growth',
        component: GrowthScreen,
        title: 'การเติบโต',
        iconName: 'chart-timeline-variant',
        iconNameInactive: 'chart-timeline-variant',
        iconType: 'MaterialCommunityIcons' as const,
    },
    {
        name: 'Scanner',
        component: ScanPlaceholder,
        title: 'สแกน',
        iconName: 'scan',
        iconType: 'Ionicons' as const,
        isCenterButton: true, // กำหนดเป็นปุ่มตรงกลาง
        opensCamera: true, // กดแล้วเปิดกล้องถ่ายเลย ไม่ถามโหมด
    },
    {
        name: 'Cameras',
        component: MonitorLiveScreen,
        title: 'กล้อง',
        iconName: 'videocam',
        iconNameInactive: 'videocam-outline',
        iconType: 'Ionicons' as const,
    },
    {
        name: 'Profile',
        component: ProfileScreen,
        title: 'โปรไฟล์',
        iconName: 'person',
        iconType: 'Ionicons' as const,
    },
];

export default function MainTabs() {
    return (
        <CustomBottomTab
            screens={tabScreens}
            initialRouteName="Home"
        />
    );
}
