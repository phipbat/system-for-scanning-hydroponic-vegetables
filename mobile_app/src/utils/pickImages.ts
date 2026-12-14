import * as ImagePicker from 'expo-image-picker';

/**
 * เลือกรูปทีละใบพร้อมครอป
 *
 * expo-image-picker จะ "ข้าม allowsEditing ทิ้งเสมอ" ถ้าเปิด allowsMultipleSelection
 * เป็นข้อจำกัดของตัวไลบรารีเอง เลือกทีเดียวหลายใบจึงครอปไม่ได้เลย
 * ที่นี่จึงรับทีละใบ ทุกใบได้ผ่านหน้าครอปเหมือนกันหมด
 * ถ้าจะเพิ่มรูปก็กดปุ่มเพิ่มรูปอีกครั้ง ไม่ต้องมีกล่องถามคั่นระหว่างทาง
 */
export type PickedImage = { uri: string; base64: string };

const firstAsset = (result: ImagePicker.ImagePickerResult): PickedImage | null => {
    if (result.canceled) return null;
    const asset = result.assets?.[0];
    return asset?.base64 ? { uri: asset.uri, base64: asset.base64 } : null;
};

/** เลือกจากอัลบั้มหนึ่งใบ ครอปได้ */
export const pickImageWithCrop = async (): Promise<PickedImage | null> => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return null;

    return firstAsset(await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
        base64: true,
    }));
};

/** ถ่ายรูปหนึ่งใบ ครอปได้ */
export const takePhotoWithCrop = async (): Promise<PickedImage | null> => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return null;

    return firstAsset(await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
        base64: true,
    }));
};
