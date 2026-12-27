import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * บอกว่าตอนนี้คีย์บอร์ดเปิดอยู่ไหม
 * ใช้คู่กับ KeyboardAvoidingView: ตอนคีย์บอร์ดเปิด ไม่ต้องเว้นที่ให้แถบปุ่มล่างของเครื่องแล้ว
 * (Android ใน Expo SDK 57 เป็น edge-to-edge เสมอ หน้าจอจะไม่หดเองเวลาคีย์บอร์ดขึ้น ต้องจัดเอง)
 */
export const useKeyboardVisible = (onShow?: () => void): boolean => {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
        const showSub = Keyboard.addListener(showEvent, () => {
            setVisible(true);
            onShow?.();
        });
        const hideSub = Keyboard.addListener(hideEvent, () => setVisible(false));
        return () => {
            showSub.remove();
            hideSub.remove();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return visible;
};
