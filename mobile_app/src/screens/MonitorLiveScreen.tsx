import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
    View, Image, TouchableOpacity, StatusBar, ActivityIndicator,
    Modal, RefreshControl, FlatList, KeyboardAvoidingView, ScrollView, StyleSheet
} from 'react-native';
import TextInput from '../components/CustomTextInput';
import Text from '../components/CustomText';
import AppButton from '../components/AppButton';
import AppIcon from '../components/AppIcon';
import { WebView } from 'react-native-webview';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ActionBar from '../components/ActionBar';
import { useTabBarSpace } from '../utils/tabBarSpace';
import { scale, verticalScale, moderateScale, fontScale } from '../utils/responsive';
import { theme } from '../styles/theme';
import { cameraStyles as s } from '../styles/cameraStyles';
import { formatShortDateTime, formatRelative } from '../utils/format';
import { healthBadge } from '../utils/health';
import { plantCode } from '../utils/plantCode';
import { sourceLabel } from '../utils/analysisSource';
import ImageViewer from '../components/ImageViewer';
import CameraResultSheet, { analysisImageUri } from '../components/camera/CameraResultSheet';
import LiveView from '../components/camera/LiveView';
import {
    API_BASE_URL, fetchCameras, addCamera, updateCamera, deleteCamera,
    fetchCameraHistory, apiDeleteAnalysis, analyzeCameraNow, fetchPlants,
    CameraRecord, CameraAnalysisRecord, PlantRecord
} from '../services/api';
import { AppAlert } from '../components/AppAlert';
import { cleanAiText } from '../utils/cleanAiText';

// วงล้อเลือกเวลาแบบนาฬิกา 24 ชั่วโมง เลือกนาทีได้ทุกนาที

const pad2 = (n: number) => String(n).padStart(2, '0');

// 1 ฟาร์มมีกล้องได้สูงสุด 4 ตัว แสดงแบ่งจอ 2x2 แบบ CCTV
const MAX_CAMERAS = 4;

/** จอกล้อง 1 ช่องในหน้าแบ่งจอ ภาพไลฟ์ตลอดแบบเดียวกับหน้ากล้อง */
const CctvTile = ({ cam, index, onPress }: {
    cam: CameraRecord | null; index: number; onPress: () => void;
}) => {
    const online = cam?.status === 'active';

    return (
        <TouchableOpacity style={cc.tile} activeOpacity={0.85} onPress={onPress}>
            {cam && online && <LiveView cameraId={cam.id} style={cc.tileImg} />}

            {!cam ? (
                <View style={cc.tileCenter}>
                    <AppIcon name="add-circle-outline" size={moderateScale(22)} color="#64748B" />
                    <Text style={cc.tileHint}>เพิ่มกล้อง</Text>
                </View>
            ) : !online ? (
                <View style={cc.tileCenter}>
                    <AppIcon name="videocam-off-outline" size={moderateScale(22)} color="#64748B" />
                    <Text style={cc.noSignal}>ไม่มีสัญญาณ</Text>
                    <Text style={cc.tileHint}>แตะเพื่อเชื่อมกล้อง</Text>
                </View>
            ) : null}

            <View style={cc.tileTop}>
                <Text style={cc.ch}>CH{index + 1}</Text>
                {cam && (
                    <View style={cc.statePill}>
                        <View style={[cc.stateDot, { backgroundColor: online ? '#22C55E' : '#64748B' }]} />
                        <Text style={cc.stateText}>{online ? 'LIVE' : 'OFF'}</Text>
                    </View>
                )}
            </View>
            {cam && <Text style={cc.tileName} numberOfLines={1}>{cam.name}</Text>}
        </TouchableOpacity>
    );
};

const MonitorLiveScreen: React.FC = ({ navigation, route }: any) => {
    // เปิดจากแท็บฟาร์ม: cameraId = เปิดกล้องตัวนั้นเลย, add = เปิดฟอร์มเพิ่มกล้อง
    const openCameraId: number | undefined = route?.params?.cameraId;
    const openAdd: boolean = !!route?.params?.add;
    // เพิ่มแปลงจากฟาร์มไหน
    const addFarmId: number | undefined = route?.params?.farmId;
    const openedDirect = useRef(false);
    const insets = useSafeAreaInsets();

    const [cameras, setCameras] = useState<CameraRecord[]>([]);
    const [selectedCamera, setSelectedCamera] = useState<CameraRecord | null>(null);
    const [history, setHistory] = useState<CameraAnalysisRecord[]>([]);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);

    const [isAddModalVisible, setIsAddModalVisible] = useState(false);
    // ช่องกล้องที่ออฟไลน์ที่กำลังใส่ที่อยู่กล้องให้ (null = เพิ่มกล้องใหม่)
    const [connectTarget, setConnectTarget] = useState<CameraRecord | null>(null);
    const [newCameraName, setNewCameraName] = useState('');
    // กล้อง Hikvision ใส่แค่ IP/โดเมน (+พอร์ต) กับชื่อผู้ใช้/รหัส เซิร์ฟเวอร์ต่อให้เอง
    const [newCameraUrl, setNewCameraUrl] = useState('');
    const [newCameraUser, setNewCameraUser] = useState('admin');
    const [newCameraPass, setNewCameraPass] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [webViewKey, setWebViewKey] = useState(Date.now());
    const [fullscreen, setFullscreen] = useState(false);
    const [highQuality, setHighQuality] = useState(false);
    // เต็มจอแบบไม่มีขอบดำ ต้องยอมให้ภาพถูกตัดขอบบนล่างนิดหน่อย
    const [fillScreen, setFillScreen] = useState(true);

    // ต้นที่ผูกกับกล้อง ผลวิเคราะห์จากกล้องจะเข้าประวัติของต้นนั้นด้วย
    const [plants, setPlants] = useState<PlantRecord[]>([]);
    // ผลที่เปิดดูอยู่ (เพิ่งวิเคราะห์เสร็จ หรือแตะจากประวัติ)
    const [result, setResult] = useState<{ record: CameraAnalysisRecord; fresh: boolean } | null>(null);
    const [viewerUri, setViewerUri] = useState<string | null>(null);
    // เป็นแท็บ "กล้อง" (มีแถบเมนูล่างทับ) หรือหน้าซ้อนที่เปิดจากแปลง
    const isTab = route?.name === 'Cameras';
    const tabSpace = useTabBarSpace();
    const bottomSpace = isTab ? tabSpace : insets.bottom + verticalScale(24);

    const plantById = (id?: number | null) => (id == null ? null : plants.find(p => p.id === Number(id)) ?? null);
    const plantTextOf = (record?: CameraAnalysisRecord | null) => {
        const plant = plantById(record?.plant_id);
        return plant ? `${plantCode(plant.id)} · ${plant.name}` : null;
    };

    useFocusEffect(
        useCallback(() => {
            loadCameras(false);
        }, [])
    );

    // เข้าหน้าโหลดเงียบๆ วงหมุนขึ้นเฉพาะตอนดึงรีเฟรชเอง
    const loadCameras = async (showLoading = true) => {
        try {
            if (showLoading) setIsRefreshing(true);
            // เดิมฮาร์ดโค้ด farm_id = 6 ไว้ ซึ่งเป็นฟาร์มที่ไม่มีอยู่จริงแล้ว รายการเลยว่างเสมอ
            // ตอนนี้ /cameras กรองตามเจ้าของให้อยู่แล้ว ไม่ต้องระบุฟาร์ม
            const [data, plantList] = await Promise.all([
                fetchCameras(),
                fetchPlants().catch(() => [] as PlantRecord[]),
            ]);
            setCameras(data);
            setPlants(plantList);
        } catch (e) {
            console.error('loadCameras:', e);
        } finally {
            setIsRefreshing(false);
        }
    };

    const openConnect = (cam: CameraRecord) => {
        setConnectTarget(cam);
        setNewCameraName(cam.name);
        setNewCameraUrl('');
        setNewCameraPass('');
        setIsAddModalVisible(true);
    };

    const openAddNew = () => {
        if (cameras.length >= MAX_CAMERAS) {
            AppAlert.alert(
                `ครบ ${MAX_CAMERAS} กล้องแล้ว`,
                '1 ฟาร์มเชื่อมกล้องได้สูงสุด 4 ตัว แตะช่องที่ออฟไลน์เพื่อเชื่อมกล้องใหม่แทน หรือลบกล้องเดิมก่อน',
            );
            return;
        }
        setConnectTarget(null);
        setIsAddModalVisible(true);
    };

    const closeAddModal = () => {
        setIsAddModalVisible(false);
        setConnectTarget(null);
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
        // เข้ามาที่กล้องตัวนี้ตรงๆ จากหน้าฟาร์ม กดกลับต้องกลับไปหน้าฟาร์ม ไม่ใช่ไปรายการกล้อง
        if (openCameraId) {
            navigation.goBack();
            return;
        }
        setSelectedCamera(null);
        setHistory([]);
    };

    useEffect(() => {
        if (openAdd) setIsAddModalVisible(true);
    }, []);

    useEffect(() => {
        if (openedDirect.current || !openCameraId) return;
        const cam = cameras.find(c => c.id === Number(openCameraId));
        if (cam) {
            openedDirect.current = true;
            handleSelectCamera(cam);
        }
    }, [cameras]);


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





    // วิเคราะห์ที่เซิร์ฟเวอร์ ใช้ชุดคำสั่งเดียวกับการวิเคราะห์ตามเวลา ผลมีโครงสร้างครบและบันทึกเข้าต้นที่ผูกไว้
    const analyzeWithAi = async () => {
        if (isAnalyzing || !selectedCamera) return;
        try {
            setIsAnalyzing(true);
            const record = await analyzeCameraNow(selectedCamera.id);
            if (!record) throw new Error('ไม่ได้รับผลวิเคราะห์');
            setResult({ record, fresh: true });
            loadHistory(selectedCamera.id);
        } catch (e: any) {
            AppAlert.alert('วิเคราะห์ไม่สำเร็จ', e?.message || 'ดึงภาพจากกล้องไม่ได้ ลองใหม่อีกครั้ง');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleAddCamera = async () => {
        const address = newCameraUrl.trim();
        if (!newCameraName.trim() || !address) {
            AppAlert.alert('กรุณากรอกข้อมูล', 'โปรดระบุชื่อแปลงและที่อยู่กล้อง');
            return;
        }
        try {
            setIsAdding(true);
            // ใส่ลิงก์ rtsp:// มาเองก็ยังรับได้ ไม่งั้นถือเป็น IP/โดเมน
            const isUrl = /^[a-z]+:\/\//i.test(address) && !/^https?:\/\//i.test(address);
            if (connectTarget) {
                // ใส่ที่อยู่ให้ช่องกล้องที่ออฟไลน์ ช่องนั้นจะกลายเป็นออนไลน์
                await updateCamera(connectTarget.id, isUrl
                    ? { name: newCameraName.trim(), stream_url: address }
                    : {
                        name: newCameraName.trim(),
                        ip_address: address.replace(/^https?:\/\//i, '').replace(/\/.*$/, ''),
                        username: newCameraUser.trim() || 'admin',
                        password: newCameraPass,
                    });
            } else await addCamera(isUrl
                ? { name: newCameraName.trim(), stream_url: address }
                : {
                    name: newCameraName.trim(),
                    ip_address: address.replace(/^https?:\/\//i, '').replace(/\/.*$/, ''),
                    username: newCameraUser.trim() || 'admin',
                    password: newCameraPass,
                    ...(addFarmId ? { farm_id: addFarmId } : {}),
                });
            setNewCameraName('');
            setNewCameraUrl('');
            setNewCameraPass('');
            closeAddModal();
            loadCameras();
        } catch (e: any) {
            AppAlert.alert('ผิดพลาด', e.message);
        } finally {
            setIsAdding(false);
        }
    };

    const handleDeleteCamera = (id: number) => {
        AppAlert.alert('ลบกล้อง', 'ยืนยันการลบกล้องนี้?', [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ลบ', style: 'destructive',
                onPress: async () => {
                    try {
                        await deleteCamera(id);
                        if (selectedCamera?.id === id) setSelectedCamera(null);
                        loadCameras();
                    } catch (e: any) {
                        AppAlert.alert('ผิดพลาด', e.message);
                    }
                }
            }
        ]);
    };

    const handleDeleteHistory = (id: number) => {
        const record = history.find(h => h.id === id) ?? (result?.record.id === id ? result.record : null);
        const plantText = plantTextOf(record);
        AppAlert.alert('ลบผลวิเคราะห์', plantText
            ? `ลบผลครั้งนี้ออกจากประวัติกล้อง และจากหน้าการเจริญเติบโตของ ${plantText}`
            : 'ลบผลครั้งนี้ออกจากประวัติกล้อง', [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ลบ', style: 'destructive',
                onPress: async () => {
                    try {
                        await apiDeleteAnalysis(id);
                        setResult(prev => (prev?.record.id === id ? null : prev));
                        setHistory(prev => prev.filter(h => h.id !== id));
                    } catch (e: any) {
                        AppAlert.alert('ผิดพลาด', e.message);
                    }
                }
            }
        ]);
    };

    const handleClearHistory = () => {
        if (!selectedCamera || history.length === 0) return;
        AppAlert.alert('ลบประวัติทั้งหมด', `ลบผลวิเคราะห์ทั้ง ${history.length} รายการของกล้อง ${selectedCamera.name}\nรวมถึงรายการที่อยู่ในหน้าการเจริญเติบโตของต้นที่ผูกไว้`, [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ลบทั้งหมด', style: 'destructive', onPress: async () => {
                    try {
                        setIsLoadingHistory(true);
                        for (const item of history) await apiDeleteAnalysis(item.id);
                    } catch (e: any) {
                        AppAlert.alert('ลบไม่ครบ', e?.message || 'ลองใหม่อีกครั้ง');
                    } finally {
                        loadHistory(selectedCamera.id);
                    }
                },
            },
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
                    title="กล้องในฟาร์ม"
                    subtitle={`${cameras.length}/${MAX_CAMERAS} กล้อง · แตะจอเพื่อดูกล้องนั้น`}
                    showBack={!isTab}
                    rightAction={
                        <TouchableOpacity style={s.addBtn} onPress={openAddNew}>
                            <AppIcon name="add" size={24} color={theme.colors.primary} />
                        </TouchableOpacity>
                    }
                />

                <ScrollView
                    contentContainerStyle={{ padding: scale(16), paddingBottom: bottomSpace }}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl refreshing={isRefreshing} onRefresh={() => loadCameras(true)} tintColor={theme.colors.primary} />
                    }
                >
                    {/* จอแบ่ง 4 ช่อง แตะช่องไหนเปิดกล้องนั้น */}
                    <View style={cc.monitor}>
                        {Array.from({ length: MAX_CAMERAS }, (_, i) => {
                            const cam = cameras[i] ?? null;
                            return (
                                <CctvTile
                                    key={cam ? cam.id : `empty-${i}`}
                                    cam={cam}
                                    index={i}
                                    onPress={() => {
                                        if (!cam) openAddNew();
                                        else if (cam.status !== 'active') openConnect(cam);
                                        else handleSelectCamera(cam);
                                    }}
                                />
                            );
                        })}
                    </View>

                    {/* กล้องแต่ละตัว: เชื่อมต่อ ดูภาพสด รายละเอียด และประวัติ (ตั้งเวลาถ่ายอยู่ที่หน้าฟาร์มของฉัน) */}
                    <Text style={cc.sectionTitle}>กล้องในฟาร์ม</Text>
                    {cameras.length === 0 && (
                        <Text style={cc.rowSub}>ยังไม่มีกล้อง กดช่องจอหรือปุ่ม + เพื่อเพิ่มกล้อง</Text>
                    )}
                    {cameras.slice(0, MAX_CAMERAS).map((cam, i) => {
                        const online = cam.status === 'active';
                        return (
                            <View key={cam.id} style={cc.row}>
                                <View style={[cc.chBadge, !online && cc.chBadgeOff]}>
                                    <Text style={[cc.chBadgeText, !online && { color: '#64748B' }]}>CH{i + 1}</Text>
                                </View>
                                <TouchableOpacity
                                    style={{ flex: 1, minWidth: 0 }}
                                    activeOpacity={0.7}
                                    onPress={() => (online ? handleSelectCamera(cam) : openConnect(cam))}
                                >
                                    <Text style={cc.rowName} numberOfLines={1}>{cam.name}</Text>
                                    <Text style={cc.rowSub} numberOfLines={1}>
                                        {online ? 'ออนไลน์ · ดูภาพสดและประวัติการถ่าย' : 'ออฟไลน์ · ยังไม่ได้เชื่อมกล้อง'}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[cc.rowBtn, !online && cc.rowBtnOff]}
                                    activeOpacity={0.8}
                                    onPress={() => (online ? handleSelectCamera(cam) : openConnect(cam))}
                                >
                                    <AppIcon
                                        name={online ? 'videocam-outline' : 'add-circle-outline'}
                                        size={moderateScale(14)}
                                        color={online ? theme.colors.primary : '#64748B'}
                                    />
                                    <Text style={[cc.rowBtnText, !online && { color: '#64748B' }]}>
                                        {online ? 'ดูรายละเอียด' : 'เชื่อมกล้อง'}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => handleDeleteCamera(cam.id)} style={cc.trash} hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}>
                                    <AppIcon name="trash-outline" size={moderateScale(16)} color="#B0B8C1" />
                                </TouchableOpacity>
                            </View>
                        );
                    })}
                </ScrollView>

                {/* Modal เพิ่มกล้อง */}
                <Modal visible={isAddModalVisible} animationType="slide" transparent statusBarTranslucent navigationBarTranslucent>
                    {/* ดันกล่องขึ้นตามคีย์บอร์ด ไม่งั้นช่องพิมพ์โดนบัง */}
                    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
                    <View style={s.modalOverlay}>
                        <View style={[s.modalBox, { paddingBottom: insets.bottom + verticalScale(20) }]}>
                            <View style={s.modalHeader}>
                                <Text style={s.modalTitle}>{connectTarget ? `เชื่อมกล้อง ${connectTarget.name}` : 'เพิ่มแปลง (เชื่อมกล้อง)'}</Text>
                                <TouchableOpacity onPress={closeAddModal}>
                                    <AppIcon name="close" size={24} color="#666" />
                                </TouchableOpacity>
                            </View>
                            <TextInput
                                style={s.input}
                                placeholder="ชื่อแปลง (เช่น แปลงผักสลัด A)"
                                value={newCameraName}
                                onChangeText={setNewCameraName}
                            />
                            <TextInput
                                style={s.input}
                                placeholder="IP หรือโดเมนกล้อง เช่น 183.88.72.142:8081"
                                value={newCameraUrl}
                                onChangeText={setNewCameraUrl}
                                autoCapitalize="none"
                                autoCorrect={false}
                                keyboardType="url"
                            />
                            <TextInput
                                style={s.input}
                                placeholder="ชื่อผู้ใช้กล้อง (ปกติ admin)"
                                value={newCameraUser}
                                onChangeText={setNewCameraUser}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                            <TextInput
                                style={s.input}
                                placeholder="รหัสผ่านกล้อง"
                                value={newCameraPass}
                                onChangeText={setNewCameraPass}
                                autoCapitalize="none"
                                autoCorrect={false}
                                secureTextEntry
                            />
                            <View style={s.modalBtns}>
                                <AppButton
                                    title="ยกเลิก"
                                    variant="ghost"
                                    onPress={closeAddModal}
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
                    </KeyboardAvoidingView>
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
                        <AppIcon name="refresh" size={20} color={theme.colors.primary} />
                    </TouchableOpacity>
                }
            />

            <FlatList
                contentContainerStyle={{ paddingBottom: bottomSpace }}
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
                                        : <AppIcon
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

                        {/* กล้อง 1 ตัว = แปลง 1 แปลง ผลทุกครั้งเข้ากราฟการเติบโตของทั้งแปลง */}
                        <View style={s.linkCard}>
                            <Text style={s.linkTitle}>ผลวิเคราะห์จากกล้องนี้บันทึกเข้า</Text>
                            <View style={s.linkRow}>
                                <View style={s.linkIcon}>
                                    <AppIcon name="farm" size={moderateScale(18)} color={theme.colors.primary} />
                                </View>
                                <View style={{ flex: 1, minWidth: 0 }}>
                                    <Text style={s.linkName} numberOfLines={1}>แปลง {selectedCamera.name} (ทั้งแปลง)</Text>
                                    <Text style={s.linkHint} numberOfLines={2}>
                                        ดูกราฟการเติบโตของทั้งแปลงได้ที่แท็บการเติบโต ผลที่ไม่พบผักในภาพจะไม่นำเข้ากราฟ
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* หัวประวัติ */}
                        <View style={s.histHeader}>
                            <Text style={s.histTitle}>ประวัติการวิเคราะห์ {history.length > 0 ? `(${history.length})` : ''}</Text>
                            {isLoadingHistory
                                ? <ActivityIndicator size="small" color={theme.colors.primary} />
                                : history.length > 0 && (
                                    <TouchableOpacity style={s.histClear} onPress={handleClearHistory}>
                                        <AppIcon name="trash-outline" size={moderateScale(13)} color="#D32F2F" />
                                        <Text style={s.histClearText}>ลบทั้งหมด</Text>
                                    </TouchableOpacity>
                                )}
                        </View>
                        {history.length > 0 && <Text style={s.histSub}>แตะรายการเพื่อดูผลเต็ม · ใหม่สุดอยู่บน</Text>}
                    </View>
                }
                data={history}
                keyExtractor={item => item.id.toString()}
                renderItem={({ item }) => {
                    const badge = healthBadge(item.health_status);
                    const uri = analysisImageUri(item);
                    const src = sourceLabel(item.source);
                    const plant = plantById(item.plant_id);
                    return (
                        <TouchableOpacity style={s.histCard} activeOpacity={0.8} onPress={() => setResult({ record: item, fresh: false })}>
                            <View style={s.histThumb}>
                                {uri
                                    ? <Image source={{ uri }} style={s.histThumbImg} resizeMode="cover" />
                                    : <AppIcon name="image" size={moderateScale(22)} color="#B0B8C1" />}
                            </View>
                            <View style={s.histBody}>
                                <View style={s.histTop}>
                                    <View style={[s.histBadge, { backgroundColor: badge.bg }]}>
                                        <Text style={[s.histBadgeText, { color: badge.color }]}>{badge.text}</Text>
                                    </View>
                                    <Text style={s.histTime} numberOfLines={1}>{formatDate(item.timestamp)}</Text>
                                    <TouchableOpacity style={s.histDelete} onPress={() => handleDeleteHistory(item.id)} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                                        <AppIcon name="trash-outline" size={moderateScale(14)} color="#D32F2F" />
                                    </TouchableOpacity>
                                </View>
                                {!!item.diagnosis_summary && (
                                    <Text style={s.histSummary} numberOfLines={2}>{cleanAiText(item.diagnosis_summary)}</Text>
                                )}
                                <View style={s.histMeta}>
                                    <View style={s.histChip}>
                                        <AppIcon name={src.icon} size={moderateScale(11)} color="#64748B" />
                                        <Text style={s.histChipText}>{src.text}</Text>
                                    </View>
                                    {plant && (
                                        <View style={[s.histChip, s.histChipPlant]}>
                                            <AppIcon name="leaf" size={moderateScale(11)} color="#2E7D32" />
                                            <Text style={[s.histChipText, s.histChipPlantText]}>{plantCode(plant.id)}</Text>
                                        </View>
                                    )}
                                    <Text style={[s.histChipText, { color: '#94A3B8', alignSelf: 'center' }]}>{formatRelative(item.timestamp)}</Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    );
                }}
                ListEmptyComponent={
                    !isLoadingHistory ? (
                        <View style={s.histEmpty}>
                            <AppIcon name="clipboard-text-off-outline" size={moderateScale(30)} color="#B0B8C1" />
                            <Text style={s.histEmptyTitle}>ยังไม่มีผลวิเคราะห์จากกล้องนี้</Text>
                            <Text style={s.histEmptyText}>กดปุ่ม "วิเคราะห์" ด้านบน หรือตั้งเวลาถ่ายได้ที่หน้าฟาร์มของฉัน</Text>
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
                            <AppIcon name="sparkles-outline" size={moderateScale(18)} color={highQuality ? '#86EFAC' : '#fff'} />
                            <Text style={s.fullscreenBtnText}>{highQuality ? 'HD' : 'ปกติ'}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={s.fullscreenBtn} onPress={analyzeWithAi} disabled={isAnalyzing}>
                            {isAnalyzing
                                ? <ActivityIndicator size="small" color="#fff" />
                                : <AppIcon name="scan-outline" size={moderateScale(18)} color="#fff" />
                            }
                            <Text style={s.fullscreenBtnText}>{isAnalyzing ? 'กำลังอ่าน' : 'วิเคราะห์'}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={s.fullscreenBtn} onPress={toggleFill}>
                            <AppIcon
                                name={fillScreen ? 'scan-outline' : 'resize-outline'}
                                size={moderateScale(18)}
                                color={fillScreen ? '#86EFAC' : '#fff'}
                            />
                            <Text style={s.fullscreenBtnText}>{fillScreen ? 'เต็มจอ' : 'พอดีจอ'}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={s.fullscreenBtn} onPress={handleRefreshLive}>
                            <AppIcon name="refresh-outline" size={moderateScale(18)} color="#fff" />
                            <Text style={s.fullscreenBtnText}>รีเฟรช</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={[s.fullscreenBtn, s.fullscreenClose]} onPress={closeFullscreen}>
                            <AppIcon name="contract-outline" size={moderateScale(18)} color="#fff" />
                            <Text style={s.fullscreenBtnText}>ย่อ</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            <CameraResultSheet
                visible={!!result && !viewerUri}
                record={result?.record ?? null}
                fresh={result?.fresh}
                cameraName={selectedCamera.name}
                plantText={plantTextOf(result?.record)}
                onClose={() => setResult(null)}
                onDelete={record => handleDeleteHistory(record.id)}
                onPressImage={uri => setViewerUri(uri)}
            />

            <ImageViewer
                visible={!!viewerUri}
                images={viewerUri ? [{ uri: viewerUri }] : []}
                onClose={() => setViewerUri(null)}
            />

        </View>
    );
};

export default MonitorLiveScreen;

const cc = StyleSheet.create({
    // กรอบจอแบบ CCTV พื้นเข้ม แบ่ง 4 ช่อง
    monitor: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: scale(4),
        padding: scale(4),
        backgroundColor: '#0F172A',
        borderRadius: scale(14),
        marginBottom: verticalScale(20),
    },
    tile: {
        width: '48%',
        flexGrow: 1,
        aspectRatio: 16 / 10,
        backgroundColor: '#1E293B',
        borderRadius: scale(9),
        overflow: 'hidden',
    },
    tileImg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    tileCenter: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
    noSignal: { color: '#94A3B8', fontSize: fontScale(10.5), fontWeight: '700', marginTop: verticalScale(4) },
    tileHint: { color: '#64748B', fontSize: fontScale(9), marginTop: verticalScale(2) },
    tileTop: {
        position: 'absolute', top: scale(6), left: scale(6), right: scale(6),
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    },
    ch: {
        color: '#fff', fontSize: fontScale(9), fontWeight: 'bold',
        backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: scale(5), paddingVertical: 1, borderRadius: scale(4),
    },
    statePill: {
        flexDirection: 'row', alignItems: 'center', gap: scale(3),
        backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: scale(5), paddingVertical: 1, borderRadius: scale(4),
    },
    stateDot: { width: scale(5), height: scale(5), borderRadius: scale(3) },
    stateText: { color: '#fff', fontSize: fontScale(8.5), fontWeight: 'bold' },
    tileName: {
        position: 'absolute', left: scale(6), right: scale(6), bottom: scale(5),
        color: '#fff', fontSize: fontScale(9.5), fontWeight: '700',
        textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 3,
    },

    sectionTitle: { fontSize: fontScale(14), fontWeight: 'bold', color: '#1A1A2E', marginBottom: verticalScale(10) },
    row: {
        flexDirection: 'row', alignItems: 'center', gap: scale(10),
        backgroundColor: '#F8FAFC', borderRadius: scale(12),
        paddingVertical: verticalScale(10), paddingHorizontal: scale(12),
        marginBottom: verticalScale(8),
    },
    chBadge: {
        width: scale(36), height: scale(36), borderRadius: scale(10),
        backgroundColor: theme.colors.softGreen, justifyContent: 'center', alignItems: 'center',
    },
    chBadgeOff: { backgroundColor: '#EEF1F4' },
    chBadgeText: { fontSize: fontScale(10), fontWeight: 'bold', color: theme.colors.primary },
    rowName: { fontSize: fontScale(12.5), fontWeight: 'bold', color: '#1A1A2E' },
    rowSub: { fontSize: fontScale(10), color: '#64748B', marginTop: 1 },
    rowNext: { fontSize: fontScale(9.5), color: theme.colors.primary, marginTop: 1, fontWeight: '600' },
    rowBtn: {
        flexDirection: 'row', alignItems: 'center', gap: scale(4),
        backgroundColor: theme.colors.softGreen, borderRadius: scale(9),
        paddingHorizontal: scale(9), paddingVertical: verticalScale(6),
    },
    rowBtnOff: { backgroundColor: '#EEF1F4' },
    rowBtnText: { fontSize: fontScale(10.5), fontWeight: '700', color: theme.colors.primary },
    trash: { paddingLeft: scale(2) },
});
