// รูปในบับเบิลแชท: ปรับความสูงตามสัดส่วนจริงของรูป รูปแนวตั้ง/แนวนอนจะไม่โดนครอปจนเห็นไม่ครบ
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { scale } from '../utils/responsive';

const WIDTH = scale(210);
const MIN_H = scale(120);
const MAX_H = scale(290);

export default function ChatImage({ uri }: { uri: string }) {
    const [ratio, setRatio] = useState(4 / 3);

    useEffect(() => {
        Image.getSize(uri, (w, h) => { if (w > 0 && h > 0) setRatio(w / h); }, () => {});
    }, [uri]);

    const height = Math.max(MIN_H, Math.min(MAX_H, WIDTH / ratio));

    return (
        <View style={[styles.box, { width: WIDTH, height }]}>
            {/* เกินกรอบสูงสุดก็ยังเห็นทั้งรูป (contain) บนพื้นเบลอของรูปเดียวกัน */}
            <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" blurRadius={16} />
            <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="contain" />
        </View>
    );
}

const styles = StyleSheet.create({
    box: {
        borderRadius: scale(14),
        overflow: 'hidden',
        backgroundColor: '#EEF1F4',
        borderWidth: 1,
        borderColor: '#E8ECEF',
    },
});
