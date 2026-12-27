import React from 'react';
import { View, Modal, Pressable, TouchableOpacity, Image, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../CustomText';
import AppIcon from '../AppIcon';
import AppButton from '../AppButton';
import MeasureRow, { measuresFromAnalysis } from '../MeasureRow';
import { API_BASE_URL, CameraAnalysisRecord } from '../../services/api';
import { healthBadge } from '../../utils/health';
import { formatShortDateTime, formatRelative } from '../../utils/format';
import { sourceLabel } from '../../utils/analysisSource';
import { scale, verticalScale, fontScale, moderateScale } from '../../utils/responsive';
import { theme } from '../../styles/theme';
import { cleanAiText } from '../../utils/cleanAiText';

type Props = {
    visible: boolean;
    record: CameraAnalysisRecord | null;
    cameraName: string;
    /** "P-0006 · ผักสลัด" ถ้าผลนี้ผูกกับต้น */
    plantText?: string | null;
    /** เพิ่งวิเคราะห์เสร็จ (เปลี่ยนหัวข้อ) */
    fresh?: boolean;
    onClose: () => void;
    onDelete: (record: CameraAnalysisRecord) => void;
    onPressImage?: (uri: string) => void;
};

export const analysisImageUri = (record?: CameraAnalysisRecord | null): string | null => {
    if (!record) return null;
    const first = (record.camera_analysis_images ?? []).slice().sort((a, b) => a.sort_order - b.sort_order)[0];
    const path = first?.image_path ?? record.image_path;
    return path ? `${API_BASE_URL}/storage/${path}` : null;
};

const hasMeasures = (r: any) =>
    [r?.plant_height, r?.canopy_width, r?.leaf_width, r?.leaf_count, r?.fresh_weight_with_root].some(v => v != null && Number(v) !== 0);

/** แผ่นแสดงผลวิเคราะห์จากกล้องหนึ่งครั้ง ใช้ทั้งตอนเพิ่งวิเคราะห์เสร็จและตอนแตะดูในประวัติ */
export default function CameraResultSheet({ visible, record, cameraName, plantText, fresh, onClose, onDelete, onPressImage }: Props) {
    const insets = useSafeAreaInsets();
    if (!record) return null;

    const badge = healthBadge(record.health_status);
    const uri = analysisImageUri(record);
    const src = sourceLabel(record.source);

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
            <Pressable style={styles.overlay} onPress={onClose}>
                <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + verticalScale(14) }]} onPress={() => {}}>
                    <View style={styles.grabber} />

                    <View style={styles.header}>
                        <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                            <AppIcon name={badge.icon} size={moderateScale(14)} color={badge.color} />
                            <Text style={[styles.badgeText, { color: badge.color }]}>{badge.text}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.title}>{fresh ? 'วิเคราะห์เสร็จแล้ว' : record.camera_id ? 'ผลวิเคราะห์ทั้งแปลง' : 'ผลสแกนเดี่ยว'}</Text>
                            <Text style={styles.time}>{formatShortDateTime(record.timestamp)} · {formatRelative(record.timestamp)}</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <AppIcon name="close" size={moderateScale(22)} color="#94A3B8" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ paddingBottom: verticalScale(6) }} showsVerticalScrollIndicator={false}>
                        {uri && (
                            <TouchableOpacity activeOpacity={0.9} onPress={() => onPressImage?.(uri)}>
                                <Image source={{ uri }} style={styles.image} resizeMode="cover" />
                                <View style={styles.expand}>
                                    <AppIcon name="expand-outline" size={moderateScale(13)} color="#fff" />
                                    <Text style={styles.expandText}>แตะดูเต็ม</Text>
                                </View>
                            </TouchableOpacity>
                        )}

                        {/* ผลนี้ไปอยู่ที่ไหนบ้าง ผู้ใช้จะได้ไม่งงว่าข้อมูลหายไปไหน */}
                        <View style={styles.saved}>
                            <Text style={styles.savedTitle}>บันทึกไว้ที่</Text>
                            {record.camera_id ? (
                                <>
                                    {/* ผลจากกล้อง = ของทั้งแปลง */}
                                    <View style={styles.savedRow}>
                                        <AppIcon name="videocam" size={moderateScale(15)} color={theme.colors.primary} />
                                        <Text style={styles.savedText} numberOfLines={1}>ประวัติการถ่ายของแปลง {cameraName}</Text>
                                    </View>
                                    {record.diagnosis_summary?.startsWith('ไม่พบผักในภาพ') ? (
                                        <Text style={styles.savedHint}>ไม่พบผักในภาพ ผลรอบนี้จึงไม่นำเข้ากราฟการเติบโต</Text>
                                    ) : (
                                        <View style={styles.savedRow}>
                                            <AppIcon name="farm" size={moderateScale(15)} color={theme.colors.primary} />
                                            <Text style={styles.savedText} numberOfLines={1}>กราฟการเติบโตทั้งแปลง (แท็บการเติบโต)</Text>
                                        </View>
                                    )}
                                </>
                            ) : (
                                <>
                                    {/* สแกนเดี่ยวด้วยมือถือ */}
                                    <View style={styles.savedRow}>
                                        <AppIcon name="leaf" size={moderateScale(15)} color={theme.colors.primary} />
                                        <Text style={styles.savedText} numberOfLines={1}>เมนูผลวิเคราะห์ · สแกนเดี่ยว</Text>
                                    </View>
                                    {!!plantText && (
                                        <View style={styles.savedRow}>
                                            <AppIcon name="leaf" size={moderateScale(15)} color={theme.colors.primary} />
                                            <Text style={styles.savedText} numberOfLines={1}>กราฟรายต้น · {plantText}</Text>
                                        </View>
                                    )}
                                </>
                            )}
                            <View style={styles.savedRow}>
                                <AppIcon name={src.icon} size={moderateScale(15)} color="#94A3B8" />
                                <Text style={styles.savedMuted}>ที่มา: {src.text}</Text>
                            </View>
                        </View>

                        {!!record.diagnosis_summary && <Text style={styles.summary}>{cleanAiText(record.diagnosis_summary)}</Text>}
                        {!!record.diagnosis_details && record.diagnosis_details !== record.diagnosis_summary && (
                            <Text style={styles.details}>{cleanAiText(record.diagnosis_details)}</Text>
                        )}

                        {hasMeasures(record) && <MeasureRow values={measuresFromAnalysis(record)} title="ค่าวัดจากภาพ" />}
                    </ScrollView>

                    <View style={styles.actions}>
                        <AppButton title="ลบรายการนี้" icon="trash-outline" variant="danger" onPress={() => onDelete(record)} style={{ flex: 1, minWidth: 0 }} />
                        <AppButton title="เรียบร้อย" icon="checkmark" onPress={onClose} style={{ flex: 1, minWidth: 0 }} />
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: scale(22),
        borderTopRightRadius: scale(22),
        paddingHorizontal: scale(16),
        paddingTop: verticalScale(10),
        maxHeight: '88%',
    },
    grabber: {
        alignSelf: 'center',
        width: scale(38),
        height: verticalScale(4),
        borderRadius: scale(2),
        backgroundColor: '#E2E8F0',
        marginBottom: verticalScale(12),
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(10),
        marginBottom: verticalScale(12),
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(4),
        paddingHorizontal: scale(9),
        paddingVertical: verticalScale(5),
        borderRadius: scale(9),
    },
    badgeText: {
        fontSize: fontScale(11.5),
        fontWeight: 'bold',
    },
    title: {
        fontSize: fontScale(14.5),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    time: {
        fontSize: fontScale(11),
        color: '#94A3B8',
        marginTop: verticalScale(1),
    },
    image: {
        width: '100%',
        aspectRatio: 16 / 9,
        borderRadius: scale(12),
        backgroundColor: '#0F172A',
    },
    expand: {
        position: 'absolute',
        right: scale(8),
        bottom: verticalScale(8),
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(4),
        paddingHorizontal: scale(8),
        paddingVertical: verticalScale(4),
        borderRadius: scale(8),
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
    },
    expandText: {
        fontSize: fontScale(10.5),
        color: '#FFFFFF',
    },
    saved: {
        marginTop: verticalScale(12),
        padding: scale(12),
        borderRadius: scale(12),
        backgroundColor: '#F7F9FA',
        gap: verticalScale(6),
    },
    savedTitle: {
        fontSize: fontScale(11),
        color: '#94A3B8',
        fontWeight: '600',
    },
    savedRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(7),
    },
    savedText: {
        flex: 1,
        fontSize: fontScale(12.5),
        color: '#1A1A2E',
        fontWeight: '600',
    },
    savedHint: {
        fontSize: fontScale(11.5),
        color: '#9A6A00',
    },
    savedMuted: {
        fontSize: fontScale(11.5),
        color: '#64748B',
    },
    summary: {
        fontSize: fontScale(13),
        color: '#1A1A2E',
        lineHeight: fontScale(20),
        marginTop: verticalScale(12),
    },
    details: {
        fontSize: fontScale(12),
        color: '#475569',
        lineHeight: fontScale(19),
        marginTop: verticalScale(6),
    },
    actions: {
        flexDirection: 'row',
        gap: scale(10),
        marginTop: verticalScale(12),
    },
});
