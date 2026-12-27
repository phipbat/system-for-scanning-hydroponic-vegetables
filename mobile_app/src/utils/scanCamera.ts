import * as ImagePicker from 'expo-image-picker';
import { AppAlert } from '../components/AppAlert';

/**
 * ปุ่มสแกนตรงกลางเมนูล่าง: เปิดกล้องมือถือถ่ายได้ทันที ไม่มีหน้าเลือกโหมดคั่น
 * ถ่ายเสร็จเข้าหน้าวิเคราะห์ (CameraAnalyze) ผลไปอยู่ในเมนูผลวิเคราะห์
 * ในหน้าวิเคราะห์เพิ่มรูปมุมอื่นหรือเลือกจากคลังต่อได้
 */
let busy = false;
export const launchScanCamera = async (navigation: any) => {
    if (busy) return;
    busy = true;
    try {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (perm.status !== 'granted') {
            AppAlert.alert('ยังไม่ได้อนุญาต', 'อนุญาตให้แอปใช้กล้องในการตั้งค่าเครื่องก่อน');
            return;
        }
        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.8,
            base64: true,
        });
        const photo = result.canceled ? null : result.assets?.[0];
        if (photo?.base64) {
            navigation.navigate('CameraAnalyze', {
                initialImage: { uri: photo.uri, base64: photo.base64 },
            });
        }
    } catch (e) {
        console.error('launchScanCamera:', e);
        AppAlert.alert('ผิดพลาด', 'เปิดกล้องไม่ได้');
    } finally {
        busy = false;
    }
};
