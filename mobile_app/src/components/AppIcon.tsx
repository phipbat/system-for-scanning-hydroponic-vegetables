// ไอคอนกลางของทั้งแอป ใช้ชุด Iconsax แบบ Bulk (สองโทน) แทน Ionicons / MaterialCommunityIcons เดิม
// รับชื่อไอคอนแบบเดิม (เช่น "trash-outline") แล้วเทียบเป็นไอคอน Iconsax ให้เอง หน้าจอเดิมจึงแค่เปลี่ยนชื่อคอมโพเนนต์
// import ทีละไฟล์ (dist/esm/<ชื่อ>) เพื่อไม่ให้ไอคอนทั้ง ~1,000 ตัวติดเข้าไปในแอป
import React from 'react';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import Home2 from 'iconsax-react-native/dist/esm/Home2';
import Chart21 from 'iconsax-react-native/dist/esm/Chart21';
import Scan from 'iconsax-react-native/dist/esm/Scan';
import Video from 'iconsax-react-native/dist/esm/Video';
import VideoSlash from 'iconsax-react-native/dist/esm/VideoSlash';
import User from 'iconsax-react-native/dist/esm/User';
import UserAdd from 'iconsax-react-native/dist/esm/UserAdd';
import Add from 'iconsax-react-native/dist/esm/Add';
import AddCircle from 'iconsax-react-native/dist/esm/AddCircle';
import Warning2 from 'iconsax-react-native/dist/esm/Warning2';
import Danger from 'iconsax-react-native/dist/esm/Danger';
import InfoCircle from 'iconsax-react-native/dist/esm/InfoCircle';
import TickCircle from 'iconsax-react-native/dist/esm/TickCircle';
import LampCharge from 'iconsax-react-native/dist/esm/LampCharge';
import Camera from 'iconsax-react-native/dist/esm/Camera';
import Gallery from 'iconsax-react-native/dist/esm/Gallery';
import Trash from 'iconsax-react-native/dist/esm/Trash';
import Clock from 'iconsax-react-native/dist/esm/Clock';
import Refresh from 'iconsax-react-native/dist/esm/Refresh';
import Maximize3 from 'iconsax-react-native/dist/esm/Maximize3';
import Maximize4 from 'iconsax-react-native/dist/esm/Maximize4';
import ArrowLeft2 from 'iconsax-react-native/dist/esm/ArrowLeft2';
import ArrowRight2 from 'iconsax-react-native/dist/esm/ArrowRight2';
import CloseCircle from 'iconsax-react-native/dist/esm/CloseCircle';
import Send2 from 'iconsax-react-native/dist/esm/Send2';
import Messages2 from 'iconsax-react-native/dist/esm/Messages2';
import MessageQuestion from 'iconsax-react-native/dist/esm/MessageQuestion';
import Sms from 'iconsax-react-native/dist/esm/Sms';
import Lock from 'iconsax-react-native/dist/esm/Lock';
import Key from 'iconsax-react-native/dist/esm/Key';
import ShieldTick from 'iconsax-react-native/dist/esm/ShieldTick';
import ShieldSecurity from 'iconsax-react-native/dist/esm/ShieldSecurity';
import Eye from 'iconsax-react-native/dist/esm/Eye';
import EyeSlash from 'iconsax-react-native/dist/esm/EyeSlash';
import Edit2 from 'iconsax-react-native/dist/esm/Edit2';
import Notification from 'iconsax-react-native/dist/esm/Notification';
import NotificationStatus from 'iconsax-react-native/dist/esm/NotificationStatus';
import LogoutCurve from 'iconsax-react-native/dist/esm/LogoutCurve';
import Setting2 from 'iconsax-react-native/dist/esm/Setting2';
import DocumentText from 'iconsax-react-native/dist/esm/DocumentText';
import FolderOpen from 'iconsax-react-native/dist/esm/FolderOpen';
import Share from 'iconsax-react-native/dist/esm/Share';
import Calendar1 from 'iconsax-react-native/dist/esm/Calendar1';
import Personalcard from 'iconsax-react-native/dist/esm/Personalcard';
import Ruler from 'iconsax-react-native/dist/esm/Ruler';
import Weight from 'iconsax-react-native/dist/esm/Weight';
import Element3 from 'iconsax-react-native/dist/esm/Element3';
import Flash from 'iconsax-react-native/dist/esm/Flash';
import MagicStar from 'iconsax-react-native/dist/esm/MagicStar';
import Save2 from 'iconsax-react-native/dist/esm/Save2';
import Alarm from 'iconsax-react-native/dist/esm/Alarm';
import Tree from 'iconsax-react-native/dist/esm/Tree';
import Cpu from 'iconsax-react-native/dist/esm/Cpu';
import Size from 'iconsax-react-native/dist/esm/Size';
import Category2 from 'iconsax-react-native/dist/esm/Category2';
import ClipboardClose from 'iconsax-react-native/dist/esm/ClipboardClose';
import House2 from 'iconsax-react-native/dist/esm/House2';
import Location from 'iconsax-react-native/dist/esm/Location';
import TrendUp from 'iconsax-react-native/dist/esm/TrendUp';
import Health from 'iconsax-react-native/dist/esm/Health';
import Task from 'iconsax-react-native/dist/esm/Task';

type Variant = 'Linear' | 'Outline' | 'Broken' | 'Bold' | 'Bulk' | 'TwoTone';
type Entry = { C: React.ComponentType<any>; v?: Variant };

// ลูกศรและเครื่องหมายบวกเป็นเส้นล้วน แบบ Bulk จะดูทึบเกินไป จึงใช้ Linear
const LINE: Variant = 'Linear';

const MAP: Record<string, Entry> = {
    'home': { C: Home2 }, 'home-outline': { C: Home2 },
    'chart-timeline-variant': { C: Chart21 },
    'scan': { C: Scan }, 'scan-outline': { C: Scan },
    'videocam': { C: Video }, 'videocam-outline': { C: Video }, 'cctv': { C: Video },
    'videocam-off-outline': { C: VideoSlash }, 'camera-off': { C: VideoSlash },
    'person': { C: User }, 'person-outline': { C: User }, 'person-add': { C: UserAdd },
    'add': { C: Add, v: LINE }, 'add-circle-outline': { C: AddCircle },
    'warning': { C: Warning2 }, 'alert-circle': { C: Danger }, 'alert-circle-outline': { C: Danger },
    'information-circle': { C: InfoCircle },
    'checkmark': { C: TickCircle }, 'checkmark-circle': { C: TickCircle }, 'checkmark-circle-outline': { C: TickCircle },
    'bulb-outline': { C: LampCharge },
    'camera': { C: Camera }, 'camera-outline': { C: Camera },
    'image': { C: Gallery }, 'images': { C: Gallery }, 'images-outline': { C: Gallery },
    'trash-outline': { C: Trash },
    'time-outline': { C: Clock },
    'refresh': { C: Refresh }, 'refresh-outline': { C: Refresh },
    'contract-outline': { C: Maximize3 }, 'expand-outline': { C: Maximize4 }, 'resize-outline': { C: Maximize4 },
    'chevron-back': { C: ArrowLeft2, v: LINE }, 'arrow-back-outline': { C: ArrowLeft2, v: LINE },
    'chevron-forward': { C: ArrowRight2, v: LINE }, 'arrow-forward': { C: ArrowRight2, v: LINE },
    'close': { C: CloseCircle }, 'close-circle': { C: CloseCircle },
    'send': { C: Send2 }, 'paper-plane-outline': { C: Send2 },
    'chat-outline': { C: Messages2 }, 'chatbubble-outline': { C: Messages2 },
    'chatbubbles-outline': { C: Messages2 }, 'chatbubble-ellipses-outline': { C: Messages2 },
    'help-circle-outline': { C: MessageQuestion },
    'mail-outline': { C: Sms },
    'lock-closed': { C: Lock }, 'lock-closed-outline': { C: Lock },
    'key-outline': { C: Key },
    'shield-checkmark-outline': { C: ShieldTick }, 'shield-outline': { C: ShieldSecurity },
    'eye-outline': { C: Eye }, 'eye-off-outline': { C: EyeSlash },
    'create-outline': { C: Edit2 },
    'notifications-outline': { C: Notification }, 'bell-off-outline': { C: NotificationStatus },
    'power-outline': { C: LogoutCurve },
    'settings-outline': { C: Setting2 },
    'document-text-outline': { C: DocumentText },
    'folder-open-outline': { C: FolderOpen },
    'share-social-outline': { C: Share },
    'calendar': { C: Calendar1 },
    'id-card-outline': { C: Personalcard },
    'ruler': { C: Ruler },
    'scale-balance': { C: Weight },
    'grid': { C: Element3 }, 'grid-outline': { C: Element3 },
    'flash': { C: Flash },
    'sparkles-outline': { C: MagicStar },
    'save-outline': { C: Save2 },
    'alarm-outline': { C: Alarm },
    'leaf': { C: Tree }, 'leaf-outline': { C: Tree }, 'sprout': { C: Tree },
    'robot': { C: Cpu }, 'robot-outline': { C: Cpu }, 'robot-happy-outline': { C: Cpu },
    'arrow-expand-horizontal': { C: Size },
    'format-list-bulleted-type': { C: Category2 },
    'clipboard-text-off-outline': { C: ClipboardClose },
    'farm': { C: House2 }, 'barn': { C: House2 },
    'location-outline': { C: Location },
    'trending-up': { C: TrendUp },
    'heart-pulse': { C: Health },
    'table': { C: Task },
};

export type AppIconName = string;

type Props = {
    name: AppIconName;
    size?: number;
    color?: string;
    variant?: Variant;
    style?: any;
};

export default function AppIcon({ name, size = 24, color = '#1A1A2E', variant, style }: Props) {
    const entry = MAP[name];
    if (entry) {
        const { C, v } = entry;
        return <C size={size} color={color} variant={variant ?? v ?? 'Bulk'} style={style} />;
    }

    // ชื่อที่ยังไม่ได้เทียบ ใช้ไอคอนชุดเดิมไปก่อน แอปจะได้ไม่ขึ้นช่องว่าง
    if (__DEV__) console.warn(`AppIcon: ยังไม่ได้เทียบไอคอน "${name}" กับ Iconsax`);
    if (name in MaterialCommunityIcons.glyphMap) {
        return <MaterialCommunityIcons name={name as any} size={size} color={color} style={style} />;
    }
    return <Ionicons name={name as any} size={size} color={color} style={style} />;
}
