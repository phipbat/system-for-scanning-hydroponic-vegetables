import React, { useState, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, Image, Modal, Pressable, RefreshControl, StyleSheet } from 'react-native';
import Text from '../../components/CustomText';
import EmptyState from '../../components/EmptyState';
import AppButton from '../../components/AppButton';
import AppIcon from '../../components/AppIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scale, verticalScale, moderateScale, fontScale } from '../../utils/responsive';
import ActionBar from '../../components/ActionBar';
import { theme } from '../../styles/theme';
import * as ImagePicker from 'expo-image-picker';
import { fetchCameraAlerts, fetchPlants, CameraAnalysisRecord, PlantRecord, AuthUser, getUser, apiDeleteAnalysis, API_BASE_URL } from '../../services/api';
import PlantHealthTable from '../../components/farm/PlantHealthTable';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Alert } from 'react-native';
import { scanVegetablesStyles as styles } from '../../styles/scanVegetablesStyles';
import { healthBadge } from '../../utils/health';
import { formatDayMonth } from '../../utils/format';
import { AppAlert } from '../../components/AppAlert';

const Scanvegetables: React.FC = ({ navigation }: any) => {
    const insets = useSafeAreaInsets();
    const [history, setHistory] = useState<CameraAnalysisRecord[]>([]);
    const [plants, setPlants] = useState<PlantRecord[]>([]);
    const [user, setUser] = useState<AuthUser | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [pickerVisible, setPickerVisible] = useState(false);

    useFocusEffect(
        useCallback(() => {
            loadData(false);
        }, [])
    );

    // เข้าหน้าโหลดเงียบๆ วงหมุนขึ้นเฉพาะตอนดึงรีเฟรชเอง
    const loadData = async (showLoading = true) => {
        try {
            if (showLoading) setIsLoading(true);
            const [alerts, userData, plantList] = await Promise.all([
                fetchCameraAlerts(),
                getUser(),
                fetchPlants().catch(() => [] as PlantRecord[]),
            ]);
            setPlants(plantList);
            // แท็บนี้แสดงเฉพาะสแกนเดี่ยวด้วยมือถือ ผลจากกล้องของฟาร์มอยู่ในแท็บฟาร์ม
            setHistory((alerts || []).filter(a => !a.camera_id));
            setUser(userData);
        } catch (error) {
            console.error("Error load data:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteHistory = (id: number) => {
        AppAlert.alert('ลบประวัติ', 'คุณต้องการลบข้อมูลการสแกนนี้ใช่หรือไม่?', [
            { text: 'ยกเลิก', style: 'cancel' },
            { 
                text: 'ลบข้อมูล', style: 'destructive',
                onPress: async () => {
                    try {
                        setIsLoading(true);
                        await apiDeleteAnalysis(id);
                        loadData();
                    } catch (error: any) {
                        AppAlert.alert('ผิดพลาด', error.message);
                        setIsLoading(false);
                    }
                }
            }
        ]);
    };

    const takePhoto = async () => {
        setPickerVisible(false);
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') return;

        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.8,
            base64: true,
        });

        if (!result.canceled && result.assets[0]) {
            navigation.navigate('CameraAnalyze', { 
                initialImage: { uri: result.assets[0].uri, base64: result.assets[0].base64 } 
            });
        }
    };

    const pickImage = async () => {
        setPickerVisible(false);
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') return;

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.8,
            base64: true,
        });

        if (!result.canceled && result.assets[0]) {
            navigation.navigate('CameraAnalyze', { 
                initialImage: { uri: result.assets[0].uri, base64: result.assets[0].base64 } 
            });
        }
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <ActionBar 
                title="ผลวิเคราะห์"
                subtitle="สแกนเดี่ยวด้วยมือถือ · แดชบอร์ดและประวัติ"
                showBack={true}
                rightAction={
                    <TouchableOpacity style={styles.addBtnHeader} onPress={() => setPickerVisible(true)}>
                        <AppIcon name="add" size={moderateScale(24)} color={theme.colors.primary} />
                    </TouchableOpacity>
                }
            />

            <ScrollView 
                style={{ flex: 1 }} 
                // flexGrow ต้องมี ไม่งั้น EmptyState ที่ใช้ flex:1 จะยุบไปกองบนสุด
                contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 100 }}
                refreshControl={<RefreshControl refreshing={isLoading} onRefresh={() => loadData(true)} tintColor={theme.colors.primary} />}
            >
                {history.length === 0 ? (
                    <EmptyState
                        icon="camera-outline"
                        title="ยังไม่มีผลสแกนเดี่ยว"
                        subtitle={`ถ่ายรูปต้นผักด้วยมือถือให้ AI ตรวจสุขภาพ
ผลทุกครั้งจะเก็บไว้ที่นี่`}
                        actionTitle="เริ่มสแกนตอนนี้"
                        actionIcon="scan-outline"
                        onAction={() => setPickerVisible(true)}
                    />
                ) : (
                    <View style={{ padding: scale(16) }}>
                        {/* แดชบอร์ดสแกนเดี่ยว */}
                        {(() => {
                            const count = (key: string) => history.filter(h => healthBadge(h.health_status).text === key).length;
                            const healthy = count(healthBadge('Healthy').text);
                            const warning = count(healthBadge('Warning').text);
                            const danger = count(healthBadge('Danger').text);
                            const linked = history.filter(h => h.plant_id).length;
                            const total = history.length || 1;
                            const tiles = [
                                { label: 'สแกนทั้งหมด', value: history.length, ink: theme.colors.softBlueInk, bg: theme.colors.softBlue },
                                { label: healthBadge('Healthy').text, value: healthy, ink: theme.colors.softGreenInk, bg: theme.colors.softGreen },
                                { label: healthBadge('Warning').text, value: warning, ink: theme.colors.softYellowInk, bg: theme.colors.softYellow },
                                { label: healthBadge('Danger').text, value: danger, ink: theme.colors.softRedInk, bg: theme.colors.softRed },
                            ];
                            return (
                                <View style={dash.card}>
                                    <View style={dash.grid}>
                                        {tiles.map(t => (
                                            <View key={t.label} style={[dash.tile, { backgroundColor: t.bg }]}>
                                                <Text style={[dash.value, { color: t.ink }]}>{t.value}</Text>
                                                <Text style={[dash.label, { color: t.ink }]} numberOfLines={1}>{t.label}</Text>
                                            </View>
                                        ))}
                                    </View>
                                    {/* สัดส่วนสุขภาพ มีตัวเลขกำกับด้านบนแล้ว ไม่สื่อด้วยสีอย่างเดียว */}
                                    <View style={dash.bar}>
                                        {healthy > 0 && <View style={{ flex: healthy / total, backgroundColor: healthBadge('Healthy').color }} />}
                                        {warning > 0 && <View style={{ flex: warning / total, backgroundColor: healthBadge('Warning').color }} />}
                                        {danger > 0 && <View style={{ flex: danger / total, backgroundColor: healthBadge('Danger').color }} />}
                                    </View>
                                    <Text style={dash.note}>
                                        สแกนล่าสุด {formatDayMonth(history[0]?.timestamp)} · บันทึกเข้าต้นในฟาร์ม {linked} ครั้ง
                                    </Text>
                                </View>
                            );
                        })()}

                        {/* ติดตามรายต้น: ต้นที่ตั้งรหัสไว้ ผลสแกนที่เลือกต้นจะต่อเป็นกราฟของต้นนั้น */}
                        {plants.length > 0 && (
                            <View style={{ marginBottom: verticalScale(18) }}>
                                <PlantHealthTable
                                    title="ติดตามรายต้น"
                                    plants={plants}
                                    analyses={history.filter(h => h.plant_id)}
                                    onPressPlant={plant => navigation.navigate('PlantDetail', { plantId: plant.id, plant })}
                                />
                            </View>
                        )}

                        <View style={styles.historyHeader}>
                            <Text style={styles.historyTitle}>ประวัติสแกนเดี่ยว</Text>
                            <View style={styles.countBadge}>
                                <Text style={styles.countText}>{history.length} รายการ</Text>
                            </View>
                        </View>
                        <View style={styles.gridContainer}>
                            {history.map((item) => (
                                <TouchableOpacity 
                                    key={item.id} 
                                    style={styles.gridCard}
                                    onPress={() => navigation.navigate('HistoryDetail', { analysisId: item.id, analysis: item })}
                                    onLongPress={() => handleDeleteHistory(item.id)}
                                >
                                    <View style={styles.imageBox}>
                                        <Image
                                            source={{ uri: item.image_path
                                                ? `${API_BASE_URL}/storage/${item.image_path}`
                                                : `data:image/jpeg;base64,${item.image_base64}`
                                            }}
                                            style={styles.img}
                                            resizeMode="cover"
                                        />
                                        <View style={[styles.statusDot, { backgroundColor: healthBadge(item.health_status).color }]} />
                                    </View>
                                    <View style={styles.metaBox}>
                                        <Text style={styles.dateText} numberOfLines={1}>{formatDayMonth(item.timestamp)}</Text>
                                        <Text style={[styles.statusText, { color: healthBadge(item.health_status).color }]} numberOfLines={1}>
                                            {healthBadge(item.health_status).text}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}
            </ScrollView>

            {/* Modal Picker for Header Button */}
            <Modal visible={pickerVisible} transparent animationType="fade" onRequestClose={() => setPickerVisible(false)}>
                <Pressable style={styles.modalOverlay} onPress={() => setPickerVisible(false)}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>เลือกวิธีแสกน</Text>
                        <View style={styles.modalGrid}>
                           <TouchableOpacity style={styles.modalItem} onPress={takePhoto}>
                               <AppIcon name="camera" size={32} color={theme.colors.primary} />
                               <Text style={styles.modalLabel}>กล้องถ่ายรูป</Text>
                           </TouchableOpacity>
                           <TouchableOpacity style={styles.modalItem} onPress={pickImage}>
                               <AppIcon name="images" size={32} color="#64748B" />
                               <Text style={styles.modalLabel}>อัลบั้มรูป</Text>
                           </TouchableOpacity>
                        </View>
                    </View>
                </Pressable>
            </Modal>
        </View>
    );
};

const dash = StyleSheet.create({
    card: {
        // ไม่มีกรอบ วางบนพื้นขาวเหมือนหน้าหลัก
        backgroundColor: 'transparent',
        borderRadius: moderateScale(18),
        marginBottom: verticalScale(18),
    },
    grid: { flexDirection: 'row', gap: scale(8) },
    tile: {
        flex: 1,
        borderRadius: moderateScale(12),
        paddingVertical: verticalScale(10),
        alignItems: 'center',
    },
    value: { fontSize: fontScale(18), fontWeight: 'bold' },
    label: { fontSize: fontScale(10.5), marginTop: verticalScale(2) },
    bar: {
        flexDirection: 'row',
        height: verticalScale(8),
        borderRadius: 99,
        overflow: 'hidden',
        backgroundColor: '#EEF2F6',
        marginTop: verticalScale(14),
    },
    note: { fontSize: fontScale(11.5), color: '#64748B', marginTop: verticalScale(10) },
});

export default Scanvegetables;
