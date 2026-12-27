// ดูรูปเต็มจอ: เห็นทั้งภาพไม่โดนครอป มีกรอบจุดด่างตามไปด้วย ปัดซ้าย-ขวาเมื่อมีหลายรูป
// iOS ซูมด้วยสองนิ้วได้ (ScrollView zoom) ส่วน Android แสดงเต็มจอแบบไม่ซูม
import React, { useEffect, useRef, useState } from 'react';
import {
    FlatList, Image, Modal, Platform, ScrollView, StatusBar, StyleSheet,
    TouchableOpacity, View, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from './CustomText';
import AppIcon from './AppIcon';
import SpotMarkers, { LeafSpot, spotColor } from './analyze/SpotMarkers';
import { fontScale, moderateScale, scale, verticalScale } from '../utils/responsive';

export type ViewerImage = {
    uri: string;
    spots?: LeafSpot[];
    /** เลขลำดับจุดแรกของภาพนี้ ให้ตรงกับรายการในหน้าผลวิเคราะห์ */
    spotStart?: number;
    caption?: string;
};

type Props = {
    visible: boolean;
    images: ViewerImage[];
    initialIndex?: number;
    onClose: () => void;
};

export default function ImageViewer({ visible, images, initialIndex = 0, onClose }: Props) {
    const { width, height } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const [index, setIndex] = useState(initialIndex);
    const [showSpots, setShowSpots] = useState(true);
    const listRef = useRef<FlatList>(null);

    useEffect(() => {
        if (visible) {
            setIndex(initialIndex);
            setShowSpots(true);
        }
    }, [visible, initialIndex]);

    const current = images[index];
    const currentSpots = current?.spots ?? [];
    const hasSpots = images.some(img => (img.spots?.length ?? 0) > 0);
    // พื้นที่ภาพ เว้นแถบบนและรายการจุดด้านล่าง
    const imageAreaH = height - insets.top - insets.bottom - verticalScale(120);

    const renderPage = ({ item }: { item: ViewerImage }) => {
        const content = (
            <View style={{ width, height: imageAreaH }}>
                <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} resizeMode="contain" />
                {showSpots && !!item.spots?.length && (
                    <SpotMarkers imageUri={item.uri} spots={item.spots} startIndex={item.spotStart ?? 1} fit="contain" />
                )}
            </View>
        );
        if (Platform.OS !== 'ios') return content;
        return (
            <ScrollView
                style={{ width, height: imageAreaH }}
                maximumZoomScale={4}
                minimumZoomScale={1}
                centerContent
                showsHorizontalScrollIndicator={false}
                showsVerticalScrollIndicator={false}
            >
                {content}
            </ScrollView>
        );
    };

    return (
        <Modal visible={visible} transparent={false} animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
            <StatusBar barStyle="light-content" />
            <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
                <View style={styles.topBar}>
                    <TouchableOpacity style={styles.roundBtn} onPress={onClose} hitSlop={10}>
                        <AppIcon name="close" size={moderateScale(22)} color="#FFFFFF" variant="Linear" />
                    </TouchableOpacity>
                    <Text style={styles.counter}>
                        {images.length > 1 ? `${index + 1} / ${images.length}` : (current?.caption || 'รูปภาพ')}
                    </Text>
                    {hasSpots ? (
                        <TouchableOpacity style={styles.toggle} onPress={() => setShowSpots(v => !v)}>
                            <AppIcon name={showSpots ? 'eye-outline' : 'eye-off-outline'} size={moderateScale(15)} color="#FFFFFF" variant="Linear" />
                            <Text style={styles.toggleText}>{showSpots ? 'ซ่อนจุด' : 'แสดงจุด'}</Text>
                        </TouchableOpacity>
                    ) : <View style={styles.roundBtn} />}
                </View>

                <FlatList
                    ref={listRef}
                    data={images}
                    keyExtractor={(_, i) => String(i)}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    initialScrollIndex={Math.min(initialIndex, Math.max(0, images.length - 1))}
                    getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
                    onMomentumScrollEnd={e => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
                    renderItem={renderPage}
                    extraData={showSpots}
                />

                {/* รายการจุดของภาพนี้ เลขตรงกับกรอบบนภาพ */}
                <View style={styles.footer}>
                    {showSpots && currentSpots.length > 0 ? (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.spotRow}>
                            {currentSpots.map((sp, i) => (
                                <View key={i} style={styles.spotChip}>
                                    <View style={[styles.spotNum, { backgroundColor: spotColor(sp.severity) }]}>
                                        <Text style={styles.spotNumText}>{(current.spotStart ?? 1) + i}</Text>
                                    </View>
                                    <Text style={styles.spotText} numberOfLines={1}>{sp.label || 'จุดผิดปกติ'}</Text>
                                </View>
                            ))}
                        </ScrollView>
                    ) : (
                        <Text style={styles.hint}>
                            {images.length > 1 ? 'ปัดซ้าย-ขวาเพื่อดูรูปอื่น' : Platform.OS === 'ios' ? 'ใช้สองนิ้วเพื่อซูม' : ''}
                        </Text>
                    )}
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#0B0F12' },
    topBar: {
        height: verticalScale(56), flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between', paddingHorizontal: scale(14),
    },
    roundBtn: {
        width: scale(38), height: scale(38), borderRadius: scale(19),
        alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)',
    },
    counter: { color: '#FFFFFF', fontSize: fontScale(13), fontWeight: '600' },
    toggle: {
        flexDirection: 'row', alignItems: 'center', gap: scale(5),
        paddingHorizontal: scale(11), height: scale(34), borderRadius: scale(17),
        backgroundColor: 'rgba(255,255,255,0.1)',
    },
    toggleText: { color: '#FFFFFF', fontSize: fontScale(11), fontWeight: '600' },
    footer: { height: verticalScale(64), justifyContent: 'center' },
    spotRow: { paddingHorizontal: scale(14), gap: scale(8), alignItems: 'center' },
    spotChip: {
        flexDirection: 'row', alignItems: 'center', gap: scale(7), maxWidth: scale(230),
        paddingHorizontal: scale(10), paddingVertical: verticalScale(7), borderRadius: scale(12),
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    spotNum: { width: scale(18), height: scale(18), borderRadius: scale(9), alignItems: 'center', justifyContent: 'center' },
    spotNumText: { color: '#FFFFFF', fontSize: fontScale(9.5), fontWeight: 'bold' },
    spotText: { flexShrink: 1, color: '#E5E7EB', fontSize: fontScale(11) },
    hint: { color: 'rgba(255,255,255,0.5)', fontSize: fontScale(11), textAlign: 'center' },
});
