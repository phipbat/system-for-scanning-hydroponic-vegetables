import React from 'react';
import { View } from 'react-native';
import Text from '../CustomText';
import AppIcon from '../AppIcon';
import MeasureRow from '../MeasureRow';
import LeafColorBreakdown from './LeafColorBreakdown';
import { spotColor, LeafSpot } from './SpotMarkers';
import { cameraAnalyzeStyles as styles } from '../../styles/cameraAnalyzeStyles';
import { healthBadge } from '../../utils/health';
import { moderateScale } from '../../utils/responsive';
import { theme } from '../../styles/theme';

/**
 * ผลวิเคราะห์ชุดเดียวกันทั้งหน้าสแกน (CameraAnalyze) และหน้ารายละเอียดประวัติ (HistoryDetail)
 * สรุปผล + คะแนน, ข้อมูลสำคัญ 2x2, จุดบนภาพ, ค่าวัด, สีใบ, ปัญหา, วิธีแก้, การป้องกัน
 * stats ใช้คีย์แบบที่ AI ตอบในหน้าสแกน (leaf_size, fresh_weight, leaf_color ...)
 */
export default function AnalysisResult({ stats, subtitle, orderedSpots, imageCount }: {
    stats: any;
    subtitle: string;
    orderedSpots: (LeafSpot & { image?: number })[];
    imageCount: number;
}) {
    const healthInfo = healthBadge(stats?.health_status || 'Healthy');
    const confidence = Math.round(Number(stats?.confidence) || 0);
    const symptoms: string[] = stats?.symptoms || [];
    const treatments: string[] = stats?.treatments || [];
    const prevention: string[] = Array.isArray(stats?.prevention) ? stats.prevention : [];
    const healthScore = Math.max(0, Math.min(100, Math.round(Number(stats?.health_score) || 0)));
    const affectedArea = Math.max(0, Math.min(100, Math.round(Number(stats?.affected_area) || 0)));

    return (
        <>
        {/* 1. สรุปผล: ชื่อพืช สถานะ คะแนนสุขภาพ ความแม่นยำ */}
        <View style={styles.card}>
            <View style={styles.summaryTop}>
                <View style={styles.summaryInfo}>
                    <Text style={styles.plantName} numberOfLines={1}>
                        {stats.plant_name || 'วิเคราะห์สำเร็จ'}
                    </Text>
                    <Text style={styles.summarySub} numberOfLines={1}>
                        {subtitle}
                        {stats.growth_stage ? ` · ${stats.growth_stage}` : ''}
                    </Text>
                </View>
                <View style={[styles.healthBadge, { backgroundColor: healthInfo.bg }]}>
                    <AppIcon name={healthInfo.icon} size={moderateScale(13)} color={healthInfo.color} />
                    <Text style={[styles.healthBadgeText, { color: healthInfo.color }]}>
                        {healthInfo.text}
                    </Text>
                </View>
            </View>

            <View style={styles.scoreRow}>
                <View style={styles.scoreBox}>
                    <Text style={[styles.scoreValue, { color: healthInfo.color }]}>
                        {healthScore > 0 ? healthScore : '-'}
                        {healthScore > 0 && <Text style={styles.scoreUnit}>/100</Text>}
                    </Text>
                    <Text style={styles.scoreLabel}>คะแนนสุขภาพ</Text>
                </View>
                <View style={styles.scoreDivider} />
                <View style={styles.scoreBox}>
                    <Text style={styles.scoreValue}>
                        {confidence}<Text style={styles.scoreUnit}>%</Text>
                    </Text>
                    <Text style={styles.scoreLabel}>ความมั่นใจของ AI</Text>
                </View>
            </View>
        </View>

        {/* 2. ข้อมูลสำคัญแบบตาราง 2x2 */}
        <View style={styles.factGrid}>
            {[
                { icon: 'scan', label: 'จุดผิดปกติ', value: `${orderedSpots.length} จุด` },
                { icon: 'alert-circle', label: 'พื้นที่ใบผิดปกติ', value: `${affectedArea}%` },
                { icon: 'leaf', label: 'ระยะการเติบโต', value: stats.growth_stage || '-' },
                { icon: 'calendar', label: 'ควรตรวจซ้ำใน', value: stats.next_check_days ? `${stats.next_check_days} วัน` : '-' },
            ].map(f => (
                <View key={f.label} style={styles.factTile}>
                    <View style={styles.factIcon}>
                        <AppIcon name={f.icon} size={moderateScale(15)} color={theme.colors.primary} />
                    </View>
                    <Text style={styles.factLabel}>{f.label}</Text>
                    <Text style={styles.factValue} numberOfLines={1}>{f.value}</Text>
                </View>
            ))}
        </View>

        {/* 3. จุดที่ตรวจพบ เลขตรงกับกรอบบนภาพ */}
        {orderedSpots.length > 0 && (
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <AppIcon name="scan" size={moderateScale(16)} color={theme.colors.primary} />
                    <Text style={styles.cardTitle}>จุดที่ตรวจพบบนภาพ</Text>
                    <Text style={styles.countChip}>{orderedSpots.length} จุด</Text>
                </View>
                {orderedSpots.map((sp, i) => (
                    <View key={i} style={styles.spotRow}>
                        <View style={[styles.spotNum, { backgroundColor: spotColor(sp.severity) }]}>
                            <Text style={styles.spotNumText}>{i + 1}</Text>
                        </View>
                        <Text style={styles.spotText}>{sp.label || 'จุดผิดปกติ'}</Text>
                        {imageCount > 1 && <Text style={styles.spotImg}>ภาพ {sp.image}</Text>}
                    </View>
                ))}
            </View>
        )}

        {/* 4. ค่าวัดการเติบโต */}
        <MeasureRow
            values={{
                height: stats?.plant_height,
                canopy: stats?.canopy_width,
                leaf: stats?.leaf_size,
                leafCount: stats?.leaf_count,
                weight: stats?.fresh_weight,
            }}
        />

        {/* 5. วิเคราะห์สีใบ */}
        {(stats.leaf_color || (Array.isArray(stats.leaf_colors) && stats.leaf_colors.length > 0)) && (
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <AppIcon name="leaf" size={moderateScale(16)} color={theme.colors.primary} />
                    <Text style={styles.cardTitle}>วิเคราะห์สีใบ</Text>
                </View>
                <LeafColorBreakdown
                    leafColor={stats.leaf_color}
                    swatches={stats.leaf_colors}
                    summary={stats.color_summary}
                />
            </View>
        )}

        {/* 6. ปัญหาที่พบ + สาเหตุ */}
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <AppIcon name="warning" size={moderateScale(16)} color={healthInfo.color} />
                <Text style={styles.cardTitle}>ปัญหาที่พบ</Text>
                <Text style={styles.countChip}>{symptoms.length} อาการ</Text>
            </View>
            <Text style={[styles.problemText, { color: stats.problem && stats.problem !== 'Normal' ? healthInfo.color : theme.colors.primary }]}>
                {stats.problem && stats.problem !== 'Normal' ? stats.problem : 'ไม่พบปัญหา'}
            </Text>
            {symptoms.map((sym: string, i: number) => (
                <View key={i} style={styles.infoBulletRow}>
                    <View style={styles.infoDot} />
                    <Text style={styles.infoBulletText}>{sym}</Text>
                </View>
            ))}
            {!!stats.cause && (
                <View style={styles.causeBox}>
                    <Text style={styles.causeLabel}>สาเหตุที่เป็นไปได้</Text>
                    <Text style={styles.causeText}>{stats.cause}</Text>
                </View>
            )}
        </View>

        {/* 7. วิธีแก้ไข */}
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <AppIcon name="checkmark-circle" size={moderateScale(16)} color={theme.colors.primary} />
                <Text style={styles.cardTitle}>วิธีแก้ไข</Text>
                <Text style={styles.countChip}>{treatments.length} ขั้นตอน</Text>
            </View>
            {treatments.length === 0 && <Text style={styles.infoBulletText}>ดูแลตามปกติ</Text>}
            {treatments.map((t: string, i: number) => (
                <View key={i} style={styles.stepItem}>
                    <View style={styles.stepBadge}>
                        <Text style={styles.stepBadgeText}>{i + 1}</Text>
                    </View>
                    <Text style={styles.infoBulletText}>{t}</Text>
                </View>
            ))}
        </View>

        {/* 8. การป้องกัน */}
        {prevention.length > 0 && (
            <View style={styles.card}>
                <View style={styles.cardHeader}>
                    <AppIcon name="shield-checkmark-outline" size={moderateScale(16)} color={theme.colors.primary} />
                    <Text style={styles.cardTitle}>ป้องกันไม่ให้เกิดซ้ำ</Text>
                </View>
                {prevention.map((t: string, i: number) => (
                    <View key={i} style={styles.infoBulletRow}>
                        <View style={[styles.infoDot, { backgroundColor: theme.colors.primary }]} />
                        <Text style={styles.infoBulletText}>{t}</Text>
                    </View>
                ))}
            </View>
        )}
        </>
    );
}
