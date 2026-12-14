import React from 'react';
import { View } from 'react-native';
import Text from './CustomText';
import { metricBarsStyles as styles } from '../styles/metricBarsStyles';

/**
 * แถบเปอร์เซ็นต์ค่าการเติบโต
 *
 * ตัวเลขในกล่องบอกค่าจริง แต่ไม่บอกว่าค่านั้น "เยอะหรือน้อย" แถบนี้เทียบกับ
 * ช่วงเต็มของผักสลัดไฮโดรโปนิกส์ทั่วไป จะได้เห็นว่าต้นโตไปถึงไหนแล้ว
 *
 * ค่า max ยกมาจากหน้าติดตามการเจริญเติบโต ทุกหน้าจึงอ่านสเกลเดียวกัน
 */
const METRICS = [
    { key: 'plant_height', label: 'ความสูง', unit: 'ซม.', max: 60, decimals: 1, color: '#166534' },
    { key: 'canopy_width', label: 'วงพุ่ม', unit: 'ซม.', max: 40, decimals: 1, color: '#15803d' },
    { key: 'leaf_width', label: 'กว้างใบ', unit: 'ซม.', max: 20, decimals: 1, color: '#16a34a' },
    { key: 'leaf_count', label: 'จำนวนใบ', unit: 'ใบ', max: 40, decimals: 0, color: '#22c55e' },
    { key: 'fresh_weight', label: 'น้ำหนัก', unit: 'กรัม', max: 200, decimals: 1, color: '#d97706' },
] as const;

export type MetricValues = {
    plant_height?: number | string | null;
    canopy_width?: number | string | null;
    leaf_width?: number | string | null;
    leaf_count?: number | string | null;
    fresh_weight?: number | string | null;
};

export default function MetricBars({ values }: { values: MetricValues }) {
    return (
        <View>
            {METRICS.map(metric => {
                const raw = values[metric.key];
                const num = raw === null || raw === undefined || raw === '' ? null : Number(raw);
                const valid = num !== null && !Number.isNaN(num);
                const percent = valid ? Math.min(100, Math.max(0, (num / metric.max) * 100)) : 0;

                return (
                    <View key={metric.key} style={styles.row}>
                        <View style={styles.labelRow}>
                            <Text style={styles.label}>{metric.label}</Text>
                            <Text style={[styles.value, { color: metric.color }]}>
                                {valid ? `${num.toFixed(metric.decimals)} ${metric.unit}` : '—'}
                            </Text>
                        </View>
                        <View style={styles.track}>
                            <View style={[styles.fill, { width: `${percent}%`, backgroundColor: metric.color }]} />
                        </View>
                    </View>
                );
            })}
        </View>
    );
}
