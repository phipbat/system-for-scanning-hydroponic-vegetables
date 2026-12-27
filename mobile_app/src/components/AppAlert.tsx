// กล่องข้อความของแอป ใช้แทน Alert.alert ของระบบ ให้หน้าตาเข้ากับธีม
// เรียกแบบเดียวกับ Alert.alert: AppAlert.alert(หัวข้อ, ข้อความ, ปุ่ม)
import React, { useEffect, useRef, useState } from 'react';
import { View, Modal, Pressable, TouchableOpacity, Animated, Easing, StyleSheet, AlertButton } from 'react-native';
import Text from './CustomText';
import AppIcon from './AppIcon';
import { scale, verticalScale, fontScale, moderateScale } from '../utils/responsive';
import { theme } from '../styles/theme';

type Tone = 'success' | 'danger' | 'warning' | 'info';

type AlertRequest = {
    id: number;
    title: string;
    message?: string;
    buttons: AlertButton[];
    cancelable: boolean;
};

let nextId = 1;
let queue: AlertRequest[] = [];
let listener: ((list: AlertRequest[]) => void) | null = null;

const emit = () => listener?.([...queue]);

export const AppAlert = {
    alert(title: string, message?: string, buttons?: AlertButton[], options?: { cancelable?: boolean }) {
        queue.push({
            id: nextId++,
            title,
            message,
            buttons: buttons && buttons.length > 0 ? buttons : [{ text: 'ตกลง' }],
            cancelable: options?.cancelable ?? true,
        });
        emit();
    },
};

// เดาโทนจากหัวข้อและปุ่ม ไม่ต้องไล่ใส่ทีละที่
const toneOf = (req: AlertRequest): Tone => {
    const t = req.title;
    if (req.buttons.some(b => b.style === 'destructive')) return 'danger';
    if (/ผิดพลาด|ไม่สำเร็จ|ล้มเหลว|ไม่ได้|error/i.test(t)) return 'danger';
    if (/ชื่อซ้ำ|ระวัง|กรุณา|โปรด|ยืนยัน|ต้อง|ไม่พบ|สูงสุด|มีเวลานี้/.test(t)) return 'warning';
    if (/สำเร็จ|เรียบร้อย|แล้ว|บันทึก/.test(t)) return 'success';
    return 'info';
};

const TONE: Record<Tone, { icon: string; ink: string; bg: string }> = {
    success: { icon: 'checkmark-circle', ink: theme.colors.softGreenInk, bg: theme.colors.softGreen },
    danger: { icon: 'alert-circle', ink: theme.colors.softRedInk, bg: theme.colors.softRed },
    warning: { icon: 'warning', ink: theme.colors.softYellowInk, bg: theme.colors.softYellow },
    info: { icon: 'information-circle', ink: theme.colors.softBlueInk, bg: theme.colors.softBlue },
};

/** วางไว้ครั้งเดียวที่ราก App */
export function AppAlertHost() {
    const [list, setList] = useState<AlertRequest[]>([]);
    const anim = useRef(new Animated.Value(0)).current;
    const current = list[0];

    useEffect(() => {
        listener = setList;
        if (queue.length) setList([...queue]);
        return () => { listener = null; };
    }, []);

    useEffect(() => {
        if (!current) return;
        anim.setValue(0);
        Animated.timing(anim, { toValue: 1, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }, [current?.id]);

    if (!current) return null;

    const close = (button?: AlertButton) => {
        queue = queue.filter(q => q.id !== current.id);
        emit();
        // ปิดกล่องก่อนแล้วค่อยทำงานของปุ่ม เผื่อปุ่มเปิดกล่องใหม่ต่อ
        if (button?.onPress) setTimeout(() => button.onPress?.(), 0);
    };

    const dismiss = () => {
        if (!current.cancelable) return;
        close(current.buttons.find(b => b.style === 'cancel'));
    };

    const tone = TONE[toneOf(current)];
    const stacked = current.buttons.length > 2;
    // ปุ่มยกเลิกอยู่ซ้าย ปุ่มหลักอยู่ขวา (หรือล่างสุดเมื่อเรียงแนวตั้ง)
    const buttons = [...current.buttons].sort((a, b) => Number(b.style === 'cancel') - Number(a.style === 'cancel'));

    return (
        <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={dismiss}>
            <Animated.View style={[styles.overlay, { opacity: anim }]}>
                <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} />
                <Animated.View
                    style={[styles.card, {
                        transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
                    }]}
                >
                    <View style={[styles.iconBox, { backgroundColor: tone.bg }]}>
                        <AppIcon name={tone.icon} size={moderateScale(26)} color={tone.ink} />
                    </View>
                    <Text style={styles.title}>{current.title}</Text>
                    {!!current.message && <Text style={styles.message}>{current.message}</Text>}

                    <View style={[styles.actions, stacked && styles.actionsStacked]}>
                        {buttons.map((button, i) => {
                            const isCancel = button.style === 'cancel';
                            const isDanger = button.style === 'destructive';
                            return (
                                <TouchableOpacity
                                    key={`${button.text}-${i}`}
                                    activeOpacity={0.8}
                                    style={[
                                        styles.btn,
                                        !stacked && { flex: 1 },
                                        isCancel ? styles.btnCancel : isDanger ? styles.btnDanger : styles.btnPrimary,
                                    ]}
                                    onPress={() => close(button)}
                                >
                                    <Text
                                        style={[
                                            styles.btnText,
                                            isCancel ? styles.btnCancelText : isDanger ? styles.btnDangerText : styles.btnPrimaryText,
                                        ]}
                                        numberOfLines={1}
                                    >
                                        {button.text ?? 'ตกลง'}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </Animated.View>
            </Animated.View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: scale(28),
    },
    card: {
        width: '100%',
        maxWidth: scale(340),
        backgroundColor: '#FFFFFF',
        borderRadius: scale(20),
        paddingHorizontal: scale(20),
        paddingTop: verticalScale(22),
        paddingBottom: verticalScale(16),
        alignItems: 'center',
        shadowColor: '#0F172A',
        shadowOpacity: 0.15,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 10 },
        elevation: 12,
    },
    iconBox: {
        width: scale(52),
        height: scale(52),
        borderRadius: scale(16),
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: verticalScale(12),
    },
    title: {
        fontSize: fontScale(15.5),
        fontWeight: 'bold',
        color: '#1A1A2E',
        textAlign: 'center',
    },
    message: {
        fontSize: fontScale(12.5),
        color: '#64748B',
        textAlign: 'center',
        lineHeight: fontScale(19),
        marginTop: verticalScale(6),
    },
    actions: {
        flexDirection: 'row',
        gap: scale(10),
        alignSelf: 'stretch',
        marginTop: verticalScale(18),
    },
    actionsStacked: {
        flexDirection: 'column-reverse',
    },
    btn: {
        height: verticalScale(44),
        borderRadius: scale(12),
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: scale(12),
    },
    btnPrimary: { backgroundColor: theme.colors.primary },
    btnPrimaryText: { color: '#FFFFFF' },
    btnDanger: { backgroundColor: '#D32F2F' },
    btnDangerText: { color: '#FFFFFF' },
    btnCancel: { backgroundColor: '#F3F5F7' },
    btnCancelText: { color: '#475569' },
    btnText: {
        fontSize: fontScale(13.5),
        fontWeight: 'bold',
    },
});
