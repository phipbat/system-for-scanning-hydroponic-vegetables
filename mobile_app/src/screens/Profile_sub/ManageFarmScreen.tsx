// ไฟล์สำหรับหน้า ManageFarmScreen (หน้าจอจัดการแปลงผักและข้อมูลพืชในระบบ)
import React, { useState, useEffect } from 'react';
import {
    View, FlatList, TouchableOpacity,
    ActivityIndicator, Alert, RefreshControl, StatusBar,
} from 'react-native';
import Text from '../../components/CustomText';
import EmptyState from '../../components/EmptyState';
import AppButton from '../../components/AppButton';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../styles/theme';
import { scale, verticalScale, moderateScale, fontScale } from '../../utils/responsive';
import { getUser, fetchPlants, deletePlant, AuthUser, PlantRecord } from '../../services/api';
import ActionBar from '../../components/ActionBar';
import { manageFarmStyles as styles } from '../../styles/manageFarmStyles';

const ManageFarmScreen: React.FC = ({ navigation }: any) => {
    const insets = useSafeAreaInsets();
    const [user, setUser] = useState<AuthUser | null>(null);
    const [plants, setPlants] = useState<PlantRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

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
        Alert.alert(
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
                            Alert.alert('ผิดพลาด', e.message || 'ไม่สามารถลบข้อมูลได้');
                        }
                    }
                }
            ]
        );
    };

    const renderItem = ({ item }: { item: PlantRecord }) => (
        <View style={styles.plantCard}>
            <View style={styles.plantIconBox}>
                <MaterialCommunityIcons name="leaf" size={28} color={theme.colors.primary} />
            </View>
            <View style={styles.plantInfo}>
                <Text style={styles.plantName}>{item.name}</Text>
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
                <Ionicons name="trash-outline" size={22} color="#D32F2F" />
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
                    onPress={() => Alert.alert('Coming Soon', 'ฟีเจอร์การเพิ่มพืชกำลังอยู่ระหว่างการพัฒนา')}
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
        </View>
    );
};

export default ManageFarmScreen;
