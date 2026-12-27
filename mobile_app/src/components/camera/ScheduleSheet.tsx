// หน้าตั้งเวลาถ่ายอัตโนมัติของแปลง (กล้อง 1 ตัว = แปลง 1 แปลง) ตั้งแยกได้ทีละแปลง
// ใช้ในหน้าฟาร์มของฉัน (รายการแปลง และหน้าแปลง)
import React, { useEffect, useState } from 'react';
import { View, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../CustomText';
import AppButton from '../AppButton';
import AppIcon from '../AppIcon';
import WheelPicker from '../WheelPicker';
import { AppAlert } from '../AppAlert';
import { theme } from '../../styles/theme';
import { cameraStyles as s } from '../../styles/cameraStyles';
import { scale, verticalScale, moderateScale } from '../../utils/responsive';
import { setCameraSchedule, parseCameraTimes, CameraRecord } from '../../services/api';

const HOUR_VALUES = Array.from({ length: 24 }, (_, i) => i);
const MINUTE_VALUES = Array.from({ length: 60 }, (_, i) => i);
const MAX_TIMES = 12;
const pad2 = (n: number) => String(n).padStart(2, '0');

/** "วันนี้ 18:00 น." / "พรุ่งนี้ 08:00 น." */
export const dayClock = (iso?: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const today = new Date();
    const tomorrow = new Date(today.getTime() + 86400000);
    const clock = `${pad2(d.getHours())}:${pad2(d.getMinutes())} น.`;
    if (d.toDateString() === today.toDateString()) return `วันนี้ ${clock}`;
    if (d.toDateString() === tomorrow.toDateString()) return `พรุ่งนี้ ${clock}`;
    return `${d.getDate()}/${d.getMonth() + 1} ${clock}`;
};

type Props = {
    /** แปลงที่กำลังตั้งเวลา null = ปิดหน้านี้ */
    camera: CameraRecord | null;
    /** เวลาของผลถ่ายอัตโนมัติล่าสุดของแปลงนี้ */
    lastAutoAt?: string | null;
    onClose: () => void;
    onSaved: (updated: CameraRecord) => void;
};

export default function ScheduleSheet({ camera, lastAutoAt, onClose, onSaved }: Props) {
    const insets = useSafeAreaInsets();
    const [times, setTimes] = useState<string[]>([]);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [pickHour, setPickHour] = useState(8);
    const [pickMinute, setPickMinute] = useState(0);
    const [saving, setSaving] = useState(false);

    // เปิดแปลงไหน เริ่มจากเวลาที่แปลงนั้นตั้งไว้
    useEffect(() => {
        if (!camera) return;
        setTimes(parseCameraTimes(camera.auto_times));
        setPickerOpen(false);
        setPickHour(8);
        setPickMinute(0);
    }, [camera?.id]);

    const addTime = () => {
        const value = `${pad2(pickHour)}:${pad2(pickMinute)}`;
        if (times.includes(value)) {
            AppAlert.alert('มีเวลานี้อยู่แล้ว', `ตั้ง ${value} น. ไว้แล้ว`);
            return;
        }
        if (times.length >= MAX_TIMES) {
            AppAlert.alert(`ตั้งได้สูงสุด ${MAX_TIMES} เวลา`, 'ลบเวลาที่ไม่ใช้ออกก่อน');
            return;
        }
        setTimes(prev => [...prev, value].sort());
        setPickerOpen(false);
    };

    const removeTime = (value: string) => setTimes(prev => prev.filter(t => t !== value));

    // ลิสต์ว่าง = ปิดการวิเคราะห์อัตโนมัติ
    const save = async () => {
        if (!camera) return;
        try {
            setSaving(true);
            const updated = await setCameraSchedule(camera.id, times);
            onSaved(updated);
            onClose();
            AppAlert.alert(
                times.length > 0 ? 'บันทึกเวลาแล้ว' : 'ปิดการวิเคราะห์อัตโนมัติแล้ว',
                times.length > 0
                    ? `แปลง ${updated.name}: ระบบจะถ่ายภาพทั้งแปลงและวิเคราะห์ให้ทุกวันเวลา ${times.join(' · ')} น. แจ้งผลเข้า LINE ทุกรอบ`
                    : `แปลง ${updated.name} จะไม่วิเคราะห์อัตโนมัติอีก`,
            );
        } catch (e: any) {
            AppAlert.alert('บันทึกไม่สำเร็จ', e?.message || 'ลองใหม่อีกครั้ง');
        } finally {
            setSaving(false);
        }
    };

    const hasSchedule = parseCameraTimes(camera?.auto_times).length > 0;

    return (
        <Modal visible={!!camera} animationType="slide" transparent statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
            <View style={s.modalOverlay}>
                <View style={[s.scheduleSheet, { paddingBottom: insets.bottom + verticalScale(18) }]}>
                    <Text style={s.scheduleTitle}>ตั้งเวลาถ่าย · แปลง {camera?.name}</Text>
                    <Text style={s.scheduleSubtitle}>
                        ระบบจะถ่ายภาพทั้งแปลงจากกล้องแล้วให้ AI วิเคราะห์ตามเวลาที่ตั้งไว้ทุกวัน ผลเข้ากราฟของแปลงและแจ้งเข้า LINE
                    </Text>

                    {hasSchedule && (
                        <View style={s.scheduleStatus}>
                            <View style={s.scheduleStatusRow}>
                                <AppIcon name="alarm-outline" size={moderateScale(15)} color="#1B5E20" />
                                <Text style={s.scheduleStatusText}>รอบถัดไป {dayClock(camera?.next_run_at) || '-'}</Text>
                            </View>
                            <Text style={s.scheduleStatusHint}>
                                {lastAutoAt
                                    ? `ถ่ายอัตโนมัติล่าสุด ${dayClock(lastAutoAt)} ผลดูได้ในประวัติของแปลง`
                                    : 'ยังไม่มีผลจากการตั้งเวลา ถ้ารอบไหนถ่ายไม่ได้ ระบบจะลองใหม่ 15 นาทีแล้วแจ้งเตือน'}
                            </Text>
                        </View>
                    )}

                    {/* เวลาที่ตั้งไว้ กดกากบาทเพื่อลบทีละอัน */}
                    {times.length === 0 ? (
                        <Text style={s.timeEmpty}>ยังไม่ได้ตั้งเวลา · กดเพิ่มเวลาด้านล่าง</Text>
                    ) : (
                        <View style={s.timeChipWrap}>
                            {times.map(time => (
                                <View key={time} style={s.timeChip}>
                                    <Text style={s.timeChipText}>{time} น.</Text>
                                    <TouchableOpacity onPress={() => removeTime(time)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                        <AppIcon name="close" size={moderateScale(14)} color="#1B5E20" />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>
                    )}

                    {/* วงล้อเลือกเวลาแบบนาฬิกา ทุกนาที */}
                    {pickerOpen ? (
                        <View style={s.customBox}>
                            <View style={s.customFieldRow}>
                                <WheelPicker values={HOUR_VALUES} value={pickHour} onChange={setPickHour} />
                                <Text style={s.timeColon}>:</Text>
                                <WheelPicker values={MINUTE_VALUES} value={pickMinute} onChange={setPickMinute} />
                            </View>
                            <Text style={s.customPreview}>เพิ่มเวลา {pad2(pickHour)}:{pad2(pickMinute)} น.</Text>
                            <View style={{ flexDirection: 'row', gap: scale(8), marginTop: verticalScale(10) }}>
                                <AppButton title="ยกเลิก" variant="ghost" onPress={() => setPickerOpen(false)} style={{ flex: 1, minWidth: 0 }} />
                                <AppButton title="เพิ่มเวลานี้" icon="checkmark" onPress={addTime} style={{ flex: 1, minWidth: 0 }} />
                            </View>
                        </View>
                    ) : (
                        <TouchableOpacity style={s.scheduleRow} activeOpacity={0.7} onPress={() => setPickerOpen(true)}>
                            <View style={{ flex: 1 }}>
                                <Text style={s.scheduleLabel}>เพิ่มเวลา</Text>
                                <Text style={s.scheduleHint}>ตั้งได้สูงสุด {MAX_TIMES} เวลาต่อวัน</Text>
                            </View>
                            <AppIcon name="add-circle-outline" size={moderateScale(20)} color={theme.colors.primary} />
                        </TouchableOpacity>
                    )}

                    {saving && <ActivityIndicator style={{ marginTop: verticalScale(10) }} color={theme.colors.primary} />}

                    <AppButton
                        title={times.length > 0 ? 'บันทึกเวลา' : 'ปิดการวิเคราะห์อัตโนมัติ'}
                        icon="save-outline"
                        onPress={save}
                        disabled={saving}
                        fullWidth
                        style={{ marginTop: verticalScale(12) }}
                    />
                    <AppButton title="ปิด" variant="ghost" onPress={onClose} style={{ marginTop: verticalScale(14) }} />
                </View>
            </View>
        </Modal>
    );
}
