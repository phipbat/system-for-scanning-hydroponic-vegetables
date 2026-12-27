// หน้า intro ตอนเปิดแอป: ชื่อแอปค่อยๆ ลอยขึ้นมา ค้างไว้ครู่หนึ่ง แล้วจางหายเข้าแอป
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';

type Props = {
    // แอปพร้อมแสดงแล้วหรือยัง (โหลดฟอนต์เสร็จ) ชื่อจะเริ่มขึ้นเมื่อฟอนต์พร้อม ตัวอักษรจะได้ไม่เปลี่ยนฟอนต์กลางทาง
    ready: boolean;
    onFinish: () => void;
};

const HOLD_MS = 900;

export default function IntroSplash({ ready, onFinish }: Props) {
    const opacity = useRef(new Animated.Value(0)).current;
    const lift = useRef(new Animated.Value(12)).current;
    const spacing = useRef(new Animated.Value(0)).current;
    const screenOpacity = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        if (!ready) return;
        Animated.sequence([
            Animated.parallel([
                Animated.timing(opacity, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
                Animated.timing(lift, { toValue: 0, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
                Animated.timing(spacing, { toValue: 1, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            ]),
            Animated.delay(HOLD_MS),
            Animated.timing(screenOpacity, { toValue: 0, duration: 400, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        ]).start(() => onFinish());
    }, [ready]);

    return (
        <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity: screenOpacity }]} pointerEvents="none">
            <Animated.View
                style={{
                    opacity,
                    transform: [
                        { translateY: lift },
                        { scale: spacing.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
                    ],
                }}
            >
                <Text style={styles.name}>
                    <Text style={styles.planto}>Planto</Text>
                    <Text style={styles.eye}>Box</Text>
                </Text>
            </Animated.View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    root: {
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999,
    },
    name: {
        fontFamily: 'IBMPlexSansThaiLooped_700Bold',
        fontSize: 42,
        letterSpacing: 0.5,
    },
    planto: {
        color: '#1B5E20',
    },
    eye: {
        color: '#43A047',
    },
});
