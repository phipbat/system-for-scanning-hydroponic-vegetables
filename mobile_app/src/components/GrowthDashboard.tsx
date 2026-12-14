import React, { useMemo, useState } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import Text from './CustomText';
import { scale, verticalScale, fontScale, moderateScale } from '../utils/responsive';
import { HEALTH_META, healthKeyOf, HealthKey } from '../utils/health';
import { THAI_MONTH } from '../utils/format';

type Analysis = {
    timestamp?: string;
    health_status?: string;
    plant_name?: string;
    diagnosis_summary?: string | null;
};

type RangeKey = 'day' | 'week' | 'month';

type Bucket = {
    label: string;
    caption: string;
    start: number;
    end: number;
    healthy: number;
    warning: number;
    danger: number;
    total: number;
};

const RANGES: { key: RangeKey; label: string; hint: string }[] = [
    { key: 'day', label: 'วัน', hint: '7 วันล่าสุด' },
    { key: 'week', label: 'สัปดาห์', hint: '4 สัปดาห์ล่าสุด' },
    { key: 'month', label: 'เดือน', hint: '6 เดือนล่าสุด' },
];

const THAI_DAY = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

/** สร้างช่องเวลาว่างๆ ตามช่วงที่เลือก เรียงจากเก่าไปใหม่ */
const buildBuckets = (range: RangeKey): Bucket[] => {
    const now = new Date();
    const empty = { healthy: 0, warning: 0, danger: 0, total: 0 };
    const out: Bucket[] = [];

    if (range === 'day') {
        for (let i = 6; i >= 0; i--) {
            const start = new Date(now);
            start.setHours(0, 0, 0, 0);
            start.setDate(start.getDate() - i);
            const end = new Date(start);
            end.setDate(start.getDate() + 1);
            out.push({
                ...empty,
                label: THAI_DAY[start.getDay()],
                caption: `${start.getDate()} ${THAI_MONTH[start.getMonth()]}`,
                start: start.getTime(),
                end: end.getTime(),
            });
        }
        return out;
    }

    if (range === 'week') {
        for (let i = 3; i >= 0; i--) {
            const end = new Date(now);
            end.setHours(0, 0, 0, 0);
            end.setDate(end.getDate() - i * 7 + 1);
            const start = new Date(end);
            start.setDate(end.getDate() - 7);
            const last = new Date(end.getTime() - 1); // วันสุดท้ายของสัปดาห์นั้น ใช้เขียนช่วงวันที่
            out.push({
                ...empty,
                label: `${start.getDate()}/${start.getMonth() + 1}`,
                caption: `${start.getDate()} ${THAI_MONTH[start.getMonth()]} - ${last.getDate()} ${THAI_MONTH[last.getMonth()]}`,
                start: start.getTime(),
                end: end.getTime(),
            });
        }
        return out;
    }

    for (let i = 5; i >= 0; i--) {
        const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        out.push({
            ...empty,
            label: THAI_MONTH[start.getMonth()],
            caption: `${THAI_MONTH[start.getMonth()]} ${String(start.getFullYear() + 543).slice(-2)}`,
            start: start.getTime(),
            end: end.getTime(),
        });
    }
    return out;
};

/** ชื่อโรคคือท่อนแรกของ diagnosis_summary (CameraAnalyze ประกอบเป็น "โรค | อาการ1 | อาการ2") */
const problemNameOf = (analysis: Analysis): string | null => {
    const first = (analysis.diagnosis_summary || '').split('|')[0].trim();
    if (!first || first === 'Normal') return null;
    return first.length > 40 ? first.slice(0, 40).trim() + '...' : first;
};

export default function GrowthDashboard({ analyses }: { analyses: Analysis[] }) {
    const [range, setRange] = useState<RangeKey>('day');
    const [picked, setPicked] = useState<number | null>(null);

    const { buckets, total, problemCount, healthyRate, topProblems, rangeHint } = useMemo(() => {
        const list = buildBuckets(range);
        const from = list[0].start;
        const to = list[list.length - 1].end;
        const inRange = analyses.filter(a => {
            const t = new Date(a.timestamp ?? '').getTime();
            return Number.isFinite(t) && t >= from && t < to;
        });

        for (const item of inRange) {
            const t = new Date(item.timestamp ?? '').getTime();
            const bucket = list.find(b => t >= b.start && t < b.end);
            if (!bucket) continue;
            bucket[healthKeyOf(item.health_status)] += 1;
            bucket.total += 1;
        }

        const problems = new Map<string, number>();
        let bad = 0;
        for (const item of inRange) {
            if (healthKeyOf(item.health_status) === 'healthy') continue;
            bad += 1;
            const name = problemNameOf(item);
            if (name) problems.set(name, (problems.get(name) ?? 0) + 1);
        }

        return {
            buckets: list,
            total: inRange.length,
            problemCount: bad,
            healthyRate: inRange.length > 0 ? Math.round(((inRange.length - bad) / inRange.length) * 100) : 0,
            topProblems: [...problems.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3),
            rangeHint: RANGES.find(r => r.key === range)!.hint,
        };
    }, [analyses, range]);

    const max = Math.max(1, ...buckets.flatMap(b => [b.healthy, b.warning, b.danger]));
    const plotHeight = verticalScale(96);
    const selected = picked !== null ? buckets[picked] : null;

    const legendKeys: HealthKey[] = ['healthy', 'warning', 'danger'];
    const legendTotals: Record<HealthKey, number> = {
        healthy: buckets.reduce((s, b) => s + b.healthy, 0),
        warning: buckets.reduce((s, b) => s + b.warning, 0),
        danger: buckets.reduce((s, b) => s + b.danger, 0),
    };

    return (
        <View style={styles.card}>
            <View style={styles.headerRow}>
                <Text style={styles.title}>รายงานการเติบโต</Text>
                <Text style={styles.hint}>{rangeHint}</Text>
            </View>

            {/* ตัวกรองช่วงเวลา วางไว้เหนือกราฟแถวเดียว */}
            <View style={styles.rangeRow}>
                {RANGES.map(item => {
                    const active = item.key === range;
                    return (
                        <TouchableOpacity
                            key={item.key}
                            style={[styles.rangeBtn, active && styles.rangeBtnActive]}
                            onPress={() => { setRange(item.key); setPicked(null); }}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.rangeText, active && styles.rangeTextActive]} numberOfLines={1}>{item.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* ตัวเลขสรุปของช่วงที่เลือก */}
            <View style={styles.summaryRow}>
                <View style={styles.summaryBox}>
                    <Text style={styles.summaryValue}>{total}</Text>
                    <Text style={styles.summaryLabel}>สแกนทั้งหมด</Text>
                </View>
                <View style={styles.summaryBox}>
                    <Text style={[styles.summaryValue, problemCount > 0 && { color: HEALTH_META.danger.color }]}>{problemCount}</Text>
                    <Text style={styles.summaryLabel}>พบปัญหา</Text>
                </View>
                <View style={styles.summaryBox}>
                    <Text style={styles.summaryValue}>{total > 0 ? `${healthyRate}%` : '-'}</Text>
                    <Text style={styles.summaryLabel}>อัตราปกติ</Text>
                </View>
            </View>

            {total === 0 ? (
                <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>ยังไม่มีการสแกนใน{rangeHint}</Text>
                </View>
            ) : (
                <>
                    {/* แต่ละช่วงเวลาแยกเป็น 3 แท่ง ทีละสถานะ จะได้เทียบกันตรงๆ ว่าช่วงไหนมีอะไรมากกว่า */}
                    <View style={[styles.plot, { height: plotHeight + verticalScale(30) }]}>
                        {buckets.map((bucket, index) => {
                            const isPicked = picked === index;
                            return (
                                <TouchableOpacity
                                    key={index}
                                    style={styles.column}
                                    activeOpacity={0.7}
                                    onPress={() => setPicked(isPicked ? null : index)}
                                >
                                    <Text style={[styles.barTotal, bucket.total === 0 && styles.barTotalMuted]}>
                                        {bucket.total > 0 ? bucket.total : ''}
                                    </Text>
                                    <View style={[styles.barGroup, { height: plotHeight }, isPicked && styles.barGroupActive]}>
                                        {legendKeys.map(key => {
                                            const count = bucket[key];
                                            // ไม่มีข้อมูลก็ยังเว้นขีดจางไว้ ทั้งสามช่องจะได้อ่านเป็นชุดเดียวกันเสมอ
                                            if (count === 0) {
                                                return <View key={key} style={styles.barEmpty} />;
                                            }
                                            return (
                                                <View
                                                    key={key}
                                                    style={[
                                                        styles.bar,
                                                        {
                                                            height: Math.max(verticalScale(4), (count / max) * plotHeight),
                                                            backgroundColor: HEALTH_META[key].color,
                                                        },
                                                    ]}
                                                />
                                            );
                                        })}
                                    </View>
                                    <Text style={[styles.barLabel, isPicked && styles.barLabelActive]}>{bucket.label}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                    <View style={styles.baseline} />

                    {/* แตะแท่งไหนก็อ่านตัวเลขของแท่งนั้นได้ แทนการเอาเมาส์ไปชี้บนเว็บ */}
                    <Text style={styles.readout}>
                        {selected
                            ? `${selected.caption} · สแกน ${selected.total} ครั้ง · ปกติ ${selected.healthy} · เฝ้าระวัง ${selected.warning} · พบโรค ${selected.danger}`
                            : 'แตะที่แท่งเพื่อดูตัวเลขของช่วงนั้น'}
                    </Text>

                    {/* คำกำกับต้องมีเสมอ ห้ามให้ผู้ใช้แยกสถานะจากสีอย่างเดียว */}
                    <View style={styles.legend}>
                        {legendKeys.map(key => (
                            <View key={key} style={styles.legendItem}>
                                <View style={[styles.swatch, { backgroundColor: HEALTH_META[key].color }]} />
                                <Text style={styles.legendLabel}>{HEALTH_META[key].text}</Text>
                                <Text style={styles.legendValue}>{legendTotals[key]}</Text>
                            </View>
                        ))}
                    </View>

                    {topProblems.length > 0 && (
                        <View style={styles.problemBox}>
                            <Text style={styles.problemHeader}>ปัญหาที่พบบ่อย</Text>
                            {topProblems.map(([name, count]) => (
                                <View key={name} style={styles.problemRow}>
                                    <View style={styles.problemDot} />
                                    <Text style={styles.problemName} numberOfLines={1}>{name}</Text>
                                    <Text style={styles.problemCount}>{count} ครั้ง</Text>
                                </View>
                            ))}
                        </View>
                    )}
                </>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#ffffff',
        borderRadius: scale(16),
        padding: scale(14),
        marginBottom: verticalScale(16),
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
        marginBottom: verticalScale(12),
    },
    title: {
        flex: 1,
        fontSize: fontScale(14),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    hint: {
        fontSize: fontScale(10),
        color: '#94A3B8',
    },

    rangeRow: {
        flexDirection: 'row',
        gap: scale(3),
        backgroundColor: '#F1F5F9',
        borderRadius: scale(11),
        padding: scale(3),
        marginBottom: verticalScale(12),
    },
    rangeBtn: {
        flex: 1,
        paddingVertical: verticalScale(6),
        paddingHorizontal: scale(2),
        borderRadius: scale(9),
        alignItems: 'center',
    },
    rangeBtnActive: {
        backgroundColor: '#ffffff',
    },
    rangeText: {
        fontSize: fontScale(11),
        fontWeight: '700',
        color: '#94A3B8',
    },
    rangeTextActive: {
        color: '#15803D',
    },

    summaryRow: {
        flexDirection: 'row',
        gap: scale(6),
        marginBottom: verticalScale(14),
    },
    summaryBox: {
        flex: 1,
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderRadius: scale(12),
        paddingVertical: verticalScale(9),
    },
    summaryValue: {
        fontSize: fontScale(16),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    summaryLabel: {
        fontSize: fontScale(9.5),
        color: '#64748B',
        fontWeight: '700',
        marginTop: 2,
    },

    plot: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: scale(4),
    },
    column: {
        flex: 1,
        alignItems: 'center',
    },
    barTotal: {
        fontSize: fontScale(9.5),
        fontWeight: 'bold',
        color: '#475569',
        marginBottom: verticalScale(2),
        minHeight: verticalScale(12),
    },
    barTotalMuted: {
        color: 'transparent',
    },
    // สามแท่งเรียงกันในหนึ่งช่วงเวลา ยืนบนเส้นฐานเดียวกัน
    barGroup: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'center',
        width: '100%',
        gap: scale(2),
    },
    barGroupActive: {
        backgroundColor: '#F8FAFC',
        borderRadius: scale(4),
    },
    bar: {
        flex: 1,
        maxWidth: scale(11),
        borderTopLeftRadius: scale(4),
        borderTopRightRadius: scale(4),
    },
    barEmpty: {
        flex: 1,
        maxWidth: scale(11),
        height: 2,
        borderRadius: 1,
        backgroundColor: '#E2E8F0',
    },
    barLabel: {
        fontSize: fontScale(9),
        color: '#94A3B8',
        marginTop: verticalScale(5),
    },
    barLabelActive: {
        color: '#15803D',
        fontWeight: 'bold',
    },
    // เส้นฐานบางๆ ให้รู้ว่าแท่งเริ่มจากไหน ไม่ต้องเด่นกว่าข้อมูล
    baseline: {
        height: 1,
        backgroundColor: '#E2E8F0',
        marginTop: verticalScale(-18),
        marginBottom: verticalScale(18),
    },
    readout: {
        fontSize: fontScale(10),
        color: '#64748B',
        textAlign: 'center',
        marginBottom: verticalScale(10),
    },

    legend: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: scale(8),
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(5),
    },
    swatch: {
        width: scale(9),
        height: scale(9),
        borderRadius: scale(3),
    },
    legendLabel: {
        fontSize: fontScale(10),
        color: '#64748B',
    },
    legendValue: {
        fontSize: fontScale(10),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },

    problemBox: {
        marginTop: verticalScale(14),
        paddingTop: verticalScale(12),
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    problemHeader: {
        fontSize: fontScale(11.5),
        fontWeight: 'bold',
        color: '#1A1A2E',
        marginBottom: verticalScale(8),
    },
    problemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(7),
        marginBottom: verticalScale(6),
    },
    problemDot: {
        width: scale(6),
        height: scale(6),
        borderRadius: scale(3),
        backgroundColor: '#F59E0B',
    },
    problemName: {
        flex: 1,
        fontSize: fontScale(11),
        color: '#334155',
    },
    problemCount: {
        fontSize: fontScale(10),
        fontWeight: 'bold',
        color: '#64748B',
    },

    emptyBox: {
        paddingVertical: verticalScale(26),
        alignItems: 'center',
    },
    emptyText: {
        fontSize: fontScale(11.5),
        color: '#94A3B8',
    },
});
