import React, { useState, useEffect } from 'react';
import {
    View, TouchableOpacity, Image, ActivityIndicator,
    ScrollView, StatusBar, StyleSheet, Modal, Pressable
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Text from '../../components/CustomText';
import ScanOverlay from '../../components/analyze/ScanOverlay';
import SpotMarkers, { validSpots, spotColor, LeafSpot } from '../../components/analyze/SpotMarkers';
import ImageViewer from '../../components/ImageViewer';
import ActionBar from '../../components/ActionBar';
import AppButton from '../../components/AppButton';
import AppIcon from '../../components/AppIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cameraAnalyzeStyles as styles } from '../../styles/cameraAnalyzeStyles';
import { saveAnalysisToHistory } from '../HistoryScreen';
import { GEMINI_API_URL, aiHeaders, extractGeminiText } from '../../services/geminiConfig';
import { apiSyncAnalysis, fetchPlants, PlantRecord } from '../../services/api';
import PlantPickerSheet from '../../components/PlantPickerSheet';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { pickImageWithCrop, takePhotoWithCrop } from '../../utils/pickImages';
import { scale, verticalScale, moderateScale } from '../../utils/responsive';
import { theme } from '../../styles/theme';
import AnalysisResult from '../../components/analyze/AnalysisResult';
import { healthBadge } from '../../utils/health';
import { plantLabel } from '../../utils/plantCode';
import { AppAlert } from '../../components/AppAlert';

// ถ่ายได้สูงสุด 4 จุดต่อต้น ตรงกับที่เซิร์ฟเวอร์รับ
const MAX_IMAGES = 4;

// จำแปลงที่เลือกไว้ล่าสุด สแกนรอบถัดไปจะได้ไม่ต้องเลือกใหม่ทุกครั้ง
const LAST_PLANT_KEY = '@plantoeye_last_plant_id';

// ==============================
const CameraAnalyze: React.FC = ({ navigation, route }: any) => {
    const insets = useSafeAreaInsets();
    const initialImage  = route?.params?.initialImage  || null;
    const initialImages = route?.params?.initialImages || null;
    // มาจากหน้าติดตามการเติบโตจะรู้แปลงมาตั้งแต่ต้น ไม่ต้องให้เลือกซ้ำ
    const initialPlant: PlantRecord | null = route?.params?.plant || null;

    const [images, setImages] = useState<any[]>(
        initialImages ? initialImages : (initialImage ? [initialImage] : [])
    );
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [hasStarted,  setHasStarted]  = useState(false);
    const [stats,       setStats]       = useState<any>(null);
    // ไม่มีความคืบหน้าจริงจาก API จึงประมาณจากเวลาที่ผ่านไป และค้างที่ 95% จนผลลัพธ์มาถึง
    const [progress, setProgress] = useState(0);

    // แปลงที่จะบันทึกผลลง ต้องรู้ตั้งแต่ก่อนกดวิเคราะห์ ไม่งั้นประวัติจะปนกันทุกต้น
    const [plant, setPlant] = useState<PlantRecord | null>(initialPlant);
    const [plantPickerOpen, setPlantPickerOpen] = useState(false);
    const [plantChosen, setPlantChosen] = useState(!!initialPlant);
    const [sourcePickerOpen, setSourcePickerOpen] = useState(false);
    // ดูรูปเต็มจอ (แตะที่รูป)
    const [viewerIndex, setViewerIndex] = useState<number | null>(null);

    useEffect(() => {
        if (!isAnalyzing) {
            if (stats) setProgress(100);
            return;
        }
        setProgress(0);
        const started = Date.now();
        const timer = setInterval(() => {
            const seconds = (Date.now() - started) / 1000;
            setProgress(Math.min(95, Math.round((1 - Math.exp(-seconds / 4)) * 100)));
        }, 120);
        return () => clearInterval(timer);
    }, [isAnalyzing, stats]);

    useEffect(() => {
        if (images.length === 0) {
            AppAlert.alert('ผิดพลาด', 'ไม่พบรูปภาพ', [{ text: 'ตกลง', onPress: () => navigation.goBack() }]);
        }
    }, []);

    // สแกนจากปุ่มกลางเป็นสแกนเดี่ยวเสมอ ไม่ดึงต้นล่าสุดมาใส่เอง ผลจะได้ไม่ไปปนกราฟของต้นในฟาร์มโดยไม่ตั้งใจ
    // จะผูกกับต้นก็เลือกเองได้ หรือเข้ามาจากหน้าต้นในแท็บฟาร์มซึ่งส่งต้นมาให้แล้ว

    const choosePlant = (selected: PlantRecord | null) => {
        setPlant(selected);
        setPlantChosen(true);
        AsyncStorage.setItem(LAST_PLANT_KEY, selected ? String(selected.id) : '').catch(() => {});
    };

    const remainingSlots = MAX_IMAGES - images.length;

    // รับทีละใบเพื่อให้ครอปได้ทุกใบ อยากได้อีกก็กดเพิ่มรูปซ้ำ
    const addOne = async (pick: () => Promise<{ uri: string; base64: string } | null>) => {
        setSourcePickerOpen(false);
        if (remainingSlots <= 0) return;
        try {
            const picked = await pick();
            if (picked) setImages(prev => [...prev, picked]);
        } catch (e) { console.error(e); }
    };

    const addFromCamera  = () => addOne(takePhotoWithCrop);
    const addFromLibrary = () => addOne(pickImageWithCrop);

    const addPhoto = () => {
        if (remainingSlots <= 0) {
            AppAlert.alert('ครบแล้ว', `เพิ่มรูปได้สูงสุด ${MAX_IMAGES} จุดต่อการวิเคราะห์หนึ่งครั้ง`);
            return;
        }
        setSourcePickerOpen(true);
    };

    const removeImage = (index: number) => {
        const next = images.filter((_, i) => i !== index);
        setImages(next);
        if (next.length === 0) navigation.goBack();
    };

    const analyzeImage = async () => {
        if (images.length === 0) return;

        setHasStarted(true);
        setIsAnalyzing(true);
        setStats(null);

        const isMulti = images.length > 1;
        const prompt = `${isMulti ? 'ภาพพืชหลายมุม' : 'ภาพพืช'} — ตอบกลับด้วย JSON เท่านั้น ไม่มีข้อความอื่น:
{
  "plant_name": "ชื่อพืชภาษาไทย",
  "plant_height": 0,
  "canopy_width": 0,
  "leaf_size": 0,
  "leaf_count": 0,
  "fresh_weight": 0,
  "leaf_color": { "green_dark": 0, "green_light": 0, "yellow": 0, "brown": 0 },
  "leaf_colors": [{ "hex": "#2E5E1F", "share": 0, "label": "เขียวเข้ม" }],
  "health_status": "Healthy",
  "confidence": 85,
  "problem": "ชื่อโรค/ปัญหาหลัก (กระชับ 1 บรรทัด หรือ Normal ถ้าปกติ)",
  "symptoms": ["อาการที่พบ 1", "อาการที่พบ 2", "อาการที่พบ 3"],
  "treatments": ["วิธีแก้ 1", "วิธีแก้ 2", "วิธีแก้ 3"],
  "health_score": 0,
  "growth_stage": "ระยะการเติบโต เช่น ต้นกล้า / กำลังเติบโต / พร้อมเก็บเกี่ยว",
  "affected_area": 0,
  "cause": "สาเหตุที่เป็นไปได้ 1 ประโยค",
  "prevention": ["วิธีป้องกัน 1", "วิธีป้องกัน 2"],
  "color_summary": "สรุปความหมายของสีใบ 1-2 ประโยค",
  "next_check_days": 3,
  "spots": [{ "image": 1, "box_2d": [0, 0, 0, 0], "label": "จุดสีน้ำตาลที่ขอบใบ", "severity": "Warning" }]
}
health_status ใช้ได้แค่: Healthy / Warning / Danger
confidence = 0-100, plant_height/canopy_width/leaf_size หน่วยซม., fresh_weight หน่วยกรัม
leaf_color = สัดส่วนพื้นที่ใบแต่ละสีเป็นเปอร์เซ็นต์ ประเมินจากภาพ รวมกันต้องได้ 100
  green_dark = เขียวเข้มสมบูรณ์, green_light = เขียวอ่อน/ซีด,
  yellow = เหลือง (ขาดไนโตรเจน), brown = น้ำตาล/ไหม้/เน่า
leaf_colors = สีเด่นบนใบ 3-5 สี อ่านค่าจากภาพจริง
  hex = รหัสสี #RRGGBB ที่เห็นจริงบนใบ, share = สัดส่วนพื้นที่ (%), label = ชื่อสีภาษาไทยสั้นๆ
health_score = คะแนนสุขภาพโดยรวม 0-100, affected_area = % พื้นที่ใบที่ผิดปกติ, next_check_days = ควรตรวจซ้ำในกี่วัน
spots = จุดด่าง/จุดผิดปกติที่มองเห็นบนใบ สูงสุด 6 จุด (ไม่มีให้ส่ง [])
  image = ภาพที่เท่าไร (เริ่มที่ 1 ตามลำดับที่ส่ง), box_2d = [ymin, xmin, ymax, xmax] สเกล 0-1000 ของภาพนั้น
  label = อธิบายจุดสั้นๆ, severity = Warning หรือ Danger`;

        try {
            const response = await fetch(GEMINI_API_URL, {
                method: 'POST',
                headers: await aiHeaders(),
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }, ...images.map(img => ({ inlineData: { mimeType: 'image/jpeg', data: img.base64 } }))] }]
                })
            });
            const data = await response.json();
            if (data.error) throw new Error(data.error.message);

            const raw: string = extractGeminiText(data);
            // หา JSON block ที่ใหญ่ที่สุด (รองรับ multi-line)
            const jsonMatch = raw.match(/\{[\s\S]*\}/);
            let parsed: any = {};
            if (jsonMatch) {
                try { parsed = JSON.parse(jsonMatch[0]); } catch (_) {
                    // fallback: clean แล้วลองอีกรอบ
                    try {
                        const cleaned = jsonMatch[0].replace(/[\x00-\x08\x0E-\x1F\x7F]/g, '').replace(/\\[0-9]/g, '');
                        parsed = JSON.parse(cleaned);
                    } catch (_) {}
                }
            }
            if (parsed.confidence !== undefined && parsed.confidence <= 1) {
                parsed.confidence = Math.round(parsed.confidence * 100);
            }
            // ปรับ health_status ให้ตรงกับ HEALTH map
            const healthRaw: string = (parsed.health_status || 'Healthy');
            const healthNorm: Record<string, string> = {
                'healthy': 'Healthy', 'warning': 'Warning', 'danger': 'Danger',
                'unhealthy': 'Unhealthy', 'mildly unhealthy': 'Warning',
            };
            parsed.health_status = healthNorm[healthRaw.toLowerCase()] ?? 'Warning';

            setStats(parsed);

            // บันทึก server + local history
            if (images[0]?.base64) {
                const summary = [parsed.problem, ...(parsed.symptoms || [])].filter(Boolean).join(' | ');
                const details = `${parsed.problem || ''}\nอาการ: ${(parsed.symptoms || []).join(', ')}\nแก้ไข: ${(parsed.treatments || []).join(', ')}${parsed.cause ? `\nสาเหตุ: ${parsed.cause}` : ''}${Array.isArray(parsed.prevention) && parsed.prevention.length ? `\nป้องกัน: ${parsed.prevention.join(', ')}` : ''}`.replace(/[\x00-\x08\x0E-\x1F\x7F]/g, '');
                let serverId = null;
                try {
                    const res = await apiSyncAnalysis({
                        // ผูกกับแปลงที่เลือก คอลัมน์ plant_id มีอยู่แล้วแต่เดิมแอปไม่เคยส่งค่า
                        ...(plant ? { plant_id: plant.id } : {}),
                        plant_name: parsed.plant_name || 'ผักสลัดไฮโดรโปนิกส์',
                        health_status: parsed.health_status,
                        plant_height: parsed.plant_height,
                        canopy_width: parsed.canopy_width,
                        leaf_width: parsed.leaf_size,
                        leaf_count: parsed.leaf_count,
                        fresh_weight_with_root: parsed.fresh_weight,
                        color_green_dark: parsed.leaf_color?.green_dark,
                        color_green_light: parsed.leaf_color?.green_light,
                        color_yellow: parsed.leaf_color?.yellow,
                        color_brown: parsed.leaf_color?.brown,
                        leaf_colors: Array.isArray(parsed.leaf_colors) ? JSON.stringify(parsed.leaf_colors) : undefined,
                        // ผลเต็ม ให้หน้ารายละเอียดประวัติแสดงเหมือนหน้านี้ทุกส่วน
                        result_json: JSON.stringify({
                            problem: parsed.problem, symptoms: parsed.symptoms, treatments: parsed.treatments,
                            cause: parsed.cause, prevention: parsed.prevention, color_summary: parsed.color_summary,
                            health_score: parsed.health_score, affected_area: parsed.affected_area,
                            growth_stage: parsed.growth_stage, next_check_days: parsed.next_check_days,
                            spots: parsed.spots,
                        }),
                        diagnosis_summary: summary.substring(0, 500),
                        diagnosis_details: details,
                        confidence: parsed.confidence || 80,
                        severity: parsed.health_status === 'Healthy' ? 'Normal' : 'Warning',
                        source: 'Mobile App',
                        // ส่งครบทุกจุด เดิมส่งแค่รูปแรก รูปที่ 2-4 หายไปเฉยๆ
                        images: images.map((img, i) => ({ base64: img.base64, spot: i + 1 })),
                        image_base64: images[0].base64,
                    });
                    if (res?.data?.id) serverId = res.data.id;
                } catch (_) {}

                // เตรียมข้อมูลการวัดเพื่อบันทึกลงประวัติ
                const measurements = {
                    ph: parsed.ph_value, // ถ้ามีจาก AI หรือเซนเซอร์
                    ec: parsed.ec_value,
                    height: parsed.plant_height,
                    canopy: parsed.canopy_width,
                    leaf_width: parsed.leaf_size,
                    leaf_count: parsed.leaf_count,
                    weight: parsed.fresh_weight,
                };

                saveAnalysisToHistory(images[0].base64, details, serverId, measurements);
            }
        } catch (err: any) {
            setHasStarted(false);
            AppAlert.alert('วิเคราะห์ผิดพลาด', err.message || 'ลองใหม่อีกครั้ง');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const healthKey  = stats?.health_status || 'Healthy';
    const healthInfo = healthBadge(healthKey);
    const confidence = stats?.confidence ?? 85;

    const symptoms   = stats?.symptoms   || [];
    const treatments = stats?.treatments || [];
    const prevention: string[] = Array.isArray(stats?.prevention) ? stats.prevention : [];
    const spots: LeafSpot[] = validSpots(stats?.spots);
    // จุดของแต่ละภาพ พร้อมเลขลำดับต่อเนื่องให้ตรงกับรายการใต้ภาพ
    const spotsOf = (imageIndex: number) => spots.filter(sp => (sp.image ?? 1) === imageIndex + 1);
    const spotStart = (imageIndex: number) =>
        1 + spots.filter(sp => (sp.image ?? 1) < imageIndex + 1).length;
    const orderedSpots = images.flatMap((_, i) => spotsOf(i).map(sp => ({ ...sp, image: i + 1 })));
    const healthScore = Math.max(0, Math.min(100, Math.round(Number(stats?.health_score) || 0)));
    const affectedArea = Math.max(0, Math.min(100, Math.round(Number(stats?.affected_area) || 0)));

    // ขั้นตอนระหว่างวิเคราะห์ ประมาณจากความคืบหน้า (API ไม่ได้บอกความคืบหน้าจริง)
    const ANALYZE_STEPS = [
        { at: 0, label: 'กำลังตรวจหาใบและลำต้น' },
        { at: 25, label: 'กำลังวิเคราะห์สีใบ' },
        { at: 50, label: 'กำลังค้นหาจุดด่างและรอยโรค' },
        { at: 75, label: 'กำลังประเมินการเจริญเติบโต' },
    ];
    const currentStep = ANALYZE_STEPS.filter(st => progress >= st.at).length - 1;

    return (
        <View style={[styles.screen, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />

            <ActionBar
                title="วิเคราะห์ด้วย AI"
                subtitle={isAnalyzing ? 'กำลังวิเคราะห์...' : stats ? 'วิเคราะห์สำเร็จ' : 'ตรวจสุขภาพพืชจากภาพ'}
                showBack={true}
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + verticalScale(24) }]}
            >
                {/* รูปภาพ */}
                <View style={styles.imageCard}>
                    {/* ถ่ายกี่จุดก็เห็นครบทุกจุด เดิมโชว์รูปสุดท้ายรูปเดียว อีก 3 รูปหายไปจากสายตา */}
                    {images.length === 1 && (
                        // แสดงทั้งภาพ (contain) ไม่ครอปขอบ พื้นหลังเป็นภาพเดียวกันแบบเบลอ ไม่ให้มีแถบดำโล่ง
                        <TouchableOpacity activeOpacity={0.9} disabled={isAnalyzing} onPress={() => setViewerIndex(0)} style={StyleSheet.absoluteFill}>
                            <Image source={{ uri: images[0].uri }} style={StyleSheet.absoluteFill} resizeMode="cover" blurRadius={18} />
                            <View style={[StyleSheet.absoluteFill, styles.imageBlurDim]} />
                            <Image source={{ uri: images[0].uri }} style={StyleSheet.absoluteFill} resizeMode="contain" />
                            {stats && <SpotMarkers imageUri={images[0].uri} spots={spotsOf(0)} startIndex={spotStart(0)} fit="contain" />}
                        </TouchableOpacity>
                    )}
                    {images.length > 1 && (
                        <View style={styles.imageGrid}>
                            {images.map((img, i) => (
                                <TouchableOpacity
                                    key={i}
                                    activeOpacity={0.9}
                                    disabled={isAnalyzing}
                                    onPress={() => setViewerIndex(i)}
                                    style={[
                                        styles.imageGridCell,
                                        // 2 รูปแบ่งครึ่งเต็มความสูง 3-4 รูปเป็นตาราง 2x2
                                        images.length === 2 ? styles.imageGridHalf : styles.imageGridQuarter,
                                        // 3 รูป ให้รูปแรกกินเต็มแถวบน จะได้ไม่มีช่องโหว่
                                        images.length === 3 && i === 0 ? styles.imageGridWide : null,
                                    ]}
                                >
                                    <Image source={{ uri: img.uri }} style={styles.imageCardImg} resizeMode="cover" />
                                    {stats && <SpotMarkers imageUri={img.uri} spots={spotsOf(i)} startIndex={spotStart(i)} />}
                                    <View style={styles.imageGridTag}>
                                        <Text style={styles.imageGridTagText}>จุดที่ {i + 1}</Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                    <LinearGradient
                        colors={['rgba(0,0,0,0.0)', 'rgba(0,0,0,0.28)']}
                        style={StyleSheet.absoluteFill}
                        pointerEvents="none"
                    />
                    {isAnalyzing && (
                        <ScanOverlay progress={progress} stepLabel={ANALYZE_STEPS[Math.max(0, currentStep)].label} />
                    )}
                    {/* ปุ่มบอกว่าแตะดูรูปเต็มได้ */}
                    {!isAnalyzing && (
                        <View style={styles.expandHint} pointerEvents="none">
                            <AppIcon name="expand-outline" size={moderateScale(13)} color="#FFFFFF" variant="Linear" />
                            <Text style={styles.expandHintText}>แตะเพื่อดูเต็ม</Text>
                        </View>
                    )}
                    {!hasStarted && (
                        <View style={styles.imageBadge}>
                            <AppIcon name="images-outline" size={13} color="#fff" />
                            <Text style={styles.imageBadgeText}>{images.length} รูป</Text>
                        </View>
                    )}
                    {stats && (
                        <View style={[styles.imageBadge, { backgroundColor: healthInfo.bg }]}>
                            <AppIcon name={healthInfo.icon} size={12} color={healthInfo.color} />
                            <Text style={[styles.imageBadgeText, { color: healthInfo.color }]}>{healthInfo.text}</Text>
                        </View>
                    )}
                </View>

                {/* ก่อนวิเคราะห์ */}
                {!hasStarted && (
                    <View style={styles.prePanel}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbRow}>
                            {images.map((img, i) => (
                                <View key={i} style={styles.thumb}>
                                    <Image source={{ uri: img.uri }} style={styles.thumbImg} />
                                    <View style={styles.thumbSpot}>
                                        <Text style={styles.thumbSpotText}>จุดที่ {i + 1}</Text>
                                    </View>
                                    <TouchableOpacity style={styles.thumbRemove} onPress={() => removeImage(i)}>
                                        <AppIcon name="close" size={11} color="#fff" />
                                    </TouchableOpacity>
                                </View>
                            ))}
                            {remainingSlots > 0 && (
                                <TouchableOpacity style={styles.thumbAdd} onPress={addPhoto}>
                                    <AppIcon name="add" size={24} color={theme.colors.primary} />
                                    <Text style={styles.thumbAddText}>เพิ่ม</Text>
                                </TouchableOpacity>
                            )}
                        </ScrollView>
                        <Text style={styles.spotHint}>
                            {images.length} / {MAX_IMAGES} จุด — ถ่ายหลายมุมหรือหลายจุดในแปลงเดียวกัน AI จะวิเคราะห์รวมเป็นผลเดียว
                        </Text>

                        {/* เลือกแปลงก่อน ผลจะได้ไปต่อกับประวัติของต้นเดิม */}
                        <TouchableOpacity style={styles.plantRow} activeOpacity={0.7} onPress={() => setPlantPickerOpen(true)}>
                            <View style={styles.plantRowBody}>
                                <Text style={styles.plantRowLabel}>บันทึกเข้าต้นในฟาร์ม (ไม่บังคับ)</Text>
                                <Text style={styles.plantRowValue} numberOfLines={1}>
                                    {plant ? plantLabel(plant) : 'สแกนเดี่ยว ไม่ผูกกับต้น'}
                                </Text>
                            </View>
                            {plant && (
                                <TouchableOpacity onPress={() => choosePlant(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ marginRight: scale(10) }}>
                                    <Text style={[styles.plantRowAction, { color: '#94A3B8' }]}>ไม่ผูก</Text>
                                </TouchableOpacity>
                            )}
                            <Text style={styles.plantRowAction}>{plant ? 'เปลี่ยน' : 'เลือกต้น'}</Text>
                        </TouchableOpacity>

                        <AppButton
                            title={images.length > 1 ? `วิเคราะห์ ${images.length} รูป` : 'เริ่มวิเคราะห์'}
                            icon="sparkles-outline"
                            onPress={analyzeImage}
                            style={{ marginTop: verticalScale(14) }}
                        />
                    </View>
                )}

                {/* ระหว่างวิเคราะห์: แถบความคืบหน้า + รายการขั้นตอน */}
                {isAnalyzing && (
                    <View style={styles.loadingCard}>
                        <View style={styles.progressHead}>
                            <Text style={styles.loadingTitle}>AI กำลังวิเคราะห์ภาพ</Text>
                            <Text style={styles.progressPct}>{progress}%</Text>
                        </View>
                        <View style={styles.progressTrack}>
                            <View style={[styles.progressFill, { width: `${progress}%` }]} />
                        </View>
                        <View style={styles.stepList}>
                            {ANALYZE_STEPS.map((st, i) => {
                                const done = i < currentStep;
                                const active = i === currentStep;
                                return (
                                    <View key={st.at} style={styles.stepRow}>
                                        <View style={[styles.stepDot, done && styles.stepDotDone, active && styles.stepDotActive]}>
                                            {done && <AppIcon name="checkmark" size={moderateScale(11)} color="#FFFFFF" variant="Bold" />}
                                            {active && <ActivityIndicator size="small" color={theme.colors.primary} style={{ transform: [{ scale: 0.6 }] }} />}
                                        </View>
                                        <Text style={[styles.stepText, (done || active) && styles.stepTextOn]}>{st.label}</Text>
                                    </View>
                                );
                            })}
                        </View>
                    </View>
                )}

                {/* ผลลัพธ์ */}
                {stats && (
                    <View style={styles.resultBox}>

                        <AnalysisResult
                            stats={stats}
                            subtitle={plant ? plantLabel(plant) : 'สแกนเดี่ยว'}
                            orderedSpots={orderedSpots}
                            imageCount={images.length}
                        />

                        <AppButton
                            title="ถามต่อใน AI"
                            icon="chatbubble-outline"
                            onPress={() => navigation.navigate('Chat', {
                                analysisContext: `${stats.problem || ''} อาการ: ${symptoms.join(', ')} แก้ไข: ${treatments.join(', ')}${spotsOf(0).length ? ` จุดที่พบ: ${spotsOf(0).map(sp => sp.label).filter(Boolean).join(', ')}` : ''}`,
                                // กรอบโฟกัสจุดด่างของภาพแรก ให้หน้าแชทวาดบนรูปเดียวกัน
                                spots: spotsOf(0),
                                analysis: {
                                    plantName: stats.plant_name,
                                    problem: stats.problem,
                                    healthStatus: stats.health_status,
                                    symptoms,
                                    treatments,
                                },
                                // ใช้รูปที่วิเคราะห์จริง (initialImage ว่างเมื่อมาแบบหลายรูป เดิมรูปจึงไม่ตามไปแชท)
                                imageUri: images[0]?.uri,
                                imageBase64: images[0]?.base64,
                                // ผูกบทสนทนากับแปลง ลบแปลงแล้วแชทที่เกิดจากแปลงนี้จะหายตามไปด้วย
                                plantId: plant?.id,
                            })}
                            style={{ marginTop: verticalScale(4) }}
                        />

                        <View style={styles.bottomActions}>
                            <TouchableOpacity style={styles.resetBtn} onPress={() => navigation.goBack()}>
                                <AppIcon name="camera-outline" size={scale(17)} color="#555" />
                                <Text style={styles.resetBtnText}>ถ่ายใหม่</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.homeBtn} onPress={() => navigation.navigate('Main')}>
                                <AppIcon name="home-outline" size={scale(16)} color="#555" />
                                <Text style={styles.homeBtnText}>หน้าหลัก</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            </ScrollView>

            {/* เลือกแหล่งรูป ชุดเดียวกับหน้าวิเคราะห์โรค */}
            <Modal visible={sourcePickerOpen} transparent animationType="fade" onRequestClose={() => setSourcePickerOpen(false)}>
                <Pressable style={styles.sourceOverlay} onPress={() => setSourcePickerOpen(false)}>
                    <View style={styles.sourceSheet}>
                        <Text style={styles.sourceTitle}>เพิ่มรูป (เหลืออีก {remainingSlots} จุด)</Text>
                        <View style={styles.sourceGrid}>
                            <TouchableOpacity style={styles.sourceItem} onPress={addFromCamera}>
                                <AppIcon name="camera" size={32} color={theme.colors.primary} />
                                <Text style={styles.sourceLabel}>กล้องถ่ายรูป</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.sourceItem} onPress={addFromLibrary}>
                                <AppIcon name="images" size={32} color="#64748B" />
                                <Text style={styles.sourceLabel}>อัลบั้มรูป</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Pressable>
            </Modal>

            <ImageViewer
                visible={viewerIndex !== null}
                initialIndex={viewerIndex ?? 0}
                onClose={() => setViewerIndex(null)}
                images={images.map((img, i) => ({
                    uri: img.uri,
                    spots: stats ? spotsOf(i) : [],
                    spotStart: spotStart(i),
                    caption: images.length > 1 ? `จุดที่ ${i + 1}` : 'ภาพที่วิเคราะห์',
                }))}
            />

            <PlantPickerSheet
                visible={plantPickerOpen}
                selectedId={plant?.id ?? null}
                onClose={() => setPlantPickerOpen(false)}
                onSelect={choosePlant}
            />
        </View>
    );
};

export default CameraAnalyze;
