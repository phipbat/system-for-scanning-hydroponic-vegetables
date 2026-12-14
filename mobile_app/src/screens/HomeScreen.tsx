// ไฟล์สำหรับหน้า HomeScreen (หน้าหลักของแอปพลิเคชัน)
import React from 'react';
import { View, TouchableOpacity, StatusBar, ScrollView, Platform, RefreshControl, Image } from 'react-native';
import Text from '../components/CustomText';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scale, verticalScale } from '../utils/responsive';
import ActionBar from '../components/ActionBar';
import GrowthDashboard from '../components/GrowthDashboard';
import MeasureRow, { measuresFromAnalysis } from '../components/MeasureRow';
import { formatRelative } from '../utils/format';
import { homeStyles as styles } from '../styles/homeStyles';
import { theme } from '../styles/theme';
import { fetchCameraAlerts, fetchCameras, CameraAnalysisRecord, CameraRecord, AuthUser, getUser, parseCameraTimes } from '../services/api';
import { useFocusEffect } from '@react-navigation/native';

// รูปกล้องจริงที่ใช้ในฟาร์ม มีไฟล์ @2x/@3x ให้ Metro เลือกตามความละเอียดหน้าจอ
const CAMERA_IMAGE = require('../../assets/images/camera.png');

const HomeScreen: React.FC = ({ navigation }: any) => {
    const [analyses, setAnalyses] = React.useState<CameraAnalysisRecord[]>([]);
    const [cameras, setCameras] = React.useState<CameraRecord[]>([]);
    const latestAnalysis = analyses[0] ?? null;
    const [user, setUser] = React.useState<AuthUser | null>(null);
    const [isRefreshing, setIsRefreshing] = React.useState(false);
    const insets = useSafeAreaInsets();

    useFocusEffect(
        React.useCallback(() => {
            loadLatestStats();
        }, [])
    );

    // ระบบ Auto-Refresh (Polling) ดึงข้อมูลสรุปทุกๆ 30 วินาที
    React.useEffect(() => {
        const interval = setInterval(() => {
            loadLatestStats(false); // เรียกแบบเงียบๆ พื้นหลัง
        }, 30000);
        return () => clearInterval(interval);
    }, []);

    const loadLatestStats = async (showLoading = true) => {
        try {
            if (showLoading) setIsRefreshing(true);
            const [alerts, userData, cameraList] = await Promise.all([
                fetchCameraAlerts(),
                getUser(),
                // กล้องล่มไม่ควรทำให้หน้าแรกทั้งหน้าโหลดไม่ขึ้น
                fetchCameras().catch(() => [] as CameraRecord[]),
            ]);

            setUser(userData);
            setAnalyses(alerts || []);
            setCameras(cameraList || []);
        } catch (error: any) {
            console.error("เกิดข้อผิดพลาดในการโหลดข้อมูลหน้าหลัก:", error);
            // ถ้า Unauthenticated ให้กลับไปหน้า Login
            if (error.message?.includes('Unauthenticated')) {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'Login' }],
                });
            }
        } finally {
            if (showLoading) setIsRefreshing(false);
        }
    };


    // เมนูแบบ Grid (4 ช่อง)
    const gridMenus = [
        {
            title: 'วิเคราะห์โรค',
            desc: 'AI วินิจฉัยโรคพืช',
            icon: <MaterialCommunityIcons name="leaf" size={19} color="#2E7D32" />,
            bgColor: '#E8F5E9',
            screen: 'Scanner',
        },
        {
            title: 'แชทบอท AI',
            desc: 'ผู้ช่วยเกษตรอัจฉริยะ',
            icon: <MaterialCommunityIcons name="robot-happy-outline" size={19} color="#2E7D32" />,
            bgColor: '#E8F5E9',
            screen: 'Chat',
        },
        {
            title: 'การเติบโต',
            desc: 'ไทม์ไลน์การเติบโต',
            icon: <MaterialCommunityIcons name="chart-bell-curve-cumulative" size={19} color="#2E7D32" />,
            bgColor: '#E8F5E9',
            screen: 'Growth',
        },
        {
            title: 'ดูกล้องสด',
            desc: 'กล้อง IP Camera',
            icon: <MaterialCommunityIcons name="cctv" size={19} color="#2E7D32" />,
            bgColor: '#E8F5E9',
            screen: 'Camera',
        },
    ];

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

            {/* ส่วนหัว / Action Bar */}
            <ActionBar user={user} />

            <ScrollView
                style={styles.scrollArea}
                contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 80 }]}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={() => loadLatestStats(true)}
                        tintColor={theme.colors.primary}
                        colors={[theme.colors.primary]}
                    />
                }
            >

                {/* แดชบอร์ดรายงานการเติบโตและปัญหาที่พบ แยกตามวัน/สัปดาห์/เดือน */}
                <GrowthDashboard analyses={analyses} />

                {/* ส่วนแสดงข้อมูลสถิติการเติบโตล่าสุด (ส่วนใหม่) */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>สแกนล่าสุด</Text>
                    {latestAnalysis && (
                        <Text style={styles.sectionHint} numberOfLines={1}>
                            {latestAnalysis.plant_name} · {formatRelative(latestAnalysis.timestamp)}
                        </Text>
                    )}
                </View>
                <MeasureRow values={measuresFromAnalysis(latestAnalysis)} bare />

                {/* แถวกล้อง เห็นภาพล่าสุดจากทุกตัวโดยไม่ต้องเข้าไปทีละหน้า */}
                {cameras.length > 0 && (
                    <>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>กล้องของคุณ</Text>
                            <Text style={styles.sectionHint} numberOfLines={1}>{cameras.length} ตัว</Text>
                        </View>

                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.cameraRow}
                        >
                            {cameras.map(camera => {
                                const times = parseCameraTimes(camera.auto_times);
                                return (
                                    <TouchableOpacity
                                        key={camera.id}
                                        style={styles.cameraCard}
                                        activeOpacity={0.8}
                                        onPress={() => navigation.navigate('Camera')}
                                    >
                                        <View style={styles.cameraThumbBox}>
                                            <Image source={CAMERA_IMAGE} style={styles.cameraIcon} resizeMode="contain" />
                                        </View>
                                        {/* ไม่มีกรอบแล้ว จุดสถานะจึงย้ายมาอยู่หน้าชื่อ */}
                                        <View style={styles.cameraNameRow}>
                                            <View style={[
                                                styles.cameraDot,
                                                { backgroundColor: camera.status === 'active' ? '#15803D' : '#94A3B8' },
                                            ]} />
                                            <Text style={styles.cameraName} numberOfLines={1}>{camera.name}</Text>
                                        </View>
                                        <Text style={styles.cameraMeta} numberOfLines={1}>
                                            {times.length > 0 ? `ตั้งเวลา ${times.length} รอบ/วัน` : 'ยังไม่ตั้งเวลา'}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    </>
                )}

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>ฟังก์ชันหลัก</Text>
                </View>

                {/* Grid Menu */}
                <View style={styles.gridContainer}>
                    {gridMenus.map((item, index) => (
                        <TouchableOpacity
                            key={index}
                            style={styles.gridItem}
                            onPress={() => navigation.navigate(item.screen)}
                            activeOpacity={0.8}
                        >
                            <View style={styles.iconBox}>
                                {item.icon}
                            </View>
                            <Text style={styles.gridTitle}>{item.title}</Text>
                            <Text style={styles.gridDesc}>{item.desc}</Text>
                        </TouchableOpacity>
                    ))}
                </View>


            </ScrollView>
        </View>
    );
};

export default HomeScreen;
