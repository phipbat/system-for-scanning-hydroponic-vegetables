import React, { type ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppIcon from './AppIcon';
import Text from './CustomText';
import AppButton from './AppButton';
import { scale, verticalScale, fontScale, moderateScale } from '../utils/responsive';

/**
 * หน้าจอ "ยังไม่มีข้อมูล" ของทั้งแอป — ทุกหน้าต้องใช้ตัวนี้
 * เขียนเองแยกหน้าเมื่อไหร่ ระดับความสูงจะเพี้ยนไปคนละที่ทันที
 */
type Props = {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle?: string;
    /** ปุ่มด้านล่าง ถ้าไม่ส่งมาก็ไม่แสดง */
    actionTitle?: string;
    actionIcon?: keyof typeof Ionicons.glyphMap;
    onAction?: () => void;
    /** ใช้แทนไอคอน เช่นภาพประกอบของตัวเอง */
    illustration?: ReactNode;
};

export default function EmptyState({
    icon,
    title,
    subtitle,
    actionTitle,
    actionIcon,
    onAction,
    illustration,
}: Props) {
    return (
        <View style={styles.container}>
            {illustration ?? <AppIcon name={icon} size={moderateScale(64)} color="#CBD5E1" />}

            <Text style={styles.title}>{title}</Text>
            {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}

            {actionTitle && onAction && (
                <View style={styles.actionWrap}>
                    <AppButton title={actionTitle} icon={actionIcon} onPress={onAction} />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    // จัดกึ่งกลางพื้นที่ที่เหลือเสมอ ไม่ใส่ paddingTop เพิ่ม ทุกหน้าจะได้อยู่ระดับเดียวกัน
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: scale(28),
    },
    title: {
        fontSize: fontScale(14.5),
        fontWeight: '600',
        color: '#475569',
        marginTop: verticalScale(16),
        textAlign: 'center',
    },
    subtitle: {
        fontSize: fontScale(12.5),
        lineHeight: fontScale(19),
        color: '#94A3B8',
        marginTop: verticalScale(8),
        textAlign: 'center',
    },
    actionWrap: {
        marginTop: verticalScale(22),
    },
});
