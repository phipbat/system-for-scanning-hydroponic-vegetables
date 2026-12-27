// วาดกรอบโฟกัสจุดด่าง/จุดผิดปกติบนภาพ ตามพิกัดที่ AI ส่งกลับมา (box_2d = [ymin, xmin, ymax, xmax] สเกล 0-1000)
// คำนวณตำแหน่งจากขนาดภาพจริงตามแบบที่แสดง (cover / contain) ไม่งั้นกรอบจะเพี้ยนจากจุดจริง
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Text from '../CustomText';
import { fontScale, scale } from '../../utils/responsive';

export type LeafSpot = {
    image?: number;               // ภาพที่เท่าไร (เริ่ม 1)
    box_2d?: number[];            // [ymin, xmin, ymax, xmax] 0-1000
    label?: string;
    severity?: string;            // Healthy / Warning / Danger
};

export const spotColor = (severity?: string) =>
    severity === 'Danger' ? '#EF4444' : severity === 'Healthy' ? '#22C55E' : '#F59E0B';

/** กรองเฉพาะจุดที่พิกัดใช้ได้ */
export const validSpots = (spots: any): LeafSpot[] =>
    Array.isArray(spots)
        ? spots.filter(s => Array.isArray(s?.box_2d) && s.box_2d.length === 4 && s.box_2d.every((n: any) => typeof n === 'number'))
        : [];

type Props = {
    imageUri: string;
    spots: LeafSpot[];
    /** เลขลำดับเริ่มต้นของจุดในภาพนี้ ให้ตรงกับรายการด้านล่างภาพ */
    startIndex: number;
    /** ภาพแสดงแบบไหน cover (ครอปเต็มกรอบ) หรือ contain (เห็นทั้งภาพ) ต้องตรงกับ resizeMode ของ Image */
    fit?: 'cover' | 'contain';
};

export default function SpotMarkers({ imageUri, spots, startIndex, fit = 'cover' }: Props) {
    const [box, setBox] = useState({ w: 0, h: 0 });
    const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
    const appear = useRef(new Animated.Value(0)).current;
    const pulse = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Image.getSize(imageUri, (w, h) => setNatural({ w, h }), () => setNatural(null));
    }, [imageUri]);

    useEffect(() => {
        if (!box.w || !natural || spots.length === 0) return;
        Animated.spring(appear, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }).start();
        const loop = Animated.loop(Animated.sequence([
            Animated.timing(pulse, { toValue: 1, duration: 1100, useNativeDriver: true }),
            Animated.timing(pulse, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]));
        loop.start();
        return () => loop.stop();
    }, [box.w, natural, spots.length]);

    const onLayout = (e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        setBox({ w: width, h: height });
    };

    // แปลงพิกัดบนภาพจริง → ตำแหน่งบนจอ (resizeMode cover)
    const project = (b: number[]) => {
        if (!natural) return null;
        const s = fit === 'contain'
            ? Math.min(box.w / natural.w, box.h / natural.h)
            : Math.max(box.w / natural.w, box.h / natural.h);
        const dw = natural.w * s, dh = natural.h * s;
        const ox = (box.w - dw) / 2, oy = (box.h - dh) / 2;
        const [ymin, xmin, ymax, xmax] = b.map(n => Math.min(1000, Math.max(0, n)) / 1000);
        const left = ox + xmin * dw, top = oy + ymin * dh;
        const width = Math.max(scale(22), (xmax - xmin) * dw);
        const height = Math.max(scale(22), (ymax - ymin) * dh);
        return { left, top, width, height };
    };

    return (
        <View style={StyleSheet.absoluteFill} onLayout={onLayout} pointerEvents="none">
            {box.w > 0 && natural && spots.map((spot, i) => {
                const r = project(spot.box_2d!);
                if (!r) return null;
                const color = spotColor(spot.severity);
                return (
                    <Animated.View
                        key={i}
                        style={[
                            styles.marker,
                            {
                                left: r.left, top: r.top, width: r.width, height: r.height,
                                borderColor: color,
                                opacity: appear,
                                transform: [{ scale: appear.interpolate({ inputRange: [0, 1], outputRange: [1.4, 1] }) }],
                            },
                        ]}
                    >
                        {/* วงคลื่นกระจายออก เน้นให้เห็นว่าเป็นจุดที่ตรวจพบ */}
                        <Animated.View
                            style={[
                                StyleSheet.absoluteFill,
                                styles.ripple,
                                {
                                    borderColor: color,
                                    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
                                    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) }],
                                },
                            ]}
                        />
                        <View style={[styles.badge, { backgroundColor: color }]}>
                            <Text style={styles.badgeText}>{startIndex + i}</Text>
                        </View>
                    </Animated.View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    marker: {
        position: 'absolute',
        borderWidth: 2,
        borderRadius: scale(8),
        backgroundColor: 'rgba(255,255,255,0.06)',
    },
    ripple: { borderWidth: 2, borderRadius: scale(10) },
    badge: {
        position: 'absolute',
        top: -scale(9), left: -scale(9),
        minWidth: scale(18), height: scale(18), borderRadius: scale(9),
        paddingHorizontal: 3,
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1.5, borderColor: '#FFFFFF',
    },
    badgeText: { color: '#FFFFFF', fontSize: fontScale(9.5), fontWeight: 'bold' },
});
