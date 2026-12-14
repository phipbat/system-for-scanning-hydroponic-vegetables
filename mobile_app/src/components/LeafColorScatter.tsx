import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import Text from './CustomText';
import { scale, verticalScale, fontScale, screenWidth } from '../utils/responsive';

export type ColorPoint = { hex: string; share: number; label?: string };

type Props = {
    colors: ColorPoint[];
    caption?: string;
};

// แถวเก่าที่บันทึกไว้ก่อนมีคอลัมน์ leaf_colors ยังมีสัดส่วน 4 ช่วงสีอยู่ ใช้เป็นตัวสำรอง
const LEAF_COLOR_FALLBACK = [
    { key: 'color_green_light', hex: '#7CB938', label: 'เขียวอ่อน' },
    { key: 'color_green_dark', hex: '#497F23', label: 'เขียวเข้ม' },
    { key: 'color_yellow', hex: '#C8CF53', label: 'เหลือง' },
    { key: 'color_brown', hex: '#7A5528', label: 'น้ำตาล/จุดไหม้' },
];

/**
 * ดึงสีใบออกจากผลวิเคราะห์หนึ่งรายการ
 * คอลัมน์ leaf_colors เก็บเป็น JSON string จาก AI ต้อง parse ก่อนถึงจะพล็อตได้
 * ถ้าไม่มีหรือ parse ไม่ผ่าน ถอยไปใช้สัดส่วน 4 ช่วงสีแทน
 */
export const parseLeafColors = (analysis: any): ColorPoint[] => {
    if (!analysis) return [];

    const raw = analysis.leaf_colors;
    if (raw) {
        try {
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
            if (Array.isArray(parsed)) {
                const points = parsed.filter((c: any) => c?.hex && Number(c.share) > 0);
                if (points.length > 0) return points;
            }
        } catch (e) {
            // ข้อมูลเก่าอาจไม่ใช่ JSON ตกไปใช้ตัวสำรองด้านล่าง
        }
    }

    return LEAF_COLOR_FALLBACK
        .map(c => ({ hex: c.hex, label: c.label, share: Number(analysis[c.key] ?? 0) }))
        .filter(c => c.share > 0);
};

/** แปลง #RRGGBB เป็นความสว่าง 0-100 (perceived lightness) */
const lightnessOf = (hex: string): number => {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!m) return 50;
    const n = parseInt(m[1], 16);
    const r = ((n >> 16) & 255) / 255;
    const g = ((n >> 8) & 255) / 255;
    const b = (n & 255) / 255;
    // ตาไวต่อเขียวมากที่สุด จึงถ่วงน้ำหนักตามการรับรู้จริง
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) * 100;
};

export default function LeafColorScatter({ colors, caption }: Props) {
    const width = screenWidth - scale(56);
    const height = verticalScale(150);
    const padLeft = scale(26);
    const padBottom = verticalScale(22);
    const padTop = verticalScale(10);
    const padRight = scale(10);

    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const points = useMemo(() => {
        const total = colors.reduce((sum, c) => sum + (c.share || 0), 0) || 1;
        return colors.map(c => {
            const pct = ((c.share || 0) / total) * 100;
            return {
                ...c,
                pct,
                lightness: lightnessOf(c.hex),
                // จุดใหญ่ตามสัดส่วน แต่คุมไม่ให้เล็กจนมองไม่เห็นหรือใหญ่จนทับกัน
                r: scale(4) + (pct / 100) * scale(11),
            };
        });
    }, [colors]);

    const x = (pct: number) => padLeft + (pct / 100) * plotW;
    const y = (light: number) => padTop + plotH - (light / 100) * plotH;

    const xTicks = [0, 25, 50, 75, 100];
    const yTicks = [0, 25, 50, 75, 100];

    return (
        <View>
            <Svg width={width} height={height}>
                {/* เส้นตารางบางๆ โทนเทา ไม่แย่งสายตาไปจากจุดสี */}
                {yTicks.map(t => (
                    <Line key={`y${t}`} x1={padLeft} y1={y(t)} x2={padLeft + plotW} y2={y(t)}
                          stroke="#EDF0F3" strokeWidth={1} />
                ))}
                {xTicks.map(t => (
                    <Line key={`x${t}`} x1={x(t)} y1={padTop} x2={x(t)} y2={padTop + plotH}
                          stroke="#EDF0F3" strokeWidth={1} />
                ))}

                {/* แกน */}
                <Line x1={padLeft} y1={padTop + plotH} x2={padLeft + plotW} y2={padTop + plotH}
                      stroke="#CBD5E1" strokeWidth={1} />
                <Line x1={padLeft} y1={padTop} x2={padLeft} y2={padTop + plotH}
                      stroke="#CBD5E1" strokeWidth={1} />

                {/* ป้ายแกน */}
                {xTicks.map(t => (
                    <SvgText key={`xt${t}`} x={x(t)} y={padTop + plotH + fontScale(12)}
                             fontSize={fontScale(8)} fill="#94A3B8" textAnchor="middle">{t}</SvgText>
                ))}
                {yTicks.filter(t => t % 50 === 0).map(t => (
                    <SvgText key={`yt${t}`} x={padLeft - scale(4)} y={y(t) + fontScale(3)}
                             fontSize={fontScale(8)} fill="#94A3B8" textAnchor="end">{t}</SvgText>
                ))}

                {/* จุดสี — ใหญ่ตามสัดส่วน สูงตามความสว่าง */}
                {points.map((p, i) => (
                    <React.Fragment key={i}>
                        <Circle cx={x(p.pct)} cy={y(p.lightness)} r={p.r} fill={p.hex} opacity={0.9} />
                        <Circle cx={x(p.pct)} cy={y(p.lightness)} r={p.r} fill="none"
                                stroke="#1A1A2E" strokeWidth={1} opacity={0.35} />
                    </React.Fragment>
                ))}
            </Svg>

            <View style={styles.axisRow}>
                <Text style={styles.axisLabel}>สัดส่วนพื้นที่ (%)</Text>
                <Text style={styles.axisLabel}>แกนตั้ง = ความสว่างของสี</Text>
            </View>

            <View style={styles.legend}>
                {points.map((p, i) => (
                    <View key={i} style={styles.legendItem}>
                        <View style={[styles.swatch, { backgroundColor: p.hex }]} />
                        <Text style={styles.legendLabel} numberOfLines={1}>{p.label ?? p.hex}</Text>
                        <Text style={styles.legendValue}>{Math.round(p.pct)}%</Text>
                    </View>
                ))}
            </View>

            {caption && <Text style={styles.caption}>{caption}</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    axisRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: verticalScale(2),
    },
    axisLabel: {
        fontSize: fontScale(9),
        color: '#94A3B8',
    },
    legend: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: verticalScale(10),
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '50%',
        // เว้นขวาไว้ ไม่งั้นตัวเลขของคอลัมน์ซ้ายไปติดกล่องสีของคอลัมน์ขวา
        paddingRight: scale(14),
        marginBottom: verticalScale(7),
        gap: scale(6),
    },
    swatch: {
        width: scale(10),
        height: scale(10),
        borderRadius: scale(3),
    },
    legendLabel: {
        flex: 1,
        fontSize: fontScale(10.5),
        color: '#64748B',
    },
    legendValue: {
        fontSize: fontScale(11),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    caption: {
        fontSize: fontScale(9.5),
        color: '#94A3B8',
        marginTop: verticalScale(6),
    },
});
