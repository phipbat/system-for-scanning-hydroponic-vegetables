import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { verticalScale } from './responsive';

/**
 * ระยะที่ต้องเว้นด้านล่างของหน้าในแท็บหลัก ไม่ให้เนื้อหาไปจมใต้แถบเมนูล่าง
 * แถบเมนูลอยทับเนื้อหา (position absolute) สูงราว 64 + ปุ่มสแกนตรงกลางที่ยื่นขึ้นมาอีก 24
 * คิดจากขนาดจริงใน navigation/CustomBottomTab.tsx
 */
export const useTabBarSpace = (extra = 16): number => {
    const insets = useSafeAreaInsets();
    const bottomPad = Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 0);
    return bottomPad + verticalScale(64) + verticalScale(24) + extra;
};
