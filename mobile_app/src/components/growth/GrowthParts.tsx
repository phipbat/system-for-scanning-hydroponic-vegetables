// ชิ้นส่วนกลางของหน้าการเติบโต ใช้ร่วมกันระหว่างหน้าแปลง (แท็บฟาร์ม) กับหน้าต้นรายต้น (แท็บวิเคราะห์)
import React, { useMemo, useState } from 'react';
import { View, TouchableOpacity, ScrollView, useWindowDimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import Text from '../CustomText';
import AppButton from '../AppButton';
import AppIcon from '../AppIcon';
import { API_BASE_URL, CameraAnalysisRecord } from '../../services/api';
import { formatDayMonth } from '../../utils/format';
import { growthStyles as styles } from '../../styles/growthStyles';
import { scale, verticalScale, moderateScale } from '../../utils/responsive';
import { theme } from '../../styles/theme';

/** ผลถ่ายจากกล้องที่ AI บอกว่าไม่มีผักในภาพ ไม่นับเข้ากราฟ */
export const isNoVegetable = (a: CameraAnalysisRecord) => !!a.diagnosis_summary?.startsWith('ไม่พบผักในภาพ');

// ---------- ค่าที่ใช้วาดกราฟ ----------
type MetricKey = 'height' | 'canopy' | 'leafWidth' | 'leafCount' | 'weight' | 'damage';

export const METRICS: { key: MetricKey; label: string; unit: string; color: string; pick: (a: CameraAnalysisRecord) => number | null; lowerIsBetter?: boolean }[] = [
    { key: 'height', label: 'ความสูง', unit: 'ซม.', color: '#2E7D32', pick: a => num(a.plant_height) },
    { key: 'canopy', label: 'ความกว้างพุ่ม', unit: 'ซม.', color: '#2166C4', pick: a => num(a.canopy_width) },
    { key: 'leafWidth', label: 'ความกว้างใบ', unit: 'ซม.', color: '#6B4FB8', pick: a => num(a.leaf_width) },
    { key: 'leafCount', label: 'จำนวนใบ', unit: 'ใบ', color: '#00897B', pick: a => num(a.leaf_count) },
    { key: 'weight', label: 'น้ำหนักสด', unit: 'ก.', color: '#C96A00', pick: a => num(a.fresh_weight_with_root) },
    {
        key: 'damage', label: 'ใบเหลือง+ไหม้', unit: '%', color: '#C62828', lowerIsBetter: true,
        // รอบที่ไม่มีข้อมูลสีให้ข้าม ไม่งั้นเส้นดิ่งลงศูนย์ทั้งที่ไม่ได้แปลว่าดีขึ้น
        pick: a => (a.color_yellow == null && a.color_brown == null) ? null : Number(a.color_yellow ?? 0) + Number(a.color_brown ?? 0),
    },
];

export function num(v: any): number | null {
    if (v == null || v === '') return null;
    const n = Number(v);
    return isNaN(n) ? null : n;
}

export const fmt = (v: number | null | undefined, digits = 1) => (v == null ? '-' : Number(v).toFixed(digits).replace(/\.0$/, ''));

/** รูปทุกจุดของการสแกนหนึ่งครั้ง (ข้อมูลเก่ามีแค่ image_path ใบเดียว) */
export const imagesOf = (a: CameraAnalysisRecord): string[] => {
    const list = (a.camera_analysis_images ?? [])
        .slice()
        .sort((x, y) => x.sort_order - y.sort_order)
        .map(img => `${API_BASE_URL}/storage/${img.image_path}`);
    if (list.length === 0 && a.image_path) list.push(`${API_BASE_URL}/storage/${a.image_path}`);
    return list;
};

// ---------- ชิ้นส่วนย่อย ----------
export const StatTile = ({ icon, label, value, ink, bg }: { icon: string; label: string; value: string | number; ink: string; bg: string }) => (
    <View style={styles.statTile}>
        <View style={[styles.statIcon, { backgroundColor: bg }]}>
            <AppIcon name={icon} size={moderateScale(16)} color={ink} />
        </View>
        <Text style={styles.statValue} numberOfLines={1}>{value}</Text>
        <Text style={styles.statLabel} numberOfLines={1}>{label}</Text>
    </View>
);

export const MiniStat = ({ label, value }: { label: string; value: string | number }) => (
    <View style={styles.farmStat}>
        <Text style={styles.farmStatValue} numberOfLines={1}>{value}</Text>
        <Text style={styles.farmStatLabel} numberOfLines={1}>{label}</Text>
    </View>
);

export const EmptyCard = ({ icon, title, text, action, onAction }: { icon: string; title: string; text: string; action?: string; onAction?: () => void }) => (
    <View style={[styles.card, styles.emptyCard]}>
        <View style={styles.emptyIcon}>
            <AppIcon name={icon} size={moderateScale(24)} color={theme.colors.primary} />
        </View>
        <Text style={styles.emptyTitle}>{title}</Text>
        <Text style={styles.emptyText}>{text}</Text>
        {action && onAction && <AppButton title={action} icon="scan-outline" onPress={onAction} />}
    </View>
);

/** กราฟการเติบโต (ของต้นเดียวหรือทั้งแปลง) เลือกดูทีละค่า พร้อมบอกว่าเปลี่ยนไปเท่าไรจากครั้งแรก */
export const GrowthChartCard = ({ analyses, subject = 'ต้นนี้' }: { analyses: CameraAnalysisRecord[]; subject?: string }) => {
    const { width } = useWindowDimensions();
    const sorted = useMemo(() => [...analyses].sort((a, b) => +new Date(a.timestamp) - +new Date(b.timestamp)), [analyses]);
    const available = METRICS.filter(m => sorted.some(a => m.pick(a) != null));
    const [picked, setPicked] = useState<MetricKey | null>(null);
    const metric = available.find(m => m.key === picked) ?? available[0];

    if (!metric) {
        return (
            <View style={styles.card}>
                <Text style={styles.cardTitle}>กราฟการเจริญเติบโต</Text>
                <Text style={[styles.note, { marginTop: verticalScale(6) }]}>
                    {analyses.length === 0
                        ? `ยังไม่มีผลวิเคราะห์ของ${subject} กราฟจะขึ้นเองเมื่อมีผลรอบแรกเข้ามา`
                        : `ผลของ${subject}ยังไม่มีค่าวัด (ความสูง พุ่ม ใบ น้ำหนัก) ถ่ายให้เห็นชัดแล้ววิเคราะห์ใหม่`}
                </Text>
            </View>
        );
    }

    const points = sorted
        .map(a => ({ t: a.timestamp, v: metric.pick(a) }))
        .filter((p): p is { t: string; v: number } => p.v != null);
    const first = points[0].v;
    const last = points[points.length - 1].v;
    const delta = last - first;
    const better = metric.lowerIsBetter ? delta < 0 : delta > 0;
    // ป้ายวันที่ใต้กราฟ แสดงไม่เกิน ~5 ป้าย ไม่งั้นทับกัน
    const step = Math.max(1, Math.ceil(points.length / 5));
    const labels = points.map((p, i) => (i % step === 0 || i === points.length - 1 ? formatDayMonth(p.t) : ''));

    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>กราฟการเจริญเติบโต</Text>
                <Text style={styles.cardHint}>{points.length} ครั้ง</Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.metricRow}>
                {available.map(m => {
                    const active = m.key === metric.key;
                    return (
                        <TouchableOpacity
                            key={m.key}
                            style={[styles.metricChip, active && styles.metricChipActive]}
                            onPress={() => setPicked(m.key)}
                        >
                            <Text style={[styles.metricChipText, active && styles.metricChipTextActive]}>{m.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            <View style={styles.metricSummary}>
                <Text style={styles.metricNow}>{fmt(last)}</Text>
                <Text style={styles.metricUnit}>{metric.unit} ล่าสุด</Text>
                {points.length > 1 && (
                    <Text style={[styles.metricDelta, { color: delta === 0 ? '#64748B' : better ? '#2E7D32' : '#C62828' }]}>
                        {delta > 0 ? '+' : ''}{fmt(delta)} {metric.unit} จากครั้งแรก
                    </Text>
                )}
            </View>

            <LineChart
                data={{ labels, datasets: [{ data: points.map(p => p.v), color: () => metric.color, strokeWidth: 2.5 }] }}
                width={width - scale(32) - scale(28) + scale(10)}
                height={verticalScale(170)}
                withInnerLines
                withOuterLines={false}
                withVerticalLines={false}
                withShadow={points.length > 1}
                fromZero={metric.key === 'damage'}
                segments={4}
                chartConfig={{
                    backgroundGradientFrom: '#FFFFFF',
                    backgroundGradientTo: '#FFFFFF',
                    decimalPlaces: metric.key === 'leafCount' ? 0 : 1,
                    color: () => metric.color,
                    labelColor: () => '#94A3B8',
                    fillShadowGradientFrom: metric.color,
                    fillShadowGradientFromOpacity: 0.14,
                    fillShadowGradientTo: metric.color,
                    fillShadowGradientToOpacity: 0,
                    propsForDots: { r: '4', strokeWidth: '2', stroke: '#FFFFFF' },
                    propsForBackgroundLines: { stroke: '#EEF1F4', strokeDasharray: '' },
                    propsForLabels: { fontSize: 10 },
                }}
                bezier={points.length > 2}
                style={styles.chart}
            />

            {points.length < 2 && (
                <Text style={styles.note}>วิเคราะห์{subject}อีกอย่างน้อย 1 ครั้ง กราฟจะเริ่มแสดงแนวโน้ม</Text>
            )}
        </View>
    );
};
