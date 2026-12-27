// import ไอคอน Iconsax ทีละไฟล์ (ดู src/components/AppIcon.tsx) แพ็กเกจไม่มี type ให้ path แบบนี้
declare module 'iconsax-react-native/dist/esm/*' {
    import { Icon } from 'iconsax-react-native';
    const IconComponent: Icon;
    export default IconComponent;
}
