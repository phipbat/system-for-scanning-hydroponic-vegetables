// ไฟล์สำหรับหน้า ManageFarmScreen (หน้าจอจัดการแปลงผักและข้อมูลพืชในระบบ)
import React, { useState, useEffect } from 'react';
import {
    View, FlatList, TouchableOpacity,
    ActivityIndicator, RefreshControl, StatusBar,
    Modal, KeyboardAvoidingView, StyleSheet,
} from 'react-native';
import TextInput from '../../components/CustomTextInput';
import Text from '../../components/CustomText';
import EmptyState from '../../components/EmptyState';
import AppButton from '../../components/AppButton';
import AppIcon from '../../components/AppIcon';
import { plantCode } from '../../utils/plantCode';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../styles/theme';
import { scale, verticalScale, moderateScale, fontScale } from '../../utils/responsive';
import { getUser, fetchPlants, deletePlant, createPlant, AuthUser, PlantRecord } from '../../services/api';
import ActionBar from '../../components/ActionBar';
import { manageFarmStyles as styles } from '../../styles/manageFarmStyles';
import { AppAlert } from '../../components/AppAlert';

const ManageFarmScreen: React.FC = ({ navigation }: any) => {
    const insets = useSafeAreaInsets();
    const [user, setUser] = useState<AuthUser | null>(null);
    const [plants, setPlants] = useState<PlantRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    // หน้าต่างเพิ่มพืชใหม่
    const [addOpen, setAddOpen] = useState(false);
    const [newName, setNewName] = useState('');
    const [newSpecies, setNewSpecies] = useState('');
    const [saving, setSaving] = useState(false);

    const closeAdd = () => {
        setAddOpen(false);
        setNewName('');
        setNewSpecies('');
    };

    const handleCreate = async () => {
        const name = newName.trim();
        if (!name) {
            AppAlert.alert('แจ้งเตือน', 'กรุณาตั้งชื่อแปลงหรือต้นพืช');
            return;
        }
        setSaving(true);
        try {
            const res: any = await createPlant({ name, species: newSpecies.trim() || null } as any);
            const created = (res?.data ?? res) as PlantRecord;
            if (created?.id) setPlants(prev => [created, ...prev]);
            closeAdd();
        } catch (e: any) {
            AppAlert.alert('ผิดพลาด', e.message || 'เพิ่มพืชไม่สำเร็จ');
        } finally {
            setSaving(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [u, pData] = await Promise.all([
                getUser(),
                fetchPlants()
            ]);
            if (u) setUser(u);
            setPlants(pData);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleDelete = (id: number, name: string) => {
        AppAlert.alert(
            'ยืนยันการลบ',
            `คุณต้องการลบข้อมูลพืช "${name}" ใช่หรือไม่? ประวัติทั้งหมดจะหายไป`,
            [
                { text: 'ยกเลิก', style: 'cancel' },
                {
                    text: 'ลบข้อมูล',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deletePlant(id);
                            setPlants(prev => prev.filter(p => p.id !== id));
                        } catch (e: any) {
                            AppAlert.alert('ผิดพลาด', e.message || 'ไม่สามารถลบข้อมูลได้');
                        }
                    }
                }
            ]
        );
    };

    const renderItem = ({ item }: { item: PlantRecord }) => (
        <View style={styles.plantCard}>
            <View style={styles.plantIconBox}>
                <AppIcon name="leaf" size={28} color={theme.colors.primary} />
            </View>
            <View style={styles.plantInfo}>
                <Text style={styles.plantName}>{item.name}</Text>
                <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#2E7D32', marginBottom: 2 }}>รหัส {plantCode(item.id)}</Text>
                <Text style={styles.plantDetails}>{item.species || 'ไม่ระบุสายพันธุ์'} • {item.system_type}</Text>
                <View style={[
                    styles.statusBadge,
                    { backgroundColor: item.status === 'growing' ? '#E8F5E9' : '#F5F5F5' }
                ]}>
                    <Text style={[
                        styles.statusText,
                        { color: item.status === 'growing' ? theme.colors.primary : '#888' }
                    ]}>
                        {item.status === 'growing' ? 'กำลังเติบโต' : 'บรรลุนิติภาวะ'}
                    </Text>
                </View>
            </View>
            <TouchableOpacity 
                style={styles.deleteBtn}
                onPress={() => handleDelete(item.id, item.name)}
            >
                <AppIcon name="trash-outline" size={22} color="#D32F2F" />
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
            <ActionBar
                title="จัดการแปลงผัก"
                subtitle="ข้อมูลพืชทึ่ปลูกในระบบ"
                showBack={true}
                user={user}
            />

            <View style={styles.headerRow}>
                <Text style={styles.countText}>รายการทั้งหมด ({plants.length})</Text>
                <AppButton
                    title="เพิ่มพืชใหม่"
                    icon="add"
                    onPress={() => setAddOpen(true)}
                />
            </View>

            <FlatList
                data={plants}
                renderItem={renderItem}
                keyExtractor={(item) => item.id.toString()}
                contentContainerStyle={[styles.listContent, { flexGrow: 1, paddingBottom: insets.bottom + 20 }]}
                ListEmptyComponent={
                    !loading ? (
                        <EmptyState
                            icon="leaf-outline"
                            title="ไม่มีข้อมูลต้นพืช"
                            subtitle="เริ่มบันทึกข้อมูลพืชของคุณเพื่อติดตามการเติบโต"
                        />
                    ) : null
                }
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} />
                }
            />
            {loading && <ActivityIndicator size="large" color={theme.colors.primary} style={styles.centeredLoading} />}

            <Modal visible={addOpen} transparent animationType="slide" onRequestClose={closeAdd} statusBarTranslucent navigationBarTranslucent>
                {/* ดันกล่องขึ้นตามคีย์บอร์ด ไม่งั้นช่องพิมพ์โดนบัง */}
                <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
                    <TouchableOpacity style={addStyles.overlay} activeOpacity={1} onPress={closeAdd}>
                        <TouchableOpacity activeOpacity={1} style={[addStyles.sheet, { paddingBottom: insets.bottom + verticalScale(16) }]}>
                            <Text style={addStyles.title}>เพิ่มพืชใหม่</Text>
                            <TextInput
                                style={addStyles.input}
                                placeholder="ชื่อแปลง เช่น แปลงผักสลัด A"
                                placeholderTextColor="#98A2AE"
                                value={newName}
                                onChangeText={setNewName}
                                autoFocus
                            />
                            <TextInput
                                style={addStyles.input}
                                placeholder="ชนิดพืช (ไม่บังคับ) เช่น กรีนโอ๊ค"
                                placeholderTextColor="#98A2AE"
                                value={newSpecies}
                                onChangeText={setNewSpecies}
                                onSubmitEditing={handleCreate}
                                returnKeyType="done"
                            />
                            <View style={addStyles.row}>
                                <AppButton title="ยกเลิก" variant="ghost" onPress={closeAdd} style={{ flex: 1, minWidth: 0 }} />
                                <AppButton title="บันทึก" onPress={handleCreate} loading={saving} style={{ flex: 1, minWidth: 0 }} />
                            </View>
                        </TouchableOpacity>
                    </TouchableOpacity>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
};

const addStyles = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.4)', justifyContent: 'flex-end' },
    sheet: {
        backgroundColor: '#ffffff',
        borderTopLeftRadius: scale(24),
        borderTopRightRadius: scale(24),
        paddingHorizontal: scale(18),
        paddingTop: verticalScale(18),
    },
    title: { fontSize: fontScale(16), fontWeight: 'bold', color: '#1A1A2E', marginBottom: verticalScale(14) },
    input: {
        borderWidth: 1,
        borderColor: '#E2E8F0',
        borderRadius: scale(12),
        padding: scale(13),
        fontSize: fontScale(14),
        marginBottom: verticalScale(12),
        backgroundColor: '#F8FAFC',
        color: '#1A1A2E',
    },
    row: { flexDirection: 'row', gap: scale(10), marginTop: verticalScale(4) },
});

export default ManageFarmScreen;
