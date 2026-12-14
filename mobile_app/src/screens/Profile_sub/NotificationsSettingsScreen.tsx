// ไฟล์สำหรับหน้า NotificationsSettingsScreen (หน้าจอกำหนดค่าการแจ้งเตือนของระบบ)
import React, { useState, useEffect } from 'react';
import {
    View, ScrollView, TouchableOpacity,
    ActivityIndicator, FlatList, RefreshControl, StatusBar,
} from 'react-native';
import Text from '../../components/CustomText';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../styles/theme';
import { scale, verticalScale, moderateScale, fontScale } from '../../utils/responsive';
import { getUser, fetchNotifications, markNotificationRead, AuthUser, NotificationRecord } from '../../services/api';
import ActionBar from '../../components/ActionBar';
import { notificationsSettingsStyles as styles } from '../../styles/notificationsSettingsStyles';
import { formatRelative } from '../../utils/format';

const NotificationsSettingsScreen: React.FC = ({ navigation }: any) => {
    const insets = useSafeAreaInsets();
    const [user, setUser] = useState<AuthUser | null>(null);
    const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [u, notifs] = await Promise.all([
                getUser(),
                fetchNotifications()
            ]);
            if (u) setUser(u);
            setNotifications(notifs);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    const handleMarkAsRead = async (id: number) => {
        try {
            await markNotificationRead(id);
            setNotifications(prev => 
                prev.map(n => n.id === id ? { ...n, is_read: true } : n)
            );
        } catch (e) {
            console.error(e);
        }
    };

    const renderItem = ({ item }: { item: NotificationRecord }) => (
        <TouchableOpacity
            style={[styles.notifCard, !item.is_read && styles.unreadCard]}
            onPress={() => handleMarkAsRead(item.id)}
            activeOpacity={0.7}
        >
            <View style={[styles.notifIconBox, { backgroundColor: item.is_read ? '#F5F7FA' : '#E8F5E9' }]}>
                <Ionicons 
                    name={item.type === 'alert' ? 'alert-circle' : 'notifications'} 
                    size={24} 
                    color={item.is_read ? '#B0B8C1' : theme.colors.primary} 
                />
            </View>
            <View style={styles.notifContent}>
                <View style={styles.notifHeader}>
                    <Text style={[styles.notifTitle, !item.is_read && styles.unreadText]}>{item.title}</Text>
                    {!item.is_read && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.notifMessage} numberOfLines={2}>{item.message}</Text>
                <Text style={styles.notifTime}>{formatRelative(item.created_at)}</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
            <ActionBar
                title="การแจ้งเตือน"
                subtitle="ข่าวสารและแจ้งเตือนพืช"
                showBack={true}
                user={user}
            />

            <FlatList
                data={notifications}
                renderItem={renderItem}
                keyExtractor={(item) => item.id.toString()}
                contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 20 }]}
                ListEmptyComponent={
                    !loading ? (
                        <View style={styles.emptyState}>
                            <MaterialCommunityIcons name="bell-off-outline" size={60} color="#B0B8C1" />
                            <Text style={styles.emptyTitle}>ไม่มีการแจ้งเตือน</Text>
                            <Text style={styles.emptySub}>คุณจะได้รับการแจ้งเตือนเมื่อระบบตรวจพบสิ่งผิดปกติ</Text>
                        </View>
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

export default NotificationsSettingsScreen;
