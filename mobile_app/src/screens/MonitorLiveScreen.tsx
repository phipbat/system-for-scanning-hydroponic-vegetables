import React, { useState, useCallback } from 'react';
import {
    View, Image, TouchableOpacity, StatusBar, ActivityIndicator,
    Modal, Alert, RefreshControl, FlatList
} from 'react-native';
import TextInput from '../components/CustomTextInput';
import Text from '../components/CustomText';
import AppButton from '../components/AppButton';
import WheelPicker from '../components/WheelPicker';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cacheDirectory, downloadAsync, readAsStringAsync } from 'expo-file-system/legacy';
import ActionBar from '../components/ActionBar';
import { scale, verticalScale, moderateScale, fontScale } from '../utils/responsive';
import { GEMINI_API_URL, extractGeminiText } from '../services/geminiConfig';
import { theme } from '../styles/theme';
import { cameraStyles as s } from '../styles/cameraStyles';
import { formatShortDateTime } from '../utils/format';
import { healthBadge } from '../utils/health';
import {
    API_BASE_URL, fetchCameras, addCamera, deleteCamera, setCameraSchedule, parseCameraTimes,
    fetchCameraHistory, apiSyncAnalysis, apiDeleteAnalysis,
    CameraRecord, CameraAnalysisRecord
} from '../services/api';

// วงล้อเลือกเวลาแบบนาฬิกา 24 ชั่วโมง นาทีก้าวทีละ 5
const HOUR_VALUES = Array.from({ length: 24 }, (_, i) => i);
const MINUTE_VALUES = Array.from({ length: 12 }, (_, i) => i * 5);
const MAX_TIMES = 12;

const pad2 = (n: number) => String(n).padStart(2, '0');

const MonitorLiveScreen: React.FC = ({ navigation: _navigation }: any) => {
    const insets = useSafeAreaInsets();

    const [cameras, setCameras] = useState<CameraRecord[]>([]);
    const [selectedCamera, setSelectedCamera] = useState<CameraRecord | null>(null);
    const [history, setHistory] = useState<CameraAnalysisRecord[]>([]);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);

    const [isAddModalVisible, setIsAddModalVisible] = useState(false);
    const [newCameraName, setNewCameraName] = useState('');
    const [newCameraUrl, setNewCameraUrl] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [webViewKey, setWebViewKey] = useState(Date.now());
    const [fullscreen, setFullscreen] = useState(false);
    const [highQuality, setHighQuality] = useState(false);
    // เต็มจอแบบไม่มีขอบดำ ต้องยอมให้ภาพถูกตัดขอบบนล่างนิดหน่อย
    const [fillScreen, setFillScreen] = useState(true);
    const [scheduleOpen, setScheduleOpen] = useState(false);
    const [savingSchedule, setSavingSchedule] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [pickHour, setPickHour] = useState(8);
    const [pickMinute, setPickMinute] = useState(0);
    const [times, setTimes] = useState<string[]>([]);

    useFocusEffect(
        useCallback(() => {
            loadCameras();
        }, [])
    );

    const loadCameras = async () => {
        try {
            setIsRefreshing(true);
            // เดิมฮาร์ดโค้ด farm_id = 6 ไว้ ซึ่งเป็นฟาร์มที่ไม่มีอยู่จริงแล้ว รายการเลยว่างเสมอ
            // ตอนนี้ /cameras กรองตามเจ้าของให้อยู่แล้ว ไม่ต้องระบุฟาร์ม
            const data = await fetchCameras();
            setCameras(data);
        } catch (e) {
            console.error('loadCameras:', e);
        } finally {
            setIsRefreshing(false);
        }
    };

    const loadHistory = async (id: number) => {
        try {
            setIsLoadingHistory(true);
            const data = await fetchCameraHistory(id);
            setHistory(data);
        } catch (e) {
            console.error('loadHistory:', e);
        } finally {
            setIsLoadingHistory(false);
        }
    };

    const handleSelectCamera = (cam: CameraRecord) => {
        setSelectedCamera(cam);
        setHistory([]);
        setWebViewKey(Date.now());
        loadHistory(cam.id);
    };

    const handleBack = () => {
        setSelectedCamera(null);
        setHistory([]);
    };

    const handleRefreshLive = () => {
        setWebViewKey(Date.now());
    };

    const getLiveViewerUrl = (fit?: 'cover' | 'contain') => {
        const id = selectedCamera?.id;
        const quality = highQuality ? '&quality=high' : '';
        const fitParam = fit ? `&fit=${fit}` : '';
        return `${API_BASE_URL}/api/camera/live-viewer${id ? `/${id}` : ''}?_t=${webViewKey}${quality}${fitParam}`;
    };

    const getSnapshotUrl = (id: number) =>
        `${API_BASE_URL}/api/camera/snapshot/${id}?t=${Date.now()}`;

    // ส่งรายการเวลาไปให้เซิร์ฟเวอร์ ลิสต์ว่าง = ปิดการวิเคราะห์อัตโนมัติ
    const applySchedule = async () => {
        if (!selectedCamera) return;
        try {
            setSavingSchedule(true);
            const updated = await setCameraSchedule(selectedCamera.id, times);
            setSelectedCamera(updated);
            setCameras(prev => prev.map(c => (c.id === updated.id ? updated : c)));
            setScheduleOpen(false);
            Alert.alert(
                times.length > 0 ? 'บันทึกเวลาแล้ว' : 'ปิดการวิเคราะห์อัตโนมัติแล้ว',
                times.length > 0
                    ? `ระบบจะถ่ายภาพและวิเคราะห์ให้ทุกวันเวลา ${times.join(' · ')} น.`
                    : 'จะไม่วิเคราะห์อัตโนมัติอีก',
            );
        } catch (e: any) {
            Alert.alert('บันทึกไม่สำเร็จ', e?.message || 'ลองใหม่อีกครั้ง');
        } finally {
            setSavingSchedule(false);
        }
    };

    const openSchedule = () => {
        setTimes(parseCameraTimes(selectedCamera?.auto_times));
        setPickerOpen(false);
        setPickHour(8);
        setPickMinute(0);
        setScheduleOpen(true);
    };

    const addTime = () => {
        const value = `${pad2(pickHour)}:${pad2(pickMinute)}`;
        if (times.includes(value)) {
            Alert.alert('มีเวลานี้อยู่แล้ว', `ตั้ง ${value} น. ไว้แล้ว`);
            return;
        }
        if (times.length >= MAX_TIMES) {
            Alert.alert('ตั้งได้สูงสุด 12 เวลา', 'ลบเวลาที่ไม่ใช้ออกก่อน');
            return;
        }
        setTimes(prev => [...prev, value].sort());
        setPickerOpen(false);
    };

    const removeTime = (value: string) => setTimes(prev => prev.filter(t => t !== value));

    // เต็มจอ = หมุนเป็นแนวนอน ภาพจากกล้องเป็น 16:9 อยู่แล้ว จึงได้พื้นที่เต็มกว่าแนวตั้งมาก
    const openFullscreen = async () => {
        setFullscreen(true);
        try {
            await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
        } catch (e) {
            // บางเครื่องล็อกแนวไม่ได้ ก็ยังดูเต็มจอแนวตั้งได้อยู่
        }
    };

    const closeFullscreen = async () => {
        setFullscreen(false);
        try {
            await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
        } catch (e) {}
    };

    // สลับความคมชัด main stream (101) คมกว่าแต่หนักและบางทีกล้องไม่ยอมให้ดึง
    const toggleQuality = () => {
        setHighQuality(v => !v);
        setWebViewKey(Date.now());
    };

    const toggleFill = () => {
        setFillScreen(v => !v);
        setWebViewKey(Date.now());
    };

    // กลับสู่แนวตั้งเสมอเมื่อออกจากหน้านี้ ไม่งั้นหน้าอื่นจะค้างแนวนอน
    React.useEffect(() => {
        return () => {
            ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
        };
    }, []);


    // ปุ่มบอกสถานะในตัว ไม่ต้องเปิดเข้าไปดูก็รู้ว่าตั้งเวลาไว้หรือยัง
    const scheduleTimes = parseCameraTimes(selectedCamera?.auto_times);
    const scheduleSummary = scheduleTimes.length === 0
        ? 'ตั้งเวลา'
        : scheduleTimes.length === 1
            ? scheduleTimes[0]
            : `${scheduleTimes.length} เวลา`;


    const analyzeWithAi = async () => {
        if (isAnalyzing || !selectedCamera) return;
        try {
            setIsAnalyzing(true);
            const fileUri = cacheDirectory + `snap_${Date.now()}.jpg`;
            const dl = await downloadAsync(
                `${API_BASE_URL}/api/camera/snapshot/${selectedCamera.id}?t=${Date.now()}`,
                fileUri
            );
            if (dl.status !== 200) throw new Error('ดึงภาพไม่สำเร็จ');
            const base64 = await readAsStringAsync(dl.uri, { encoding: 'base64' });

            const res = await fetch(GEMINI_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [
                            { text: 'วิเคราะห์ภาพผักจากกล้องวงจรปิด เช็คโรค สุขภาพ และให้คำแนะนำภาษาไทย' },
                            { inlineData: { mimeType: 'image/jpeg', data: base64 } }
                        ]
                    }]
                })
            });
            const json = await res.json();
            const text = extractGeminiText(json);
            if (!text) throw new Error('AI ไม่ตอบกลับ');

            await apiSyncAnalysis({
                camera_id: selectedCamera.id,
                plant_name: 'จากกล้อง ' + selectedCamera.name,
                image_base64: base64,
                diagnosis_summary: text,
                source: 'Camera Analysis',
            });
            Alert.alert('ผลวิเคราะห์ AI', text.slice(0, 300) + (text.length > 300 ? '...' : ''));
            loadHistory(selectedCamera.id);
        } catch (e: any) {
            Alert.alert('ผิดพลาด', e.message);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleAddCamera = async () => {
        if (!newCameraName || !newCameraUrl) {
            Alert.alert('กรุณากรอกข้อมูล', 'โปรดระบุชื่อกล้องและลิงก์สตรีม');
            return;
        }
        try {
            setIsAdding(true);
            await addCamera({ name: newCameraName, stream_url: newCameraUrl });
            setNewCameraName('');
            setNewCameraUrl('');
            setIsAddModalVisible(false);
            loadCameras();
        } catch (e: any) {
            Alert.alert('ผิดพลาด', e.message);
        } finally {
            setIsAdding(false);
        }
    };

    const handleDeleteCamera = (id: number) => {
        Alert.alert('ลบกล้อง', 'ยืนยันการลบกล้องนี้?', [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ลบ', style: 'destructive',
                onPress: async () => {
                    try {
                        await deleteCamera(id);
                        if (selectedCamera?.id === id) setSelectedCamera(null);
                        loadCameras();
                    } catch (e: any) {
                        Alert.alert('ผิดพลาด', e.message);
                    }
                }
            }
        ]);
    };

    const handleDeleteHistory = (id: number) => {
        Alert.alert('ลบประวัติ', 'ยืนยันการลบรายการนี้?', [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ลบ', style: 'destructive',
                onPress: async () => {
                    try {
                        await apiDeleteAnalysis(id);
                        if (selectedCamera) loadHistory(selectedCamera.id);
                    } catch (e: any) {
                        Alert.alert('ผิดพลาด', e.message);
                    }
                }
            }
        ]);
    };

    // เซิร์ฟเวอร์บางจุดส่งเวลามาแบบเว้นวรรคแทน T ต้องแปลงก่อน แล้วค่อยใช้ตัวกลาง
    const formatDate = (ts?: string) => (ts ? formatShortDateTime(ts.replace(' ', 'T')) : '-');

    // ─── VIEW 1: รายการกล้อง ───────────────────────────────────
    if (!selectedCamera) {
        return (
            <View style={[s.container, { paddingTop: insets.top }]}>
                <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
                <ActionBar
                    title="กล้องสด"
                    subtitle="ภาพรวมกล้องของคุณ"
                    showBack={true}
                    rightAction={
                        <TouchableOpacity
                            style={s.addBtn}
                            onPress={() => setIsAddModalVisible(true)}
                        >
                            <Ionicons name="add" size={24} color={theme.colors.primary} />
                        </TouchableOpacity>
                    }
                />

                {cameras.length === 0 ? (
                    <View style={s.emptyBox}>
                        <MaterialCommunityIcons name="camera-off" size={60} color="#ccc" />
                        <Text style={s.emptyTitle}>ยังไม่มีรายการกล้อง</Text>
                        <Text style={s.emptySubtitle}>กดปุ่ม + เพื่อเพิ่มกล้องใหม่</Text>
                    </View>
                ) : (
                    <FlatList
                        data={cameras}
                        keyExtractor={item => item.id.toString()}
                        contentContainerStyle={{ padding: scale(16), paddingBottom: insets.bottom + scale(80) }}
                        refreshControl={
                            <RefreshControl refreshing={isRefreshing} onRefresh={loadCameras} tintColor={theme.colors.primary} />
                        }
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={s.cameraCard}
                                onPress={() => handleSelectCamera(item)}
                                activeOpacity={0.8}
                            >
                                <View style={s.thumbBox}>
                                    <Image
                                        source={{ uri: getSnapshotUrl(item.id) }}
                                        style={s.thumb}
                                        resizeMode="cover"
                                    />
                                    <View style={[s.statusDot, { backgroundColor: item.status === 'active' ? '#4CAF50' : '#bbb' }]} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={s.cardName}>{item.name}</Text>
                                    <Text style={[s.cardStatus, { color: item.status === 'active' ? '#4CAF50' : '#bbb' }]}>
                                        {item.status === 'active' ? 'Online' : 'Offline'}
                                    </Text>
                                </View>
                                <TouchableOpacity onPress={() => handleDeleteCamera(item.id)} style={s.trashBtn}>
                                    <Ionicons name="trash-outline" size={18} color="#E53935" />
                                </TouchableOpacity>
                                <Ionicons name="chevron-forward" size={20} color="#ddd" />
                            </TouchableOpacity>
                        )}
                    />
                )}

                {/* Modal เพิ่มกล้อง */}
                <Modal visible={isAddModalVisible} animationType="slide" transparent>
                    <View style={s.modalOverlay}>
                        <View style={s.modalBox}>
                            <View style={s.modalHeader}>
                                <Text style={s.modalTitle}>เพิ่มกล้องใหม่</Text>
                                <TouchableOpacity onPress={() => setIsAddModalVisible(false)}>
                                    <Ionicons name="close" size={24} color="#666" />
                                </TouchableOpacity>
                            </View>
                            <TextInput
                                style={s.input}
                                placeholder="ชื่อกล้อง (เช่น สวนผัก A)"
                                value={newCameraName}
                                onChangeText={setNewCameraName}
                            />
                            <TextInput
                                style={s.input}
                                placeholder="Stream URL (http://...)"
                                value={newCameraUrl}
                                onChangeText={setNewCameraUrl}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                            <View style={s.modalBtns}>
                                <AppButton
                                    title="ยกเลิก"
                                    variant="ghost"
                                    onPress={() => setIsAddModalVisible(false)}
                                    style={{ flex: 1, minWidth: 0 }}
                                />
                                <AppButton
                                    title="บันทึก"
                                    onPress={handleAddCamera}
                                    loading={isAdding}
                                    style={{ flex: 1, minWidth: 0 }}
                                />
                            </View>
                        </View>
                    </View>
                </Modal>
            </View>
        );
    }

    // ─── VIEW 2: ดูกล้องสด + ประวัติ ─────────────────────────
    return (
        <View style={[s.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
            <ActionBar
                title={selectedCamera.name}
                subtitle="Live Monitoring"
                showBack={true}
                onBack={handleBack}
                rightAction={
                    <TouchableOpacity style={s.iconBtn} onPress={handleRefreshLive}>
                        <Ionicons name="refresh" size={20} color={theme.colors.primary} />
                    </TouchableOpacity>
                }
            />

            <FlatList
                contentContainerStyle={{ paddingBottom: insets.bottom + scale(80) }}
                ListHeaderComponent={
                    <View>
                        {/* Video Player */}
                        <View style={s.videoBox}>
                            <WebView
                                key={webViewKey}
                                style={{ flex: 1 }}
                                source={{ uri: getLiveViewerUrl() }}
                                originWhitelist={['*']}
                                mixedContentMode="always"
                                javaScriptEnabled={true}
                                cacheEnabled={false}
                                domStorageEnabled={true}
                                startInLoadingState={true}
                                renderLoading={() => (
                                    <View style={s.videoLoading}>
                                        <ActivityIndicator size="large" color={theme.colors.primary} />
                                        <Text style={s.loadingText}>กำลังเชื่อมต่อกล้อง...</Text>
                                    </View>
                                )}
                            />
                        </View>

                        {/* Status Bar */}
                        <View style={s.statusBar}>
                            <View style={s.liveIndicator}>
                                <View style={s.liveDot} />
                                <Text style={s.liveText}>LIVE</Text>
                            </View>
                            <Text style={s.cameraNameText}>{selectedCamera.name}</Text>
                        </View>

                        {/* แถบควบคุมกล้อง 5 ปุ่ม ย้ายลงมาจากหัวหน้าจอ จะได้เห็นว่าปุ่มไหนทำอะไร */}
                        <View style={s.controlBar}>
                            {[
                                {
                                    key: 'full', icon: 'expand-outline', label: 'เต็มจอ',
                                    onPress: openFullscreen, active: false,
                                },
                                {
                                    key: 'quality', icon: 'sparkles-outline', label: highQuality ? 'คมชัด HD' : 'ภาพปกติ',
                                    onPress: toggleQuality, active: highQuality,
                                },
                                {
                                    key: 'ai', icon: 'scan-outline', label: isAnalyzing ? 'กำลังอ่าน' : 'วิเคราะห์',
                                    onPress: analyzeWithAi, active: false, busy: isAnalyzing,
                                },
                                {
                                    key: 'timer', icon: 'alarm-outline', label: scheduleSummary,
                                    onPress: openSchedule, active: !!selectedCamera.auto_times,
                                },
                                {
                                    key: 'refresh', icon: 'refresh-outline', label: 'รีเฟรช',
                                    onPress: handleRefreshLive, active: false,
                                },
                            ].map(item => (
                                <TouchableOpacity
                                    key={item.key}
                                    style={[s.controlBtn, item.active && s.controlBtnActive]}
                                    activeOpacity={0.7}
                                    onPress={item.onPress}
                                    disabled={item.busy}
                                >
                                    {item.busy
                                        ? <ActivityIndicator size="small" color={theme.colors.primary} />
                                        : <Ionicons
                                            name={item.icon as any}
                                            size={moderateScale(19)}
                                            color={item.active ? '#1B5E20' : theme.colors.primary}
                                        />
                                    }
                                    <Text
                                        style={[s.controlLabel, item.active && s.controlLabelActive]}
                                        numberOfLines={1}
                                    >
                                        {item.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {/* History Header */}
                        <View style={s.historyHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: scale(6) }}>
                                <Ionicons name="time-outline" size={18} color="#1a1a2e" />
                                <Text style={s.historyTitle}>ประวัติย้อนหลัง</Text>
                            </View>
                            {isLoadingHistory && <ActivityIndicator size="small" color={theme.colors.primary} />}
                        </View>
                    </View>
                }
                data={history}
                keyExtractor={item => item.id.toString()}
                renderItem={({ item }) => (
                    <View style={s.historyCard}>
                        <View style={s.historyRow}>
                            <Text style={s.historyDate}>{formatDate(item.timestamp)}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: scale(8) }}>
                                <View style={[s.statusBadge, { backgroundColor: healthBadge(item.health_status).bg }]}>
                                    <Text style={{ fontSize: fontScale(11), fontWeight: 'bold', color: healthBadge(item.health_status).color }}>
                                        {healthBadge(item.health_status).text}
                                    </Text>
                                </View>
                                <TouchableOpacity onPress={() => handleDeleteHistory(item.id)}>
                                    <Ionicons name="trash-outline" size={14} color="#E53935" />
                                </TouchableOpacity>
                            </View>
                        </View>
                        {item.image_path && (
                            <Image
                                source={{ uri: `${API_BASE_URL}/storage/${item.image_path}` }}
                                style={s.historyImg}
                                resizeMode="cover"
                            />
                        )}
                        {!!item.diagnosis_summary && (
                            <Text style={s.historyDesc} numberOfLines={2}>
                                {item.diagnosis_summary}
                            </Text>
                        )}
                    </View>
                )}
                ListEmptyComponent={
                    !isLoadingHistory ? (
                        <View style={s.emptyHistory}>
                            <MaterialCommunityIcons name="clipboard-text-off-outline" size={40} color="#ddd" />
                            <Text style={{ color: '#ccc', marginTop: 8 }}>ยังไม่มีประวัติการวิเคราะห์</Text>
                        </View>
                    ) : null
                }
            />

            {/* โหมดเต็มจอแนวนอน มีปุ่มวิเคราะห์อยู่ในนั้นด้วย จะได้ไม่ต้องออกมากดข้างนอก */}
            <Modal
                visible={fullscreen}
                animationType="fade"
                onRequestClose={closeFullscreen}
                statusBarTranslucent
                navigationBarTranslucent
                supportedOrientations={['landscape', 'portrait']}
            >
                <View style={s.fullscreenBox}>
                    <WebView
                        key={`full-${webViewKey}`}
                        source={{ uri: getLiveViewerUrl(fillScreen ? 'cover' : 'contain') }}
                        originWhitelist={['*']}
                        mixedContentMode="always"
                        javaScriptEnabled
                        style={s.fullscreenWeb}
                    />

                    <View style={s.fullscreenTop}>
                        <View style={s.liveIndicator}>
                            <View style={s.liveDot} />
                            <Text style={s.liveText}>LIVE</Text>
                        </View>
                        <Text style={s.fullscreenName} numberOfLines={1}>{selectedCamera.name}</Text>
                    </View>

                    <View style={s.fullscreenTools}>
                        <TouchableOpacity style={s.fullscreenBtn} onPress={toggleQuality}>
                            <Ionicons name="sparkles-outline" size={moderateScale(18)} color={highQuality ? '#86EFAC' : '#fff'} />
                            <Text style={s.fullscreenBtnText}>{highQuality ? 'HD' : 'ปกติ'}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={s.fullscreenBtn} onPress={analyzeWithAi} disabled={isAnalyzing}>
                            {isAnalyzing
                                ? <ActivityIndicator size="small" color="#fff" />
                                : <Ionicons name="scan-outline" size={moderateScale(18)} color="#fff" />
                            }
                            <Text style={s.fullscreenBtnText}>{isAnalyzing ? 'กำลังอ่าน' : 'วิเคราะห์'}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={s.fullscreenBtn} onPress={toggleFill}>
                            <Ionicons
                                name={fillScreen ? 'scan-outline' : 'resize-outline'}
                                size={moderateScale(18)}
                                color={fillScreen ? '#86EFAC' : '#fff'}
                            />
                            <Text style={s.fullscreenBtnText}>{fillScreen ? 'เต็มจอ' : 'พอดีจอ'}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={s.fullscreenBtn} onPress={handleRefreshLive}>
                            <Ionicons name="refresh-outline" size={moderateScale(18)} color="#fff" />
                            <Text style={s.fullscreenBtnText}>รีเฟรช</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={[s.fullscreenBtn, s.fullscreenClose]} onPress={closeFullscreen}>
                            <Ionicons name="contract-outline" size={moderateScale(18)} color="#fff" />
                            <Text style={s.fullscreenBtnText}>ย่อ</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* เลือกความถี่การวิเคราะห์อัตโนมัติ */}
            <Modal visible={scheduleOpen} animationType="slide" transparent onRequestClose={() => setScheduleOpen(false)}>
                <View style={s.modalOverlay}>
                    <View style={s.scheduleSheet}>
                        <Text style={s.scheduleTitle}>ตั้งเวลาวิเคราะห์อัตโนมัติ</Text>
                        <Text style={s.scheduleSubtitle}>
                            ระบบจะถ่ายภาพจากกล้องแล้วให้ AI วิเคราะห์ตามเวลาที่ตั้งไว้ทุกวัน พบความผิดปกติจะแจ้งเตือนทันที
                        </Text>

                        {/* เวลาที่ตั้งไว้ กดกากบาทเพื่อลบทีละอัน */}
                        {times.length === 0 ? (
                            <Text style={s.timeEmpty}>ยังไม่ได้ตั้งเวลา · กดเพิ่มเวลาด้านล่าง</Text>
                        ) : (
                            <View style={s.timeChipWrap}>
                                {times.map(time => (
                                    <View key={time} style={s.timeChip}>
                                        <Text style={s.timeChipText}>{time} น.</Text>
                                        <TouchableOpacity onPress={() => removeTime(time)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                            <Ionicons name="close" size={moderateScale(14)} color="#1B5E20" />
                                        </TouchableOpacity>
                                    </View>
                                ))}
                            </View>
                        )}

                        {/* วงล้อเลือกเวลาแบบนาฬิกา */}
                        {pickerOpen ? (
                            <View style={s.customBox}>
                                <View style={s.customFieldRow}>
                                    <WheelPicker values={HOUR_VALUES} value={pickHour} onChange={setPickHour} />
                                    <Text style={s.timeColon}>:</Text>
                                    <WheelPicker values={MINUTE_VALUES} value={pickMinute} onChange={setPickMinute} />
                                </View>
                                <Text style={s.customPreview}>
                                    เพิ่มเวลา {pad2(pickHour)}:{pad2(pickMinute)} น.
                                </Text>
                                <View style={{ flexDirection: 'row', gap: scale(8), marginTop: verticalScale(10) }}>
                                    <AppButton title="ยกเลิก" variant="ghost" onPress={() => setPickerOpen(false)} style={{ flex: 1, minWidth: 0 }} />
                                    <AppButton title="เพิ่มเวลานี้" icon="checkmark" onPress={addTime} style={{ flex: 1, minWidth: 0 }} />
                                </View>
                            </View>
                        ) : (
                            <TouchableOpacity style={s.scheduleRow} activeOpacity={0.7} onPress={() => setPickerOpen(true)}>
                                <View style={{ flex: 1 }}>
                                    <Text style={s.scheduleLabel}>เพิ่มเวลา</Text>
                                    <Text style={s.scheduleHint}>ตั้งได้สูงสุด {MAX_TIMES} เวลาต่อวัน</Text>
                                </View>
                                <Ionicons name="add-circle-outline" size={moderateScale(20)} color={theme.colors.primary} />
                            </TouchableOpacity>
                        )}

                        {savingSchedule && <ActivityIndicator style={{ marginTop: verticalScale(10) }} color={theme.colors.primary} />}

                        <AppButton
                            title={times.length > 0 ? 'บันทึกเวลา' : 'ปิดการวิเคราะห์อัตโนมัติ'}
                            icon="save-outline"
                            onPress={applySchedule}
                            disabled={savingSchedule}
                            fullWidth
                            style={{ marginTop: verticalScale(12) }}
                        />

                        <AppButton title="ปิด" variant="ghost" onPress={() => setScheduleOpen(false)} style={{ marginTop: verticalScale(14) }} />
                    </View>
                </View>
            </Modal>
        </View>
    );
};

export default MonitorLiveScreen;
