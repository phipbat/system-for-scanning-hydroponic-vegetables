import React, { useMemo, useState } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import Text from './CustomText';
import { scale, verticalScale, fontScale } from '../utils/responsive';
import { HEALTH_META, healthKeyOf, HealthKey } from '../utils/health';
import { THAI_MONTH } from '../utils/format';

/**
 * สรุปผลวิเคราะห์แบบยอดรวมตามปฏิทิน: วันนี้ / สัปดาห์นี้ / เดือนนี้ / ปีนี้
 * เดิมเป็นช่วงเลื่อน 7 วัน / 4 สัปดาห์ / 6 เดือน + แท่ง 3 สีต่อช่วง ผู้ใช้บอกว่าอ่านแล้วงง
 * ตอนนี้: ประโยคสรุปตัวเลข → แถบสัดส่วนสุขภาพแถบเดียว → 3 ช่องตัวเลข → เทียบช่วงก่อน → กราฟแท่งเดียวต่อวัน/เดือน
 */
type Analysis = {
    timestamp?: string;
    health_status?: string;
    plant_name?: string;
    diagnosis_summary?: string | null;
};

type PeriodKey = 'day' | 'week' | 'month' | 'year';

const PERIODS: { key: PeriodKey; label: string; prev: string }[] = [
    { key: 'day', label: 'วันนี้', prev: 'เมื่อวาน' },
    { key: 'week', label: 'สัปดาห์นี้', prev: 'สัปดาห์ก่อน' },
    { key: 'month', label: 'เดือนนี้', prev: 'เดือนก่อน' },
    { key: 'year', label: 'ปีนี้', prev: 'ปีก่อน' },
];

const THAI_DAY = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const KEYS: HealthKey[] = ['healthy', 'warning', 'danger'];

type Slot = { label: string; start: number; end: number; total: number; bad: number };

/** ช่วงเวลาปัจจุบัน ช่วงก่อนหน้า และช่องย่อยของกราฟ (สัปดาห์เริ่มวันจันทร์) */
const periodOf = (key: PeriodKey, now = new Date()) => {
    const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let start: Date, end: Date, prevStart: Date;
    const slots: Slot[] = [];
    const slot = (label: string, s: Date, e: Date) => slots.push({ label, start: s.getTime(), end: e.getTime(), total: 0, bad: 0 });

    if (key === 'day') {
        start = d0;
        end = new Date(d0.getTime() + 86400000);
        prevStart = new Date(d0.getTime() - 86400000);
        // ช่วงเช้า บ่าย เย็น กลางคืน
        [[0, 6, 'ดึก'], [6, 12, 'เช้า'], [12, 18, 'บ่าย'], [18, 24, 'ค่ำ']].forEach(([a, b, l]) =>
            slot(String(l), new Date(d0.getTime() + Number(a) * 3600000), new Date(d0.getTime() + Number(b) * 3600000)));
    } else if (key === 'week') {
        const back = (d0.getDay() + 6) % 7; // จันทร์ = 0
        start = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() - back);
        end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
        prevStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 7);
        for (let i = 0; i < 7; i++) {
            const s = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
            slot(THAI_DAY[s.getDay()], s, new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1));
        }
    } else if (key === 'month') {
        start = new Date(d0.getFullYear(), d0.getMonth(), 1);
        end = new Date(d0.getFullYear(), d0.getMonth() + 1, 1);
        prevStart = new Date(d0.getFullYear(), d0.getMonth() - 1, 1);
        // แบ่งเป็นสัปดาห์ที่ 1-5 ของเดือน (วันที่ 1-7, 8-14, ...)
        for (let w = 0; w < 5; w++) {
            const s = new Date(start.getFullYear(), start.getMonth(), 1 + w * 7);
            if (s >= end) break;
            const e = new Date(Math.min(end.getTime(), new Date(start.getFullYear(), start.getMonth(), 8 + w * 7).getTime()));
            slot(`${s.getDate()}-${new Date(e.getTime() - 1).getDate()}`, s, e);
        }
    } else {
        start = new Date(d0.getFullYear(), 0, 1);
        end = new Date(d0.getFullYear() + 1, 0, 1);
        prevStart = new Date(d0.getFullYear() - 1, 0, 1);
        for (let m = 0; m < 12; m++) slot(THAI_MONTH[m], new Date(d0.getFullYear(), m, 1), new Date(d0.getFullYear(), m + 1, 1));
    }

    const caption = key === 'day'
        ? `${d0.getDate()} ${THAI_MONTH[d0.getMonth()]}`
        : key === 'week'
            ? `${start.getDate()} ${THAI_MONTH[start.getMonth()]} - ${new Date(end.getTime() - 1).getDate()} ${THAI_MONTH[new Date(end.getTime() - 1).getMonth()]}`
            : key === 'month'
                ? `${THAI_MONTH[start.getMonth()]} ${start.getFullYear() + 543}`
                : `ปี ${start.getFullYear() + 543}`;

    return { start: start.getTime(), end: end.getTime(), prevStart: prevStart.getTime(), slots, caption };
};

/** ชื่อปัญหาคือท่อนแรกของ diagnosis_summary */
const problemNameOf = (a: Analysis): string | null => {
    const first = (a.diagnosis_summary || '').split('|')[0].trim();
    if (!first || first === 'Normal') return null;
    return first.length > 40 ? first.slice(0, 40).trim() + '...' : first;
};

export default function GrowthDashboard({ analyses, subject }: { analyses: Analysis[]; subject?: string }) {
    const [period, setPeriod] = useState<PeriodKey>('week');
    const meta = PERIODS.find(p => p.key === period)!;

    const data = useMemo(() => {
        const p = periodOf(period);
        const timeOf = (a: Analysis) => new Date(a.timestamp ?? '').getTime();
        const cur = analyses.filter(a => { const t = timeOf(a); return t >= p.start && t < p.end; });
        const prevCount = analyses.filter(a => { const t = timeOf(a); return t >= p.prevStart && t < p.start; }).length;

        const counts: Record<HealthKey, number> = { healthy: 0, warning: 0, danger: 0 };
        const problems = new Map<string, number>();
        for (const a of cur) {
            const k = healthKeyOf(a.health_status);
            counts[k] += 1;
            const s = p.slots.find(x => timeOf(a) >= x.start && timeOf(a) < x.end);
            if (s) { s.total += 1; if (k !== 'healthy') s.bad += 1; }
            if (k !== 'healthy') {
                const name = problemNameOf(a);
                if (name) problems.set(name, (problems.get(name) ?? 0) + 1);
            }
        }
        return {
            ...p,
            total: cur.length,
            prevCount,
            counts,
            topProblems: [...problems.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3),
        };
    }, [analyses, period]);

    const { total, counts, prevCount, slots } = data;
    const bad = counts.warning + counts.danger;
    const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
    const diff = total - prevCount;
    const maxSlot = Math.max(1, ...slots.map(s => s.total));
    const barH = verticalScale(104);

    // ประโยคสรุปที่อ่านจบในบรรทัดเดียว
    const headline = total === 0
        ? `${meta.label}ยังไม่มีผลวิเคราะห์`
        : bad === 0
            ? `${meta.label}วิเคราะห์ ${total} ครั้ง สุขภาพดีทั้งหมด`
            : `${meta.label}วิเคราะห์ ${total} ครั้ง พบที่ต้องดูแล ${bad} ครั้ง`;

    return (
        <View style={styles.card}>
            {/* หัวข้อ + บรรทัดรอง (ชื่อฟาร์มอยู่ด้านบนแล้ว ไม่ต้องซ้ำ) */}
            <Text style={styles.title}>สรุปผลวิเคราะห์</Text>
            <Text style={styles.subject} numberOfLines={1}>
                {subject ? `${subject} · ${data.caption}` : data.caption}
            </Text>

            {/* เลือกช่วง: วันนี้ / สัปดาห์นี้ / เดือนนี้ / ปีนี้ */}
            <View style={styles.rangeRow}>
                {PERIODS.map(item => {
                    const active = item.key === period;
                    return (
                        <TouchableOpacity
                            key={item.key}
                            style={[styles.rangeBtn, active && styles.rangeBtnActive]}
                            onPress={() => setPeriod(item.key)}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.rangeText, active && styles.rangeTextActive]} numberOfLines={1}>{item.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            <Text style={styles.headline}>{headline}</Text>
            <Text style={styles.compare}>
                {`${meta.prev} ${prevCount} ครั้ง`}
                {total > 0 || prevCount > 0
                    ? diff === 0 ? ' · เท่ากัน' : ` · ${diff > 0 ? 'มากกว่า' : 'น้อยกว่า'} ${Math.abs(diff)} ครั้ง`
                    : ''}
            </Text>

            {/* ยอดรวมแยกตามผลสุขภาพ */}
            <View style={styles.tiles}>
                {KEYS.map(k => (
                    <View key={k} style={styles.tile}>
                        <View style={styles.tileTop}>
                            <View style={[styles.dot, { backgroundColor: HEALTH_META[k].color }]} />
                            <Text style={styles.tileLabel} numberOfLines={1}>{HEALTH_META[k].text}</Text>
                        </View>
                        <Text style={styles.tileValue}>{counts[k]}<Text style={styles.tileUnit}> ครั้ง</Text></Text>
                        <Text style={styles.tilePct}>{total > 0 ? `${pct(counts[k])}%` : '-'}</Text>
                    </View>
                ))}
            </View>

            {/* กราฟแท่งเดียวต่อช่อง: สูง = จำนวนครั้ง ส่วนสีส้มด้านบน = ครั้งที่ต้องดูแล */}
            {total > 0 && (
                <View style={styles.section}>
                    <Text style={styles.chartTitle}>
                        {period === 'day' ? 'แยกตามช่วงเวลา' : period === 'week' ? 'แยกตามวัน' : period === 'month' ? 'แยกตามสัปดาห์ (วันที่)' : 'แยกตามเดือน'}
                    </Text>
                    <View style={[styles.plot, { height: barH + verticalScale(30) }]}>
                        {slots.map((s, i) => (
                            <View key={i} style={styles.column}>
                                <Text style={styles.barTotal}>{s.total > 0 ? s.total : ''}</Text>
                                <View style={[styles.barTrack, { height: barH }]}>
                                    {s.total > 0 && (
                                        <View style={[styles.bar, { height: Math.max(verticalScale(4), (s.total / maxSlot) * barH) }]}>
                                            {s.bad > 0 && <View style={[styles.barBad, { flex: s.bad }]} />}
                                            {s.total - s.bad > 0 && <View style={[styles.barGood, { flex: s.total - s.bad }]} />}
                                        </View>
                                    )}
                                </View>
                                <Text style={styles.barLabel} numberOfLines={1}>{s.label}</Text>
                            </View>
                        ))}
                    </View>
                    <View style={styles.legend}>
                        <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: HEALTH_META.healthy.color }]} /><Text style={styles.legendLabel}>สุขภาพดี</Text></View>
                        <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: HEALTH_META.warning.color }]} /><Text style={styles.legendLabel}>ต้องดูแล (ระวัง + อันตราย)</Text></View>
                    </View>
                </View>
            )}

            {data.topProblems.length > 0 && (
                <View style={styles.problemBox}>
                    <Text style={styles.problemHeader}>ปัญหาที่พบบ่อย{meta.label}</Text>
                    {data.topProblems.map(([name, count]) => (
                        <View key={name} style={styles.problemRow}>
                            <View style={styles.problemDot} />
                            <Text style={styles.problemName} numberOfLines={1}>{name}</Text>
                            <Text style={styles.problemCount}>{count} ครั้ง</Text>
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    card: { marginTop: verticalScale(6), marginBottom: verticalScale(28) },
    title: { fontSize: fontScale(16), fontWeight: 'bold', color: '#1A1A2E' },
    subject: { fontSize: fontScale(11.5), color: '#94A3B8', marginTop: verticalScale(3), marginBottom: verticalScale(16) },

    rangeRow: {
        flexDirection: 'row', gap: scale(4), backgroundColor: '#F1F5F9',
        borderRadius: scale(12), padding: scale(4), marginBottom: verticalScale(22),
    },
    rangeBtn: { flex: 1, paddingVertical: verticalScale(8), paddingHorizontal: scale(2), borderRadius: scale(9), alignItems: 'center' },
    rangeBtnActive: { backgroundColor: '#ffffff' },
    rangeText: { fontSize: fontScale(11.5), fontWeight: '700', color: '#94A3B8' },
    rangeTextActive: { color: '#15803D' },

    headline: { fontSize: fontScale(14.5), fontWeight: 'bold', color: '#1A1A2E', lineHeight: verticalScale(22) },
    compare: { fontSize: fontScale(11), color: '#94A3B8', marginTop: verticalScale(4), marginBottom: verticalScale(16) },

    tiles: { flexDirection: 'row', gap: scale(10) },
    tile: { flex: 1, backgroundColor: '#F8FAFC', borderRadius: scale(14), paddingVertical: verticalScale(14), paddingHorizontal: scale(12) },
    tileTop: { flexDirection: 'row', alignItems: 'center', gap: scale(6) },
    dot: { width: scale(8), height: scale(8), borderRadius: scale(4) },
    tileLabel: { fontSize: fontScale(10), fontWeight: '600', color: '#64748B', flexShrink: 1 },
    tileValue: { fontSize: fontScale(20), fontWeight: 'bold', color: '#1A1A2E', marginTop: verticalScale(8) },
    tileUnit: { fontSize: fontScale(10), fontWeight: '600', color: '#94A3B8' },
    tilePct: { fontSize: fontScale(10), color: '#94A3B8', marginTop: verticalScale(2) },

    section: { marginTop: verticalScale(26) },
    chartTitle: { fontSize: fontScale(12.5), fontWeight: 'bold', color: '#1A1A2E', marginBottom: verticalScale(12) },
    plot: { flexDirection: 'row', alignItems: 'flex-end', gap: scale(6) },
    column: { flex: 1, alignItems: 'center' },
    barTotal: { fontSize: fontScale(9), fontWeight: '700', color: '#475569', height: verticalScale(14) },
    barTrack: { width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
    bar: { width: '70%', maxWidth: scale(26), borderRadius: scale(5), overflow: 'hidden' },
    barGood: { backgroundColor: HEALTH_META.healthy.color },
    barBad: { backgroundColor: HEALTH_META.warning.color },
    barLabel: { fontSize: fontScale(9), color: '#94A3B8', marginTop: verticalScale(4) },
    legend: { flexDirection: 'row', gap: scale(16), marginTop: verticalScale(14) },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: scale(5) },
    legendLabel: { fontSize: fontScale(9.5), color: '#64748B' },

    problemBox: { marginTop: verticalScale(26), backgroundColor: '#F8FAFC', borderRadius: scale(14), paddingVertical: verticalScale(14), paddingHorizontal: scale(14) },
    problemHeader: { fontSize: fontScale(12.5), fontWeight: 'bold', color: '#1A1A2E', marginBottom: verticalScale(10) },
    problemRow: { flexDirection: 'row', alignItems: 'center', gap: scale(10), paddingVertical: verticalScale(6) },
    problemDot: { width: scale(5), height: scale(5), borderRadius: scale(3), backgroundColor: '#F59E0B' },
    problemName: { flex: 1, fontSize: fontScale(10.5), color: '#334155' },
    problemCount: { fontSize: fontScale(10), fontWeight: '700', color: '#64748B' },
});
