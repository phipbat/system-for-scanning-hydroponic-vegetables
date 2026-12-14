import React, { useState, useEffect } from 'react';
import {
    View, TouchableOpacity, Alert, Image, ActivityIndicator,
    ScrollView, StatusBar, StyleSheet, Modal, Pressable
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Text from '../../components/CustomText';
import LeafColorScatter from '../../components/LeafColorScatter';
import ActionBar from '../../components/ActionBar';
import AppButton from '../../components/AppButton';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cameraAnalyzeStyles as styles } from '../../styles/cameraAnalyzeStyles';
import { saveAnalysisToHistory } from '../HistoryScreen';
import { GEMINI_API_URL, extractGeminiText } from '../../services/geminiConfig';
import { apiSyncAnalysis, fetchPlants, PlantRecord } from '../../services/api';
import PlantPickerSheet from '../../components/PlantPickerSheet';
import MetricBars from '../../components/MetricBars';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { pickImageWithCrop, takePhotoWithCrop } from '../../utils/pickImages';
import { scale, verticalScale } from '../../utils/responsive';
import { theme } from '../../styles/theme';
import MeasureRow from '../../components/MeasureRow';
import { healthBadge } from '../../utils/health';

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
            Alert.alert('ผิดพลาด', 'ไม่พบรูปภาพ', [{ text: 'ตกลง', onPress: () => navigation.goBack() }]);
        }
    }, []);

    // ดึงแปลงที่ใช้ล่าสุดมาตั้งเป็นค่าเริ่มต้น ถ้าแปลงนั้นถูกลบไปแล้วก็ปล่อยว่าง
    useEffect(() => {
        // หน้าที่เรียกมาระบุแปลงมาแล้ว อย่าให้ค่าล่าสุดมาทับ
        if (initialPlant) {
            AsyncStorage.setItem(LAST_PLANT_KEY, String(initialPlant.id)).catch(() => {});
            return;
        }

        let alive = true;

        (async () => {
            try {
                const savedId = await AsyncStorage.getItem(LAST_PLANT_KEY);
                if (!savedId) return;
                const plants = await fetchPlants();
                const found = plants.find(item => String(item.id) === savedId);
                if (alive && found) {
                    setPlant(found);
                    setPlantChosen(true);
                }
            } catch (e) {
                // ต่อเซิร์ฟเวอร์ไม่ได้ก็แค่ไม่มีค่าเริ่มต้น ไม่ต้องขัดจังหวะการสแกน
            }
        })();

        return () => { alive = false; };
    }, []);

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
            Alert.alert('ครบแล้ว', `เพิ่มรูปได้สูงสุด ${MAX_IMAGES} จุดต่อการวิเคราะห์หนึ่งครั้ง`);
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

        // ยังไม่เคยเลือกแปลงในรอบนี้ ให้เลือกก่อน ผลจะได้ผูกกับต้นที่ถูก
        if (!plantChosen) {
            setPlantPickerOpen(true);
            return;
        }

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
  "treatments": ["วิธีแก้ 1", "วิธีแก้ 2", "วิธีแก้ 3"]
}
health_status ใช้ได้แค่: Healthy / Warning / Danger
confidence = 0-100, plant_height/canopy_width/leaf_size หน่วยซม., fresh_weight หน่วยกรัม
leaf_color = สัดส่วนพื้นที่ใบแต่ละสีเป็นเปอร์เซ็นต์ ประเมินจากภาพ รวมกันต้องได้ 100
  green_dark = เขียวเข้มสมบูรณ์, green_light = เขียวอ่อน/ซีด,
  yellow = เหลือง (ขาดไนโตรเจน), brown = น้ำตาล/ไหม้/เน่า
leaf_colors = สีเด่นบนใบ 3-5 สี อ่านค่าจากภาพจริง
  hex = รหัสสี #RRGGBB ที่เห็นจริงบนใบ, share = สัดส่วนพื้นที่ (%), label = ชื่อสีภาษาไทยสั้นๆ`;

        try {
            const response = await fetch(GEMINI_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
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
                const details = `${parsed.problem || ''}\nอาการ: ${(parsed.symptoms || []).join(', ')}\nแก้ไข: ${(parsed.treatments || []).join(', ')}`.replace(/[\x00-\x08\x0E-\x1F\x7F]/g, '');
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
            Alert.alert('วิเคราะห์ผิดพลาด', err.message || 'ลองใหม่อีกครั้ง');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const healthKey  = stats?.health_status || 'Healthy';
    const healthInfo = healthBadge(healthKey);
    const confidence = stats?.confidence ?? 85;

    const symptoms   = stats?.symptoms   || [];
    const treatments = stats?.treatments || [];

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
                        <Image source={{ uri: images[0].uri }} style={styles.imageCardImg} resizeMode="cover" />
                    )}
                    {images.length > 1 && (
                        <View style={styles.imageGrid}>
                            {images.map((img, i) => (
                                <View
                                    key={i}
                                    style={[
                                        styles.imageGridCell,
                                        // 2 รูปแบ่งครึ่งเต็มความสูง 3-4 รูปเป็นตาราง 2x2
                                        images.length === 2 ? styles.imageGridHalf : styles.imageGridQuarter,
                                        // 3 รูป ให้รูปแรกกินเต็มแถวบน จะได้ไม่มีช่องโหว่
                                        images.length === 3 && i === 0 ? styles.imageGridWide : null,
                                    ]}
                                >
                                    <Image source={{ uri: img.uri }} style={styles.imageCardImg} resizeMode="cover" />
                                    <View style={styles.imageGridTag}>
                                        <Text style={styles.imageGridTagText}>จุดที่ {i + 1}</Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    )}
                    <LinearGradient
                        colors={['rgba(0,0,0,0.0)', 'rgba(0,0,0,0.35)']}
                        style={StyleSheet.absoluteFill}
                    />
                    {isAnalyzing && (
                        <View style={styles.imageAnalyzingOverlay}>
                            <View style={styles.scanPulse} />
                            <Ionicons name="scan-outline" size={scale(48)} color="rgba(255,255,255,0.9)" />
                            <Text style={styles.scanText}>กำลังสแกน...</Text>
                        </View>
                    )}
                    {!hasStarted && (
                        <View style={styles.imageBadge}>
                            <Ionicons name="images-outline" size={13} color="#fff" />
                            <Text style={styles.imageBadgeText}>{images.length} รูป</Text>
                        </View>
                    )}
                    {stats && (
                        <View style={[styles.imageBadge, { backgroundColor: healthInfo.bg }]}>
                            <Ionicons name={healthInfo.icon} size={12} color={healthInfo.color} />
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
                                        <Ionicons name="close" size={11} color="#fff" />
                                    </TouchableOpacity>
                                </View>
                            ))}
                            {remainingSlots > 0 && (
                                <TouchableOpacity style={styles.thumbAdd} onPress={addPhoto}>
                                    <Ionicons name="add" size={24} color={theme.colors.primary} />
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
                                <Text style={styles.plantRowLabel}>บันทึกลงแปลง</Text>
                                <Text style={styles.plantRowValue} numberOfLines={1}>
                                    {plant ? plant.name : (plantChosen ? 'ไม่ระบุแปลง' : 'ยังไม่ได้เลือก')}
                                </Text>
                            </View>
                            <Text style={styles.plantRowAction}>เปลี่ยน</Text>
                        </TouchableOpacity>

                        <AppButton
                            title={images.length > 1 ? `วิเคราะห์ ${images.length} รูป` : 'เริ่มวิเคราะห์'}
                            icon="sparkles-outline"
                            onPress={analyzeImage}
                            style={{ marginTop: verticalScale(14) }}
                        />
                    </View>
                )}

                {/* Loading */}
                {isAnalyzing && (
                    <View style={styles.loadingBox}>
                        <View style={styles.progressHead}>
                            <Text style={styles.loadingTitle}>AI กำลังประมวลผล</Text>
                            <Text style={styles.progressPct}>{progress}%</Text>
                        </View>
                        <View style={styles.progressTrack}>
                            <View style={[styles.progressFill, { width: `${progress}%` }]} />
                        </View>
                        <Text style={styles.loadingSub}>วิเคราะห์สุขภาพ โรค และการเจริญเติบโต</Text>
                    </View>
                )}

                {/* ผลลัพธ์ */}
                {stats && (
                    <View style={styles.resultBox}>

                        {/* Summary row: plant name + health */}
                        <View style={styles.summaryCard}>
                            <View style={styles.summaryInfo}>
                                <Text style={styles.plantName} numberOfLines={1}>
                                    {stats.plant_name || 'วิเคราะห์สำเร็จ'}
                                </Text>
                                <Text style={styles.confidenceText}>ความแม่นยำ {confidence}%</Text>
                            </View>
                            <View style={[styles.healthBadge, { backgroundColor: healthInfo.bg }]}>
                                <Ionicons name={healthInfo.icon} size={12} color={healthInfo.color} />
                                <Text style={[styles.healthBadgeText, { color: healthInfo.color }]}>
                                    {healthInfo.text}
                                </Text>
                            </View>
                        </View>

                        {plant && (
                            <View style={styles.plantChip}>
                                <Text style={styles.plantChipText}>บันทึกลงแปลง {plant.name}</Text>
                            </View>
                        )}

                        {/* ค่าวัด 5 ช่อง ใช้คอมโพเนนต์กลาง หน้าตาตรงกับทุกหน้า */}
                        <MeasureRow
                            values={{
                                height: stats?.plant_height,
                                canopy: stats?.canopy_width,
                                leaf: stats?.leaf_size,
                                leafCount: stats?.leaf_count,
                                weight: stats?.fresh_weight,
                            }}
                        />

                        {/* กระจายสีใบ: แกนนอน = สัดส่วน, แกนตั้ง = ความสว่าง, ขนาดจุด = สัดส่วน */}
                        {Array.isArray(stats.leaf_colors) && stats.leaf_colors.length > 0 && (
                            <View style={styles.chartCard}>
                                <View style={styles.measureHeader}>
                                    <Text style={styles.measureTitle}>การกระจายของสีใบ</Text>
                                </View>
                                <LeafColorScatter colors={stats.leaf_colors} />
                            </View>
                        )}

                        {/* ปัญหาที่พบ */}
                        <View style={styles.detailCard}>
                            <View style={styles.infoCardHeader}>
                                <Text style={styles.infoCardTitle}>ปัญหาที่พบ</Text>
                                <Text style={styles.countChip}>{symptoms.length} อาการ</Text>
                            </View>
                            <Text style={styles.infoProblemText}>
                                {stats.problem && stats.problem !== 'Normal' ? stats.problem : 'ไม่พบปัญหา'}
                            </Text>
                            {symptoms.map((sym: string, i: number) => (
                                <View key={i} style={styles.infoBulletRow}>
                                    <View style={styles.infoDot} />
                                    <Text style={styles.infoBulletText}>{sym}</Text>
                                </View>
                            ))}
                        </View>

                        {/* วิธีแก้ไข */}
                        <View style={styles.detailCard}>
                            <View style={styles.infoCardHeader}>
                                <Text style={styles.infoCardTitle}>วิธีแก้ไข</Text>
                                <Text style={styles.countChip}>{treatments.length} ขั้นตอน</Text>
                            </View>
                            {treatments.length === 0 && <Text style={styles.infoBulletText}>ดูแลตามปกติ</Text>}
                            {treatments.map((t: string, i: number) => (
                                <View key={i} style={styles.infoBulletRow}>
                                    <Text style={styles.stepNumber}>{i + 1}</Text>
                                    <Text style={styles.infoBulletText}>{t}</Text>
                                </View>
                            ))}
                        </View>

                        <AppButton
                            title="ถามต่อใน AI"
                            icon="chatbubble-outline"
                            onPress={() => navigation.navigate('Chat', {
                                analysisContext: `${stats.problem || ''} อาการ: ${symptoms.join(', ')} แก้ไข: ${treatments.join(', ')}`,
                                analysis: {
                                    plantName: stats.plant_name,
                                    problem: stats.problem,
                                    healthStatus: stats.health_status,
                                    symptoms,
                                    treatments,
                                },
                                imageUri: initialImage?.uri,
                                imageBase64: initialImage?.base64,
                                // ผูกบทสนทนากับแปลง ลบแปลงแล้วแชทที่เกิดจากแปลงนี้จะหายตามไปด้วย
                                plantId: plant?.id,
                            })}
                            style={{ marginTop: verticalScale(4) }}
                        />

                        <View style={styles.bottomActions}>
                            <TouchableOpacity style={styles.resetBtn} onPress={() => navigation.goBack()}>
                                <Ionicons name="camera-outline" size={scale(17)} color="#555" />
                                <Text style={styles.resetBtnText}>ถ่ายใหม่</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.homeBtn} onPress={() => navigation.navigate('Main')}>
                                <Ionicons name="home-outline" size={scale(16)} color="#555" />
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
                                <Ionicons name="camera" size={32} color={theme.colors.primary} />
                                <Text style={styles.sourceLabel}>กล้องถ่ายรูป</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.sourceItem} onPress={addFromLibrary}>
                                <Ionicons name="images" size={32} color="#64748B" />
                                <Text style={styles.sourceLabel}>อัลบั้มรูป</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Pressable>
            </Modal>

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
