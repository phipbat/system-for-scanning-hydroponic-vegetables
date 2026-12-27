import React, { useEffect, useState } from 'react';
import { View, Modal, Pressable, TouchableOpacity, ScrollView, ActivityIndicator, KeyboardAvoidingView } from 'react-native';
import AppIcon from './AppIcon';
import Text from './CustomText';
import TextInput from './CustomTextInput';
import { fetchPlants, fetchFarms, createPlant, PlantRecord, FarmRecord } from '../services/api';
import { plantPickerStyles as styles } from '../styles/plantPickerStyles';
import { theme } from '../styles/theme';
import { plantCode } from '../utils/plantCode';
import { moderateScale, verticalScale } from '../utils/responsive';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppAlert } from './AppAlert';

type Props = {
    visible: boolean;
    selectedId?: number | null;
    onClose: () => void;
    onSelect: (plant: PlantRecord | null) => void;
    title?: string;
    subtitle?: string;
};

/**
 * แผ่นเลือกแปลงก่อนสแกน
 *
 * ทุกการวิเคราะห์ต้องรู้ว่าเป็นของแปลงไหน ไม่งั้นประวัติที่สแกนวันละหลายครั้งจะปนกัน
 * และหน้าการเจริญเติบโตก็ไม่มีทางรู้ว่าค่าไหนเป็นของต้นใด
 */
export default function PlantPickerSheet({ visible, selectedId, onClose, onSelect, title, subtitle }: Props) {
    const insets = useSafeAreaInsets();
    const [plants, setPlants] = useState<PlantRecord[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [newName, setNewName] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [farms, setFarms] = useState<FarmRecord[]>([]);
    const [farmId, setFarmId] = useState<number | null>(null);

    useEffect(() => {
        if (!visible) return;
        let alive = true;

        (async () => {
            setIsLoading(true);
            try {
                const [farmList, data] = await Promise.all([fetchFarms(), fetchPlants()]);
                if (!alive) return;
                setFarms(farmList);
                setPlants(data);
                // เปิดที่ฟาร์มของต้นที่เลือกอยู่ ถ้ายังไม่ได้เลือกใช้ฟาร์มแรก
                const current = data.find(p => p.id === selectedId);
                setFarmId(prev => prev ?? current?.farm_id ?? farmList[0]?.id ?? null);
            } catch (e) {
                if (alive) AppAlert.alert('ผิดพลาด', 'โหลดรายการต้นไม่สำเร็จ');
            } finally {
                if (alive) setIsLoading(false);
            }
        })();

        return () => { alive = false; };
    }, [visible]);

    // ฟาร์ม id 0 = เซิร์ฟเวอร์ยังไม่มีระบบฟาร์ม แสดงทุกต้น
    const farmPlants = farmId ? plants.filter(p => p.farm_id === farmId) : plants;
    const farmName = farms.find(f => f.id === farmId)?.name;

    const handleCreate = async () => {
        const name = newName.trim();
        if (!name || isCreating) return;
        // ชื่อซ้ำทำให้แยกต้นไม่ออก ให้ตั้งชื่อใหม่ (เซิร์ฟเวอร์ก็เช็กซ้ำอีกชั้น)
        const dup = plants.find(p => p.name.trim().toLowerCase() === name.toLowerCase());
        if (dup) {
            AppAlert.alert('ชื่อซ้ำ', `มีต้นชื่อ "${dup.name}" แล้ว (รหัส ${plantCode(dup.id)})\nเลือกต้นนั้นจากรายการ หรือตั้งชื่อใหม่`);
            return;
        }

        setIsCreating(true);
        try {
            const res = await createPlant({ name, ...(farmId ? { farm_id: farmId } : {}) });
            const created: PlantRecord | undefined = res?.data;
            setNewName('');
            if (created) {
                // สร้างเสร็จเลือกให้เลยจะได้สแกนต่อได้ทันที
                onSelect(created);
                onClose();
            } else {
                setPlants(await fetchPlants());
            }
        } catch (e: any) {
            AppAlert.alert('สร้างไม่สำเร็จ', e?.message || 'ลองใหม่อีกครั้ง');
        } finally {
            setIsCreating(false);
        }
    };

    const meta = (plant: PlantRecord): string => {
        const parts = [plant.location, plant.species, plant.system_type].filter(Boolean);
        const count = plant.analyses_count ?? 0;
        parts.push(count > 0 ? `สแกนแล้ว ${count} ครั้ง` : 'ยังไม่เคยสแกน');
        return parts.join(' · ');
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
            {/* ดันแผ่นเลือกแปลงขึ้นตามคีย์บอร์ด ไม่งั้นช่องพิมพ์ชื่อแปลงใหม่โดนบัง */}
            <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
            <Pressable style={styles.overlay} onPress={onClose}>
                <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + verticalScale(12) }]} onPress={() => {}}>
                    <View style={styles.grabber} />
                    <Text style={styles.title}>{title ?? 'ผลนี้เป็นของต้นไหน'}</Text>
                    <Text style={styles.subtitle}>
                        {subtitle ?? 'สแกนครั้งละ 1 ต้น เลือกต้นให้ตรง ผลจะต่อกับประวัติของต้นนั้นต้นเดียว ไม่ปนกับต้นอื่น'}
                    </Text>

                    {farms.length > 1 && (
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.farmRow}
                            style={styles.farmScroll}
                        >
                            {farms.map(farm => {
                                const active = farm.id === farmId;
                                return (
                                    <TouchableOpacity
                                        key={farm.id}
                                        style={[styles.farmChip, active && styles.farmChipActive]}
                                        onPress={() => setFarmId(farm.id)}
                                    >
                                        <AppIcon name="farm" size={moderateScale(14)} color={active ? theme.colors.primary : '#94A3B8'} />
                                        <Text style={[styles.farmChipText, active && styles.farmChipTextActive]} numberOfLines={1}>
                                            {farm.name}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    )}

                    <View style={styles.createRow}>
                        <TextInput
                            style={styles.createInput}
                            placeholder={farmName ? `เพิ่มต้นใหม่ใน ${farmName}` : "เพิ่มต้นใหม่ เช่น กรีนโอ๊ค แถว A ต้นที่ 1"}
                            placeholderTextColor="#98A2AE"
                            value={newName}
                            onChangeText={setNewName}
                            onSubmitEditing={handleCreate}
                            returnKeyType="done"
                        />
                        <TouchableOpacity
                            style={styles.createBtn}
                            onPress={handleCreate}
                            disabled={!newName.trim() || isCreating}
                        >
                            {isCreating
                                ? <ActivityIndicator size="small" color="#1B5E20" />
                                : <Text style={styles.createBtnText}>สร้าง</Text>}
                        </TouchableOpacity>
                    </View>

                    {isLoading ? (
                        <View style={styles.loadingBox}>
                            <ActivityIndicator color={theme.colors.primary} />
                        </View>
                    ) : (
                        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
                            {farmPlants.length === 0 && (
                                <Text style={styles.emptyText}>ยังไม่มีต้นในฟาร์มนี้ พิมพ์ชื่อด้านบนเพื่อเพิ่มต้นแรก ระบบจะออกรหัสประจำต้นให้อัตโนมัติ</Text>
                            )}

                            {farmPlants.map(plant => {
                                const active = plant.id === selectedId;
                                return (
                                    <TouchableOpacity
                                        key={plant.id}
                                        style={[styles.row, active && styles.rowActive]}
                                        activeOpacity={0.7}
                                        onPress={() => { onSelect(plant); onClose(); }}
                                    >
                                        <View style={styles.codeTag}>
                                            <Text style={styles.codeTagText}>{plantCode(plant.id)}</Text>
                                        </View>
                                        <View style={styles.rowBody}>
                                            <Text style={styles.rowName} numberOfLines={1}>{plant.name}</Text>
                                            <Text style={styles.rowMeta} numberOfLines={1}>{meta(plant)}</Text>
                                        </View>
                                        {active && (
                                            <AppIcon name="checkmark-circle" size={moderateScale(18)} color={theme.colors.primary} />
                                        )}
                                    </TouchableOpacity>
                                );
                            })}

                        </ScrollView>
                    )}
                </Pressable>
            </Pressable>
            </KeyboardAvoidingView>
        </Modal>
    );
}
