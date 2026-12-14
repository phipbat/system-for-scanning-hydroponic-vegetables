import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Text from './CustomText';
import { Ionicons } from '@expo/vector-icons';
import { scale, verticalScale, fontScale, moderateScale } from '../utils/responsive';

/** สีมาตรฐานของแต่ละกลุ่ม ใช้เมื่อ AI ไม่ได้ส่งรหัสสีจริงมา (ข้อมูลเก่า) */
const FALLBACK_COLORS = [
    { key: 'green_dark',  label: 'เข้ม',   hex: '#1B5E20' },
    { key: 'green_light', label: 'อ่อน',   hex: '#81C784' },
    { key: 'yellow',      label: 'เหลือง', hex: '#F9C74F' },
    { key: 'brown',       label: 'น้ำตาล', hex: '#A1673A' },
] as const;

export type LeafColorValues = {
    green_dark?: number | string | null;
    green_light?: number | string | null;
    yellow?: number | string | null;
    brown?: number | string | null;
};

const toNumber = (value?: number | string | null): number => {
    if (value === null || value === undefined || value === '') return 0;
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : 0;
};

type Bar = { hex: string; label: string; share: number };

type Props = {
    values?: LeafColorValues | null;
    /** JSON string จาก API: [{ hex, share, label }] */
    rawColors?: string | null;
    caption?: string;
};

// ความสูงสูงสุดของแท่ง คุมไว้ให้การ์ดทั้งใบไม่เกินขนาดเดิม
const BAR_MAX_HEIGHT = 56;

export default function LeafColorChart({ values, rawColors, caption }: Props) {
    // ถ้ามีรหัสสีจริงจาก AI ใช้อันนั้น ไม่งั้นถอยไปใช้สีมาตรฐานตามสัดส่วนที่มี
    const bars: Bar[] = useMemo(() => {
        if (rawColors) {
            try {
                const parsed = JSON.parse(rawColors);
                if (Array.isArray(parsed)) {
                    const valid = parsed
                        .filter(item => typeof item?.hex === 'string' && toNumber(item.share) > 0)
                        .map(item => ({
                            hex: item.hex as string,
                            label: typeof item.label === 'string' ? item.label : '',
                            share: toNumber(item.share),
                        }));
                    // จำกัด 5 แท่ง ไม่งั้นแท่งจะแคบจนอ่านตัวเลขไม่ออก
                    if (valid.length > 0) return valid.slice(0, 5);
                }
            } catch {
                // JSON เสีย — ตกไปใช้สีมาตรฐานด้านล่าง
            }
        }

        return FALLBACK_COLORS
            .map(c => ({ hex: c.hex, label: c.label, share: toNumber(values?.[c.key as keyof LeafColorValues]) }))
            .filter(c => c.share > 0);
    }, [rawColors, values]);

    const total = bars.reduce((sum, b) => sum + b.share, 0);
    const hasData = bars.length > 0;

    // สัดส่วนใบไม่สมบูรณ์ คิดจากคอลัมน์เปอร์เซ็นต์เดิมซึ่งตรงไปตรงมากว่า
    const yellowBrown = toNumber(values?.yellow) + toNumber(values?.brown);
    const allCategories = toNumber(values?.green_dark) + toNumber(values?.green_light) + yellowBrown;
    const badShare = allCategories > 0 ? (yellowBrown / allCategories) * 100 : 0;

    if (!hasData) {
        return (
            <View style={styles.card}>
                <View style={styles.headerRow}>
                    <Text style={styles.title}>วิเคราะห์สีใบผัก</Text>
                </View>
                <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>ยังไม่มีข้อมูลสี</Text>
                    <Text style={styles.emptyHint}>สแกนผักเพื่อให้ AI วิเคราะห์สีใบ</Text>
                </View>
            </View>
        );
    }

    // แท่งที่สูงสุดเต็มความสูง แท่งอื่นไล่ตามสัดส่วน อ่านความต่างง่ายกว่าอิง 100
    const maxShare = Math.max(...bars.map(b => b.share));
    const percent = (share: number) => (total > 0 ? (share / total) * 100 : 0);

    return (
        <View style={styles.card}>
            <View style={styles.headerRow}>
                <Text style={styles.title}>วิเคราะห์สีใบผัก</Text>
                {allCategories > 0 && (
                    <View style={styles.scorePill}>
                        <Text style={styles.scoreText}>เขียว {Math.round(100 - badShare)}%</Text>
                    </View>
                )}
            </View>

            <View style={styles.chartRow}>
                {bars.map((bar, i) => (
                    <View key={i} style={styles.barColumn}>
                        <Text style={styles.barValue}>{Math.round(percent(bar.share))}%</Text>
                        <View style={styles.barTrack}>
                            <View
                                style={[
                                    styles.barFill,
                                    {
                                        height: Math.max(4, (bar.share / maxShare) * BAR_MAX_HEIGHT),
                                        backgroundColor: bar.hex,
                                    },
                                ]}
                            />
                        </View>
                        <Text style={styles.barLabel} numberOfLines={1}>{bar.label}</Text>
                    </View>
                ))}
            </View>

            {badShare >= 15 && (
                <View style={styles.warnRow}>
                    <Ionicons name="alert-circle" size={moderateScale(12)} color="#B26A00" />
                    <Text style={styles.warnText}>
                        ใบเหลือง/น้ำตาล {Math.round(badShare)}% ควรตรวจธาตุอาหาร
                    </Text>
                </View>
            )}

            {caption && <Text style={styles.caption} numberOfLines={1}>{caption}</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#ffffff',
        borderRadius: scale(18),
        paddingHorizontal: scale(14),
        paddingVertical: verticalScale(12),
        marginBottom: verticalScale(14),
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
        marginBottom: verticalScale(10),
    },
    title: {
        color: '#1A1A2E',
        fontSize: fontScale(13.5),
        fontWeight: 'bold',
        flex: 1,
    },
    scorePill: {
        backgroundColor: '#E8F5E9',
        borderRadius: scale(10),
        paddingHorizontal: scale(8),
        paddingVertical: verticalScale(3),
    },
    scoreText: {
        color: '#2E7D32',
        fontSize: fontScale(10),
        fontWeight: '600',
    },
    chartRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: scale(6),
    },
    barColumn: {
        flex: 1,
        alignItems: 'center',
    },
    barValue: {
        color: '#1A1A2E',
        fontSize: fontScale(11),
        fontWeight: 'bold',
        marginBottom: verticalScale(3),
    },
    // ความสูงคงที่เพื่อให้ฐานของทุกแท่งอยู่ระดับเดียวกัน
    barTrack: {
        height: verticalScale(BAR_MAX_HEIGHT),
        width: '100%',
        justifyContent: 'flex-end',
        backgroundColor: '#F1F5F9',
        borderRadius: scale(6),
        overflow: 'hidden',
    },
    barFill: {
        width: '100%',
        borderRadius: scale(6),
    },
    barLabel: {
        color: '#64748B',
        fontSize: fontScale(9.5),
        marginTop: verticalScale(4),
    },
    warnRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(5),
        backgroundColor: '#FFF8E1',
        borderRadius: scale(8),
        paddingHorizontal: scale(8),
        paddingVertical: verticalScale(5),
        marginTop: verticalScale(10),
    },
    warnText: {
        color: '#B26A00',
        fontSize: fontScale(10),
        flex: 1,
    },
    caption: {
        color: '#94A3B8',
        fontSize: fontScale(9.5),
        marginTop: verticalScale(8),
    },
    emptyBox: {
        paddingVertical: verticalScale(14),
        alignItems: 'center',
    },
    emptyText: {
        color: '#1A1A2E',
        fontSize: fontScale(12),
        fontWeight: '600',
    },
    emptyHint: {
        color: '#94A3B8',
        fontSize: fontScale(10),
        marginTop: verticalScale(3),
    },
});
