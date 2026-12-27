import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import Text from '../CustomText';
import AppIcon from '../AppIcon';
import { CameraAnalysisRecord, PlantRecord } from '../../services/api';
import { plantCode } from '../../utils/plantCode';
import { HEALTH_META, healthKeyOf } from '../../utils/health';
import { formatRelative } from '../../utils/format';
import { scale, verticalScale, fontScale, moderateScale } from '../../utils/responsive';
import { theme } from '../../styles/theme';

type Props = {
    plants: PlantRecord[];
    /** ผลสแกนทั้งหมดในฟาร์ม ใช้นับและหาผลล่าสุดของแต่ละต้น */
    analyses: CameraAnalysisRecord[];
    onPressPlant?: (plant: PlantRecord) => void;
    title?: string;
};

/**
 * ตารางสุขภาพรายต้นในฟาร์ม หนึ่งแถว = หนึ่งต้น (รหัส P-xxxx)
 * ดูทั้งฟาร์มแล้วยังรู้ว่าต้นไหนมีปัญหา ไม่ต้องเดาจากตัวเลขรวม
 */
export default function PlantHealthTable({ plants, analyses, onPressPlant, title = 'สุขภาพรายต้น' }: Props) {
    if (plants.length === 0) return null;

    const rows = plants.map(plant => {
        const mine = analyses.filter(a => a.plant_id != null && Number(a.plant_id) === plant.id);
        const latest = mine[0] ?? plant.latestAnalysis ?? plant.latest_analysis ?? null;
        return {
            plant,
            count: mine.length || plant.analyses_count || 0,
            latest,
            key: latest ? healthKeyOf(latest.health_status) : null,
        };
    });
    // ต้นที่มีปัญหาขึ้นก่อน ต้นที่ยังไม่เคยสแกนไว้ท้าย
    const rank = { danger: 0, warning: 1, healthy: 2 } as const;
    rows.sort((a, b) => (a.key ? rank[a.key] : 3) - (b.key ? rank[b.key] : 3));

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.hint}>{plants.length} ต้น</Text>
            </View>

            <View style={styles.headRow}>
                <Text style={[styles.headCell, styles.colPlant]}>ต้น</Text>
                <Text style={[styles.headCell, styles.colCount]}>สแกน</Text>
                <Text style={[styles.headCell, styles.colStatus]}>ล่าสุด</Text>
            </View>

            {rows.map(({ plant, count, latest, key }, index) => {
                const meta = key ? HEALTH_META[key] : null;
                return (
                    <TouchableOpacity
                        key={plant.id}
                        style={[styles.row, index === rows.length - 1 && styles.rowLast]}
                        activeOpacity={onPressPlant ? 0.7 : 1}
                        disabled={!onPressPlant}
                        onPress={() => onPressPlant?.(plant)}
                    >
                        <View style={styles.colPlant}>
                            <Text style={styles.code}>{plantCode(plant.id)}</Text>
                            <Text style={styles.name} numberOfLines={1}>{plant.name}</Text>
                        </View>
                        <Text style={[styles.count, styles.colCount]}>{count}</Text>
                        <View style={[styles.colStatus, styles.statusCell]}>
                            {meta ? (
                                <>
                                    <View style={[styles.badge, { backgroundColor: meta.bg }]}>
                                        <Text style={[styles.badgeText, { color: meta.color }]}>{meta.text}</Text>
                                    </View>
                                    <Text style={styles.when} numberOfLines={1}>{formatRelative(latest!.timestamp)}</Text>
                                </>
                            ) : (
                                <Text style={styles.never}>ยังไม่เคยสแกน</Text>
                            )}
                        </View>
                        {onPressPlant && (
                            <AppIcon name="chevron-forward" size={moderateScale(14)} color="#B0B8C1" />
                        )}
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        // ไม่มีกรอบ วางบนพื้นขาวเหมือนหน้าหลัก
        backgroundColor: 'transparent',
        borderRadius: scale(14),
        paddingTop: verticalScale(12),
        marginBottom: verticalScale(14),
    },
    header: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        marginBottom: verticalScale(8),
    },
    title: {
        fontSize: fontScale(13.5),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    hint: {
        fontSize: fontScale(11),
        color: '#94A3B8',
    },
    headRow: {
        flexDirection: 'row',
        paddingVertical: verticalScale(6),
        borderBottomWidth: 1,
        borderBottomColor: '#EEF1F4',
    },
    headCell: {
        fontSize: fontScale(10.5),
        color: '#94A3B8',
        fontWeight: '600',
    },
    colPlant: { flex: 1, minWidth: 0 },
    colCount: { width: scale(44), textAlign: 'center' },
    colStatus: { width: scale(104) },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(4),
        paddingVertical: verticalScale(10),
        borderBottomWidth: 1,
        borderBottomColor: '#F3F5F7',
    },
    rowLast: {
        borderBottomWidth: 0,
    },
    code: {
        fontSize: fontScale(10),
        fontWeight: 'bold',
        color: theme.colors.primary,
        letterSpacing: 0.3,
    },
    name: {
        fontSize: fontScale(12.5),
        fontWeight: '600',
        color: '#1A1A2E',
        marginTop: verticalScale(1),
    },
    count: {
        fontSize: fontScale(13),
        fontWeight: 'bold',
        color: '#334155',
    },
    statusCell: {
        alignItems: 'flex-start',
        gap: verticalScale(2),
    },
    badge: {
        paddingHorizontal: scale(7),
        paddingVertical: verticalScale(2),
        borderRadius: scale(6),
    },
    badgeText: {
        fontSize: fontScale(10.5),
        fontWeight: 'bold',
    },
    when: {
        fontSize: fontScale(10),
        color: '#94A3B8',
    },
    never: {
        fontSize: fontScale(10.5),
        color: '#B0B8C1',
    },
});
