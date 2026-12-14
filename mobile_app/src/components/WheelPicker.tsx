import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import Text from './CustomText';
import { scale, verticalScale, fontScale } from '../utils/responsive';

/**
 * วงล้อเลื่อนขึ้นลงแบบตัวตั้งเวลาของ iPhone
 *
 * ทำเองด้วย ScrollView ที่ snap ทีละช่อง แทนการลงไลบรารีเพิ่ม
 * (@react-native-community/datetimepicker โหมดนับถอยหลังมีให้เฉพาะ iOS ใช้บน Android ไม่ได้)
 * ตัวเลขที่อยู่ห่างจากกึ่งกลางจะจางและเล็กลงตามระยะ ให้ความรู้สึกเหมือนวงล้อหมุนจริง
 */
export const ITEM_HEIGHT = verticalScale(38);
const VISIBLE_ITEMS = 5;

type Props = {
    values: number[];
    value: number;
    onChange: (value: number) => void;
    /** หน่วยที่แสดงค้างไว้ข้างวงล้อ เช่น "ชั่วโมง" */
    unit?: string;
};

export default function WheelPicker({ values, value, onChange, unit }: Props) {
    const scrollRef = useRef<Animated.LegacyRef<any>>(null);
    const offset = useRef(new Animated.Value(0)).current;
    const height = ITEM_HEIGHT * VISIBLE_ITEMS;
    const pad = ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2);

    // เลื่อนไปที่ค่าปัจจุบันตอนเปิดขึ้นมา
    useEffect(() => {
        const index = Math.max(0, values.indexOf(value));
        const timer = setTimeout(() => {
            (scrollRef.current as any)?.scrollTo?.({ y: index * ITEM_HEIGHT, animated: false });
            offset.setValue(index * ITEM_HEIGHT);
        }, 0);
        return () => clearTimeout(timer);
        // ตั้งค่าเริ่มต้นครั้งเดียวพอ ถ้าตามค่า value ตลอดจะกระตุกตอนผู้ใช้กำลังเลื่อน
    }, []);

    const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const y = event.nativeEvent.contentOffset.y;
        const index = Math.min(values.length - 1, Math.max(0, Math.round(y / ITEM_HEIGHT)));
        if (values[index] !== value) onChange(values[index]);
    };

    return (
        <View style={[styles.wrap, { height }]}>
            {/* แถบกึ่งกลางบอกว่าค่าไหนถูกเลือกอยู่ */}
            <View pointerEvents="none" style={[styles.band, { top: pad, height: ITEM_HEIGHT }]} />

            <Animated.ScrollView
                ref={scrollRef as any}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_HEIGHT}
                decelerationRate="fast"
                scrollEventThrottle={16}
                contentContainerStyle={{ paddingVertical: pad }}
                onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: offset } } }], { useNativeDriver: true })}
                onMomentumScrollEnd={settle}
                onScrollEndDrag={settle}
            >
                {values.map((item, index) => {
                    const distance = [
                        (index - 2) * ITEM_HEIGHT,
                        (index - 1) * ITEM_HEIGHT,
                        index * ITEM_HEIGHT,
                        (index + 1) * ITEM_HEIGHT,
                        (index + 2) * ITEM_HEIGHT,
                    ];
                    return (
                        <Animated.View
                            key={item}
                            style={[
                                styles.item,
                                { height: ITEM_HEIGHT },
                                {
                                    opacity: offset.interpolate({
                                        inputRange: distance,
                                        outputRange: [0.25, 0.55, 1, 0.55, 0.25],
                                        extrapolate: 'clamp',
                                    }),
                                    transform: [{
                                        scale: offset.interpolate({
                                            inputRange: distance,
                                            outputRange: [0.8, 0.9, 1, 0.9, 0.8],
                                            extrapolate: 'clamp',
                                        }),
                                    }],
                                },
                            ]}
                        >
                            <Text style={styles.value}>{item}</Text>
                        </Animated.View>
                    );
                })}
            </Animated.ScrollView>

            {unit && <Text pointerEvents="none" style={styles.unit}>{unit}</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        flex: 1,
        justifyContent: 'center',
    },
    band: {
        position: 'absolute',
        left: 0,
        right: 0,
        backgroundColor: '#EEF2F6',
        borderRadius: scale(9),
    },
    item: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    value: {
        fontSize: fontScale(19),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    unit: {
        position: 'absolute',
        right: scale(10),
        alignSelf: 'center',
        fontSize: fontScale(11),
        fontWeight: '700',
        color: '#64748B',
    },
});
