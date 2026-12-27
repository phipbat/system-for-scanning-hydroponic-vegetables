// เอฟเฟกต์ระหว่างวิเคราะห์ภาพ: กรอบมุม + เส้นสแกนกวาดลง + ประกายวิบวับ + เป้าโฟกัสเลื่อนหาจุดด่าง
// ใช้ Animated ของ React Native ล้วน (useNativeDriver) จึงลื่นและส่งผ่านอัปเดต OTA ได้
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, LayoutChangeEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Text from '../CustomText';
import { scale, verticalScale, fontScale } from '../../utils/responsive';

const SCAN_GREEN = '#4ADE80';
const SPARKLES = 9;

type Props = {
    progress: number;
    /** ข้อความสถานะปัจจุบัน เช่น "กำลังค้นหาจุดด่าง" */
    stepLabel: string;
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);

export default function ScanOverlay({ progress, stepLabel }: Props) {
    const [box, setBox] = useState({ w: 0, h: 0 });
    const sweep = useRef(new Animated.Value(0)).current;
    const bracket = useRef(new Animated.Value(0)).current;
    const focusX = useRef(new Animated.Value(0)).current;
    const focusY = useRef(new Animated.Value(0)).current;
    const focusPulse = useRef(new Animated.Value(0)).current;

    // ตำแหน่งประกายสุ่มครั้งเดียว ไม่สุ่มใหม่ทุก render
    const sparkles = useMemo(
        () => Array.from({ length: SPARKLES }, () => ({
            x: rand(0.08, 0.92), y: rand(0.1, 0.9), size: rand(5, 10),
            v: new Animated.Value(0), delay: rand(0, 1400),
        })),
        [],
    );

    const onLayout = (e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        setBox({ w: width, h: height });
    };

    // เส้นสแกนวิ่งลงแล้วกลับขึ้นไม่หยุด
    useEffect(() => {
        const loop = Animated.loop(Animated.sequence([
            Animated.timing(sweep, { toValue: 1, duration: 1700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
            Animated.timing(sweep, { toValue: 0, duration: 1700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]));
        const brk = Animated.loop(Animated.sequence([
            Animated.timing(bracket, { toValue: 1, duration: 900, useNativeDriver: true }),
            Animated.timing(bracket, { toValue: 0, duration: 900, useNativeDriver: true }),
        ]));
        const pulse = Animated.loop(Animated.sequence([
            Animated.timing(focusPulse, { toValue: 1, duration: 450, useNativeDriver: true }),
            Animated.timing(focusPulse, { toValue: 0, duration: 450, useNativeDriver: true }),
        ]));
        const twinkles = sparkles.map(s => Animated.loop(Animated.sequence([
            Animated.delay(s.delay),
            Animated.timing(s.v, { toValue: 1, duration: 420, easing: Easing.out(Easing.quad), useNativeDriver: true }),
            Animated.timing(s.v, { toValue: 0, duration: 520, easing: Easing.in(Easing.quad), useNativeDriver: true }),
            Animated.delay(rand(300, 1200)),
        ])));
        loop.start(); brk.start(); pulse.start(); twinkles.forEach(t => t.start());
        return () => { loop.stop(); brk.stop(); pulse.stop(); twinkles.forEach(t => t.stop()); };
    }, []);

    // เป้าโฟกัสกระโดดไปตำแหน่งสุ่มเรื่อยๆ เหมือนกำลังตรวจทีละจุด
    useEffect(() => {
        if (!box.w) return;
        let alive = true;
        const hop = () => {
            if (!alive) return;
            Animated.parallel([
                Animated.timing(focusX, { toValue: rand(0.15, 0.85) * box.w, duration: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
                Animated.timing(focusY, { toValue: rand(0.18, 0.8) * box.h, duration: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
            ]).start(() => setTimeout(hop, 550));
        };
        focusX.setValue(box.w / 2);
        focusY.setValue(box.h / 2);
        hop();
        return () => { alive = false; };
    }, [box.w, box.h]);

    const FOCUS = scale(54);
    const lineY = sweep.interpolate({ inputRange: [0, 1], outputRange: [0, Math.max(0, box.h - 2)] });
    const bracketScale = bracket.interpolate({ inputRange: [0, 1], outputRange: [1, 0.97] });

    return (
        <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents="none">
            <View style={[StyleSheet.absoluteFill, styles.dim]} />

            {/* ประกายวิบวับ */}
            {box.w > 0 && sparkles.map((s, i) => (
                <Animated.View
                    key={i}
                    style={[
                        styles.sparkle,
                        {
                            left: s.x * box.w, top: s.y * box.h,
                            width: s.size, height: s.size, borderRadius: s.size / 2,
                            opacity: s.v,
                            transform: [{ scale: s.v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.25] }) }],
                        },
                    ]}
                />
            ))}

            {/* เส้นสแกน + แสงเรืองด้านบนเส้น */}
            {box.h > 0 && (
                <Animated.View style={[styles.sweepWrap, { transform: [{ translateY: lineY }] }]}>
                    <LinearGradient
                        colors={['rgba(74,222,128,0)', 'rgba(74,222,128,0.28)']}
                        style={styles.sweepGlow}
                    />
                    <View style={styles.sweepLine} />
                </Animated.View>
            )}

            {/* เป้าโฟกัสที่เลื่อนหาจุดด่าง */}
            {box.w > 0 && (
                <Animated.View
                    style={[
                        styles.focus,
                        {
                            width: FOCUS, height: FOCUS,
                            transform: [
                                { translateX: Animated.subtract(focusX, FOCUS / 2) },
                                { translateY: Animated.subtract(focusY, FOCUS / 2) },
                                { scale: focusPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.86] }) },
                            ],
                        },
                    ]}
                >
                    <View style={[styles.fc, styles.fcTL]} />
                    <View style={[styles.fc, styles.fcTR]} />
                    <View style={[styles.fc, styles.fcBL]} />
                    <View style={[styles.fc, styles.fcBR]} />
                    <View style={styles.focusDot} />
                </Animated.View>
            )}

            {/* กรอบมุมทั้งภาพ */}
            <Animated.View style={[StyleSheet.absoluteFill, styles.frame, { transform: [{ scale: bracketScale }] }]}>
                <View style={[styles.corner, styles.cTL]} />
                <View style={[styles.corner, styles.cTR]} />
                <View style={[styles.corner, styles.cBL]} />
                <View style={[styles.corner, styles.cBR]} />
            </Animated.View>

            {/* สถานะด้านล่าง */}
            <View style={styles.statusPill}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText} numberOfLines={1}>{stepLabel}</Text>
                <Text style={styles.statusPct}>{progress}%</Text>
            </View>
        </View>
    );
}

const C = scale(22);
const T = 3;

const styles = StyleSheet.create({
    dim: { backgroundColor: 'rgba(6, 20, 12, 0.32)' },
    sparkle: {
        position: 'absolute',
        backgroundColor: '#ECFDF3',
        shadowColor: SCAN_GREEN,
        shadowOpacity: 0.9,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 0 },
        elevation: 4,
    },
    sweepWrap: { position: 'absolute', left: 0, right: 0, top: -verticalScale(40) },
    sweepGlow: { height: verticalScale(40) },
    sweepLine: {
        height: 2,
        backgroundColor: SCAN_GREEN,
        shadowColor: SCAN_GREEN,
        shadowOpacity: 1,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 0 },
        elevation: 6,
    },
    focus: { position: 'absolute', left: 0, top: 0 },
    fc: { position: 'absolute', width: scale(14), height: scale(14), borderColor: '#FFFFFF' },
    fcTL: { left: 0, top: 0, borderLeftWidth: 2, borderTopWidth: 2 },
    fcTR: { right: 0, top: 0, borderRightWidth: 2, borderTopWidth: 2 },
    fcBL: { left: 0, bottom: 0, borderLeftWidth: 2, borderBottomWidth: 2 },
    fcBR: { right: 0, bottom: 0, borderRightWidth: 2, borderBottomWidth: 2 },
    focusDot: {
        position: 'absolute', left: '50%', top: '50%',
        width: 4, height: 4, marginLeft: -2, marginTop: -2, borderRadius: 2,
        backgroundColor: SCAN_GREEN,
    },
    frame: { margin: scale(12) },
    corner: { position: 'absolute', width: C, height: C, borderColor: SCAN_GREEN },
    cTL: { left: 0, top: 0, borderLeftWidth: T, borderTopWidth: T, borderTopLeftRadius: 6 },
    cTR: { right: 0, top: 0, borderRightWidth: T, borderTopWidth: T, borderTopRightRadius: 6 },
    cBL: { left: 0, bottom: 0, borderLeftWidth: T, borderBottomWidth: T, borderBottomLeftRadius: 6 },
    cBR: { right: 0, bottom: 0, borderRightWidth: T, borderBottomWidth: T, borderBottomRightRadius: 6 },
    statusPill: {
        position: 'absolute',
        left: scale(20), right: scale(20), bottom: verticalScale(18),
        flexDirection: 'row', alignItems: 'center', gap: scale(8),
        paddingHorizontal: scale(12), paddingVertical: verticalScale(7),
        borderRadius: scale(20),
        backgroundColor: 'rgba(6, 20, 12, 0.62)',
    },
    statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: SCAN_GREEN },
    statusText: { flex: 1, color: '#FFFFFF', fontSize: fontScale(11.5), fontWeight: '600' },
    statusPct: { color: SCAN_GREEN, fontSize: fontScale(11.5), fontWeight: 'bold' },
});
