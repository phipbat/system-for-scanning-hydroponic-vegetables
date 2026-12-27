// แท็บฟาร์ม: ฟาร์ม -> แปลง -> หน้าแปลง
// กล้อง 1 ตัว = แปลง 1 แปลง ผลถ่าย/วิเคราะห์จากกล้องเป็นของ "ทั้งแปลง" และต่อกันเป็นกราฟการเติบโตของแปลงนั้น
// หน้าแปลงรวมกล้องสด การตั้งเวลาถ่าย กราฟ ตาราง และประวัติการถ่ายไว้ที่เดียว
// (ผักรายต้น P-xxxx และการสแกนเดี่ยวด้วยมือถือ อยู่ในแท็บวิเคราะห์)
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
    View, TouchableOpacity, Image, Modal, StatusBar, ScrollView, RefreshControl,
    KeyboardAvoidingView, BackHandler, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TextInput from '../components/CustomTextInput';
import Text from '../components/CustomText';
import AppButton from '../components/AppButton';
import AppIcon from '../components/AppIcon';
import ActionBar from '../components/ActionBar';
import ImageViewer, { ViewerImage } from '../components/ImageViewer';
import LeafColorScatter, { parseLeafColors } from '../components/LeafColorScatter';
import MeasureRow, { measuresFromAnalysis } from '../components/MeasureRow';
import LiveView from '../components/camera/LiveView';
import ScheduleSheet from '../components/camera/ScheduleSheet';
import {
    MiniStat, GrowthChartCard, METRICS, num, fmt, imagesOf, isNoVegetable,
} from '../components/growth/GrowthParts';
import { HEALTH_META, healthKeyOf } from '../utils/health';
import { formatDate, formatRelative, formatShortDateTime } from '../utils/format';
import { sourceLabel } from '../utils/analysisSource';
import { growthStyles as styles } from '../styles/growthStyles';
import { scale, verticalScale, moderateScale, fontScale, screenWidth } from '../utils/responsive';
import { theme } from '../styles/theme';
import { useTabBarSpace } from '../utils/tabBarSpace';
import {
    API_BASE_URL,
    fetchFarms, createFarm, updateFarm, deleteFarm, FarmRecord,
    fetchCameras, fetchCameraAlerts, analyzeCameraNow, apiDeleteAnalysis, parseCameraTimes,
    CameraRecord, CameraAnalysisRecord,
} from '../services/api';
import { AppAlert } from '../components/AppAlert';
import { cleanAiText } from '../utils/cleanAiText';

const NO_VEG_META = { text: 'ไม่พบผัก', color: '#B45309', bg: '#FFF3E0' };
const metaOf = (a: CameraAnalysisRecord) => (isNoVegetable(a) ? NO_VEG_META : HEALTH_META[healthKeyOf(a.health_status)]);

/** "วันนี้ 12:10 น." / "พรุ่งนี้ 08:00 น." */
const nextRunText = (iso?: string | null) => {
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '-';
    const clock = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} น.`;
    return `${d.toDateString() === new Date().toDateString() ? 'วันนี้' : 'พรุ่งนี้'} ${clock}`;
};

const GrowthScreen: React.FC = ({ navigation }: any) => {
    const insets = useSafeAreaInsets();
    const bottomSpace = useTabBarSpace();

    const [farms, setFarms] = useState<FarmRecord[]>([]);
    const [plots, setPlots] = useState<CameraRecord[]>([]);
    const [analyses, setAnalyses] = useState<CameraAnalysisRecord[]>([]);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [tick, setTick] = useState(Date.now());
    // โหลดรอบแรกเสร็จหรือยัง ก่อนนั้นไม่แสดงอะไร กันหน้ารายการฟาร์มแวบขึ้นมาก่อนเด้งเข้าฟาร์ม
    const [loaded, setLoaded] = useState(false);

    const [farmId, setFarmId] = useState<number | null>(null);
    const [plotId, setPlotId] = useState<number | null>(null);
    // แปลงที่กำลังตั้งเวลาถ่าย (ตั้งในหน้านี้เลย ไม่ต้องไปหน้ากล้อง)
    const [schedulePlot, setSchedulePlot] = useState<CameraRecord | null>(null);
    // มีฟาร์มเดียวก็เปิดฟาร์มนั้นให้เลย ทำแค่ครั้งแรกที่เข้าหน้า
    const autoOpened = useRef(false);

    const [farmModal, setFarmModal] = useState<{ mode: 'create' | 'edit'; id?: number } | null>(null);
    const [farmName, setFarmName] = useState('');
    const [farmLocation, setFarmLocation] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [viewer, setViewer] = useState<{ images: ViewerImage[]; index: number } | null>(null);

    const farm = farms.find(f => f.id === farmId) ?? null;
    const plot = plots.find(c => c.id === plotId) ?? null;

    // แปลงของฟาร์ม แปลงเก่าที่ยังไม่มีฟาร์ม หรือมีฟาร์มเดียว ให้นับเป็นของฟาร์มแรก
    const plotsOf = useCallback(
        (id: number | null) => (!id || farms.length <= 1
            ? plots
            : plots.filter(c => Number(c.farm_id) === id || (c.farm_id == null && farms[0]?.id === id))),
        [plots, farms],
    );
    const analysesOfPlot = useCallback(
        (id: number) => analyses.filter(a => Number(a.camera_id) === id),
        [analyses],
    );

    const farmPlots = useMemo(() => plotsOf(farmId), [plotsOf, farmId]);
    const farmAnalyses = useMemo(() => {
        const ids = new Set(farmPlots.map(c => c.id));
        return analyses.filter(a => ids.has(Number(a.camera_id)));
    }, [analyses, farmPlots]);

    // ---------- โหลดข้อมูล ----------
    const loadAll = useCallback(async (showLoading = true) => {
        try {
            if (showLoading) setIsRefreshing(true);
            const [farmList, cameraList, analysisList] = await Promise.all([
                fetchFarms(),
                fetchCameras().catch(() => [] as CameraRecord[]),
                fetchCameraAlerts().catch(() => [] as CameraAnalysisRecord[]),
            ]);
            setFarms(farmList);
            setPlots(cameraList);
            // แท็บนี้ใช้เฉพาะผลจากกล้อง (ทั้งแปลง) สแกนเดี่ยวด้วยมือถืออยู่แท็บวิเคราะห์
            setAnalyses(analysisList.filter(a => a.camera_id != null));
            // เปลี่ยน URL ภาพกล้องเฉพาะตอนดึงรีเฟรชเอง หรือภาพเก่าเกิน 2 นาที
            // เดิมเปลี่ยนทุกครั้งที่เข้าหน้า ภาพทุกช่องจึงว่างแล้วโหลดใหม่ ดูกระพริบ
            setTick(prev => (showLoading || Date.now() - prev > 120000 ? Date.now() : prev));
            if (!autoOpened.current) {
                autoOpened.current = true;
                if (farmList.length === 1) setFarmId(farmList[0].id);
            }
        } catch (e) {
            console.error('โหลดข้อมูลแปลงไม่สำเร็จ:', e);
        } finally {
            if (showLoading) setIsRefreshing(false);
            setLoaded(true);
        }
    }, []);

    useFocusEffect(useCallback(() => {
        loadAll(false);
        // เปิดหน้านี้ค้างไว้ ผลรอบใหม่ (เช่นรอบตั้งเวลา) จะเข้าแดชบอร์ดเองทุก 30 วินาที
        const timer = setInterval(() => loadAll(false), 30000);
        return () => clearInterval(timer);
    }, [loadAll]));

    // ปุ่มย้อนกลับของ Android ถอยทีละระดับ แปลง -> ฟาร์ม -> รายการฟาร์ม
    useFocusEffect(
        useCallback(() => {
            const sub = BackHandler.addEventListener('hardwareBackPress', () => {
                if (plotId !== null) { setPlotId(null); return true; }
                if (farmId !== null && farms.length > 1) { setFarmId(null); return true; }
                return false;
            });
            return () => sub.remove();
        }, [plotId, farmId, farms.length]),
    );

    // ---------- ฟาร์ม ----------
    const openFarmModal = (mode: 'create' | 'edit', target?: FarmRecord) => {
        setFarmName(target?.name ?? '');
        setFarmLocation(target?.location ?? '');
        setFarmModal({ mode, id: target?.id });
    };

    const saveFarm = async () => {
        const name = farmName.trim();
        if (!name || isSaving || !farmModal) return;
        try {
            setIsSaving(true);
            const body = { name, location: farmLocation.trim() || null };
            if (farmModal.mode === 'create') {
                const created = await createFarm(body);
                if (created?.id) setFarmId(Number(created.id));
            } else if (farmModal.id) {
                await updateFarm(farmModal.id, body);
            }
            setFarmModal(null);
            loadAll(false);
        } catch (e: any) {
            AppAlert.alert('บันทึกฟาร์มไม่สำเร็จ', e?.message || 'ลองใหม่อีกครั้ง');
        } finally {
            setIsSaving(false);
        }
    };

    const removeFarm = (target: FarmRecord) => {
        if (farms.length <= 1) {
            AppAlert.alert('ลบไม่ได้', 'ต้องมีอย่างน้อย 1 ฟาร์ม');
            return;
        }
        AppAlert.alert('ลบฟาร์ม', `ลบ "${target.name}"?\nแปลงและผลวิเคราะห์ในฟาร์มนี้จะย้ายไปฟาร์มแรกที่เหลือ ไม่มีข้อมูลหาย`, [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ลบ', style: 'destructive', onPress: async () => {
                    try {
                        await deleteFarm(target.id);
                        if (farmId === target.id) setFarmId(null);
                        loadAll(false);
                    } catch (e: any) {
                        AppAlert.alert('ลบไม่สำเร็จ', e?.message || 'ลองใหม่อีกครั้ง');
                    }
                },
            },
        ]);
    };

    // ---------- แปลง ----------
    const addPlot = () => navigation.navigate('LiveCamera', { add: true, ...(farmId ? { farmId } : {}) });

    const analyzeNow = async () => {
        if (!plot || isAnalyzing) return;
        try {
            setIsAnalyzing(true);
            const record = await analyzeCameraNow(plot.id);
            await loadAll(false);
            // แสดงผลเต็มแบบหน้าวินิจฉัย ผลถูกบันทึกไว้ในไทม์ไลน์ของแปลงนี้ และเข้าแดชบอร์ดหน้าหลักแล้ว
            if (record) navigation.navigate('HistoryDetail', { analysis: record, analysisId: record.id, plotName: plot.name });
        } catch (e: any) {
            AppAlert.alert('วิเคราะห์ไม่สำเร็จ', e?.message || 'ดึงภาพจากกล้องไม่ได้ ตรวจว่ากล้องออนไลน์อยู่แล้วลองใหม่');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const removeEntry = (id: number) => {
        AppAlert.alert('ลบผลวิเคราะห์', 'ต้องการลบผลรอบนี้ออกจากประวัติของแปลงใช่หรือไม่?', [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ลบ', style: 'destructive', onPress: async () => {
                    try {
                        await apiDeleteAnalysis(id);
                        loadAll(false);
                    } catch (e: any) {
                        AppAlert.alert('ลบไม่สำเร็จ', e?.message || 'ลองใหม่อีกครั้ง');
                    }
                },
            },
        ]);
    };

    const refresh = (
        <RefreshControl refreshing={isRefreshing} onRefresh={() => loadAll()} tintColor={theme.colors.primary} colors={[theme.colors.primary]} />
    );
    const contentStyle = [styles.content, { paddingBottom: bottomSpace }];

    // ================= VIEW 3: หน้าแปลง =================
    const renderPlot = (p: CameraRecord) => {
        const all = analysesOfPlot(p.id);
        // กราฟและค่าวัดใช้เฉพาะรอบที่เห็นผักจริง
        const valid = all.filter(a => !isNoVegetable(a));
        const latest = all[0];
        const latestValid = valid[0];
        const first = all[all.length - 1];
        const meta = latest ? metaOf(latest) : null;
        const days = first && latest
            ? Math.max(1, Math.round((+new Date(latest.timestamp) - +new Date(first.timestamp)) / 86400000) + 1)
            : 0;
        const times = parseCameraTimes(p.auto_times);
        const colors = latestValid ? parseLeafColors(latestValid) : [];

        return (
            <ScrollView contentContainerStyle={contentStyle} refreshControl={refresh} showsVerticalScrollIndicator={false}>
                {/* กล้องของแปลง ภาพสดเต็มความกว้างจอ ขอบเหลี่ยม แบบเดียวกับหน้ากล้อง */}
                <View style={styles.card}>
                    <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('LiveCamera', { cameraId: p.id })}>
                        {p.status === 'active' ? (
                            <>
                                <LiveView cameraId={p.id} style={local.liveFull} reloadKey={tick} />
                                <View style={local.liveTag}>
                                    <View style={local.liveDot} />
                                    <Text style={local.liveText}>LIVE</Text>
                                </View>
                            </>
                        ) : (
                            <View style={[local.liveFull, local.offlineBox]}>
                                <AppIcon name="videocam-off-outline" size={moderateScale(26)} color="#94A3B8" />
                                <Text style={local.offlineText}>กล้องออฟไลน์ · ยังไม่ได้เชื่อมต่อ</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                    <View style={[styles.cameraRow, { marginTop: verticalScale(10) }]}>
                        <View style={[styles.cameraDot, { backgroundColor: p.status === 'active' ? '#2E7D32' : '#94A3B8' }]} />
                        <Text style={[styles.cameraName, { flex: 1 }]} numberOfLines={1}>แปลง {p.name}</Text>
                        {meta && (
                            <View style={[styles.badge, { backgroundColor: meta.bg }]}>
                                <Text style={[styles.badgeText, { color: meta.color }]}>{meta.text}</Text>
                            </View>
                        )}
                    </View>
                    <View style={styles.heroStats}>
                        <MiniStat label="วิเคราะห์แล้ว" value={`${all.length} ครั้ง`} />
                        <MiniStat label="ติดตามมา" value={days ? `${days} วัน` : '-'} />
                        <MiniStat label="รอบถัดไป" value={nextRunText(p.next_run_at)} />
                    </View>
                    {/* ปุ่มขนาดเล็ก ไม่กินพื้นที่ */}
                    <View style={local.actionRow}>
                        <TouchableOpacity
                            style={[local.actionBtn, local.actionGhost]}
                            activeOpacity={0.8}
                            onPress={() => setSchedulePlot(p)}
                        >
                            <AppIcon name="alarm-outline" size={moderateScale(14)} color={theme.colors.primary} />
                            <Text style={[local.actionText, { color: theme.colors.primary }]}>ตั้งเวลาถ่าย</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[local.actionBtn, local.actionPrimary, isAnalyzing && { opacity: 0.7 }]}
                            activeOpacity={0.8}
                            onPress={analyzeNow}
                            disabled={isAnalyzing}
                        >
                            {isAnalyzing
                                ? <ActivityIndicator size="small" color="#fff" />
                                : <AppIcon name="scan-outline" size={moderateScale(14)} color="#fff" />}
                            <Text style={[local.actionText, { color: '#fff' }]}>{isAnalyzing ? 'กำลังวิเคราะห์...' : 'วิเคราะห์ทั้งแปลง'}</Text>
                        </TouchableOpacity>
                    </View>
                    <Text style={[styles.note, { marginTop: verticalScale(8) }]}>
                        {times.length > 0
                            ? `ถ่ายและวิเคราะห์อัตโนมัติทุกวัน ${times.join(' · ')} น. แจ้งผลเข้า LINE ทุกรอบ`
                            : 'ยังไม่ได้ตั้งเวลาถ่าย ตั้งเวลาไว้ ระบบจะถ่ายทั้งแปลง วิเคราะห์ และแจ้งผลเข้า LINE ให้เอง'}
                    </Text>
                </View>

                {/* แดชบอร์ดแสดงไว้ตลอด ยังไม่มีผลก็เห็นโครง ผลเข้ามาแล้วค่าจะขึ้นเอง */}
                {valid.length === 0 && (
                    <Text style={[styles.note, { marginBottom: verticalScale(10) }]}>
                        ยังไม่มีผลวิเคราะห์ของแปลงนี้ กดวิเคราะห์ทั้งแปลง หรือตั้งเวลาถ่าย ค่าในแดชบอร์ดด้านล่างจะขึ้นเองเมื่อมีผลเข้ามา
                    </Text>
                )}
                <>
                        <MeasureRow values={measuresFromAnalysis(latestValid)} title="ค่าเฉลี่ยต่อต้นในแปลง (ล่าสุด)" />
                        <GrowthChartCard analyses={valid} subject="แปลงนี้" />

                        <View style={styles.card}>
                            <View style={styles.cardHeader}>
                                <Text style={styles.cardTitle}>ตารางการเติบโตทั้งแปลง</Text>
                                <Text style={styles.cardHint}>เลื่อนซ้าย-ขวา</Text>
                            </View>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                <View>
                                    <View style={styles.tableHeadRow}>
                                        <Text style={styles.tableHeadCellDate}>วันที่</Text>
                                        <Text style={styles.tableHeadCell}>สูง ซม.</Text>
                                        <Text style={styles.tableHeadCell}>พุ่ม ซม.</Text>
                                        <Text style={styles.tableHeadCell}>ใบ ซม.</Text>
                                        <Text style={styles.tableHeadCell}>จำนวนใบ</Text>
                                        <Text style={styles.tableHeadCell}>น้ำหนัก ก.</Text>
                                        <Text style={styles.tableHeadCell}>เหลือง %</Text>
                                    </View>
                                    {valid.length === 0 && (
                                        <View style={styles.tableRow}>
                                            <Text style={[styles.tableCellDate, { color: '#94A3B8' }]}>รอผลวิเคราะห์รอบแรก</Text>
                                        </View>
                                    )}
                                    {valid.map(item => (
                                        <View key={item.id} style={styles.tableRow}>
                                            <View style={[styles.tableHeadCellDate, { flexDirection: 'row', alignItems: 'center' }]}>
                                                <View style={[styles.tableDot, { backgroundColor: metaOf(item).color }]} />
                                                <Text style={styles.tableCellDate}>{formatShortDateTime(item.timestamp)}</Text>
                                            </View>
                                            <Text style={styles.tableCell}>{fmt(num(item.plant_height))}</Text>
                                            <Text style={styles.tableCell}>{fmt(num(item.canopy_width))}</Text>
                                            <Text style={styles.tableCell}>{fmt(num(item.leaf_width))}</Text>
                                            <Text style={styles.tableCell}>{fmt(num(item.leaf_count), 0)}</Text>
                                            <Text style={styles.tableCell}>{fmt(num(item.fresh_weight_with_root))}</Text>
                                            <Text style={styles.tableCell}>{fmt(METRICS[5].pick(item))}</Text>
                                        </View>
                                    ))}
                                </View>
                            </ScrollView>
                        </View>

                        <View style={styles.card}>
                            <View style={styles.cardHeader}>
                                <Text style={styles.cardTitle}>สีใบของทั้งแปลง (ล่าสุด)</Text>
                            </View>
                            {colors.length > 0
                                ? <LeafColorScatter colors={colors} />
                                : <Text style={styles.note}>ยังไม่มีข้อมูลสีใบ จะแสดงเมื่อมีผลวิเคราะห์เข้ามา</Text>}
                        </View>
                </>

                {/* ประวัติการถ่ายของแปลง แตะรายการเพื่อดูผลเต็ม */}
                {all.length > 0 && <Text style={styles.sectionTitle}>ประวัติการถ่ายของแปลง</Text>}
                {all.map((item, index) => {
                    const m = metaOf(item);
                    const pics = imagesOf(item);
                    return (
                        <View key={item.id} style={styles.timelineItem}>
                            <View style={styles.timelineLeft}>
                                <View style={[styles.timelineDot, index === 0 && { backgroundColor: theme.colors.primary }]} />
                                {index < all.length - 1 && <View style={styles.timelineLine} />}
                            </View>
                            <TouchableOpacity activeOpacity={0.85} style={styles.timelineCard} onPress={() => navigation.navigate('HistoryDetail', { analysis: item, analysisId: item.id, plotName: plot?.name })}>
                                <View style={styles.timelineTop}>
                                    <View style={[styles.badge, { backgroundColor: m.bg }]}>
                                        <Text style={[styles.badgeText, { color: m.color }]}>{m.text}</Text>
                                    </View>
                                    <Text style={styles.timelineDate} numberOfLines={1}>
                                        {formatShortDateTime(item.timestamp)} · {sourceLabel(item.source).text}
                                    </Text>
                                    <TouchableOpacity onPress={() => removeEntry(item.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                        <AppIcon name="trash-outline" size={moderateScale(15)} color="#B0B8C1" />
                                    </TouchableOpacity>
                                </View>
                                {pics.length > 0 && (
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.timelineImages}>
                                        {pics.map((uri, i) => (
                                            <TouchableOpacity key={uri} activeOpacity={0.85} onPress={() => setViewer({ images: pics.map(u => ({ uri: u })), index: i })}>
                                                <Image source={{ uri }} style={styles.timelineImage} resizeMode="cover" />
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>
                                )}
                                {!!item.diagnosis_summary && (
                                    <Text style={styles.timelineSummary} numberOfLines={3}>{cleanAiText(item.diagnosis_summary)}</Text>
                                )}
                                {!isNoVegetable(item) && (
                                    <View style={styles.timelineMetrics}>
                                        {num(item.plant_height) != null && <View style={styles.chip}><Text style={styles.chipText}>สูง {fmt(num(item.plant_height))} ซม.</Text></View>}
                                        {num(item.canopy_width) != null && <View style={styles.chip}><Text style={styles.chipText}>พุ่ม {fmt(num(item.canopy_width))} ซม.</Text></View>}
                                        {num(item.leaf_count) != null && <View style={styles.chip}><Text style={styles.chipText}>{fmt(num(item.leaf_count), 0)} ใบ</Text></View>}
                                    </View>
                                )}
                            </TouchableOpacity>
                        </View>
                    );
                })}
            </ScrollView>
        );
    };

    // ================= VIEW 2: แปลงในฟาร์ม =================
    const renderFarm = () => {
        const withIssue = farmPlots.filter(p => {
            const latest = analysesOfPlot(p.id).find(a => !isNoVegetable(a));
            return latest && healthKeyOf(latest.health_status) !== 'healthy';
        }).length;
        const lastScan = farmAnalyses[0]?.timestamp;

        return (
            <ScrollView contentContainerStyle={contentStyle} refreshControl={refresh} showsVerticalScrollIndicator={false}>
                {/* สรุปฟาร์มแถวเดียว ช่องสไตล์เดียวกับหน้าหลัก */}
                <View style={local.summary}>
                    {[
                        { icon: 'farm', label: 'แปลง', value: String(farmPlots.length), warn: false },
                        { icon: 'scan', label: 'วิเคราะห์', value: String(farmAnalyses.length), warn: false },
                        { icon: 'warning', label: 'มีปัญหา', value: String(withIssue), warn: withIssue > 0 },
                        { icon: 'time-outline', label: 'ถ่ายล่าสุด', value: lastScan ? formatRelative(lastScan) : '-', warn: false },
                    ].map(item => (
                        <View key={item.label} style={local.summaryItem}>
                            <View style={local.summaryIcon}>
                                <AppIcon name={item.icon as any} size={moderateScale(13)} color={item.warn ? '#C62828' : theme.colors.primary} />
                            </View>
                            <Text style={local.summaryLabel} numberOfLines={1}>{item.label}</Text>
                            <Text style={[local.summaryValue, item.warn && { color: '#C62828' }]} numberOfLines={1}>{item.value}</Text>
                        </View>
                    ))}
                </View>

                {farmPlots.length === 0 ? (
                    <View style={[styles.card, styles.emptyCard]}>
                        <View style={styles.emptyIcon}>
                            <AppIcon name="farm" size={moderateScale(24)} color={theme.colors.primary} />
                        </View>
                        <Text style={styles.emptyTitle}>ยังไม่มีแปลงในฟาร์มนี้</Text>
                        <Text style={styles.emptyText}>เพิ่มแปลงโดยเชื่อมกล้องที่ส่องแปลงนั้น 1 กล้องต่อ 1 แปลง ระบบจะถ่าย วิเคราะห์ทั้งแปลง และทำกราฟการเติบโตให้</Text>
                        <AppButton title="เพิ่มแปลง" icon="add" onPress={addPlot} />
                    </View>
                ) : (
                    <>
                        <Text style={styles.sectionTitle}>แปลงในฟาร์ม</Text>
                        {farmPlots.map(p => {
                            const list = analysesOfPlot(p.id);
                            const latest = list[0];
                            const m = latest ? metaOf(latest) : null;
                            return (
                                <TouchableOpacity key={p.id} style={local.plotCard} activeOpacity={0.85} onPress={() => setPlotId(p.id)}>
                                    {p.status === 'active' ? (
                                        <LiveView cameraId={p.id} style={local.plotThumb} reloadKey={tick} />
                                    ) : (
                                        <View style={[local.plotThumb, local.offlineBox]}>
                                            <AppIcon name="videocam-off-outline" size={moderateScale(16)} color="#94A3B8" />
                                        </View>
                                    )}
                                    <View style={{ flex: 1, minWidth: 0 }}>
                                        <View style={local.plotTop}>
                                            <Text style={local.plotName} numberOfLines={1}>แปลง {p.name}</Text>
                                            {m && (
                                                <View style={[styles.badge, { backgroundColor: m.bg }]}>
                                                    <Text style={[styles.badgeText, { color: m.color }]}>{m.text}</Text>
                                                </View>
                                            )}
                                        </View>
                                        <Text style={local.plotMeta} numberOfLines={1}>
                                            {p.status !== 'active' ? 'ออฟไลน์ · ยังไม่ได้เชื่อมกล้อง' : latest ? `ถ่ายล่าสุด ${formatRelative(latest.timestamp)} · ${list.length} ครั้ง` : 'ยังไม่มีผลวิเคราะห์'}
                                        </Text>
                                        <Text style={local.plotNext} numberOfLines={1}>
                                            {p.next_run_at ? `รอบถัดไป ${nextRunText(p.next_run_at)}` : 'ยังไม่ได้ตั้งเวลาถ่าย'}
                                        </Text>
                                    </View>
                                    <AppIcon name="chevron-forward" size={moderateScale(16)} color="#B0B8C1" />
                                </TouchableOpacity>
                            );
                        })}
                    </>
                )}

                {/* ตั้งเวลาถ่ายแยกทีละแปลง ตั้งในหน้านี้ได้เลย */}
                {farmPlots.length > 0 && (
                    <>
                        <Text style={styles.sectionTitle}>ตั้งเวลาถ่ายแยกแปลง</Text>
                        {farmPlots.map(p => {
                            const online = p.status === 'active';
                            const t = parseCameraTimes(p.auto_times);
                            return (
                                <View key={p.id} style={local.schedRow}>
                                    <View style={[local.schedIcon, !online && { backgroundColor: '#EEF1F4' }]}>
                                        <AppIcon name="alarm-outline" size={moderateScale(16)} color={online ? theme.colors.primary : '#94A3B8'} />
                                    </View>
                                    <View style={{ flex: 1, minWidth: 0 }}>
                                        <Text style={local.plotName} numberOfLines={1}>แปลง {p.name}</Text>
                                        <Text style={local.plotMeta} numberOfLines={1}>
                                            {!online ? 'กล้องออฟไลน์ · เชื่อมกล้องก่อนจึงตั้งเวลาได้' : t.length > 0 ? `ถ่าย ${t.join(' · ')} น.` : 'ยังไม่ตั้งเวลาถ่าย'}
                                        </Text>
                                        {online && !!p.next_run_at && (
                                            <Text style={local.plotNext} numberOfLines={1}>รอบถัดไป {nextRunText(p.next_run_at)}</Text>
                                        )}
                                    </View>
                                    <TouchableOpacity
                                        style={[local.schedBtn, !online && { backgroundColor: '#EEF1F4' }]}
                                        activeOpacity={0.8}
                                        disabled={!online}
                                        onPress={() => setSchedulePlot(p)}
                                    >
                                        <Text style={[local.schedBtnText, !online && { color: '#94A3B8' }]}>{t.length > 0 ? 'แก้เวลา' : 'ตั้งเวลา'}</Text>
                                    </TouchableOpacity>
                                </View>
                            );
                        })}
                    </>
                )}
            </ScrollView>
        );
    };

    // ================= VIEW 1: รายการฟาร์ม =================
    const renderFarmList = () => (
        <ScrollView contentContainerStyle={contentStyle} refreshControl={refresh} showsVerticalScrollIndicator={false}>
            <Text style={styles.intro}>
                เลือกฟาร์มเพื่อดูแปลงทั้งหมด แต่ละแปลงมีกล้องของตัวเอง ระบบวิเคราะห์ทั้งแปลงและทำกราฟการเติบโตของแปลงนั้น
            </Text>
            {farms.map(f => {
                const fp = plotsOf(f.id);
                const ids = new Set(fp.map(c => c.id));
                const fa = analyses.filter(a => ids.has(Number(a.camera_id)));
                return (
                    <TouchableOpacity key={f.id} style={styles.farmCard} activeOpacity={0.8} onPress={() => setFarmId(f.id)}>
                        <View style={styles.farmTop}>
                            <View style={styles.farmIcon}>
                                <AppIcon name="farm" size={moderateScale(22)} color={theme.colors.primary} />
                            </View>
                            <View style={{ flex: 1, minWidth: 0 }}>
                                <Text style={styles.farmName} numberOfLines={1}>{f.name}</Text>
                                <Text style={styles.farmMeta} numberOfLines={1}>{f.location || 'ยังไม่ระบุที่ตั้ง'}</Text>
                            </View>
                            {f.id > 0 && (
                                <>
                                    <TouchableOpacity style={styles.iconBtn} onPress={() => openFarmModal('edit', f)}>
                                        <AppIcon name="create-outline" size={moderateScale(16)} color="#94A3B8" />
                                    </TouchableOpacity>
                                    {farms.length > 1 && (
                                        <TouchableOpacity style={styles.iconBtn} onPress={() => removeFarm(f)}>
                                            <AppIcon name="trash-outline" size={moderateScale(16)} color="#94A3B8" />
                                        </TouchableOpacity>
                                    )}
                                </>
                            )}
                            <AppIcon name="chevron-forward" size={moderateScale(16)} color="#B0B8C1" />
                        </View>
                        <View style={styles.farmStats}>
                            <MiniStat label="แปลง" value={fp.length} />
                            <MiniStat label="วิเคราะห์" value={fa.length} />
                            <MiniStat label="ถ่ายล่าสุด" value={fa[0] ? formatRelative(fa[0].timestamp) : '-'} />
                        </View>
                    </TouchableOpacity>
                );
            })}
        </ScrollView>
    );

    // ---------- หัวหน้าตามระดับที่เปิดอยู่ ----------
    const header = plot ? (
        <ActionBar
            title={`แปลง ${plot.name}`}
            subtitle={`${farm?.name ?? 'ฟาร์ม'} · การเติบโตทั้งแปลง`}
            showBack
            onBack={() => setPlotId(null)}
            rightAction={
                <TouchableOpacity onPress={() => navigation.navigate('LiveCamera', { cameraId: plot.id })} style={styles.headerBtn}>
                    <AppIcon name="videocam" size={moderateScale(19)} color={theme.colors.primary} />
                </TouchableOpacity>
            }
        />
    ) : farmId !== null ? (
        <ActionBar
            title={farm?.name ?? 'ฟาร์ม'}
            subtitle={`${farmPlots.length} แปลง · กล้องและการเติบโต`}
            showBack={farms.length > 1}
            onBack={() => setFarmId(null)}
            rightAction={
                <TouchableOpacity onPress={addPlot} style={styles.headerBtn}>
                    <AppIcon name="add" size={moderateScale(20)} color={theme.colors.primary} />
                </TouchableOpacity>
            }
        />
    ) : (
        <ActionBar
            title="ฟาร์ม"
            subtitle="แปลง · กล้อง · การเติบโต"
            rightAction={
                <TouchableOpacity onPress={() => openFarmModal('create')} style={styles.headerBtn}>
                    <AppIcon name="add" size={moderateScale(20)} color={theme.colors.primary} />
                </TouchableOpacity>
            }
        />
    );

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
            {header}

            {!loaded ? null : plot ? renderPlot(plot) : farmId !== null ? renderFarm() : renderFarmList()}

            <ScheduleSheet
                camera={schedulePlot}
                lastAutoAt={schedulePlot
                    ? analyses.find(a => Number(a.camera_id) === schedulePlot.id && a.source === 'Auto Schedule')?.timestamp ?? null
                    : null}
                onClose={() => setSchedulePlot(null)}
                onSaved={updated => setPlots(prev => prev.map(c => (c.id === updated.id ? updated : c)))}
            />

            {/* เพิ่ม / แก้ไขฟาร์ม */}
            <Modal visible={!!farmModal} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => setFarmModal(null)}>
                <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalBox}>
                            <Text style={styles.modalTitle}>{farmModal?.mode === 'edit' ? 'แก้ไขฟาร์ม' : 'เพิ่มฟาร์มใหม่'}</Text>
                            <Text style={styles.modalSub}>ฟาร์มหนึ่งมีได้หลายแปลง แต่ละแปลงเชื่อมกล้องของตัวเอง</Text>
                            <Text style={styles.modalLabel}>ชื่อฟาร์ม</Text>
                            <TextInput style={styles.modalInput} placeholder="เช่น ฟาร์มผักสลัด โรงเรือน 1" placeholderTextColor="#98A2AE" value={farmName} onChangeText={setFarmName} autoFocus />
                            <Text style={styles.modalLabel}>ที่ตั้ง (ไม่บังคับ)</Text>
                            <TextInput style={styles.modalInput} placeholder="เช่น อ.เมือง อุตรดิตถ์" placeholderTextColor="#98A2AE" value={farmLocation} onChangeText={setFarmLocation} />
                            <View style={styles.modalActions}>
                                <AppButton title="ยกเลิก" variant="ghost" onPress={() => setFarmModal(null)} style={{ flex: 1, minWidth: 0 }} />
                                <AppButton title="บันทึก" onPress={saveFarm} loading={isSaving} disabled={!farmName.trim() || isSaving} style={{ flex: 1, minWidth: 0 }} />
                            </View>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            <ImageViewer
                visible={!!viewer}
                images={viewer?.images ?? []}
                initialIndex={viewer?.index ?? 0}
                onClose={() => setViewer(null)}
            />
        </View>
    );
};

export default GrowthScreen;

const local = StyleSheet.create({
    // ช่องสรุปสไตล์เดียวกับ MeasureRow ของหน้าหลัก
    summary: {
        // ไม่มีกรอบ วางบนพื้นขาวเหมือนหน้าหลัก
        flexDirection: 'row',
        gap: scale(5),
        backgroundColor: 'transparent',
        borderRadius: scale(16),
        marginBottom: verticalScale(16),
    },
    summaryItem: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: verticalScale(8),
        paddingHorizontal: scale(2),
        backgroundColor: '#F8FAFC',
        borderRadius: scale(12),
    },
    summaryIcon: {
        width: scale(22),
        height: scale(22),
        borderRadius: scale(11),
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: verticalScale(3),
    },
    summaryLabel: { fontSize: fontScale(9), color: '#64748B', fontWeight: '700', marginBottom: 2 },
    summaryValue: { fontSize: fontScale(12.5), fontWeight: 'bold', color: '#1A1A2E' },
    shot: { aspectRatio: 2.1 },
    liveTag: {
        position: 'absolute',
        left: scale(8),
        bottom: verticalScale(8),
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(5),
        backgroundColor: 'rgba(15,23,42,0.6)',
        borderRadius: 99,
        paddingHorizontal: scale(8),
        paddingVertical: verticalScale(3),
    },
    liveDot: { width: scale(6), height: scale(6), borderRadius: 3, backgroundColor: '#4ADE80' },
    liveText: { fontSize: fontScale(10), color: '#FFFFFF', fontWeight: '600' },
    plotCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(10),
        backgroundColor: '#F8FAFC',
        borderRadius: scale(12),
        paddingVertical: verticalScale(9),
        paddingHorizontal: scale(10),
        marginBottom: verticalScale(10),
    },
    // ภาพสดเต็มความกว้างจอ ชิดขอบซ้ายขวาและบน เหมือนหน้ากล้อง
    liveFull: {
        width: screenWidth,
        aspectRatio: 16 / 9,
        marginLeft: -scale(16),
        marginTop: -scale(16),
        backgroundColor: '#000',
    },
    schedRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(10),
        backgroundColor: '#F8FAFC',
        borderRadius: scale(12),
        paddingVertical: verticalScale(10),
        paddingHorizontal: scale(12),
        marginBottom: verticalScale(8),
    },
    schedIcon: {
        width: scale(34), height: scale(34), borderRadius: scale(10),
        backgroundColor: theme.colors.softGreen, justifyContent: 'center', alignItems: 'center',
    },
    schedBtn: {
        backgroundColor: theme.colors.softGreen, borderRadius: scale(9),
        paddingHorizontal: scale(12), paddingVertical: verticalScale(6),
    },
    schedBtnText: { fontSize: fontScale(11), fontWeight: '700', color: theme.colors.primary },
    actionRow: { flexDirection: 'row', gap: scale(8), marginTop: verticalScale(10) },
    actionBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: scale(5),
        height: verticalScale(34),
        borderRadius: scale(10),
    },
    actionGhost: { backgroundColor: theme.colors.softGreen },
    actionPrimary: { backgroundColor: theme.colors.primary },
    actionText: { fontSize: fontScale(11.5), fontWeight: '700' },
    offlineBox: { backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' },
    offlineText: { fontSize: fontScale(11), color: '#94A3B8', marginTop: verticalScale(4), fontWeight: '600' },
    plotThumb: { width: scale(64), height: scale(40), borderRadius: moderateScale(8), backgroundColor: '#E2E8F0' },
    plotTop: { flexDirection: 'row', alignItems: 'center', gap: scale(6) },
    plotName: { flex: 1, fontSize: fontScale(13), fontWeight: 'bold', color: '#1A1A2E' },
    plotMeta: { fontSize: fontScale(10.5), color: '#64748B', marginTop: verticalScale(2) },
    plotNext: { fontSize: fontScale(10.5), fontWeight: '600', color: '#1B5E20', marginTop: verticalScale(1) },
});
