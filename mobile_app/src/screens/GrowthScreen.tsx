// ไฟล์สำหรับหน้า GrowthScreen (หน้าติดตามการเจริญเติบโตของพืช)
import React, { useState, useCallback } from 'react';
import {
    View, TouchableOpacity,
    FlatList, Image, Alert, Modal, StatusBar,
    ScrollView, ActivityIndicator, RefreshControl, Dimensions
} from 'react-native';
import TextInput from '../components/CustomTextInput';
import Text from '../components/CustomText';
import EmptyState from '../components/EmptyState';
import AppButton from '../components/AppButton';
import { pickImageWithCrop, takePhotoWithCrop } from '../utils/pickImages';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LineChart } from 'react-native-chart-kit';
import ActionBar from '../components/ActionBar';
import LeafColorScatter, { parseLeafColors } from '../components/LeafColorScatter';
import MeasureRow, { measuresFromAnalysis } from '../components/MeasureRow';
import { formatShortDateTime, formatRelative } from '../utils/format';
import { growthStyles as styles } from '../styles/growthStyles';
import { scale, verticalScale, moderateScale, fontScale } from '../utils/responsive';
import { theme } from '../styles/theme';
import { 
    API_BASE_URL,
    fetchPlants, fetchPlantDetail, createPlant, deletePlant, fetchCameras, setPlantCamera, analyzeCameraNow, CameraRecord, 
    apiDeleteAnalysis, PlantRecord, CameraAnalysisRecord 
} from '../services/api';

const SCREEN_W = Dimensions.get('window').width;

// ---- ส่วนประกอบกราฟเส้นขนาดเล็ก (Mini Line Chart) ----
const GrowthChart = ({ label, data, color }: { label: string; data: number[]; color: string }) => {
    // กรอง null/undefined/NaN ออกก่อน (เลียนแบบออริจินัล)
    const clean = (data || []).filter(v => v != null && !isNaN(Number(v))).map(Number);
    if (clean.length < 1) return null;
    
    const chartData = clean;
    const labels = new Array(chartData.length).fill('');

    return (
        <View style={{ marginBottom: 16 }}>
            <Text style={styles.chartLabel}>{label}</Text>
            <LineChart
                data={{ 
                    labels: labels, 
                    datasets: [{ 
                        data: chartData, 
                        color: (opacity = 1) => color, 
                        strokeWidth: chartData.length > 1 ? 2.5 : 0 
                    }] 
                }}
                width={SCREEN_W - 48}
                height={130}
                withDots={true}
                withInnerLines={false}
                withOuterLines={false}
                withHorizontalLabels={true}
                withVerticalLabels={false}
                fromZero={false}
                chartConfig={{
                    backgroundGradientFrom: '#f9fafb',
                    backgroundGradientTo: '#f9fafb',
                    decimalPlaces: 1,
                    color: (opacity = 1) => color,
                    labelColor: (opacity = 1) => `rgba(148, 163, 184, ${opacity})`,
                    fillShadowGradient: color,
                    fillShadowGradientOpacity: chartData.length > 1 ? 0.12 : 0, 
                    propsForDots: { r: '5', strokeWidth: '3', stroke: '#fff' },
                }}
                bezier={chartData.length > 1}
                style={{ borderRadius: 16, marginHorizontal: 0 }}
            />
        </View>
    );
};

const GrowthScreen: React.FC = ({ navigation }: any) => {
    const insets = useSafeAreaInsets();
    // สถานะข้อมูล (Data States)
    const [plants, setPlants] = useState<PlantRecord[]>([]);
    const [selectedPlant, setSelectedPlant] = useState<PlantRecord | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    
    // สถานะ UI (UI States)
    const [showAddPlant, setShowAddPlant] = useState(false);
    const [newPlantName, setNewPlantName] = useState('');
    const [cameras, setCameras] = useState<CameraRecord[]>([]);
    const [newPlantCamera, setNewPlantCamera] = useState<number | null>(null);
    const [cameraTick, setCameraTick] = useState(Date.now());
    const [isCameraBusy, setIsCameraBusy] = useState(false);
    // หน้านี้เป็นหน้าอ่านอย่างเดียว การวิเคราะห์ใช้เครื่องมือตัวเดียวกับหน้าสแกน
    // เดิมมี prompt ของตัวเองซึ่งไม่คืนสีใบและอาการ/วิธีแก้ ข้อมูลที่บันทึกจึงไม่ครบ
    const [sourcePickerOpen, setSourcePickerOpen] = useState(false);

    // โหลดไฟล์เริ่มต้นและการรีเฟรชข้อมูลหน้า (Initial Load & Focus Refetch)
    const selectedPlantId = selectedPlant?.id;
    useFocusEffect(
        useCallback(() => {
            loadPlants();
            // กลับจากหน้าสแกนต้องเห็นรายการที่เพิ่งบันทึกทันที
            if (selectedPlantId) fetchPlantDetail(selectedPlantId)
                .then(detail => setSelectedPlant(detail))
                .catch(() => {});
        }, [selectedPlantId])
    );

    // ระบบ Polling สำหรับรายละเอียดพืช (อัปเดตทุกๆ 60 วินาที)
    // ใช้ id เป็น dep แทน object เต็ม — กัน interval reset ทุกครั้งที่ poll อัปเดตข้อมูล
    React.useEffect(() => {
        if (!selectedPlant) return;
        const snapshot = selectedPlant; // id คงที่ตลอด interval นี้
        const interval = setInterval(() => {
            handleSelectPlant(snapshot, false);
        }, 60000);
        return () => clearInterval(interval);
    }, [selectedPlant?.id]);

    const loadPlants = async () => {
        try {
            setIsRefreshing(true);
            const data = await fetchPlants();
            setPlants(data);
        } catch (e) {
            console.error('โหลดข้อมูลพืชไม่สำเร็จ:', e);
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleSelectPlant = async (plant: PlantRecord, showLoading = true) => {
        try {
            if (showLoading) setIsRefreshing(true);
            const detail = await fetchPlantDetail(plant.id);
            setSelectedPlant(detail);
            // เผื่อแปลงนี้ยังไม่ได้ผูกกล้อง จะได้มีรายชื่อให้เลือกทันที
            fetchCameras().then(setCameras).catch(() => {});
        } catch (e) {
            console.error('ดึงรายละเอียดพืชไม่สำเร็จ:', e);
        } finally {
            if (showLoading) setIsRefreshing(false);
        }
    };

    // เปิดฟอร์มแล้วดึงรายชื่อกล้องมาให้เลือก กล้องล่มก็ยังสร้างแปลงได้ แค่ไม่มีให้เลือก
    const openAddPlant = async () => {
        setNewPlantName('');
        setNewPlantCamera(null);
        setShowAddPlant(true);
        try {
            setCameras(await fetchCameras());
        } catch (e) {
            setCameras([]);
        }
    };

    // ผูกกล้องให้แปลงที่เปิดอยู่ ใช้ตอนสร้างแปลงไปแล้วแต่ยังไม่ได้เลือกกล้อง
    const linkCamera = async (cameraId: number) => {
        if (!selectedPlant) return;
        try {
            await setPlantCamera(selectedPlant.id, cameraId);
            const detail = await fetchPlantDetail(selectedPlant.id);
            setSelectedPlant(detail);
            setCameraTick(Date.now());
        } catch (e: any) {
            Alert.alert('ผูกกล้องไม่สำเร็จ', e?.message || 'ลองใหม่อีกครั้ง');
        }
    };

    // สั่งวิเคราะห์จากภาพกล้องของแปลงนี้ ผลจะถูกบันทึกเข้าแปลงให้เอง
    const analyzeFromCamera = async () => {
        if (!selectedPlant?.camera || isCameraBusy) return;
        try {
            setIsCameraBusy(true);
            await analyzeCameraNow(selectedPlant.camera.id);
            const detail = await fetchPlantDetail(selectedPlant.id);
            setSelectedPlant(detail);
            setCameraTick(Date.now());
        } catch (e: any) {
            Alert.alert('วิเคราะห์ไม่สำเร็จ', e?.message || 'ดึงภาพจากกล้องไม่ได้ ลองใหม่อีกครั้ง');
        } finally {
            setIsCameraBusy(false);
        }
    };

    const handleAddPlant = async () => {
        if (!newPlantName.trim()) return;
        try {
            setIsRefreshing(true);
            await createPlant({
                name: newPlantName.trim(),
                // ผูกกล้องตั้งแต่ตอนสร้าง แปลงนี้จะได้ดึงภาพมาวิเคราะห์ได้เลย
                ...(newPlantCamera ? { camera_id: newPlantCamera } : {}),
            });
            setNewPlantName('');
            setShowAddPlant(false);
            loadPlants();
        } catch (e: any) {
            Alert.alert('ผิดพลาด', e.message);
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleDeletePlant = (id: number) => {
        Alert.alert('ยืนยัน', 'ต้องการลบแปลงนี้และข้อมูลทั้งหมดหรือไม่?', [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ลบ', style: 'destructive', onPress: async () => {
                    try {
                        await deletePlant(id);
                        if (selectedPlant?.id === id) setSelectedPlant(null);
                        loadPlants();
                    } catch (e: any) {
                        Alert.alert('ผิดพลาด', e.message);
                    }
                }
            }
        ]);
    };

    // ฟังก์ชันถ่ายรูป / เลือกรูป — วิเคราะห์อัตโนมัติหลังจากเลือกแล้ว
    const MAX_IMAGES = 4;

    // ไม่วิเคราะห์เองแล้ว ส่งรูปต่อให้หน้าสแกนพร้อมบอกว่าเป็นแปลงไหน
    const goAnalyze = (assets: any[]) => {
        const images = assets
            .filter(asset => asset?.base64)
            .slice(0, MAX_IMAGES)
            .map(asset => ({ uri: asset.uri, base64: asset.base64 }));
        if (images.length === 0) return;

        setSourcePickerOpen(false);
        navigation.navigate('CameraAnalyze', { initialImages: images, plant: selectedPlant });
    };

    // เข้าหน้าวิเคราะห์ด้วยรูปแรก จุดที่เหลือไปกดเพิ่มต่อในหน้านั้นได้เลย
    const takePhoto = async () => {
        setSourcePickerOpen(false);
        const picked = await takePhotoWithCrop();
        if (picked) goAnalyze([picked]);
    };

    const pickImage = async () => {
        setSourcePickerOpen(false);
        const picked = await pickImageWithCrop();
        if (picked) goAnalyze([picked]);
    };

    const handleDeleteEntry = (id: number) => {
        Alert.alert('ลบบันทึก', 'คุณต้องการลบบันทึกการเติบโตนี้ใช่หรือไม่?', [
            { text: 'ยกเลิก', style: 'cancel' },
            { 
                text: 'ลบ', style: 'destructive',
                onPress: async () => {
                    try {
                        await apiDeleteAnalysis(id);
                        if (selectedPlant) handleSelectPlant(selectedPlant);
                    } catch (error: any) {
                        Alert.alert('ผิดพลาด', error.message);
                    }
                }
            }
        ]);
    };

    if (!selectedPlant) {
        return (
            <View style={[styles.container, { paddingTop: insets.top }]}>
                <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
                <ActionBar 
                    title="ติดตามการเติบโต" 
                    subtitle="ภาพรวมการปลูก" 
                    showBack={true} 
                    rightAction={
                        <TouchableOpacity onPress={openAddPlant} style={styles.addBtnDark}>
                            <Ionicons name="add" size={24} color={theme.colors.primary} />
                        </TouchableOpacity>
                    }
                />

                {plants.length === 0 ? (
                    <EmptyState
                        icon="leaf-outline"
                        title="ยังไม่มีรายการแปลงผัก"
                        subtitle="กดปุ่ม + ด้านบนเพื่อเพิ่มแปลงใหม่"
                    />
                ) : (
                    <FlatList
                        data={plants}
                        keyExtractor={item => item.id.toString()}
                        contentContainerStyle={{ padding: scale(16), paddingBottom: insets.bottom + scale(90) }}
                        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={loadPlants} />}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={styles.plantCard}
                                onPress={() => handleSelectPlant(item)}
                                activeOpacity={0.8}
                            >
                                <View style={styles.plantIcon}>
                                    {item.latest_analysis?.image_path ? (
                                        <Image
                                            source={{ uri: `${API_BASE_URL}/storage/${item.latest_analysis.image_path}` }}
                                            style={styles.plantThumb}
                                        />
                                    ) : (
                                        <MaterialCommunityIcons name="sprout" size={28} color="#2E7D32" />
                                    )}
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.plantName}>{item.name}</Text>
                                    <Text style={styles.plantMeta}>
                                        {item.analyses_count || 0} บันทึกการเติบโต
                                    </Text>
                                </View>
                                <TouchableOpacity onPress={() => handleDeletePlant(item.id)} style={{ padding: 8 }}>
                                    <Ionicons name="trash-outline" size={18} color="#E53935" />
                                </TouchableOpacity>
                                <Ionicons name="chevron-forward" size={20} color="#bbb" />
                            </TouchableOpacity>
                        )}
                    />
                )}

                {/* Modal เพิ่มแปลงใหม่ */}
                <Modal visible={showAddPlant} transparent animationType="fade">
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalBox}>
                            <Text style={styles.modalTitle}>เพิ่มแปลงผัก / ต้นไม้</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="เช่น แปลงคะน้า, ต้นพริก #1..."
                                value={newPlantName}
                                onChangeText={setNewPlantName}
                                autoFocus
                            />

                            {/* ผูกกล้องให้แปลงตั้งแต่ตอนสร้าง แดชบอร์ดของแปลงจะได้มีภาพมาวิเคราะห์ */}
                            <Text style={styles.pickerLabel}>กล้องประจำแปลง</Text>
                            {cameras.length === 0 ? (
                                <Text style={styles.pickerEmpty}>ยังไม่มีกล้องในระบบ · เพิ่มได้ที่หน้ากล้องสด</Text>
                            ) : (
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerRow}>
                                    <TouchableOpacity
                                        style={[styles.pickerChip, newPlantCamera === null && styles.pickerChipActive]}
                                        onPress={() => setNewPlantCamera(null)}
                                    >
                                        <Text style={[styles.pickerChipText, newPlantCamera === null && styles.pickerChipTextActive]}>
                                            ไม่ผูกกล้อง
                                        </Text>
                                    </TouchableOpacity>
                                    {cameras.map(camera => (
                                        <TouchableOpacity
                                            key={camera.id}
                                            style={[styles.pickerChip, newPlantCamera === camera.id && styles.pickerChipActive]}
                                            onPress={() => setNewPlantCamera(camera.id)}
                                        >
                                            <Text
                                                style={[styles.pickerChipText, newPlantCamera === camera.id && styles.pickerChipTextActive]}
                                                numberOfLines={1}
                                            >
                                                {camera.name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            )}

                            <View style={styles.modalActions}>
                                <AppButton
                                    title="ยกเลิก"
                                    variant="ghost"
                                    onPress={() => { setShowAddPlant(false); setNewPlantName(''); setNewPlantCamera(null); }}
                                    style={{ flex: 1, minWidth: 0 }}
                                />
                                <AppButton title="สร้าง" onPress={handleAddPlant} style={{ flex: 1, minWidth: 0 }} />
                            </View>
                        </View>
                    </View>
                </Modal>
            </View>
        );
    }

    // --- VIEW 2: Plant Detail / Timeline View ---
    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor="#f4f6f9" />
            <ActionBar 
                title={selectedPlant.name} 
                subtitle="รายละเอียดแปลงผัก" 
                showBack={true} 
                onBack={() => setSelectedPlant(null)}
                rightAction={
                    <TouchableOpacity onPress={() => setSourcePickerOpen(true)} style={styles.addBtnDark}>
                        <Ionicons name="camera-outline" size={22} color="#1a1a2e" />
                    </TouchableOpacity>
                }
            />

            {selectedPlant.analyses?.length === 0 ? (
                <EmptyState
                    icon="camera-outline"
                    title="ยังไม่มีบันทึกการเจริญเติบโต"
                    subtitle="กดปุ่มกล้องด้านบนเพื่อบันทึกครั้งแรก"
                />
            ) : (
                <ScrollView
                    contentContainerStyle={{ padding: scale(16), paddingBottom: insets.bottom + scale(90) }}
                    refreshControl={
                        <RefreshControl 
                            refreshing={isRefreshing} 
                            onRefresh={() => handleSelectPlant(selectedPlant, true)} 
                            tintColor={theme.colors.primary}
                        />
                    }
                >

                    {/* กล้องประจำแปลง ดึงภาพสดมาวิเคราะห์ได้โดยไม่ต้องถ่ายเอง */}
                    <View style={styles.measureContainer}>
                        <View style={styles.measureHeader}>
                            <Text style={styles.measureTitle}>กล้องประจำแปลง</Text>
                        </View>

                        {selectedPlant.camera ? (
                            <>
                                <TouchableOpacity activeOpacity={0.85} onPress={analyzeFromCamera} disabled={isCameraBusy}>
                                    <Image
                                        source={{ uri: `${API_BASE_URL}/api/camera/snapshot/${selectedPlant.camera.id}?t=${cameraTick}` }}
                                        style={styles.plantCameraShot}
                                        resizeMode="cover"
                                    />
                                </TouchableOpacity>
                                <View style={styles.plantCameraRow}>
                                    <View style={[
                                        styles.plantCameraDot,
                                        { backgroundColor: selectedPlant.camera.status === 'active' ? '#15803D' : '#94A3B8' },
                                    ]} />
                                    <Text style={styles.plantCameraName} numberOfLines={1}>{selectedPlant.camera.name}</Text>
                                    <TouchableOpacity onPress={() => setCameraTick(Date.now())} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                        <Ionicons name="refresh-outline" size={moderateScale(16)} color={theme.colors.primary} />
                                    </TouchableOpacity>
                                </View>
                                <AppButton
                                    title={isCameraBusy ? 'กำลังวิเคราะห์...' : 'วิเคราะห์จากกล้องตอนนี้'}
                                    icon="scan-outline"
                                    onPress={analyzeFromCamera}
                                    loading={isCameraBusy}
                                    disabled={isCameraBusy}
                                    fullWidth
                                    style={{ marginTop: verticalScale(10) }}
                                />
                            </>
                        ) : (
                            <>
                                <Text style={styles.pickerEmpty}>แปลงนี้ยังไม่ได้ผูกกล้อง</Text>
                                {cameras.length > 0 && (
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pickerRow}>
                                        {cameras.map(camera => (
                                            <TouchableOpacity
                                                key={camera.id}
                                                style={styles.pickerChip}
                                                onPress={() => linkCamera(camera.id)}
                                            >
                                                <Text style={styles.pickerChipText} numberOfLines={1}>{camera.name}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>
                                )}
                            </>
                        )}
                    </View>

                    {/* ค่าวัดล่าสุด ใช้คอมโพเนนต์กลาง หน้าตาตรงกับหน้าอื่น */}
                    {selectedPlant.analyses?.[0] && (
                        <MeasureRow values={measuresFromAnalysis(selectedPlant.analyses[0])} title="ค่าวิเคราะห์ล่าสุด" />
                    )}

                    {/* ---- สีใบจากการสแกนล่าสุด ชุดเดียวกับหน้าวิเคราะห์และหน้ารายละเอียดประวัติ ---- */}
                    {(() => {
                        const latest = selectedPlant.analyses?.[0];
                        const colors = parseLeafColors(latest);
                        if (colors.length === 0) return null;
                        return (
                            <View style={styles.measureContainer}>
                                <View style={styles.measureHeader}>
                                    <Text style={styles.measureTitle}>การกระจายของสีใบ</Text>
                                </View>
                                <LeafColorScatter colors={colors} />
                            </View>
                        );
                    })()}

                    {/* ---- Charts Section (Area Charts) ---- */}
                    {selectedPlant.analyses && selectedPlant.analyses.length >= 1 && (() => {
                        const sorted = [...selectedPlant.analyses].reverse(); // เก่า→ใหม่
                        return (
                            <View style={styles.measureContainer}>
                                <View style={styles.measureHeader}>
                                    <Text style={styles.measureTitle}>กราฟการเจริญเติบโต</Text>
                                </View>
                                <GrowthChart
                                    label="ความสูงต้น (ซม.)"
                                    data={sorted.map(a => a.plant_height as number)}
                                    color="#166534"
                                />
                                <GrowthChart
                                    label="ความกว้างพุ่ม (ซม.)"
                                    data={sorted.map(a => a.canopy_width as number)}
                                    color="#15803d"
                                />
                                <GrowthChart
                                    label="ความกว้างใบ (ซม.)"
                                    data={sorted.map(a => a.leaf_width as number)}
                                    color="#16a34a"
                                />
                                <GrowthChart
                                    label="จำนวนใบ (ใบ)"
                                    data={sorted.map(a => a.leaf_count as number)}
                                    color="#22c55e"
                                />
                                <GrowthChart
                                    label="น้ำหนักสดรวมราก (ก.)"
                                    data={sorted.map(a => a.fresh_weight_with_root as number)}
                                    color="#d97706"
                                />
                                {/* ใบเหลืองกับใบไหม้รวมกัน ยิ่งเส้นขึ้นแปลว่าต้นทรุดลง */}
                                <GrowthChart
                                    label="สัดส่วนใบเหลืองและใบไหม้ (%)"
                                    data={sorted.map(a => {
                                        // รอบไหนยังไม่มีข้อมูลสี ให้ข้ามไป ไม่งั้นเส้นจะดิ่งลงศูนย์ทั้งที่ไม่ได้แปลว่าดีขึ้น
                                        if (a.color_yellow == null && a.color_brown == null) return NaN;
                                        return Number(a.color_yellow ?? 0) + Number(a.color_brown ?? 0);
                                    })}
                                    color="#b45309"
                                />
                            </View>
                        );
                    })()}

                    {/* ---- Data Table ---- */}
                    {selectedPlant.analyses && selectedPlant.analyses.length >= 1 && (
                        <View style={styles.measureContainer}>
                            <View style={styles.measureHeader}>
                                <Text style={styles.measureTitle}>ตารางข้อมูลการเติบโต</Text>
                            </View>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                <View>
                                    {/* Table Header */}
                                    <View style={styles.tableHeadRow}>
                                        <Text style={styles.tableHeadCellDate}>วันที่ / เวลา</Text>
                                        <Text style={styles.tableHeadCell}>สูง (ซม.)</Text>
                                        <Text style={styles.tableHeadCell}>พุ่ม (ซม.)</Text>
                                        <Text style={styles.tableHeadCell}>ใบ (ซม.)</Text>
                                        <Text style={styles.tableHeadCell}>นับใบ</Text>
                                        <Text style={styles.tableHeadCell}>น้ำหนัก (ก.)</Text>
                                    </View>
                                    {/* Table Rows */}
                                    {selectedPlant.analyses.map((item, index) => (
                                        <View key={item.id.toString()} style={[styles.tableRow, index % 2 === 1 && styles.tableRowAlt]}>
                                            <Text style={styles.tableCellDate}>
                                                {formatShortDateTime(item.timestamp)}
                                            </Text>
                                            <Text style={styles.tableCell}>{item.plant_height != null ? Number(item.plant_height).toFixed(1) : '-'}</Text>
                                            <Text style={styles.tableCell}>{item.canopy_width != null ? Number(item.canopy_width).toFixed(1) : '-'}</Text>
                                            <Text style={styles.tableCell}>{item.leaf_width != null ? Number(item.leaf_width).toFixed(1) : '-'}</Text>
                                            <Text style={styles.tableCell}>{item.leaf_count != null ? item.leaf_count : '-'}</Text>
                                            <Text style={styles.tableCell}>{item.fresh_weight_with_root != null ? Number(item.fresh_weight_with_root).toFixed(1) : '-'}</Text>
                                        </View>
                                    ))}
                                </View>
                            </ScrollView>
                        </View>
                    )}

                    {/* ---- Timeline ---- */}
                    <Text style={styles.sectionTitle}>ประวัติบันทึก</Text>
                    {selectedPlant.analyses?.map((item, index) => (
                        <View key={item.id.toString()} style={styles.timelineItem}>
                            <View style={styles.timelineLeft}>
                                <View style={[styles.timelineDot, index === 0 && { backgroundColor: theme.colors.primary }]} />
                                {index < (selectedPlant.analyses?.length || 0) - 1 && <View style={styles.timelineLine} />}
                            </View>
                            <View style={styles.timelineContent}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <Text style={styles.timelineDate}>
                                        <Ionicons name="time-outline" size={12} color={theme.colors.textSecondary} />  {formatRelative(item.timestamp)}
                                    </Text>
                                    <TouchableOpacity onPress={() => handleDeleteEntry(item.id)} style={{ padding: 4 }}>
                                        <Ionicons name="trash-outline" size={14} color="#E53935" />
                                    </TouchableOpacity>
                                </View>
                                {/* Metric chips */}
                                <View style={styles.chipRow}>
                                    {item.plant_height != null && (
                                        <View style={styles.chip}>
                                            <Text style={styles.chipText}>สูง {Number(item.plant_height).toFixed(1)} ซม.</Text>
                                        </View>
                                    )}
                                    {item.canopy_width != null && (
                                        <View style={styles.chip}>
                                            <Text style={styles.chipText}>พุ่ม {Number(item.canopy_width).toFixed(1)} ซม.</Text>
                                        </View>
                                    )}
                                    {item.leaf_count != null && (
                                        <View style={styles.chip}>
                                            <Text style={styles.chipText}>{item.leaf_count} ใบ</Text>
                                        </View>
                                    )}
                                    {item.fresh_weight_with_root != null && (
                                        <View style={styles.chipWarm}>
                                            <Text style={styles.chipWarmText}>{Number(item.fresh_weight_with_root).toFixed(1)} กรัม</Text>
                                        </View>
                                    )}
                                </View>
                                {(() => {
                                    // การสแกนหนึ่งครั้งถ่ายได้ถึง 4 จุด เดิมโชว์แค่ image_path ใบเดียว
                                    const spots = (item.camera_analysis_images ?? [])
                                        .slice()
                                        .sort((a, b) => a.sort_order - b.sort_order)
                                        .map(image => ({ spot: image.spot, uri: `${API_BASE_URL}/storage/${image.image_path}` }));

                                    // ข้อมูลเก่าที่บันทึกก่อนมีตารางรูป ยังมี image_path ใบเดียวอยู่
                                    if (spots.length === 0 && item.image_path) {
                                        spots.push({ spot: 1, uri: `${API_BASE_URL}/storage/${item.image_path}` });
                                    }
                                    if (spots.length === 0) return null;

                                    if (spots.length === 1) {
                                        return (
                                            <Image
                                                source={{ uri: spots[0].uri }}
                                                style={styles.timelineImage}
                                                resizeMode="cover"
                                            />
                                        );
                                    }

                                    return (
                                        <ScrollView
                                            horizontal
                                            showsHorizontalScrollIndicator={false}
                                            contentContainerStyle={styles.timelineSpotRow}
                                        >
                                            {spots.map(spotItem => (
                                                <View key={spotItem.spot} style={styles.timelineSpot}>
                                                    <Image source={{ uri: spotItem.uri }} style={styles.timelineSpotImg} resizeMode="cover" />
                                                    <View style={styles.timelineSpotTag}>
                                                        <Text style={styles.timelineSpotTagText}>จุดที่ {spotItem.spot}</Text>
                                                    </View>
                                                </View>
                                            ))}
                                        </ScrollView>
                                    );
                                })()}
                                {item.diagnosis_summary && (
                                    <View style={styles.aiBox}>
                                        <Text style={styles.aiBoxTitle}>
                                            <MaterialCommunityIcons name="robot" size={14} color={theme.colors.primary} /> AI วิเคราะห์:
                                        </Text>
                                        <Text style={styles.aiBoxText}>{item.diagnosis_summary}</Text>
                                    </View>
                                )}
                            </View>
                        </View>
                    ))}
                </ScrollView>
            )}

            {/* Modal บันทึกการเจริญเติบโต */}
            {/* เลือกแหล่งรูปแล้วส่งต่อไปหน้าสแกน ชุดเดียวกับหน้าวิเคราะห์โรค */}
            <Modal visible={sourcePickerOpen} transparent animationType="fade" onRequestClose={() => setSourcePickerOpen(false)}>
                <TouchableOpacity style={styles.sourceOverlay} activeOpacity={1} onPress={() => setSourcePickerOpen(false)}>
                    <View style={styles.sourceSheet}>
                        <Text style={styles.sourceTitle}>บันทึกการเติบโตครั้งใหม่</Text>
                        <Text style={styles.sourceSubtitle}>
                            เลือกรูปแล้วระบบจะพาไปหน้าวิเคราะห์ ผลจะถูกบันทึกเข้าแปลงนี้ให้อัตโนมัติ
                        </Text>
                        <View style={styles.sourceGrid}>
                            <TouchableOpacity style={styles.sourceItem} onPress={takePhoto}>
                                <Ionicons name="camera" size={32} color={theme.colors.primary} />
                                <Text style={styles.sourceLabel}>กล้องถ่ายรูป</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.sourceItem} onPress={pickImage}>
                                <Ionicons name="images" size={32} color="#64748B" />
                                <Text style={styles.sourceLabel}>อัลบั้มรูป</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </Modal>

        </View>
    );
};

export default GrowthScreen;
