import React from 'react';
import { View, StyleSheet, TouchableOpacity, Image } from 'react-native';
import Text from '../components/CustomText';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { theme } from '../styles/theme';
import { AuthUser } from '../services/api';
import { scale, verticalScale, moderateScale, fontScale } from '../utils/responsive';

interface ActionBarProps {
    title?: string;
    subtitle?: string;
    showBack?: boolean;
    onBack?: () => void;
    leftIcon?: React.ReactNode;
    rightAction?: React.ReactNode;
    user?: AuthUser | null;
}

export default function ActionBar({
    title = 'Smart Farm',
    subtitle = 'สวัสดีตอนเช้า',
    showBack = false,
    onBack,
    leftIcon,
    rightAction,
    user,
}: ActionBarProps) {
    const navigation = useNavigation();

    // ดึงตัวอักษรแรกของชื่อสำหรับ Avatar fallback
    const initial = (user?.display_name || user?.name || 'S')[0].toUpperCase();

    return (
        <View style={styles.header}>
            {/* ── ฝั่งซ้าย: Avatar หรือปุ่มกลับ ── */}
            <View style={styles.left}>
                {showBack ? (
                    <TouchableOpacity
                        style={styles.roundBtn}
                        onPress={onBack ?? (() => navigation.goBack())}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="chevron-back" size={moderateScale(22)} color={theme.colors.text} />
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        onPress={() => navigation.navigate('Profile' as never)}
                        activeOpacity={0.85}
                    >
                        {leftIcon ? leftIcon : (
                            <View style={styles.avatarOuter}>
                                {user?.profile_image_url ? (
                                    <Image
                                        source={{ uri: user.profile_image_url }}
                                        style={styles.avatarImg}
                                        resizeMode="cover"
                                    />
                                ) : (
                                    <View style={styles.avatarFallback}>
                                        <Text style={styles.avatarInitial}>{initial}</Text>
                                    </View>
                                )}
                                {/* จุดสีเขียว (online) */}
                                <View style={styles.onlineDot} />
                            </View>
                        )}
                    </TouchableOpacity>
                )}
            </View>

            {/* ── กลาง: ข้อความทักทาย หรือ ชื่อหน้า ── */}
            <View style={styles.center}>
                {(title && title !== 'Smart Farm') ? (
                    <>
                        <Text style={styles.nameText} numberOfLines={1}>{title}</Text>
                        {subtitle && <Text style={styles.greetText} numberOfLines={1}>{subtitle}</Text>}
                    </>
                ) : (
                    <Text style={styles.nameText} numberOfLines={1}>
                        {user?.display_name || user?.name || 'Smart Farmer'}
                    </Text>
                )}
            </View>

            {/* ── ฝั่งขวา: ปุ่มไอคอน ── */}
            <View style={styles.right}>
                {rightAction ?? (
                    /* ปุ่มแจ้งเตือน */
                    <TouchableOpacity
                        style={styles.roundBtn}
                        onPress={() => navigation.navigate('CameraAlerts' as never)}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="notifications-outline" size={moderateScale(20)} color={theme.colors.text} />
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    // ── แถบ Header หลัก ──
    // เรียบไปเลย ไม่มีกล่อง ไม่มีเงา ไม่มีมุมโค้ง กลืนไปกับพื้นหน้าจอ
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: scale(16),
        // เว้นระยะใต้แถบสถานะ ไม่งั้นหัวจะไปติดกับนาฬิกา/สัญญาณด้านบน
        paddingTop: verticalScale(16),
        paddingBottom: verticalScale(14),
        backgroundColor: 'transparent',
    },

    left: {
        marginRight: scale(10),
    },

    center: {
        flex: 1,
    },

    right: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
    },

    // ── Avatar ──
    avatarOuter: {
        width: scale(38),
        height: scale(38),
        borderRadius: scale(19),
    },
    avatarImg: {
        width: scale(38),
        height: scale(38),
        borderRadius: scale(19),
    },
    avatarFallback: {
        width: scale(38),
        height: scale(38),
        borderRadius: scale(19),
        backgroundColor: '#E8F5E9',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarInitial: {
        fontSize: fontScale(13.5),
        fontWeight: '800',
        color: theme.colors.primary,
    },
    onlineDot: {
        position: 'absolute',
        bottom: 1,
        right: 1,
        width: scale(10),
        height: scale(10),
        borderRadius: scale(5),
        backgroundColor: '#4CAF50',
        borderWidth: 1.5,
        borderColor: '#ffffff',
    },

    // ── ข้อความ ──
    // ล็อก lineHeight ไว้ ไม่ให้ค่าอัตโนมัติของภาษาไทยดันคำอธิบายลงต่ำเกิน
    greetText: {
        fontSize: fontScale(11),
        lineHeight: fontScale(14),
        color: theme.colors.textSecondary,
        fontWeight: '600',
    },
    nameText: {
        fontSize: fontScale(16),
        lineHeight: fontScale(20),
        fontWeight: '800',
        color: theme.colors.text,
        letterSpacing: -0.3,
    },

    // ── ปุ่มกลม ──
    roundBtn: {
        width: scale(35),
        height: scale(35),
        justifyContent: 'center',
        alignItems: 'center',
    },

    // ── Badge แจ้งเตือน ──
    badge: {
        position: 'absolute',
        top: scale(5),
        right: scale(5),
        backgroundColor: theme.colors.danger,
        width: scale(14),
        height: scale(14),
        borderRadius: scale(7),
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: '#ffffff',
    },
    badgeText: {
        color: '#ffffff',
        fontSize: fontScale(8),
        fontWeight: 'bold',
    },
});
