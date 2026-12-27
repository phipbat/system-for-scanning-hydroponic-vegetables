// หน้าต้นรายต้น (P-xxxx) เปิดจากแท็บวิเคราะห์
// ผลสแกนเดี่ยวด้วยมือถือที่เลือกต้นนี้ไว้ จะต่อกันเป็นกราฟการเติบโตของต้นนี้
// (กล้องเป็นของแปลงในแท็บฟาร์ม ไม่ผูกกับต้นรายต้น)
import React, { useCallback, useState } from 'react';
import { View, TouchableOpacity, Image, Modal, StatusBar, ScrollView, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../components/CustomText';
import AppIcon from '../components/AppIcon';
import ActionBar from '../components/ActionBar';
import ImageViewer, { ViewerImage } from '../components/ImageViewer';
import LeafColorScatter, { parseLeafColors } from '../components/LeafColorScatter';
import MeasureRow, { measuresFromAnalysis } from '../components/MeasureRow';
import { MiniStat, EmptyCard, GrowthChartCard, METRICS, num, fmt, imagesOf } from '../components/growth/GrowthParts';
import { pickImageWithCrop, takePhotoWithCrop } from '../utils/pickImages';
import { plantCode } from '../utils/plantCode';
import { HEALTH_META, healthKeyOf } from '../utils/health';
import { formatDate, formatRelative, formatShortDateTime } from '../utils/format';
import { growthStyles as styles } from '../styles/growthStyles';
import { verticalScale, moderateScale } from '../utils/responsive';
import { theme } from '../styles/theme';
import { fetchPlantDetail, deletePlant, apiDeleteAnalysis, PlantRecord } from '../services/api';
import { AppAlert } from '../components/AppAlert';
import { cleanAiText } from '../utils/cleanAiText';

const PlantDetailScreen: React.FC = ({ navigation, route }: any) => {
    const insets = useSafeAreaInsets();
    const plantId: number = Number(route?.params?.plantId ?? route?.params?.plant?.id);
    const [plant, setPlant] = useState<PlantRecord | null>(route?.params?.plant ?? null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [sourcePickerOpen, setSourcePickerOpen] = useState(false);
    const [viewer, setViewer] = useState<{ images: ViewerImage[]; index: number } | null>(null);

    const load = useCallback(async (showLoading = true) => {
        if (!plantId) return;
        try {
            if (showLoading) setIsRefreshing(true);
            setPlant(await fetchPlantDetail(plantId));
        } catch (e: any) {
            AppAlert.alert('เปิดข้อมูลต้นไม่สำเร็จ', e?.message || 'ลองใหม่อีกครั้ง');
        } finally {
            if (showLoading) setIsRefreshing(false);
        }
    }, [plantId]);

    // กลับจากหน้าสแกนต้องเห็นผลที่เพิ่งบันทึกทันที
    useFocusEffect(useCallback(() => { load(false); }, [load]));

    const goAnalyze = (asset: any) => {
        if (!asset?.base64) return;
        navigation.navigate('CameraAnalyze', { initialImages: [{ uri: asset.uri, base64: asset.base64 }], plant });
    };
    const takePhoto = async () => { setSourcePickerOpen(false); const p = await takePhotoWithCrop(); if (p) goAnalyze(p); };
    const pickImage = async () => { setSourcePickerOpen(false); const p = await pickImageWithCrop(); if (p) goAnalyze(p); };

    const removePlant = () => {
        if (!plant) return;
        AppAlert.alert('ลบต้นนี้', `ลบ ${plantCode(plant.id)} · ${plant.name} และผลสแกนทั้งหมดของต้นนี้?`, [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ลบ', style: 'destructive', onPress: async () => {
                    try {
                        await deletePlant(plant.id);
                        navigation.goBack();
                    } catch (e: any) {
                        AppAlert.alert('ลบไม่สำเร็จ', e?.message || 'ลองใหม่อีกครั้ง');
                    }
                },
            },
        ]);
    };

    const removeEntry = (id: number) => {
        AppAlert.alert('ลบผลสแกน', 'ต้องการลบผลสแกนครั้งนี้ใช่หรือไม่?', [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ลบ', style: 'destructive', onPress: async () => {
                    try {
                        await apiDeleteAnalysis(id);
                        load(false);
                    } catch (e: any) {
                        AppAlert.alert('ลบไม่สำเร็จ', e?.message || 'ลองใหม่อีกครั้ง');
                    }
                },
            },
        ]);
    };

    const list = plant?.analyses ?? [];
    const latest = list[0];
    const first = list[list.length - 1];
    const meta = latest ? HEALTH_META[healthKeyOf(latest.health_status)] : null;
    const thumb = latest ? imagesOf(latest)[0] : undefined;
    const days = first && latest
        ? Math.max(1, Math.round((+new Date(latest.timestamp) - +new Date(first.timestamp)) / 86400000) + 1)
        : 0;
    const colors = latest ? parseLeafColors(latest) : [];

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
            <ActionBar
                title={plant ? `${plantCode(plant.id)} · ${plant.name}` : 'รายละเอียดต้น'}
                subtitle="ติดตามรายต้น · สแกนด้วยมือถือ"
                showBack
                rightAction={
                    <TouchableOpacity onPress={() => setSourcePickerOpen(true)} style={styles.headerBtn}>
                        <AppIcon name="camera" size={moderateScale(19)} color={theme.colors.primary} />
                    </TouchableOpacity>
                }
            />

            <ScrollView
                contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + verticalScale(28) }]}
                refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => load()} tintColor={theme.colors.primary} colors={[theme.colors.primary]} />}
                showsVerticalScrollIndicator={false}
            >
                {plant && (
                    <>
                        <View style={styles.card}>
                            <View style={styles.plantHero}>
                                <View style={styles.plantThumb}>
                                    {thumb
                                        ? <Image source={{ uri: thumb }} style={styles.plantThumbImg} resizeMode="cover" />
                                        : <AppIcon name="leaf" size={moderateScale(26)} color={theme.colors.primary} />}
                                </View>
                                <View style={{ flex: 1, minWidth: 0 }}>
                                    <View style={styles.codeTag}><Text style={styles.codeTagText}>{plantCode(plant.id)}</Text></View>
                                    <Text style={styles.plantName} numberOfLines={1}>{plant.name}</Text>
                                    <Text style={styles.plantMeta} numberOfLines={1}>{plant.species || 'ยังไม่ระบุพันธุ์'}</Text>
                                </View>
                                {meta && (
                                    <View style={[styles.badge, { backgroundColor: meta.bg }]}>
                                        <Text style={[styles.badgeText, { color: meta.color }]}>{meta.text}</Text>
                                    </View>
                                )}
                            </View>
                            <View style={styles.heroStats}>
                                <MiniStat label="สแกนแล้ว" value={`${list.length} ครั้ง`} />
                                <MiniStat label="ติดตามมา" value={days ? `${days} วัน` : '-'} />
                                <MiniStat label="เริ่มสแกน" value={first ? formatDate(first.timestamp) : '-'} />
                            </View>
                        </View>

                        {list.length === 0 ? (
                            <EmptyCard
                                icon="scan"
                                title="ต้นนี้ยังไม่มีผลสแกน"
                                text={`ถ่ายรูปต้น ${plantCode(plant.id)} แล้วระบบจะบันทึกผลเข้าต้นนี้ สแกนครั้งต่อไปค่าจะต่อกันเป็นกราฟการเติบโต`}
                                action="สแกนต้นนี้"
                                onAction={() => setSourcePickerOpen(true)}
                            />
                        ) : (
                            <>
                                <MeasureRow values={measuresFromAnalysis(latest)} title="ค่าวัดล่าสุด" />
                                <GrowthChartCard analyses={list} subject="ต้นนี้" />

                                <View style={styles.card}>
                                    <View style={styles.cardHeader}>
                                        <Text style={styles.cardTitle}>ตารางข้อมูลการเติบโต</Text>
                                        <Text style={styles.cardHint}>เลื่อนซ้าย-ขวา</Text>
                                    </View>
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                        <View>
                                            <View style={styles.tableHeadRow}>
                                                <Text style={styles.tableHeadCellDate}>วันที่</Text>
                                                <Text style={styles.tableHeadCell}>สูง ซม.</Text>
                                                <Text style={styles.tableHeadCell}>พุ่ม ซม.</Text>
                                                <Text style={styles.tableHeadCell}>ใบ ซม.</Text>
                                                <Text style={styles.tableHeadCell}>จำนวนใบ</Text>
                                                <Text style={styles.tableHeadCell}>น้ำหนัก ก.</Text>
                                                <Text style={styles.tableHeadCell}>เหลือง %</Text>
                                            </View>
                                            {list.map(item => {
                                                const m = HEALTH_META[healthKeyOf(item.health_status)];
                                                return (
                                                    <View key={item.id} style={styles.tableRow}>
                                                        <View style={[styles.tableHeadCellDate, { flexDirection: 'row', alignItems: 'center' }]}>
                                                            <View style={[styles.tableDot, { backgroundColor: m.color }]} />
                                                            <Text style={styles.tableCellDate}>{formatShortDateTime(item.timestamp)}</Text>
                                                        </View>
                                                        <Text style={styles.tableCell}>{fmt(num(item.plant_height))}</Text>
                                                        <Text style={styles.tableCell}>{fmt(num(item.canopy_width))}</Text>
                                                        <Text style={styles.tableCell}>{fmt(num(item.leaf_width))}</Text>
                                                        <Text style={styles.tableCell}>{fmt(num(item.leaf_count), 0)}</Text>
                                                        <Text style={styles.tableCell}>{fmt(num(item.fresh_weight_with_root))}</Text>
                                                        <Text style={styles.tableCell}>{fmt(METRICS[5].pick(item))}</Text>
                                                    </View>
                                                );
                                            })}
                                        </View>
                                    </ScrollView>
                                </View>

                                {colors.length > 0 && (
                                    <View style={styles.card}>
                                        <View style={styles.cardHeader}>
                                            <Text style={styles.cardTitle}>สีใบจากการสแกนล่าสุด</Text>
                                        </View>
                                        <LeafColorScatter colors={colors} />
                                    </View>
                                )}
                            </>
                        )}

                        {list.length > 0 && <Text style={styles.sectionTitle}>ประวัติการสแกน</Text>}
                        {list.map((item, index) => {
                            const m = HEALTH_META[healthKeyOf(item.health_status)];
                            const pics = imagesOf(item);
                            return (
                                <View key={item.id} style={styles.timelineItem}>
                                    <View style={styles.timelineLeft}>
                                        <View style={[styles.timelineDot, index === 0 && { backgroundColor: theme.colors.primary }]} />
                                        {index < list.length - 1 && <View style={styles.timelineLine} />}
                                    </View>
                                    <View style={styles.timelineCard}>
                                        <View style={styles.timelineTop}>
                                            <View style={[styles.badge, { backgroundColor: m.bg }]}>
                                                <Text style={[styles.badgeText, { color: m.color }]}>{m.text}</Text>
                                            </View>
                                            <Text style={styles.timelineDate} numberOfLines={1}>
                                                {formatShortDateTime(item.timestamp)} · {formatRelative(item.timestamp)}
                                            </Text>
                                            <TouchableOpacity onPress={() => removeEntry(item.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                                <AppIcon name="trash-outline" size={moderateScale(15)} color="#B0B8C1" />
                                            </TouchableOpacity>
                                        </View>
                                        {pics.length > 0 && (
                                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.timelineImages}>
                                                {pics.map((uri, i) => (
                                                    <TouchableOpacity key={uri} activeOpacity={0.85} onPress={() => setViewer({ images: pics.map(u => ({ uri: u })), index: i })}>
                                                        <Image source={{ uri }} style={styles.timelineImage} resizeMode="cover" />
                                                    </TouchableOpacity>
                                                ))}
                                            </ScrollView>
                                        )}
                                        {!!item.diagnosis_summary && (
                                            <Text style={styles.timelineSummary} numberOfLines={4}>{cleanAiText(item.diagnosis_summary)}</Text>
                                        )}
                                        <View style={styles.timelineMetrics}>
                                            {num(item.plant_height) != null && <View style={styles.chip}><Text style={styles.chipText}>สูง {fmt(num(item.plant_height))} ซม.</Text></View>}
                                            {num(item.canopy_width) != null && <View style={styles.chip}><Text style={styles.chipText}>พุ่ม {fmt(num(item.canopy_width))} ซม.</Text></View>}
                                            {num(item.leaf_count) != null && <View style={styles.chip}><Text style={styles.chipText}>{fmt(num(item.leaf_count), 0)} ใบ</Text></View>}
                                            {num(item.fresh_weight_with_root) != null && <View style={styles.chip}><Text style={styles.chipText}>{fmt(num(item.fresh_weight_with_root))} ก.</Text></View>}
                                        </View>
                                    </View>
                                </View>
                            );
                        })}

                        <TouchableOpacity style={styles.dangerLink} onPress={removePlant}>
                            <AppIcon name="trash-outline" size={moderateScale(15)} color="#C62828" />
                            <Text style={styles.dangerLinkText}>ลบต้นนี้</Text>
                        </TouchableOpacity>
                    </>
                )}
            </ScrollView>

            <Modal visible={sourcePickerOpen} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => setSourcePickerOpen(false)}>
                <TouchableOpacity style={styles.sourceOverlay} activeOpacity={1} onPress={() => setSourcePickerOpen(false)}>
                    <View style={[styles.sourceSheet, { paddingBottom: insets.bottom + verticalScale(18) }]}>
                        <Text style={styles.modalTitle}>สแกน {plant ? plantCode(plant.id) : ''}</Text>
                        <Text style={styles.modalSub}>ผลจะบันทึกเข้าต้น {plant?.name} และต่อเป็นกราฟการเติบโตของต้นนี้</Text>
                        <View style={styles.sourceGrid}>
                            <TouchableOpacity style={styles.sourceItem} onPress={takePhoto}>
                                <AppIcon name="camera" size={moderateScale(28)} color={theme.colors.primary} />
                                <Text style={styles.sourceLabel}>ถ่ายรูป</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.sourceItem} onPress={pickImage}>
                                <AppIcon name="images" size={moderateScale(28)} color={theme.colors.softBlueInk} />
                                <Text style={styles.sourceLabel}>เลือกจากอัลบั้ม</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </Modal>

            <ImageViewer
                visible={!!viewer}
                images={viewer?.images ?? []}
                initialIndex={viewer?.index ?? 0}
                onClose={() => setViewer(null)}
            />
        </View>
    );
};

export default PlantDetailScreen;
