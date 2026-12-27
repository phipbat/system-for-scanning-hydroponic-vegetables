// การ์ดผลวิเคราะห์ในหน้าแชท: รูปพร้อมกรอบโฟกัสจุดด่าง + สรุปสั้นๆ แทนข้อความยาวในบับเบิลเขียว
import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import Text from '../CustomText';
import AppIcon from '../AppIcon';
import SpotMarkers, { LeafSpot, spotColor, validSpots } from './SpotMarkers';
import { healthBadge } from '../../utils/health';
import { fontScale, moderateScale, scale, verticalScale } from '../../utils/responsive';

export type ChatAnalysis = {
    plantName?: string;
    problem?: string;
    healthStatus?: string;
    symptoms?: string[];
    treatments?: string[];
    spots?: LeafSpot[];
};

type Props = { imageUri?: string; analysis: ChatAnalysis; onPressImage?: () => void };

export default function AnalysisChatCard({ imageUri, analysis, onPressImage }: Props) {
    const health = healthBadge(analysis.healthStatus);
    const spots = validSpots(analysis.spots);
    const problem = analysis.problem && analysis.problem !== 'Normal' ? analysis.problem : 'ไม่พบปัญหา';

    return (
        <View style={styles.card}>
            {!!imageUri && (
                <TouchableOpacity style={styles.imageBox} activeOpacity={0.9} onPress={onPressImage} disabled={!onPressImage}>
                    {/* เห็นทั้งภาพไม่ครอปขอบ พื้นหลังเป็นภาพเดียวกันแบบเบลอ */}
                    <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} resizeMode="cover" blurRadius={18} />
                    <View style={[StyleSheet.absoluteFill, styles.dim]} />
                    <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} resizeMode="contain" />
                    {spots.length > 0 && <SpotMarkers imageUri={imageUri} spots={spots} startIndex={1} fit="contain" />}
                    <View style={styles.expand}>
                        <AppIcon name="expand-outline" size={moderateScale(12)} color="#FFFFFF" variant="Linear" />
                        <Text style={styles.expandText}>แตะเพื่อดูเต็ม</Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: health.bg }]}>
                        <AppIcon name={health.icon} size={moderateScale(12)} color={health.color} />
                        <Text style={[styles.badgeText, { color: health.color }]}>{health.text}</Text>
                    </View>
                </TouchableOpacity>
            )}

            <View style={styles.body}>
                <Text style={styles.kicker}>ผลวิเคราะห์ที่แนบมา</Text>
                <Text style={styles.title} numberOfLines={1}>{analysis.plantName || 'พืชที่สแกน'}</Text>
                <Text style={[styles.problem, { color: problem === 'ไม่พบปัญหา' ? '#2E7D32' : health.color }]} numberOfLines={2}>
                    {problem}
                </Text>

                {spots.length > 0 && (
                    <View style={styles.spotList}>
                        {spots.map((sp, i) => (
                            <View key={i} style={styles.spotRow}>
                                <View style={[styles.spotNum, { backgroundColor: spotColor(sp.severity) }]}>
                                    <Text style={styles.spotNumText}>{i + 1}</Text>
                                </View>
                                <Text style={styles.spotText} numberOfLines={1}>{sp.label || 'จุดผิดปกติ'}</Text>
                            </View>
                        ))}
                    </View>
                )}

                {!!analysis.symptoms?.length && (
                    <Text style={styles.meta} numberOfLines={2}>อาการ: {analysis.symptoms.join(', ')}</Text>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        width: '100%',
        backgroundColor: '#F8FAFC',
        borderRadius: scale(16),
        overflow: 'hidden',
    },
    imageBox: { width: '100%', aspectRatio: 4 / 3, backgroundColor: '#1F2937', overflow: 'hidden' },
    dim: { backgroundColor: 'rgba(0,0,0,0.18)' },
    expand: {
        position: 'absolute', top: verticalScale(10), right: scale(10),
        flexDirection: 'row', alignItems: 'center', gap: scale(4),
        paddingHorizontal: scale(8), paddingVertical: verticalScale(3), borderRadius: scale(10),
        backgroundColor: 'rgba(0,0,0,0.45)',
    },
    expandText: { color: '#FFFFFF', fontSize: fontScale(9.5), fontWeight: '600' },
    badge: {
        position: 'absolute', right: scale(10), bottom: verticalScale(10),
        flexDirection: 'row', alignItems: 'center', gap: scale(4),
        paddingHorizontal: scale(9), paddingVertical: verticalScale(4), borderRadius: scale(10),
    },
    badgeText: { fontSize: fontScale(10.5), fontWeight: 'bold' },
    body: { padding: scale(12), gap: verticalScale(3) },
    kicker: { fontSize: fontScale(9.5), fontWeight: '700', color: '#94A3B8', letterSpacing: 0.3 },
    title: { fontSize: fontScale(14), fontWeight: 'bold', color: '#1A1A2E' },
    problem: { fontSize: fontScale(12), fontWeight: '600' },
    spotList: { marginTop: verticalScale(6), gap: verticalScale(5) },
    spotRow: { flexDirection: 'row', alignItems: 'center', gap: scale(8) },
    spotNum: { width: scale(18), height: scale(18), borderRadius: scale(9), alignItems: 'center', justifyContent: 'center' },
    spotNumText: { color: '#FFFFFF', fontSize: fontScale(9.5), fontWeight: 'bold' },
    spotText: { flex: 1, fontSize: fontScale(11), color: '#374151' },
    meta: { marginTop: verticalScale(6), fontSize: fontScale(10.5), color: '#64748B', lineHeight: verticalScale(15) },
});
