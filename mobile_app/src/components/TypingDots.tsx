import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Easing } from 'react-native';
import { scale } from '../utils/responsive';

/** จุดสามจุดกระเพื่อมสลับกัน ใช้แทนวงกลมหมุนตอน AI กำลังตอบ */
export default function TypingDots({ color = '#94A3B8' }: { color?: string }) {
    const dots = [useRef(new Animated.Value(0)).current,
                  useRef(new Animated.Value(0)).current,
                  useRef(new Animated.Value(0)).current];

    useEffect(() => {
        const loops = dots.map((dot, i) =>
            Animated.loop(
                Animated.sequence([
                    // หน่วงเริ่มต่างกันทีละจุด ทำให้ดูเหมือนคลื่นวิ่ง
                    Animated.delay(i * 160),
                    Animated.timing(dot, { toValue: 1, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: true }),
                    Animated.timing(dot, { toValue: 0, duration: 320, easing: Easing.in(Easing.quad), useNativeDriver: true }),
                    Animated.delay(480 - i * 160),
                ]),
            ),
        );
        loops.forEach(l => l.start());
        return () => loops.forEach(l => l.stop());
    }, []);

    return (
        <View style={styles.row}>
            {dots.map((dot, i) => (
                <Animated.View
                    key={i}
                    style={[
                        styles.dot,
                        { backgroundColor: color },
                        {
                            opacity: dot.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
                            transform: [{ translateY: dot.interpolate({ inputRange: [0, 1], outputRange: [0, -scale(4)] }) }],
                        },
                    ]}
                />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(4),
    },
    dot: {
        width: scale(6),
        height: scale(6),
        borderRadius: scale(3),
    },
});
