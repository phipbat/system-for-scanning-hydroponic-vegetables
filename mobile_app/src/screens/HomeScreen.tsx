// ไฟล์สำหรับหน้า HomeScreen (หน้าหลักของแอปพลิเคชัน)
import React from 'react';
import { View, TouchableOpacity, StatusBar, ScrollView, Platform, RefreshControl, Image } from 'react-native';
import Text from '../components/CustomText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scale, verticalScale, moderateScale } from '../utils/responsive';
import AppIcon from '../components/AppIcon';
import ActionBar from '../components/ActionBar';
import GrowthDashboard from '../components/GrowthDashboard';
import MeasureRow, { measuresFromAnalysis } from '../components/MeasureRow';
import { formatRelative } from '../utils/format';
import { homeStyles as styles } from '../styles/homeStyles';
import { theme } from '../styles/theme';
import { fetchCameraAlerts, fetchCameras, fetchPlants, fetchFarms, CameraAnalysisRecord, CameraRecord, PlantRecord, FarmRecord, AuthUser, getUser, parseCameraTimes } from '../services/api';
import FarmScopeBar, { ScopeMode } from '../components/farm/FarmScopeBar';
import { plantCode } from '../utils/plantCode';
import { useFocusEffect } from '@react-navigation/native';

// รูปกล้องจริงที่ใช้ในฟาร์ม มีไฟล์ @2x/@3x ให้ Metro เลือกตามความละเอียดหน้าจอ
const CAMERA_IMAGE = require('../../assets/images/camera.png');

const HomeScreen: React.FC = ({ navigation }: any) => {
    const [analyses, setAnalyses] = React.useState<CameraAnalysisRecord[]>([]);
    const [cameras, setCameras] = React.useState<CameraRecord[]>([]);
    const [plants, setPlants] = React.useState<PlantRecord[]>([]);
    const [farms, setFarms] = React.useState<FarmRecord[]>([]);
    const [selectedFarmId, setSelectedFarmId] = React.useState<number | null>(null);
    // ดูทั้งฟาร์ม หรือทีละต้นตามรหัส ผลของต้นต่างกันไม่ปนกันในโหมดรายต้น
    const [scopeMode, setScopeMode] = React.useState<ScopeMode>('farm');
    const [selectedPlantId, setSelectedPlantId] = React.useState<number | null>(null);

    // ฟาร์ม id 0 = เซิร์ฟเวอร์ยังไม่มีระบบฟาร์ม ถือว่าทุกต้นอยู่ฟาร์มเดียว
    const farmPlants = React.useMemo(
        () => selectedFarmId ? plants.filter(p => p.farm_id === selectedFarmId) : plants,
        [plants, selectedFarmId],
    );
    const farmAnalyses = React.useMemo(() => {
        const ids = new Set(farmPlants.map(p => p.id));
        return analyses.filter(a => a.plant_id != null && ids.has(Number(a.plant_id)));
    }, [analyses, farmPlants]);
    const selectedPlant = farmPlants.find(p => p.id === selectedPlantId) ?? null;
    // ทั้งฟาร์ม = ผลจากกล้องของทุกแปลงในฟาร์ม (วิเคราะห์ทั้งแปลง) ไม่นับรอบที่ไม่พบผักในภาพ
    const farmCameras = React.useMemo(
        () => (!selectedFarmId || farms.length <= 1)
            ? cameras
            : cameras.filter(c => Number(c.farm_id) === selectedFarmId || (c.farm_id == null && farms[0]?.id === selectedFarmId)),
        [cameras, farms, selectedFarmId],
    );
    const farmPlotAnalyses = React.useMemo(() => {
        const ids = new Set(farmCameras.map(c => c.id));
        return analyses.filter(a => ids.has(Number(a.camera_id)) && !a.diagnosis_summary?.startsWith('ไม่พบผักในภาพ'));
    }, [analyses, farmCameras]);
    const plantAnalyses = React.useMemo(
        () => scopeMode === 'farm'
            ? farmPlotAnalyses
            : farmAnalyses.filter(a => Number(a.plant_id) === selectedPlantId),
        [farmAnalyses, farmPlotAnalyses, scopeMode, selectedPlantId],
    );
    const selectedFarm = farms.find(f => f.id === selectedFarmId) ?? null;
    const latestPlot = farmPlotAnalyses[0] ?? null;
    const [user, setUser] = React.useState<AuthUser | null>(null);
    const [isRefreshing, setIsRefreshing] = React.useState(false);
    const insets = useSafeAreaInsets();

    useFocusEffect(
        React.useCallback(() => {
            // โหลดเงียบๆ ไม่ให้วงหมุนรีเฟรชโผล่ทุกครั้งที่กลับมาหน้านี้
            loadLatestStats(false);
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
            const [alerts, userData, cameraList, plantList, farmList] = await Promise.all([
                fetchCameraAlerts(),
                getUser(),
                // กล้องล่มไม่ควรทำให้หน้าแรกทั้งหน้าโหลดไม่ขึ้น
                fetchCameras().catch(() => [] as CameraRecord[]),
                fetchPlants().catch(() => [] as PlantRecord[]),
                fetchFarms(),
            ]);

            setUser(userData);
            setAnalyses(alerts || []);
            setCameras(cameraList || []);
            setPlants(plantList || []);
            setFarms(farmList);
            // ค่าเริ่มต้น: ฟาร์มและต้นที่สแกนล่าสุด ถ้ายังไม่เคยสแกนก็ฟาร์ม/ต้นแรกในรายการ
            const lastScanned = (alerts || []).find(a => a.plant_id != null)?.plant_id;
            const lastPlant = (plantList || []).find(p => p.id === Number(lastScanned));
            setSelectedFarmId(prev => {
                if (prev != null && farmList.some(f => f.id === prev)) return prev;
                return lastPlant?.farm_id ?? farmList[0]?.id ?? null;
            });
            setSelectedPlantId(prev => {
                if (prev != null && (plantList || []).some(p => p.id === prev)) return prev;
                return lastPlant?.id ?? plantList?.[0]?.id ?? null;
            });
        } catch (error: any) {
            console.error("เกิดข้อผิดพลาดในการโหลดข้อมูลหน้าหลัก:", error);
        } finally {
            if (showLoading) setIsRefreshing(false);
        }
    };


    // เมนูฟังก์ชันรอง (งานหลัก การเติบโต/กล้อง/สแกน อยู่ที่แถบเมนูล่างแล้ว)
    const gridMenus = [
        {
            title: 'ผลวิเคราะห์',
            desc: 'สแกนเดี่ยวและรายต้น',
            icon: 'leaf',
            screen: 'Analyze',
        },
        {
            title: 'แชทบอท AI',
            desc: 'ผู้ช่วยเกษตรอัจฉริยะ',
            icon: 'chatbubbles-outline',
            screen: 'Chat',
        },
        {
            title: 'ฟาร์มของฉัน',
            desc: 'แปลงและการเติบโต',
            icon: 'farm',
            screen: 'Growth',
        },
        {
            title: 'จัดการกล้อง',
            desc: 'กล้องในฟาร์ม · ตั้งเวลา',
            icon: 'videocam',
            screen: 'Cameras',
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

                {/* เลือกฟาร์ม (หน้าหลักดูระดับแปลงอย่างเดียว ผักรายต้นอยู่แท็บวิเคราะห์) */}
                <FarmScopeBar
                    farms={farms}
                    farmId={selectedFarmId}
                    onFarm={setSelectedFarmId}
                    mode="farm"
                    onMode={() => {}}
                    plants={farmPlants}
                    plantId={null}
                    onPlant={() => {}}
                    farmOnly
                    metaText={`${farmCameras.length} แปลง`}
                />

                {/* สรุปผลวิเคราะห์ทั้งแปลงของฟาร์ม ยอดรวม วันนี้ / สัปดาห์นี้ / เดือนนี้ / ปีนี้ */}
                <GrowthDashboard
                    analyses={farmPlotAnalyses}
                    subject={`ทั้งแปลง ${farmCameras.length} แปลง`}
                />

                {/* ผลวิเคราะห์ทั้งแปลงล่าสุด */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>ผลล่าสุดของแปลง</Text>
                    {latestPlot && (
                        <Text style={styles.sectionHint} numberOfLines={1}>
                            {cameras.find(c => c.id === Number(latestPlot.camera_id))?.name ?? latestPlot.plant_name} · {formatRelative(latestPlot.timestamp)}
                        </Text>
                    )}
                </View>
                <View style={styles.blockGap}>
                    <MeasureRow values={measuresFromAnalysis(latestPlot)} bare />
                </View>

                {/* แถวกล้อง เห็นภาพล่าสุดจากทุกตัวโดยไม่ต้องเข้าไปทีละหน้า */}
                {cameras.length > 0 && (
                    <>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>แปลงและกล้อง</Text>
                            <Text style={styles.sectionHint} numberOfLines={1}>{cameras.length} แปลง</Text>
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
                                        onPress={() => navigation.navigate('LiveCamera', { cameraId: camera.id })}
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
                                            {camera.status !== 'active' ? 'ออฟไลน์' : times.length > 0 ? `ตั้งเวลา ${times.length} รอบ/วัน` : 'ยังไม่ตั้งเวลา'}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    </>
                )}

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>ฟังก์ชันอื่นๆ</Text>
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
                            {/* ไอคอน Iconsax แบบ Bulk สีหลักของแอป บนกล่องเขียวอ่อนสีเดียวกันทุกเมนู */}
                            <View style={styles.iconBox}>
                                <AppIcon name={item.icon} size={moderateScale(22)} color={theme.colors.primary} />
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
