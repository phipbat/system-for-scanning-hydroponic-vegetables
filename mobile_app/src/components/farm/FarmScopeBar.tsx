import React from 'react';
import { View, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import Text from '../CustomText';
import AppIcon from '../AppIcon';
import { FarmRecord, PlantRecord } from '../../services/api';
import { plantCode } from '../../utils/plantCode';
import { scale, verticalScale, fontScale, moderateScale } from '../../utils/responsive';
import { theme } from '../../styles/theme';

export type ScopeMode = 'farm' | 'plant';

type Props = {
    farms: FarmRecord[];
    farmId: number | null;
    onFarm: (id: number) => void;
    mode: ScopeMode;
    onMode: (mode: ScopeMode) => void;
    plants: PlantRecord[];
    /** ป้ายปุ่มดูทั้งฟาร์ม เช่น "ทั้งฟาร์ม (2 แปลง)" */
    farmLabel?: string;
    /** แสดงแค่การเลือกฟาร์ม ไม่มีปุ่มดูรายต้น */
    farmOnly?: boolean;
    /** ข้อความท้ายชื่อฟาร์ม เช่น "2 แปลง" */
    metaText?: string;
    plantId: number | null;
    onPlant: (id: number) => void;
};

/**
 * เลือกว่าจะดูข้อมูลระดับไหน: ทั้งฟาร์ม หรือ ทีละต้นตามรหัส
 * ผลของต้นต่างกันไม่ถูกเอามาปนกัน ยกเว้นตอนเลือกดูทั้งฟาร์มเอง
 */
export default function FarmScopeBar({ farms, farmId, onFarm, mode, onMode, plants, plantId, onPlant, farmLabel, farmOnly, metaText }: Props) {
    const farm = farms.find(f => f.id === farmId);

    return (
        <View style={styles.wrap}>
            {farms.length > 1 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
                    {farms.map(f => {
                        const active = f.id === farmId;
                        return (
                            <TouchableOpacity
                                key={f.id}
                                style={[styles.farmChip, active && styles.farmChipActive]}
                                activeOpacity={0.8}
                                onPress={() => onFarm(f.id)}
                            >
                                <AppIcon name="farm" size={moderateScale(14)} color={active ? theme.colors.primary : '#94A3B8'} />
                                <Text style={[styles.farmChipText, active && styles.farmChipTextActive]} numberOfLines={1}>{f.name}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            ) : (
                <View style={styles.farmLine}>
                    <AppIcon name="farm" size={moderateScale(15)} color={theme.colors.primary} />
                    <Text style={styles.farmName} numberOfLines={1}>{farm?.name ?? 'ฟาร์มของฉัน'}</Text>
                    <Text style={styles.farmMeta}>{metaText ?? `${plants.length} ต้น`}</Text>
                </View>
            )}

            {!farmOnly && <View style={styles.segment}>
                {([
                    { key: 'farm', label: farmLabel ?? `ทั้งฟาร์ม (${plants.length} ต้น)` },
                    { key: 'plant', label: 'ดูรายต้น' },
                ] as const).map(item => {
                    const active = mode === item.key;
                    return (
                        <TouchableOpacity
                            key={item.key}
                            style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                            activeOpacity={0.8}
                            onPress={() => onMode(item.key)}
                        >
                            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{item.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>}

            {!farmOnly && mode === 'plant' && (
                plants.length === 0 ? (
                    <Text style={styles.empty}>ยังไม่มีต้นในฟาร์มนี้ · สแกนต้นแรกแล้วระบบจะออกรหัสให้</Text>
                ) : (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
                        {plants.map(p => {
                            const active = p.id === plantId;
                            return (
                                <TouchableOpacity
                                    key={p.id}
                                    style={[styles.plantChip, active && styles.plantChipActive]}
                                    activeOpacity={0.8}
                                    onPress={() => onPlant(p.id)}
                                >
                                    <Text style={[styles.plantCode, active && styles.plantTextActive]}>{plantCode(p.id)}</Text>
                                    <Text style={[styles.plantName, active && styles.plantTextActive]} numberOfLines={1}>{p.name}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                )
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        marginBottom: verticalScale(12),
        gap: verticalScale(10),
    },
    scroll: {
        marginHorizontal: -scale(16),
        flexGrow: 0,
    },
    row: {
        paddingHorizontal: scale(16),
        gap: scale(8),
    },
    farmLine: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
    },
    farmName: {
        flexShrink: 1,
        fontSize: fontScale(13.5),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    farmMeta: {
        fontSize: fontScale(11),
        color: '#94A3B8',
    },
    farmChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(5),
        maxWidth: scale(180),
        paddingHorizontal: scale(12),
        height: verticalScale(32),
        borderRadius: scale(16),
        borderWidth: 1,
        borderColor: '#E5E9EE',
        backgroundColor: '#FFFFFF',
    },
    farmChipActive: {
        borderColor: '#C8E6C9',
        backgroundColor: theme.colors.primaryLight,
    },
    farmChipText: {
        flexShrink: 1,
        fontSize: fontScale(11.5),
        color: '#64748B',
    },
    farmChipTextActive: {
        color: theme.colors.primaryDark,
        fontWeight: 'bold',
    },
    segment: {
        flexDirection: 'row',
        padding: scale(3),
        borderRadius: scale(10),
        backgroundColor: '#F1F4F6',
    },
    segmentBtn: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: verticalScale(7),
        borderRadius: scale(8),
    },
    segmentBtnActive: {
        backgroundColor: '#FFFFFF',
        shadowColor: '#0F172A',
        shadowOpacity: 0.06,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 1 },
        elevation: 1,
    },
    segmentText: {
        fontSize: fontScale(11.5),
        color: '#64748B',
        fontWeight: '600',
    },
    segmentTextActive: {
        color: theme.colors.primaryDark,
        fontWeight: 'bold',
    },
    plantChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
        maxWidth: scale(190),
        paddingHorizontal: scale(12),
        paddingVertical: verticalScale(7),
        borderRadius: scale(20),
        backgroundColor: '#F4F6F8',
        borderWidth: 1,
        borderColor: '#E8ECEF',
    },
    plantChipActive: {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
    },
    plantCode: {
        fontSize: fontScale(10),
        fontWeight: 'bold',
        color: theme.colors.primary,
    },
    plantName: {
        flexShrink: 1,
        fontSize: fontScale(11.5),
        fontWeight: '600',
        color: '#334155',
    },
    plantTextActive: {
        color: '#FFFFFF',
    },
    empty: {
        fontSize: fontScale(11.5),
        color: '#94A3B8',
    },
});
