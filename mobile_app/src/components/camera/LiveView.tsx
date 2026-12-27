import React from 'react';
import { View, StyleProp, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import { useIsFocused } from '@react-navigation/native';
import { API_BASE_URL } from '../../services/api';

/**
 * ภาพสดจากกล้อง ใช้ตัวดูสดตัวเดียวกับหน้ากล้อง (live-viewer) ทุกหน้าจะได้เห็นภาพไลฟ์เหมือนกัน
 * - compact: จอเล็ก (หน้าแปลง หน้าแบ่งจอ) ไม่มีไอคอนตัวใหญ่ ดึงภาพเบาลง
 * - ออกจากหน้าแล้วหยุดดึงภาพ ไม่เปลืองเน็ตและไม่ให้กล้องโดนดึงซ้อนจากหลายหน้า
 * - แตะไม่โดน WebView (pointerEvents none) ปุ่มที่ครอบอยู่จึงกดได้ตามปกติ
 */
export default function LiveView({ cameraId, style, compact = true, reloadKey }: {
    cameraId: number;
    style?: StyleProp<ViewStyle>;
    compact?: boolean;
    reloadKey?: number | string;
}) {
    const focused = useIsFocused();
    const uri = `${API_BASE_URL}/api/camera/live-viewer/${cameraId}?fit=cover${compact ? '&compact=1' : ''}&_t=${reloadKey ?? ''}`;

    return (
        <View style={[{ backgroundColor: '#000', overflow: 'hidden' }, style]} pointerEvents="none">
            {focused && (
                <WebView
                    key={uri}
                    source={{ uri }}
                    originWhitelist={['*']}
                    mixedContentMode="always"
                    javaScriptEnabled
                    scrollEnabled={false}
                    style={{ flex: 1, backgroundColor: '#000' }}
                />
            )}
        </View>
    );
}
