// ศูนย์แจ้งผลถ่ายภาพอัตโนมัติ วางไว้ระดับ App ทำงานได้ทุกหน้า
//
// ทุกครั้งที่ตั้งเวลาถ่ายไว้แล้วถ่ายเสร็จ เซิร์ฟเวอร์จะสร้างแจ้งเตือนที่หัวข้อขึ้นต้นด้วย "ถ่ายภาพอัตโนมัติ"
// ตัวนี้คอยเช็กทุก 30 วินาทีตอนเปิดแอปอยู่ (และทันทีที่กลับเข้าแอป) เจอรอบใหม่ก็ขึ้นแถบด้านบน
// พร้อมรูป เวลา และผล แตะแล้วเปิดผลวิเคราะห์เต็มได้เลย
// แตะแจ้งเตือนของระบบ (push) ก็เปิดผลเดียวกันนี้
// หน้าอื่นเรียก openAnalysisResult(record) เพื่อเปิดหน้าผลเดียวกันได้
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, TouchableOpacity, Image, Animated, AppState, StyleSheet, Easing } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Text from '../CustomText';
import AppIcon from '../AppIcon';
import ImageViewer from '../ImageViewer';
import CameraResultSheet, { analysisImageUri } from './CameraResultSheet';
import { AppAlert } from '../AppAlert';
import {
    fetchNotifications, markNotificationRead, apiDeleteAnalysis,
    CameraAnalysisRecord, NotificationRecord,
} from '../../services/api';
import { onNotificationTap } from '../../services/NotificationService';
import { healthBadge } from '../../utils/health';
import { formatRelative } from '../../utils/format';
import { scale, verticalScale, fontScale, moderateScale } from '../../utils/responsive';

const SEEN_KEY = '@auto_result_seen_id';
const POLL_MS = 30_000;
const AUTO_PREFIX = 'ถ่ายภาพอัตโนมัติ';

let openListener: ((record: CameraAnalysisRecord) => void) | null = null;

/** เปิดหน้าผลวิเคราะห์จากที่ไหนก็ได้ในแอป */
export const openAnalysisResult = (record: CameraAnalysisRecord) => openListener?.(record);

const isAutoNotice = (n: NotificationRecord) => n.title?.startsWith(AUTO_PREFIX);

export default function AutoResultCenter() {
    const insets = useSafeAreaInsets();
    const [banner, setBanner] = useState<{ notice: NotificationRecord; more: number } | null>(null);
    const [record, setRecord] = useState<CameraAnalysisRecord | null>(null);
    const [viewerUri, setViewerUri] = useState<string | null>(null);
    const slide = useRef(new Animated.Value(0)).current;
    const checking = useRef(false);
    const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        openListener = rec => { setBanner(null); setRecord(rec); };
        return () => { openListener = null; };
    }, []);

    useEffect(() => {
        Animated.timing(slide, {
            toValue: banner ? 1 : 0,
            duration: 260,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
        if (hideTimer.current) clearTimeout(hideTimer.current);
        // แถบหายเองใน 12 วินาที ผลยังดูได้ในประวัติกล้องและหน้าการแจ้งเตือน
        if (banner) hideTimer.current = setTimeout(() => setBanner(null), 12_000);
    }, [banner]);

    // เช็กรอบถ่ายใหม่ที่ยังไม่เคยแสดง
    const check = useCallback(async () => {
        if (checking.current) return;
        checking.current = true;
        try {
            const list = await fetchNotifications();
            const autos = list.filter(isAutoNotice);
            const maxId = autos.reduce((m, n) => Math.max(m, Number(n.id)), 0);
            const stored = await AsyncStorage.getItem(SEEN_KEY);

            // เปิดแอปครั้งแรก: จำจุดเริ่มไว้ ไม่เด้งของเก่าทั้งหมดขึ้นมา
            if (stored == null) {
                await AsyncStorage.setItem(SEEN_KEY, String(maxId));
                return;
            }
            const seen = Number(stored) || 0;
            const fresh = autos.filter(n => Number(n.id) > seen && !n.is_read);
            if (fresh.length > 0) {
                setBanner({ notice: fresh[0], more: fresh.length - 1 });
            }
            if (maxId > seen) await AsyncStorage.setItem(SEEN_KEY, String(maxId));
        } catch {
            // เน็ตหลุดชั่วคราว รอบหน้าค่อยลองใหม่
        } finally {
            checking.current = false;
        }
    }, []);

    useEffect(() => {
        check();
        let timer: ReturnType<typeof setInterval> | null = setInterval(check, POLL_MS);
        const sub = AppState.addEventListener('change', state => {
            if (state === 'active') {
                check();
                if (!timer) timer = setInterval(check, POLL_MS);
            } else if (timer) {
                clearInterval(timer);
                timer = null;
            }
        });
        return () => {
            sub.remove();
            if (timer) clearInterval(timer);
        };
    }, [check]);

    // แตะแจ้งเตือนของระบบแล้วเปิดผลรอบนั้น
    useEffect(() => onNotificationTap(async data => {
        if (data?.type !== 'auto_analysis' || !data.analysisId) return;
        try {
            const list = await fetchNotifications();
            const hit = list.find(n => n.analysis && Number(n.analysis.id) === Number(data.analysisId));
            if (hit?.analysis) {
                setBanner(null);
                setRecord(hit.analysis);
                markNotificationRead(Number(hit.id)).catch(() => {});
            }
        } catch {
            AppAlert.alert('เปิดผลไม่ได้', 'ตรวจการเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง');
        }
    }), []);

    const openBanner = () => {
        if (!banner) return;
        const { notice } = banner;
        markNotificationRead(Number(notice.id)).catch(() => {});
        setBanner(null);
        if (notice.analysis) setRecord(notice.analysis);
        else AppAlert.alert(notice.title, notice.message);
    };

    const handleDelete = (rec: CameraAnalysisRecord) => {
        AppAlert.alert('ลบผลวิเคราะห์', 'ลบผลถ่ายรอบนี้ออกจากประวัติ ลบแล้วกู้คืนไม่ได้', [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ลบ',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await apiDeleteAnalysis(Number(rec.id));
                        setRecord(null);
                    } catch (e: any) {
                        AppAlert.alert('ลบไม่สำเร็จ', e?.message || 'ลองใหม่อีกครั้ง');
                    }
                },
            },
        ]);
    };

    const notice = banner?.notice;
    const failed = notice && !notice.analysis;
    const noVegetable = !!notice?.title?.includes('ไม่พบผัก');
    const baseBadge = healthBadge(notice?.analysis?.health_status);
    const badge = noVegetable ? { ...baseBadge, text: 'ไม่พบผักในภาพ', color: '#B45309', bg: '#FFF3E0' } : baseBadge;
    const thumb = notice?.analysis ? analysisImageUri(notice.analysis) : null;
    const accent = failed ? '#B45309' : badge.color;

    return (
        <>
            <Animated.View
                pointerEvents={banner ? 'box-none' : 'none'}
                style={[
                    styles.wrap,
                    { top: insets.top + verticalScale(8) },
                    {
                        opacity: slide,
                        transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }],
                    },
                ]}
            >
                {notice && (
                    <TouchableOpacity activeOpacity={0.92} onPress={openBanner} style={styles.card}>
                        {thumb ? (
                            <Image source={{ uri: thumb }} style={styles.thumb} />
                        ) : (
                            <View style={[styles.thumb, styles.thumbIcon, { backgroundColor: failed ? '#FEF3C7' : badge.bg }]}>
                                <AppIcon name={failed ? 'warning' : 'camera'} size={moderateScale(20)} color={accent} />
                            </View>
                        )}
                        <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={styles.title} numberOfLines={1}>{notice.title}</Text>
                            <Text style={styles.message} numberOfLines={2}>{notice.message}</Text>
                            <View style={styles.metaRow}>
                                {!failed && (
                                    <View style={[styles.pill, { backgroundColor: badge.bg }]}>
                                        <Text style={[styles.pillText, { color: badge.color }]}>{badge.text}</Text>
                                    </View>
                                )}
                                <Text style={styles.meta}>
                                    {formatRelative(notice.created_at)}
                                    {banner.more > 0 ? ` · อีก ${banner.more} รอบ` : ''}
                                    {failed ? '' : ' · แตะเพื่อดูผล'}
                                </Text>
                            </View>
                        </View>
                        <TouchableOpacity onPress={() => setBanner(null)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <AppIcon name="close" size={moderateScale(16)} color="#94A3B8" />
                        </TouchableOpacity>
                    </TouchableOpacity>
                )}
            </Animated.View>

            <CameraResultSheet
                visible={!!record && !viewerUri}
                record={record}
                cameraName={record?.camera?.name ?? "กล้อง"}
                plantText={record?.plant_id ? record.plant_name : null}
                onClose={() => setRecord(null)}
                onDelete={handleDelete}
                onPressImage={uri => setViewerUri(uri)}
            />

            <ImageViewer
                visible={!!viewerUri}
                images={viewerUri ? [{ uri: viewerUri }] : []}
                onClose={() => setViewerUri(null)}
            />
        </>
    );
}

const styles = StyleSheet.create({
    wrap: {
        position: 'absolute',
        left: scale(12),
        right: scale(12),
        zIndex: 999,
        elevation: 12,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(10),
        backgroundColor: '#FFFFFF',
        borderRadius: moderateScale(16),
        paddingVertical: verticalScale(10),
        paddingHorizontal: scale(12),
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#0F172A',
        shadowOpacity: 0.12,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
        elevation: 10,
    },
    thumb: {
        width: scale(52),
        height: scale(52),
        borderRadius: moderateScale(10),
        backgroundColor: '#F1F5F9',
    },
    thumbIcon: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: fontScale(13),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    message: {
        fontSize: fontScale(11.5),
        color: '#475569',
        lineHeight: fontScale(16),
        marginTop: verticalScale(2),
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
        marginTop: verticalScale(5),
    },
    pill: {
        paddingHorizontal: scale(7),
        paddingVertical: verticalScale(1.5),
        borderRadius: 99,
    },
    pillText: {
        fontSize: fontScale(10.5),
        fontWeight: '600',
    },
    meta: {
        fontSize: fontScale(10.5),
        color: '#94A3B8',
        flexShrink: 1,
    },
});
