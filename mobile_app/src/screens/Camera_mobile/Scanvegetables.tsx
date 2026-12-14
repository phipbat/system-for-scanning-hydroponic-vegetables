import React, { useState, useCallback } from 'react';
import { View, ScrollView, TouchableOpacity, Image, Modal, Pressable, RefreshControl } from 'react-native';
import Text from '../../components/CustomText';
import EmptyState from '../../components/EmptyState';
import AppButton from '../../components/AppButton';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scale, verticalScale, moderateScale, fontScale } from '../../utils/responsive';
import ActionBar from '../../components/ActionBar';
import { theme } from '../../styles/theme';
import * as ImagePicker from 'expo-image-picker';
import { fetchCameraAlerts, CameraAnalysisRecord, AuthUser, getUser, apiDeleteAnalysis, API_BASE_URL } from '../../services/api';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Alert } from 'react-native';
import { scanVegetablesStyles as styles } from '../../styles/scanVegetablesStyles';
import { healthBadge } from '../../utils/health';
import { formatDayMonth } from '../../utils/format';

const Scanvegetables: React.FC = ({ navigation }: any) => {
    const insets = useSafeAreaInsets();
    const [history, setHistory] = useState<CameraAnalysisRecord[]>([]);
    const [user, setUser] = useState<AuthUser | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [pickerVisible, setPickerVisible] = useState(false);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const loadData = async () => {
        try {
            setIsLoading(true);
            const [alerts, userData] = await Promise.all([
                fetchCameraAlerts(),
                getUser()
            ]);
            setHistory(alerts || []);
            setUser(userData);
        } catch (error) {
            console.error("Error load data:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteHistory = (id: number) => {
        Alert.alert('ลบประวัติ', 'คุณต้องการลบข้อมูลการสแกนนี้ใช่หรือไม่?', [
            { text: 'ยกเลิก', style: 'cancel' },
            { 
                text: 'ลบข้อมูล', style: 'destructive',
                onPress: async () => {
                    try {
                        setIsLoading(true);
                        await apiDeleteAnalysis(id);
                        loadData();
                    } catch (error: any) {
                        Alert.alert('ผิดพลาด', error.message);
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
                title="วิเคราะห์โรค" 
                subtitle="วินิจฉัยพืชด้วย AI" 
                user={user}
                showBack={true}
                rightAction={
                    <TouchableOpacity style={styles.addBtnHeader} onPress={() => setPickerVisible(true)}>
                        <Ionicons name="add" size={moderateScale(24)} color={theme.colors.primary} />
                    </TouchableOpacity>
                }
            />

            <ScrollView 
                style={{ flex: 1 }} 
                // flexGrow ต้องมี ไม่งั้น EmptyState ที่ใช้ flex:1 จะยุบไปกองบนสุด
                contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 100 }}
                refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadData} tintColor={theme.colors.primary} />}
            >
                {history.length === 0 ? (
                    <EmptyState
                        icon="camera-outline"
                        title="ฟาร์มของคุณยังว่างอยู่"
                        subtitle={`เริ่มต้นวินิจฉัยสุขภาพพืชด้วย AI วันนี้
เพื่อให้พืชของคุณเติบโตได้อย่างสมบูรณ์แบบ`}
                        actionTitle="เริ่มสแกนตอนนี้"
                        actionIcon="scan-outline"
                        onAction={() => setPickerVisible(true)}
                    />
                ) : (
                    <View style={{ padding: scale(16) }}>
                        <View style={styles.historyHeader}>
                            <Text style={styles.historyTitle}>ประวัติสแกนล่าสุด</Text>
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
                               <Ionicons name="camera" size={32} color={theme.colors.primary} />
                               <Text style={styles.modalLabel}>กล้องถ่ายรูป</Text>
                           </TouchableOpacity>
                           <TouchableOpacity style={styles.modalItem} onPress={pickImage}>
                               <Ionicons name="images" size={32} color="#64748B" />
                               <Text style={styles.modalLabel}>อัลบั้มรูป</Text>
                           </TouchableOpacity>
                        </View>
                    </View>
                </Pressable>
            </Modal>
        </View>
    );
};

export default Scanvegetables;
