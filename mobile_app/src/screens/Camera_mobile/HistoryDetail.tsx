// หน้ารายละเอียดประวัติ: แสดงผลชุดเดียวกับหน้าสแกน (CameraAnalyze) ทุกส่วน
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Image, TouchableOpacity, StatusBar, Share, ActivityIndicator, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Text from '../../components/CustomText';
import AppButton from '../../components/AppButton';
import EmptyState from '../../components/EmptyState';
import AppIcon from '../../components/AppIcon';
import ActionBar from '../../components/ActionBar';
import ImageViewer from '../../components/ImageViewer';
import AnalysisResult from '../../components/analyze/AnalysisResult';
import SpotMarkers, { validSpots } from '../../components/analyze/SpotMarkers';
import { formatDateTime } from '../../utils/format';
import { healthBadge } from '../../utils/health';
import { fetchCameraAlerts, CameraAnalysisRecord, API_BASE_URL } from '../../services/api';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../styles/theme';
import { scale, verticalScale, moderateScale } from '../../utils/responsive';
import { cameraAnalyzeStyles as styles } from '../../styles/cameraAnalyzeStyles';
import { AppAlert } from '../../components/AppAlert';

/**
 * diagnosis_details ถูกบันทึกเป็น "ปัญหา\nอาการ: a, b\nแก้ไข: x, y\nสาเหตุ: ...\nป้องกัน: p, q"
 * ใช้เมื่อข้อมูลเก่าไม่มี result_json
 */
const parseDiagnosis = (text: string) => {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const listOf = (value: string) => value.split(/[,;]\s*/).map(v => v.trim()).filter(Boolean);
    const out = { problem: '', symptoms: [] as string[], treatments: [] as string[], cause: '', prevention: [] as string[] };
    for (const line of lines) {
        if (line.startsWith('อาการ:')) out.symptoms = listOf(line.slice(6));
        else if (line.startsWith('แก้ไข:')) out.treatments = listOf(line.slice(6));
        else if (line.startsWith('สาเหตุ:')) out.cause = line.slice(7).trim();
        else if (line.startsWith('ป้องกัน:')) out.prevention = listOf(line.slice(8));
        else if (!out.problem) out.problem = line;
    }
    return out;
};

const parseJson = (raw?: string | null): any => {
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
};

const num = (v: any) => (v === null || v === undefined || v === '' ? undefined : Number(v));

/** แปลงข้อมูลจากเซิร์ฟเวอร์เป็นรูปแบบเดียวกับที่หน้าสแกนได้จาก AI */
const toStats = (a: CameraAnalysisRecord) => {
    const extra = parseJson(a.result_json) ?? {};
    const diag = parseDiagnosis(a.diagnosis_details || a.diagnosis_summary || '');
    const hasColor = [a.color_green_dark, a.color_green_light, a.color_yellow, a.color_brown].some(v => v !== null && v !== undefined);
    const list = (v: any, fallback: string[]) => (Array.isArray(v) && v.length ? v : fallback);
    return {
        plant_name: a.plant_name,
        health_status: a.health_status,
        confidence: num(a.confidence),
        plant_height: num(a.plant_height),
        canopy_width: num(a.canopy_width),
        leaf_size: num(a.leaf_width),
        leaf_count: num(a.leaf_count),
        fresh_weight: num(a.fresh_weight_with_root),
        leaf_color: hasColor ? {
            green_dark: num(a.color_green_dark) ?? 0,
            green_light: num(a.color_green_light) ?? 0,
            yellow: num(a.color_yellow) ?? 0,
            brown: num(a.color_brown) ?? 0,
        } : undefined,
        leaf_colors: parseJson(a.leaf_colors) ?? undefined,
        problem: extra.problem ?? diag.problem,
        symptoms: list(extra.symptoms, diag.symptoms),
        treatments: list(extra.treatments ?? extra.recommendations, diag.treatments),
        cause: extra.cause ?? diag.cause,
        prevention: list(extra.prevention, diag.prevention),
        color_summary: extra.color_summary,
        health_score: extra.health_score,
        affected_area: extra.affected_area,
        growth_stage: extra.growth_stage,
        next_check_days: extra.next_check_days,
        spots: extra.spots,
    };
};

const HistoryDetail: React.FC = ({ route, navigation }: any) => {
    const insets = useSafeAreaInsets();
    // หน้ารายการส่งข้อมูลทั้งก้อนมาให้อยู่แล้ว ถ้ามีแค่ id ค่อยไปดึงจากเซิร์ฟเวอร์
    const passed: CameraAnalysisRecord | undefined = route.params?.analysis;
    const analysisId: number | undefined = route.params?.analysisId;

    const [analysis, setAnalysis] = useState<CameraAnalysisRecord | null>(passed ?? null);
    const [isLoading, setIsLoading] = useState(!passed && !!analysisId);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [viewerIndex, setViewerIndex] = useState<number | null>(null);

    useEffect(() => {
        if (analysis || !analysisId) return;
        let alive = true;
        (async () => {
            try {
                const all = await fetchCameraAlerts();
                if (!alive) return;
                const found = all.find(item => item.id === analysisId);
                if (found) setAnalysis(found);
                else setLoadError('ไม่พบข้อมูลการสแกนนี้แล้ว');
            } catch (e) {
                if (alive) setLoadError('โหลดข้อมูลไม่สำเร็จ ตรวจสอบการเชื่อมต่อแล้วลองใหม่');
            } finally {
                if (alive) setIsLoading(false);
            }
        })();
        return () => { alive = false; };
    }, [analysisId]);

    // ผลจากกล้องคือผลของทั้งแปลง
    const pageTitle = (analysis?.camera_id ?? passed?.camera_id) ? 'ผลวิเคราะห์ทั้งแปลง' : 'รายละเอียดประวัติ';

    if (isLoading || !analysis) {
        return (
            <View style={[styles.screen, { paddingTop: insets.top }]}>
                <StatusBar barStyle="dark-content" backgroundColor="#fff" />
                <ActionBar title={pageTitle} subtitle={isLoading ? 'กำลังโหลด...' : 'ไม่พบข้อมูล'} showBack={true} onBack={() => navigation.goBack()} />
                {isLoading ? (
                    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                        <ActivityIndicator color={theme.colors.primary} />
                    </View>
                ) : (
                    <EmptyState
                        icon="document-text-outline"
                        title={loadError || 'ไม่พบข้อมูลการสแกนนี้'}
                        subtitle="ข้อมูลอาจถูกลบไปแล้ว หรือยังซิงค์กับเซิร์ฟเวอร์ไม่สำเร็จ"
                        actionTitle="ย้อนกลับ"
                        actionIcon="arrow-back-outline"
                        onAction={() => navigation.goBack()}
                    />
                )}
            </View>
        );
    }

    const date = formatDateTime(analysis.timestamp);
    const stats = toStats(analysis);
    const healthInfo = healthBadge(analysis.health_status);

    // รูปทุกจุดของครั้งนี้ ข้อมูลเก่าที่มีรูปเดียวก็คืนใบเดียว
    const gallery = (analysis.camera_analysis_images ?? []).slice().sort((a, b) => a.sort_order - b.sort_order)
        .map(img => `${API_BASE_URL}/storage/${img.image_path}`);
    const images: string[] = gallery.length > 0
        ? gallery
        : [analysis.image_path ? `${API_BASE_URL}/storage/${analysis.image_path}` : `data:image/jpeg;base64,${analysis.image_base64}`];

    const spots = validSpots(stats.spots);
    const spotsOf = (i: number) => spots.filter(sp => (sp.image ?? 1) === i + 1);
    const spotStart = (i: number) => 1 + spots.filter(sp => (sp.image ?? 1) < i + 1).length;
    const orderedSpots = images.flatMap((_, i) => spotsOf(i).map(sp => ({ ...sp, image: i + 1 })));

    const subtitle = route.params?.plotName ? `แปลง ${route.params.plotName} · ${date}` : date;
    const resultText = analysis.diagnosis_details || analysis.diagnosis_summary || '';

    const onShare = async () => {
        try {
            await Share.share({ message: `ผลวิเคราะห์พืช: ${resultText}\nสแกนเมื่อ: ${date}` });
        } catch (error) {
            AppAlert.alert('ผิดพลาด', 'ไม่สามารถแชร์ได้');
        }
    };

    return (
        <View style={[styles.screen, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
            <ActionBar title={pageTitle} subtitle={subtitle} showBack={true} onBack={() => navigation.goBack()} />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + verticalScale(24) }]}
            >
                {/* รูปภาพ ชุดเดียวกับหน้าสแกน */}
                <View style={styles.imageCard}>
                    {images.length === 1 && (
                        <TouchableOpacity activeOpacity={0.9} onPress={() => setViewerIndex(0)} style={StyleSheet.absoluteFill}>
                            <Image source={{ uri: images[0] }} style={StyleSheet.absoluteFill} resizeMode="cover" blurRadius={18} />
                            <View style={[StyleSheet.absoluteFill, styles.imageBlurDim]} />
                            <Image source={{ uri: images[0] }} style={StyleSheet.absoluteFill} resizeMode="contain" />
                            <SpotMarkers imageUri={images[0]} spots={spotsOf(0)} startIndex={spotStart(0)} fit="contain" />
                        </TouchableOpacity>
                    )}
                    {images.length > 1 && (
                        <View style={styles.imageGrid}>
                            {images.map((uri, i) => (
                                <TouchableOpacity
                                    key={i}
                                    activeOpacity={0.9}
                                    onPress={() => setViewerIndex(i)}
                                    style={[
                                        styles.imageGridCell,
                                        images.length === 2 ? styles.imageGridHalf : styles.imageGridQuarter,
                                        images.length === 3 && i === 0 ? styles.imageGridWide : null,
                                    ]}
                                >
                                    <Image source={{ uri }} style={styles.imageCardImg} resizeMode="cover" />
                                    <SpotMarkers imageUri={uri} spots={spotsOf(i)} startIndex={spotStart(i)} />
                                    <View style={styles.imageGridTag}>
                                        <Text style={styles.imageGridTagText}>จุดที่ {i + 1}</Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                    <LinearGradient colors={['rgba(0,0,0,0.0)', 'rgba(0,0,0,0.28)']} style={StyleSheet.absoluteFill} pointerEvents="none" />
                    <View style={styles.expandHint} pointerEvents="none">
                        <AppIcon name="expand-outline" size={moderateScale(13)} color="#FFFFFF" variant="Linear" />
                        <Text style={styles.expandHintText}>แตะเพื่อดูเต็ม</Text>
                    </View>
                    <View style={[styles.imageBadge, { backgroundColor: healthInfo.bg }]}>
                        <AppIcon name={healthInfo.icon} size={12} color={healthInfo.color} />
                        <Text style={[styles.imageBadgeText, { color: healthInfo.color }]}>{healthInfo.text}</Text>
                    </View>
                </View>

                <View style={styles.resultBox}>
                    <AnalysisResult
                        stats={stats}
                        subtitle={route.params?.plotName ? `แปลง ${route.params.plotName}` : date}
                        orderedSpots={orderedSpots}
                        imageCount={images.length}
                    />

                    <AppButton
                        title="ถามต่อใน AI"
                        icon="chatbubble-outline"
                        onPress={() => navigation.navigate('Chat', {
                            analysisContext: `${stats.problem || ''} อาการ: ${stats.symptoms.join(', ')} แก้ไข: ${stats.treatments.join(', ')}`,
                            spots: spotsOf(0),
                            analysis: {
                                plantName: stats.plant_name,
                                problem: stats.problem,
                                healthStatus: stats.health_status,
                                symptoms: stats.symptoms,
                                treatments: stats.treatments,
                            },
                            imageUri: images[0],
                        })}
                        style={{ marginTop: verticalScale(4) }}
                    />

                    <View style={styles.bottomActions}>
                        <TouchableOpacity style={styles.resetBtn} onPress={onShare}>
                            <AppIcon name="share-social-outline" size={scale(17)} color="#555" />
                            <Text style={styles.resetBtnText}>แชร์ผล</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.homeBtn} onPress={() => navigation.goBack()}>
                            <AppIcon name="arrow-back-outline" size={scale(16)} color="#555" />
                            <Text style={styles.homeBtnText}>ย้อนกลับ</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>

            <ImageViewer
                visible={viewerIndex !== null}
                initialIndex={viewerIndex ?? 0}
                onClose={() => setViewerIndex(null)}
                images={images.map((uri, i) => ({
                    uri,
                    spots: spotsOf(i),
                    spotStart: spotStart(i),
                    caption: images.length > 1 ? `จุดที่ ${i + 1}` : 'ภาพที่วิเคราะห์',
                }))}
            />
        </View>
    );
};

export default HistoryDetail;
