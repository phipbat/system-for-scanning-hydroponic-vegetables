import React from 'react';
import { View, StyleSheet } from 'react-native';
import Text from './CustomText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { scale, verticalScale, fontScale, moderateScale } from '../utils/responsive';
import { formatMeasure } from '../utils/format';
import { theme } from '../styles/theme';

/**
 * แถวค่าวัด 5 ช่องจากผลวิเคราะห์
 *
 * เดิมมี 4 สำเนา (หน้าแรก, หน้าวิเคราะห์, หน้ารายละเอียดประวัติ, หน้าติดตามการเติบโต)
 * ชื่อกับไอคอนตรงกันบ้างไม่ตรงบ้าง หน้าแรกวางคนละแบบ และตัวเลขบางหน้าขึ้น "18.00"
 * รวมมาไว้ที่เดียว ทุกหน้าจึงได้หน้าตาและรูปแบบตัวเลขชุดเดียวกัน
 */
export type MeasureValues = {
    height?: number | string | null;
    canopy?: number | string | null;
    leaf?: number | string | null;
    leafCount?: number | string | null;
    weight?: number | string | null;
};

/** ดึงค่าวัดออกจากผลวิเคราะห์ที่ได้จาก API */
export const measuresFromAnalysis = (analysis: any): MeasureValues => ({
    height: analysis?.plant_height,
    canopy: analysis?.canopy_width,
    leaf: analysis?.leaf_width,
    leafCount: analysis?.leaf_count,
    weight: analysis?.fresh_weight_with_root,
});

const ITEMS: { key: keyof MeasureValues; label: string; unit: string; icon: any }[] = [
    { key: 'height', label: 'สูง', unit: 'ซม.', icon: 'ruler' },
    { key: 'canopy', label: 'พุ่ม', unit: 'ซม.', icon: 'arrow-expand-horizontal' },
    { key: 'leaf', label: 'ใบ', unit: 'ซม.', icon: 'leaf' },
    { key: 'leafCount', label: 'นับใบ', unit: 'ใบ', icon: 'format-list-bulleted-type' },
    { key: 'weight', label: 'น้ำหนัก', unit: 'กรัม', icon: 'scale-balance' },
];

type Props = {
    values: MeasureValues;
    title?: string;
    /** วางในการ์ดของหน้าอยู่แล้ว ไม่ต้องมีกรอบซ้อนอีก */
    bare?: boolean;
};

export default function MeasureRow({ values, title = 'ค่าวิเคราะห์การเติบโต', bare = false }: Props) {
    const grid = (
        <View style={styles.grid}>
            {ITEMS.map(item => (
                <View key={item.key} style={styles.box}>
                    <View style={styles.iconCircle}>
                        <MaterialCommunityIcons name={item.icon} size={moderateScale(13)} color={theme.colors.primary} />
                    </View>
                    <Text style={styles.label} numberOfLines={1}>{item.label}</Text>
                    <View style={styles.valueBox}>
                        <Text style={styles.value} numberOfLines={1}>{formatMeasure(values[item.key])}</Text>
                        <Text style={styles.unit} numberOfLines={1}>{item.unit}</Text>
                    </View>
                </View>
            ))}
        </View>
    );

    if (bare) return grid;

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <Text style={styles.title}>{title}</Text>
            </View>
            {grid}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#fff',
        borderRadius: scale(16),
        padding: scale(14),
        marginBottom: verticalScale(12),
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
        marginBottom: verticalScale(16),
    },
    title: {
        fontSize: fontScale(14),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    grid: {
        flexDirection: 'row',
        gap: scale(5),
    },
    box: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: verticalScale(8),
        paddingHorizontal: scale(2),
        backgroundColor: '#F8FAFC',
        borderRadius: scale(12),
    },
    iconCircle: {
        width: scale(22),
        height: scale(22),
        borderRadius: scale(11),
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: verticalScale(3),
    },
    label: {
        fontSize: fontScale(9),
        color: '#64748B',
        fontWeight: '700',
        marginBottom: 2,
    },
    valueBox: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 2,
    },
    value: {
        fontSize: fontScale(12.5),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    unit: {
        fontSize: fontScale(7.5),
        color: '#94A3B8',
        fontWeight: 'bold',
    },
});
