// ไฟล์สำหรับหน้า CameraSettingsScreen (หน้าจอตั้งค่ากล้องวงจรปิด จัดการรายการกล้อง)
import React, { useState, useEffect } from 'react';
import {
    View, FlatList, TouchableOpacity,
    ActivityIndicator, RefreshControl, Modal, StatusBar,
} from 'react-native';
import TextInput from '../../components/CustomTextInput';
import Text from '../../components/CustomText';
import EmptyState from '../../components/EmptyState';
import AppButton from '../../components/AppButton';
import AppIcon from '../../components/AppIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../styles/theme';
import { scale, verticalScale, moderateScale, fontScale } from '../../utils/responsive';
import { getUser, fetchCameras, addCamera, deleteCamera, AuthUser, CameraRecord } from '../../services/api';
import ActionBar from '../../components/ActionBar';
import { cameraSettingsStyles as styles } from '../../styles/cameraSettingsStyles';
import { AppAlert } from '../../components/AppAlert';

const CameraSettingsScreen: React.FC = ({ navigation }: any) => {
    const insets = useSafeAreaInsets();
    const [user, setUser] = useState<AuthUser | null>(null);
    const [cameras, setCameras] = useState<CameraRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    
    // สถานะของ Modal (Modal state)
    const [modalVisible, setModalVisible] = useState(false);
    const [newName, setNewName] = useState('');
    const [newUrl, setNewUrl] = useState('');
    const [adding, setAdding] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [u, cData] = await Promise.all([
                getUser(),
                fetchCameras()
            ]);
            if (u) setUser(u);
            setCameras(cData);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleAddCamera = async () => {
        if (!newName.trim() || !newUrl.trim()) {
            AppAlert.alert('แจ้งเตือน', 'กรุณากรอกข้อมูลให้ครบถ้วน');
            return;
        }

        try {
            setAdding(true);
            await addCamera({ name: newName, stream_url: newUrl });
            setModalVisible(false);
            setNewName('');
            setNewUrl('');
            loadData();
            AppAlert.alert('สำเร็จ', 'เพิ่มกล้องเรียบร้อยแล้ว');
        } catch (e: any) {
            AppAlert.alert('ผิดพลาด', e.message || 'ไม่สามารถเพิ่มกล้องได้');
        } finally {
            setAdding(false);
        }
    };

    const handleDelete = (id: number, name: string) => {
        AppAlert.alert(
            'ยืนยันการลบ',
            `คุณต้องการลบกล้อง "${name}" ใช่หรือไม่?`,
            [
                { text: 'ยกเลิก', style: 'cancel' },
                {
                    text: 'ลบกล้อง',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteCamera(id);
                            setCameras(prev => prev.filter(c => c.id !== id));
                        } catch (e: any) {
                            AppAlert.alert('ผิดพลาด', e.message || 'ไม่สามารถลบกล้องได้');
                        }
                    }
                }
            ]
        );
    };

    const renderItem = ({ item }: { item: CameraRecord }) => (
        <View style={styles.cameraCard}>
            <View style={styles.cameraIconBox}>
                <AppIcon name="videocam" size={28} color={theme.colors.primary} />
            </View>
            <View style={styles.cameraInfo}>
                <Text style={styles.cameraName}>{item.name}</Text>
                <Text style={styles.cameraUrl} numberOfLines={1}>{item.stream_url}</Text>
                <View style={styles.statusRow}>
                    <View style={[
                        styles.statusDot, 
                        { backgroundColor: item.status === 'online' ? '#4CAF50' : '#F44336' }
                    ]} />
                    <Text style={styles.statusText}>{item.status === 'online' ? 'Online' : 'Offline'}</Text>
                </View>
            </View>
            <TouchableOpacity 
                style={styles.deleteBtn}
                onPress={() => handleDelete(item.id, item.name)}
            >
                <AppIcon name="trash-outline" size={22} color="#D32F2F" />
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
            <ActionBar
                title="ตั้งค่ากล้อง"
                subtitle="จัดการ IP Camera ของคุณ"
                showBack={true}
                user={user}
            />

            <View style={styles.headerRow}>
                <Text style={styles.countText}>กล้องที่เชื่อมต่อ ({cameras.length})</Text>
                <AppButton title="เพิ่มกล้องใหม่" icon="add" onPress={() => setModalVisible(true)} />
            </View>

            <FlatList
                data={cameras}
                renderItem={renderItem}
                keyExtractor={(item) => item.id.toString()}
                contentContainerStyle={[styles.listContent, { flexGrow: 1, paddingBottom: insets.bottom + 20 }]}
                ListEmptyComponent={
                    !loading ? (
                        <EmptyState
                            icon="videocam-off-outline"
                            title="ไม่มีกล้องที่เชื่อมต่อ"
                            subtitle="เพิ่ม IP Camera เพื่อเริ่มเฝ้าระวังพืชอัตโนมัติ"
                        />
                    ) : null
                }
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} />
                }
            />

            {/* Add Camera Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>เพิ่มกล้องใหม่</Text>
                        
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>ชื่อกล้อง</Text>
                            <TextInput
                                style={styles.input}
                                value={newName}
                                onChangeText={setNewName}
                                placeholder="เช่น กล้องโซน A"
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Stream URL (RTSP/HTTP)</Text>
                            <TextInput
                                style={styles.input}
                                value={newUrl}
                                onChangeText={setNewUrl}
                                placeholder="http://192.168.1.x/stream"
                                autoCapitalize="none"
                            />
                        </View>

                        <View style={styles.modalActions}>
                            <AppButton
                                title="ยกเลิก"
                                variant="ghost"
                                onPress={() => setModalVisible(false)}
                                style={{ flex: 1, minWidth: 0 }}
                            />
                            <AppButton
                                title="เพิ่มกล้อง"
                                onPress={handleAddCamera}
                                loading={adding}
                                style={{ flex: 1, minWidth: 0 }}
                            />
                        </View>
                    </View>
                </View>
            </Modal>

            {loading && <ActivityIndicator size="large" color={theme.colors.primary} style={styles.centeredLoading} />}
        </View>
    );
};

export default CameraSettingsScreen;
