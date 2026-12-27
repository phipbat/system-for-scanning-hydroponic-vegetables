// การ์ดวิเคราะห์สีใบแบบเป็นระบบ: กราฟแท่ง 4 กลุ่มสี + ตารางความหมาย + สีเด่นที่อ่านได้จากภาพจริง
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Text from '../CustomText';
import { fontScale, scale, verticalScale } from '../../utils/responsive';

type LeafColor = { green_dark?: number; green_light?: number; yellow?: number; brown?: number };
type Swatch = { hex?: string; share?: number; label?: string };

// สีตัวแทนและความหมายของแต่ละกลุ่ม ใช้ร่วมกันทั้งแถบและตาราง
const GROUPS: { key: keyof LeafColor; name: string; meaning: string; color: string }[] = [
    { key: 'green_dark', name: 'เขียวเข้ม', meaning: 'ใบสมบูรณ์ สังเคราะห์แสงได้ดี', color: '#2E7D32' },
    { key: 'green_light', name: 'เขียวอ่อน', meaning: 'ใบอ่อนหรือเริ่มซีด', color: '#8BC34A' },
    { key: 'yellow', name: 'เหลือง', meaning: 'อาจขาดไนโตรเจน / แสงไม่พอ', color: '#F4C430' },
    { key: 'brown', name: 'น้ำตาล', meaning: 'ใบไหม้ เน่า หรือติดเชื้อ', color: '#8D6E63' },
];

const clampPct = (n: any) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));

type Props = { leafColor?: LeafColor | null; swatches?: Swatch[] | null; summary?: string | null };

export default function LeafColorBreakdown({ leafColor, swatches, summary }: Props) {
    const values = GROUPS.map(g => ({ ...g, pct: clampPct(leafColor?.[g.key]) }));
    const total = values.reduce((s, v) => s + v.pct, 0);
    const healthyPct = clampPct((leafColor?.green_dark ?? 0) + (leafColor?.green_light ?? 0));
    const chips = (Array.isArray(swatches) ? swatches : []).filter(s => typeof s?.hex === 'string' && /^#[0-9a-f]{6}$/i.test(s.hex!)).slice(0, 5);

    if (total === 0 && chips.length === 0) return null;

    return (
        <View>
            {total > 0 && (
                <>
                    <View style={styles.headline}>
                        <Text style={styles.bigPct}>{healthyPct}%</Text>
                        <Text style={styles.bigLabel}>ของพื้นที่ใบยังเป็นสีเขียว</Text>
                    </View>

                    {/* กราฟแท่งแนวตั้ง สูง = สัดส่วนพื้นที่ใบ */}
                    <View style={styles.chart}>
                        {values.map(v => (
                            <View key={v.key} style={styles.col}>
                                <Text style={styles.colPct}>{v.pct}%</Text>
                                <View style={styles.colTrack}>
                                    {v.pct > 0 && <View style={[styles.colBar, { height: `${Math.max(4, v.pct)}%`, backgroundColor: v.color }]} />}
                                </View>
                                <Text style={styles.colName} numberOfLines={1}>{v.name}</Text>
                            </View>
                        ))}
                    </View>

                    {/* ตารางแต่ละกลุ่มสี */}
                    <View style={styles.table}>
                        {values.map((v, i) => (
                            <View key={v.key} style={[styles.row, i > 0 && styles.rowBorder]}>
                                <View style={[styles.swatch, { backgroundColor: v.color }]} />
                                <View style={styles.rowBody}>
                                    <Text style={styles.rowName}>{v.name}</Text>
                                    <Text style={styles.rowMeaning} numberOfLines={1}>{v.meaning}</Text>
                                </View>
                                <Text style={styles.rowPct}>{v.pct}%</Text>
                            </View>
                        ))}
                    </View>
                </>
            )}

            {chips.length > 0 && (
                <View style={styles.chipsBlock}>
                    <Text style={styles.subTitle}>สีเด่นที่อ่านได้จากภาพจริง</Text>
                    <View style={styles.chips}>
                        {chips.map((c, i) => (
                            <View key={i} style={styles.chip}>
                                <View style={[styles.chipDot, { backgroundColor: c.hex }]} />
                                <View>
                                    <Text style={styles.chipLabel} numberOfLines={1}>{c.label || c.hex}</Text>
                                    <Text style={styles.chipMeta}>{c.hex!.toUpperCase()} · {clampPct(c.share)}%</Text>
                                </View>
                            </View>
                        ))}
                    </View>
                </View>
            )}

            {!!summary && <Text style={styles.summary}>{summary}</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    headline: { flexDirection: 'row', alignItems: 'baseline', gap: scale(6), marginBottom: verticalScale(8) },
    bigPct: { fontSize: fontScale(22), fontWeight: 'bold', color: '#1B5E20' },
    bigLabel: { fontSize: fontScale(11), color: '#64748B' },
    chart: { flexDirection: 'row', gap: scale(10), marginBottom: verticalScale(12) },
    col: { flex: 1, alignItems: 'center' },
    colPct: { fontSize: fontScale(11), fontWeight: 'bold', color: '#1A1A2E', marginBottom: verticalScale(4) },
    colTrack: { width: '100%', height: verticalScale(96), justifyContent: 'flex-end', alignItems: 'center' },
    colBar: { width: '62%', maxWidth: scale(34), borderTopLeftRadius: scale(6), borderTopRightRadius: scale(6) },
    colName: { fontSize: fontScale(10), color: '#64748B', marginTop: verticalScale(5) },
    table: { borderRadius: scale(10), backgroundColor: '#F8FAFC', paddingHorizontal: scale(10) },
    row: { flexDirection: 'row', alignItems: 'center', gap: scale(8), paddingVertical: verticalScale(8) },
    rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#E2E8F0' },
    swatch: { width: scale(12), height: scale(12), borderRadius: scale(3) },
    rowBody: { flex: 1 },
    rowName: { fontSize: fontScale(11.5), fontWeight: 'bold', color: '#1A1A2E' },
    rowMeaning: { fontSize: fontScale(9.5), color: '#94A3B8', marginTop: 1 },
    rowPct: { width: scale(34), textAlign: 'right', fontSize: fontScale(11.5), fontWeight: 'bold', color: '#1A1A2E' },
    chipsBlock: { marginTop: verticalScale(12) },
    subTitle: { fontSize: fontScale(10.5), fontWeight: '700', color: '#64748B', marginBottom: verticalScale(8) },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: scale(8) },
    chip: {
        flexDirection: 'row', alignItems: 'center', gap: scale(7),
        paddingVertical: verticalScale(6), paddingHorizontal: scale(9),
        borderRadius: scale(10), borderWidth: 1, borderColor: '#EEF1F4', backgroundColor: '#FFFFFF',
    },
    chipDot: { width: scale(18), height: scale(18), borderRadius: scale(9), borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)' },
    chipLabel: { fontSize: fontScale(10.5), fontWeight: 'bold', color: '#1A1A2E', maxWidth: scale(90) },
    chipMeta: { fontSize: fontScale(9), color: '#94A3B8' },
    summary: {
        marginTop: verticalScale(12), fontSize: fontScale(11), lineHeight: verticalScale(17),
        color: '#475569', backgroundColor: '#F1F8F2', borderRadius: scale(10), padding: scale(10),
    },
});
