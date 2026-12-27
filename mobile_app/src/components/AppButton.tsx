import React from 'react';
import { TouchableOpacity, ActivityIndicator, StyleSheet, View, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppIcon from './AppIcon';
import Text from './CustomText';
import { scale, verticalScale, fontScale, moderateScale } from '../utils/responsive';

/**
 * ปุ่มกลางของทั้งแอป — ทุกหน้าต้องเรียกใช้ตัวนี้เท่านั้น
 * ห้ามเขียนสไตล์ปุ่มเองในแต่ละหน้า ไม่งั้นหน้าตาจะเพี้ยนไปคนละแบบอีก
 */
export type ButtonVariant = 'primary' | 'danger' | 'ghost';

type Props = {
    title: string;
    onPress?: () => void;
    variant?: ButtonVariant;
    icon?: keyof typeof Ionicons.glyphMap;
    /** ไอคอนอยู่หลังข้อความ เช่น ลูกศรของปุ่มเข้าสู่ระบบ */
    iconRight?: keyof typeof Ionicons.glyphMap;
    loading?: boolean;
    disabled?: boolean;
    /** ยืดเต็มความกว้างแทนการหดตามข้อความ */
    fullWidth?: boolean;
    style?: ViewStyle;
};

const PALETTE: Record<ButtonVariant, { bg: string; fg: string }> = {
    primary: { bg: '#E8F5E9', fg: '#1B5E20' },
    danger:  { bg: '#FFF5F5', fg: '#D32F2F' },
    ghost:   { bg: '#F3F5F7', fg: '#475569' },
};

export default function AppButton({
    title,
    onPress,
    variant = 'primary',
    icon,
    iconRight,
    loading = false,
    disabled = false,
    fullWidth = false,
    style,
}: Props) {
    const colors = PALETTE[variant];
    const isOff = disabled || loading;

    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={isOff}
            activeOpacity={0.8}
            style={[
                styles.base,
                { backgroundColor: colors.bg },
                fullWidth ? styles.full : styles.hug,
                isOff && styles.off,
                style,
            ]}
        >
            {loading ? (
                <ActivityIndicator size="small" color={colors.fg} />
            ) : (
                <View style={styles.content}>
                    {icon && <AppIcon name={icon} size={moderateScale(17)} color={colors.fg} />}
                    <Text style={[styles.label, { color: colors.fg }]} numberOfLines={1}>
                        {title}
                    </Text>
                    {iconRight && <AppIcon name={iconRight} size={moderateScale(17)} color={colors.fg} />}
                </View>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    base: {
        height: verticalScale(44),
        borderRadius: scale(14),
        paddingHorizontal: scale(24),
        justifyContent: 'center',
        alignItems: 'center',
    },
    hug: {
        alignSelf: 'center',
        minWidth: scale(160),
        maxWidth: '100%',
    },
    full: {
        alignSelf: 'stretch',
    },
    off: {
        opacity: 0.5,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(8),
    },
    label: {
        fontSize: fontScale(13.5),
        fontWeight: 'bold',
    },
});
