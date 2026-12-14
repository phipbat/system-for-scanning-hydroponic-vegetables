import React, { useEffect, useState } from 'react';
import { View, Modal, Pressable, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Text from './CustomText';
import TextInput from './CustomTextInput';
import { fetchPlants, createPlant, PlantRecord } from '../services/api';
import { plantPickerStyles as styles } from '../styles/plantPickerStyles';
import { theme } from '../styles/theme';
import { moderateScale } from '../utils/responsive';

type Props = {
    visible: boolean;
    selectedId?: number | null;
    onClose: () => void;
    onSelect: (plant: PlantRecord | null) => void;
};

/**
 * แผ่นเลือกแปลงก่อนสแกน
 *
 * ทุกการวิเคราะห์ต้องรู้ว่าเป็นของแปลงไหน ไม่งั้นประวัติที่สแกนวันละหลายครั้งจะปนกัน
 * และหน้าการเจริญเติบโตก็ไม่มีทางรู้ว่าค่าไหนเป็นของต้นใด
 */
export default function PlantPickerSheet({ visible, selectedId, onClose, onSelect }: Props) {
    const [plants, setPlants] = useState<PlantRecord[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [newName, setNewName] = useState('');
    const [isCreating, setIsCreating] = useState(false);

    useEffect(() => {
        if (!visible) return;
        let alive = true;

        (async () => {
            setIsLoading(true);
            try {
                const data = await fetchPlants();
                if (alive) setPlants(data);
            } catch (e) {
                if (alive) Alert.alert('ผิดพลาด', 'โหลดรายการแปลงไม่สำเร็จ');
            } finally {
                if (alive) setIsLoading(false);
            }
        })();

        return () => { alive = false; };
    }, [visible]);

    const handleCreate = async () => {
        const name = newName.trim();
        if (!name || isCreating) return;

        setIsCreating(true);
        try {
            const res = await createPlant({ name });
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
            Alert.alert('สร้างไม่สำเร็จ', e?.message || 'ลองใหม่อีกครั้ง');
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
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <Pressable style={styles.overlay} onPress={onClose}>
                <Pressable style={styles.sheet} onPress={() => {}}>
                    <View style={styles.grabber} />
                    <Text style={styles.title}>บันทึกผลลงแปลงไหน</Text>
                    <Text style={styles.subtitle}>
                        เลือกแปลงเพื่อให้ผลวิเคราะห์ไปต่อกับประวัติของต้นเดิม ไม่ปนกับต้นอื่น
                    </Text>

                    <View style={styles.createRow}>
                        <TextInput
                            style={styles.createInput}
                            placeholder="สร้างแปลงใหม่ เช่น แปลง A แถว 1"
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
                            {plants.length === 0 && (
                                <Text style={styles.emptyText}>ยังไม่มีแปลง พิมพ์ชื่อด้านบนเพื่อสร้างแปลงแรก</Text>
                            )}

                            {plants.map(plant => {
                                const active = plant.id === selectedId;
                                return (
                                    <TouchableOpacity
                                        key={plant.id}
                                        style={[styles.row, active && styles.rowActive]}
                                        activeOpacity={0.7}
                                        onPress={() => { onSelect(plant); onClose(); }}
                                    >
                                        <View style={styles.rowBody}>
                                            <Text style={styles.rowName} numberOfLines={1}>{plant.name}</Text>
                                            <Text style={styles.rowMeta} numberOfLines={1}>{meta(plant)}</Text>
                                        </View>
                                        {active && (
                                            <Ionicons name="checkmark-circle" size={moderateScale(18)} color={theme.colors.primary} />
                                        )}
                                    </TouchableOpacity>
                                );
                            })}

                            {/* เลือกไม่ระบุได้ แต่ต้องเป็นการตัดสินใจ ไม่ใช่ค่าเริ่มต้นที่ไหลผ่านไปเงียบๆ */}
                            <TouchableOpacity
                                style={[styles.row, selectedId == null && styles.rowActive]}
                                activeOpacity={0.7}
                                onPress={() => { onSelect(null); onClose(); }}
                            >
                                <View style={styles.rowBody}>
                                    <Text style={styles.rowName}>ไม่ระบุแปลง</Text>
                                    <Text style={styles.rowMeta}>บันทึกไว้ในประวัติรวม ไม่เข้ากราฟการเติบโตของต้นใด</Text>
                                </View>
                                {selectedId == null && (
                                    <Ionicons name="checkmark-circle" size={moderateScale(18)} color={theme.colors.primary} />
                                )}
                            </TouchableOpacity>
                        </ScrollView>
                    )}
                </Pressable>
            </Pressable>
        </Modal>
    );
}
