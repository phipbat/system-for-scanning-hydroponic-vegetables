// ไฟล์สำหรับหน้า HistoryDetail (กู้คืน UI ตาราง 3 คอลัมน์ และตัดค่า pH ออก)
import React, { useEffect, useState } from 'react';
import { View, ScrollView, Image, TouchableOpacity, StatusBar, Share, Alert, ActivityIndicator } from 'react-native';
import Text from '../../components/CustomText';
import AppButton from '../../components/AppButton';
import EmptyState from '../../components/EmptyState';
import LeafColorScatter, { parseLeafColors } from '../../components/LeafColorScatter';
import MetricBars from '../../components/MetricBars';
import MeasureRow, { measuresFromAnalysis } from '../../components/MeasureRow';
import { formatDateTime, formatMeasure } from '../../utils/format';
import { healthBadge } from '../../utils/health';
import { fetchCameraAlerts, CameraAnalysisRecord, API_BASE_URL } from '../../services/api';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../styles/theme';
import { scale, verticalScale } from '../../utils/responsive';
import ActionBar from '../../components/ActionBar';
import { LinearGradient } from 'expo-linear-gradient';
import { historyDetailStyles as styles } from '../../styles/historyDetailStyles';

/**
 * diagnosis_details ถูกบันทึกเป็น "ปัญหา\nอาการ: a, b, c\nแก้ไข: x, y, z"
 * แยกกลับออกมาเพื่อวาดเป็นการ์ดแบบเดียวกับหน้าวิเคราะห์ ไม่ใช่ย่อหน้ารวมก้อนเดียว
 */
const parseDiagnosis = (text: string) => {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    let problem = '';
    let symptoms: string[] = [];
    let treatments: string[] = [];

    for (const line of lines) {
        const listOf = (value: string) => value.split(/[,;]\s*/).map(v => v.trim()).filter(Boolean);
        if (line.startsWith('อาการ:')) symptoms = listOf(line.slice('อาการ:'.length));
        else if (line.startsWith('แก้ไข:')) treatments = listOf(line.slice('แก้ไข:'.length));
        else if (!problem) problem = line;
    }

    return { problem, symptoms, treatments };
};

/** แปลงข้อมูลดิบจาก API ให้เป็นรูปที่หน้านี้ใช้วาด */
const toRecord = (analysis: CameraAnalysisRecord) => ({
    date: formatDateTime(analysis.timestamp),
    plantName: analysis.plant_name,
    healthStatus: analysis.health_status,
    imageUri: analysis.image_path
        ? `${API_BASE_URL}/storage/${analysis.image_path}`
        : `data:image/jpeg;base64,${analysis.image_base64}`,
    // รูปทุกจุดของครั้งนี้ ถ้าเป็นข้อมูลเก่าที่มีรูปเดียวก็คืนใบเดียว
    spots: (analysis.camera_analysis_images ?? [])
        .slice()
        .sort((a, b) => a.sort_order - b.sort_order)
        .map(image => ({ spot: image.spot, uri: `${API_BASE_URL}/storage/${image.image_path}` })),
    result: analysis.diagnosis_details || analysis.diagnosis_summary || '',
    leafColors: parseLeafColors(analysis),
    confidence: formatMeasure(analysis.confidence),
    diagnosis: parseDiagnosis(analysis.diagnosis_details || analysis.diagnosis_summary || ''),
});

const HistoryDetail: React.FC = ({ route, navigation }: any) => {
    const insets = useSafeAreaInsets();
    // หน้ารายการส่งข้อมูลทั้งก้อนมาให้อยู่แล้ว ถ้ามีแค่ id ค่อยไปดึงจากเซิร์ฟเวอร์
    const passed: CameraAnalysisRecord | undefined = route.params?.analysis;
    const analysisId: number | undefined = route.params?.analysisId;

    const [analysis, setAnalysis] = useState<CameraAnalysisRecord | null>(passed ?? null);
    const [isLoading, setIsLoading] = useState(!passed && !!analysisId);
    const [loadError, setLoadError] = useState<string | null>(null);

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

    const header = (subtitle: string) => (
        <ActionBar title="รายละเอียดประวัติ" subtitle={subtitle} showBack={true} onBack={() => navigation.goBack()} />
    );

    // เดิมหน้านี้อ่าน route.params.record ซึ่งไม่มีใครส่งมาให้เลย แล้ว return null
    // กดจากประวัติสแกนจึงเจอหน้าขาวเปล่าๆ ตอนนี้มีทั้งสถานะกำลังโหลดและสถานะไม่พบข้อมูล
    if (isLoading) {
        return (
            <View style={[styles.container, { paddingTop: insets.top }]}>
                <StatusBar barStyle="dark-content" backgroundColor="#fff" />
                {header('กำลังโหลด...')}
                <View style={styles.centerBox}><ActivityIndicator color={theme.colors.primary} /></View>
            </View>
        );
    }

    if (!analysis) {
        return (
            <View style={[styles.container, { paddingTop: insets.top }]}>
                <StatusBar barStyle="dark-content" backgroundColor="#fff" />
                {header('ไม่พบข้อมูล')}
                <EmptyState
                    icon="document-text-outline"
                    title={loadError || 'ไม่พบข้อมูลการสแกนนี้'}
                    subtitle="ข้อมูลอาจถูกลบไปแล้ว หรือยังซิงค์กับเซิร์ฟเวอร์ไม่สำเร็จ"
                    actionTitle="ย้อนกลับ"
                    actionIcon="arrow-back-outline"
                    onAction={() => navigation.goBack()}
                />
            </View>
        );
    }

    const record = toRecord(analysis);
    const healthInfo = healthBadge(analysis.health_status);

    const onShare = async () => {
        try {
            await Share.share({
                message: `ผลวิเคราะห์โรคพืช: ${record.result}\nสแกนเมื่อ: ${record.date}`,
            });
        } catch (error) {
            Alert.alert('ผิดพลาด', 'ไม่สามารถแชร์ได้');
        }
    };


    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor="#fff" />
            
            <ActionBar 
                title="รายละเอียดประวัติ" 
                subtitle={record.date}
                showBack={true} 
                onBack={() => navigation.goBack()} 
            />

            <ScrollView 
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollPadding}
            >
                {/* ── Main Image Card ── */}
                <View style={styles.imageCard}>
                    <Image 
                        source={{ uri: record.imageUri }} 
                        style={styles.mainImage}
                        resizeMode="cover"
                    />
                    <LinearGradient 
                        colors={['transparent', 'rgba(0,0,0,0.6)']} 
                        style={styles.imageOverlay} 
                    />
                    <View style={styles.imageTag}>
                        <Ionicons name="calendar" size={12} color="#fff" />
                        <Text style={styles.imageTagText}>{record.date}</Text>
                    </View>
                </View>

                {/* ── รูปจุดอื่นในการสแกนครั้งเดียวกัน ── */}
                {record.spots.length > 1 && (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.spotRow}>
                        {record.spots.map(item => (
                            <View key={item.spot} style={styles.spotThumb}>
                                <Image source={{ uri: item.uri }} style={styles.spotThumbImg} />
                                <View style={styles.spotTag}>
                                    <Text style={styles.spotTagText}>จุดที่ {item.spot}</Text>
                                </View>
                            </View>
                        ))}
                    </ScrollView>
                )}

                {/* ── การ์ดสรุป: ชื่อพืช + ความแม่นยำ + สถานะ ชุดเดียวกับหน้าวิเคราะห์ ── */}
                <View style={styles.summaryCard}>
                    <View style={styles.summaryInfo}>
                        <Text style={styles.plantName} numberOfLines={1}>{record.plantName || 'ผลวิเคราะห์'}</Text>
                        <Text style={styles.confidenceText}>ความแม่นยำ {record.confidence}%</Text>
                    </View>
                    <View style={[styles.healthBadge, { backgroundColor: healthInfo.bg }]}>
                        <Ionicons name={healthInfo.icon} size={12} color={healthInfo.color} />
                        <Text style={[styles.healthBadgeText, { color: healthInfo.color }]}>{healthInfo.text}</Text>
                    </View>
                </View>

                {/* ── ค่าวัด 5 ช่อง เรียงแถวเดียว ชุดเดียวกับหน้าวิเคราะห์ด้วย AI ── */}
                <View style={styles.measureContainer}>
                    <View style={styles.measureHeader}>
                        <Text style={styles.measureTitle}>ค่าวิเคราะห์การเติบโต</Text>
                    </View>
                    <MeasureRow values={measuresFromAnalysis(analysis)} bare />

                    {/* แถบเทียบกับช่วงเต็ม ชุดเดียวกับหน้าวิเคราะห์ */}
                    <View style={styles.metricBarsBox}>
                        <MetricBars
                            values={{
                                plant_height: analysis.plant_height,
                                canopy_width: analysis.canopy_width,
                                leaf_width: analysis.leaf_width,
                                leaf_count: analysis.leaf_count,
                                fresh_weight: analysis.fresh_weight_with_root,
                            }}
                        />
                    </View>
                </View>

                {/* ── กระจายสีใบ: แกนนอน = สัดส่วน, แกนตั้ง = ความสว่าง, ขนาดจุด = สัดส่วน ── */}
                {record.leafColors.length > 0 && (
                    <View style={styles.chartCard}>
                        <View style={styles.measureHeader}>
                            <Text style={styles.measureTitle}>การกระจายของสีใบ</Text>
                        </View>
                        <LeafColorScatter colors={record.leafColors} />
                    </View>
                )}

                {/* ── ปัญหาที่พบ / วิธีแก้ไข: การ์ดชุดเดียวกับหน้าวิเคราะห์ด้วย AI ── */}
                <View style={styles.detailCard}>
                    <View style={styles.infoCardHeader}>
                        <Text style={styles.infoCardTitle}>ปัญหาที่พบ</Text>
                        <Text style={styles.countChip}>{record.diagnosis.symptoms.length} อาการ</Text>
                    </View>
                    <Text style={styles.infoProblemText}>
                        {record.diagnosis.problem && record.diagnosis.problem !== 'Normal'
                            ? record.diagnosis.problem
                            : 'ไม่พบปัญหา'}
                    </Text>
                    {record.diagnosis.symptoms.map((sym: string, i: number) => (
                        <View key={i} style={styles.infoBulletRow}>
                            <View style={styles.infoDot} />
                            <Text style={styles.infoBulletText}>{sym}</Text>
                        </View>
                    ))}
                </View>

                <View style={styles.detailCard}>
                    <View style={styles.infoCardHeader}>
                        <Text style={styles.infoCardTitle}>วิธีแก้ไข</Text>
                        <Text style={styles.countChip}>{record.diagnosis.treatments.length} ขั้นตอน</Text>
                    </View>
                    {record.diagnosis.treatments.length === 0 && (
                        <Text style={styles.infoBulletText}>ดูแลตามปกติ</Text>
                    )}
                    {record.diagnosis.treatments.map((t: string, i: number) => (
                        <View key={i} style={styles.infoBulletRow}>
                            <Text style={styles.stepNumber}>{i + 1}</Text>
                            <Text style={styles.infoBulletText}>{t}</Text>
                        </View>
                    ))}
                </View>

                {/* ── Action Buttons ── */}
                <View style={styles.actionContainer}>
                    <TouchableOpacity style={styles.shareBtn} onPress={onShare}>
                        <Ionicons name="share-social-outline" size={20} color={theme.colors.primary} />
                        <Text style={styles.shareBtnText}>แชร์ผลวิเคราะห์</Text>
                    </TouchableOpacity>

                    <AppButton
                        title="ถาม AI เพิ่มเติม"
                        icon="chatbubble-ellipses-outline"
                        // ChatScreen อ่าน analysisContext ไม่ได้อ่าน message ของเดิมกดแล้วไม่เกิดอะไรขึ้น
                        onPress={() => navigation.navigate('Chat', {
                            analysisContext: record.result,
                            analysis: {
                                plantName: record.plantName,
                                healthStatus: record.healthStatus,
                                problem: record.result.split('\n')[0],
                                symptoms: [],
                                treatments: [],
                            },
                            imageUri: record.imageUri,
                        })}
                    />
                </View>

                <View style={{ height: verticalScale(40) }} />
            </ScrollView>
        </View>
    );
};

export default HistoryDetail;
