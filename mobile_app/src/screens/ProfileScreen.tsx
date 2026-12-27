// ไฟล์สำหรับหน้า ProfileScreen (หน้าข้อมูลส่วนตัวและการตั้งค่า)
import React, { useCallback, useState } from 'react';
import { View, ScrollView, TouchableOpacity, Image, StatusBar, ActivityIndicator } from 'react-native';
import Text from '../components/CustomText';
import AppButton from '../components/AppButton';
import { Ionicons } from '@expo/vector-icons';
import AppIcon from '../components/AppIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { theme } from '../styles/theme';
import { profileStyles as styles } from '../styles/profileStyles';
import { getUser, removeToken, AuthUser, fetchPlants, fetchCameraAlerts } from '../services/api';
import { AppAlert } from '../components/AppAlert';

type MenuEntry = {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    screen: string;
};

const MENU_SECTIONS: Array<{ heading: string; items: MenuEntry[] }> = [
    {
        heading: 'การตั้งค่าบัญชี',
        items: [
            { icon: 'settings-outline', title: 'จัดการข้อมูลบัญชี', screen: 'AccountSettings' },
            { icon: 'notifications-outline', title: 'การแจ้งเตือน', screen: 'NotificationsSettings' },
        ],
    },
    {
        heading: 'แปลงผักและอุปกรณ์',
        items: [
            { icon: 'grid-outline', title: 'จัดการแปลงผัก', screen: 'ManageFarm' },
            { icon: 'videocam-outline', title: 'ตั้งค่ากล้องวงจรปิด', screen: 'CameraSettings' },
        ],
    },
];

const ProfileScreen: React.FC = ({ navigation }: any) => {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ plants: 0, analyses: 0 });
    const insets = useSafeAreaInsets();

    // โหลดใหม่ทุกครั้งที่กลับเข้าหน้านี้ ตัวเลขจะได้ตรงหลังไปเพิ่ม/ลบแปลงมา
    useFocusEffect(
        useCallback(() => {
            loadProfileData();
        }, []),
    );

    const loadProfileData = async () => {
        try {
            const userData = await getUser();
            setUser(userData);

            const [plants, analyses] = await Promise.all([fetchPlants(), fetchCameraAlerts()]);
            setStats({ plants: plants.length, analyses: analyses.length });
        } catch (error) {
            console.error('เกิดข้อผิดพลาดในการโหลดข้อมูลโปรไฟล์:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        AppAlert.alert('ออกจากระบบ', 'คุณต้องการออกจากระบบใช่หรือไม่?', [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ยืนยัน',
                style: 'destructive',
                onPress: async () => {
                    await removeToken();
                    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
                },
            },
        ]);
    };

    if (loading && !user) {
        return (
            <View style={styles.loadingScreen}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text style={styles.loadingText}>กำลังเตรียมข้อมูล...</Text>
            </View>
        );
    }

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

            <ScrollView
                showsVerticalScrollIndicator={false}
                // เผื่อที่ให้แถบเมนูล่าง ไม่งั้นปุ่มออกจากระบบจะโดนบัง
                contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
            >
                {/* ── ส่วนหัว: รูป ชื่อ อีเมล เรียงแนวนอน ประหยัดพื้นที่กว่าแบนเนอร์เต็มจอ ── */}
                <View style={styles.headerRow}>
                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => navigation.navigate('AccountSettings')}
                    >
                        <Image
                            source={
                                user?.profile_image_url
                                    ? { uri: user.profile_image_url }
                                    : require('../../assets/images/AppIcons/playstore.png')
                            }
                            style={styles.avatar}
                        />
                        <View style={styles.editBadge}>
                            <AppIcon name="camera" size={11} color="#fff" />
                        </View>
                    </TouchableOpacity>

                    <View style={styles.headerText}>
                        <Text style={styles.userName} numberOfLines={1}>
                            {user?.display_name || user?.name || 'Smart Farmer'}
                        </Text>
                        <Text style={styles.userEmail} numberOfLines={1}>
                            {user?.email || 'กรุณาเข้าสู่ระบบ'}
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={styles.editLink}
                        onPress={() => navigation.navigate('AccountSettings')}
                        activeOpacity={0.7}
                    >
                        <AppIcon name="create-outline" size={18} color={theme.colors.primary} />
                    </TouchableOpacity>
                </View>

                {/* ── สถิติ 3 ช่อง ── */}
                <View style={styles.statsRow}>
                    {[
                        { value: String(stats.plants), label: 'พืชในแปลง', dim: stats.plants === 0 },
                        { value: String(stats.analyses), label: 'วิเคราะห์สะสม', dim: stats.analyses === 0 },
                        { value: 'LV. 1', label: 'ระดับดูแล', dim: false },
                    ].map((item, i) => (
                        <React.Fragment key={item.label}>
                            {i > 0 && <View style={styles.statDivider} />}
                            <View style={styles.statItem}>
                                <Text style={[styles.statValue, item.dim && styles.statValueDim]}>
                                    {item.value}
                                </Text>
                                <Text style={styles.statLabel}>{item.label}</Text>
                            </View>
                        </React.Fragment>
                    ))}
                </View>

                {/* ── เมนู ── */}
                {MENU_SECTIONS.map(section => (
                    <View key={section.heading} style={styles.menuSection}>
                        <Text style={styles.sectionTitle}>{section.heading}</Text>
                        <View style={styles.menuGroup}>
                            {section.items.map((item, index) => (
                                <React.Fragment key={item.screen}>
                                    {index > 0 && <View style={styles.menuDivider} />}
                                    <TouchableOpacity
                                        style={styles.menuItem}
                                        activeOpacity={0.6}
                                        onPress={() => navigation.navigate(item.screen)}
                                    >
                                        <AppIcon name={item.icon} size={19} color={theme.colors.primary} />
                                        <Text style={styles.menuLabel}>{item.title}</Text>
                                        <AppIcon name="chevron-forward" size={16} color="#C7CDD4" />
                                    </TouchableOpacity>
                                </React.Fragment>
                            ))}
                        </View>
                    </View>
                ))}

                {/* ปิดระบบผู้ใช้ชั่วคราว จึงซ่อนปุ่มออกจากระบบ
                <View style={styles.logoutContainer}>
                    <AppButton title="ออกจากระบบ" icon="power-outline" variant="danger" onPress={handleLogout} />
                </View>
                */}
            </ScrollView>
        </View>
    );
};

export default ProfileScreen;
