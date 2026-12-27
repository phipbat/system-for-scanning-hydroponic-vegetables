// ไฟล์สำหรับหน้า AccountSettingsScreen (หน้าจอกำหนดค่าบัญชีผู้ใช้ ข้อมูลส่วนตัว และความปลอดภัย)
import React, { useState, useEffect } from 'react';
import {
    View, ScrollView, TouchableOpacity,
    ActivityIndicator, StatusBar,
} from 'react-native';
import TextInput from '../../components/CustomTextInput';
import Text from '../../components/CustomText';
import AppButton from '../../components/AppButton';
import AppIcon from '../../components/AppIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../styles/theme';
import { scale, verticalScale, moderateScale, fontScale } from '../../utils/responsive';
import { getUser, apiUpdateUser, apiChangePassword, AuthUser } from '../../services/api';
import ActionBar from '../../components/ActionBar';
import { accountSettingsStyles as styles } from '../../styles/accountSettingsStyles';
import { AppAlert } from '../../components/AppAlert';

const AccountSettingsScreen: React.FC = ({ navigation }: any) => {
    const insets = useSafeAreaInsets();
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);
    
    // สถานะข้อมูลส่วนตัว (Personal Info State)
    const [name, setName] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [email, setEmail] = useState('');
    const [savingInfo, setSavingInfo] = useState(false);

    // สถานะความปลอดภัย (Security State)
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [savingPass, setSavingPass] = useState(false);
    const [showPass, setShowPass] = useState({ current: false, new: false, confirm: false });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const data = await getUser();
            if (data) {
                setUser(data);
                setName(data.name || '');
                setDisplayName(data.display_name || '');
                setEmail(data.email || '');
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveInfo = async () => {
        if (!name.trim()) {
            AppAlert.alert('แจ้งเตือน', 'กรุณากรอกชื่อจริง');
            return;
        }
        try {
            setSavingInfo(true);
            await apiUpdateUser({ name: name.trim(), display_name: displayName.trim() });
            AppAlert.alert('สำเร็จ', 'บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว');
        } catch (e: any) {
            AppAlert.alert('ข้อผิดพลาด', e.message || 'ไม่สามารถบันทึกข้อมูลได้');
        } finally {
            setSavingInfo(false);
        }
    };

    const handleChangePassword = async () => {
        if (!currentPassword || !newPassword || !confirmPassword) {
            AppAlert.alert('แจ้งเตือน', 'กรุณากรอกข้อมูลรหัสผ่านให้ครบถ้วน');
            return;
        }
        if (newPassword !== confirmPassword) {
            AppAlert.alert('แจ้งเตือน', 'รหัสผ่านใหม่ไม่ตรงกัน');
            return;
        }
        try {
            setSavingPass(true);
            await apiChangePassword({
                current_password: currentPassword,
                new_password: newPassword,
                new_password_confirmation: confirmPassword,
            });
            AppAlert.alert('สำเร็จ', 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (e: any) {
            AppAlert.alert('ข้อผิดพลาด', e.message || 'ไม่สามารถเปลี่ยนรหัสผ่านได้');
        } finally {
            setSavingPass(false);
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
        );
    }

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
            <ActionBar
                title="จัดการบัญชี"
                subtitle="ข้อมูลส่วนตัวและความปลอดภัย"
                showBack={true}
                user={user}
            />

            <ScrollView
                style={styles.scroll}
                contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
                showsVerticalScrollIndicator={false}
            >
                {/* ── ข้อมูลส่วนตัว ── */}
                <Text style={styles.sectionTitle}>ข้อมูลส่วนตัว</Text>
                <View style={styles.card}>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>ชื่อจริง</Text>
                        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="ชื่อ-นามสกุล" />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>ชื่อที่แสดง</Text>
                        <TextInput style={styles.input} value={displayName} onChangeText={setDisplayName} placeholder="ชื่อที่แสดงในแอป" />
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>อีเมล</Text>
                        <TextInput style={[styles.input, styles.inputDisabled]} value={email} editable={false} />
                        <Text style={styles.hint}>อีเมลใช้สำหรับเข้าสู่ระบบ จึงแก้ไขไม่ได้</Text>
                    </View>

                    <AppButton title="บันทึกข้อมูล" onPress={handleSaveInfo} loading={savingInfo} />
                </View>

                {/* ── ความปลอดภัย ── */}
                <Text style={styles.sectionTitle}>ความปลอดภัย</Text>
                <View style={styles.card}>
                    {([
                        { key: 'current', label: 'รหัสผ่านปัจจุบัน', value: currentPassword, setter: setCurrentPassword },
                        { key: 'new', label: 'รหัสผ่านใหม่', value: newPassword, setter: setNewPassword },
                        { key: 'confirm', label: 'ยืนยันรหัสผ่านใหม่', value: confirmPassword, setter: setConfirmPassword },
                    ] as const).map(field => (
                        <View key={field.key} style={styles.inputGroup}>
                            <Text style={styles.label}>{field.label}</Text>
                            <View style={styles.passWrapper}>
                                <TextInput
                                    style={styles.passInput}
                                    value={field.value}
                                    onChangeText={field.setter}
                                    secureTextEntry={!showPass[field.key]}
                                    placeholder="••••••"
                                />
                                <TouchableOpacity
                                    onPress={() => setShowPass({ ...showPass, [field.key]: !showPass[field.key] })}
                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                >
                                    <AppIcon
                                        name={showPass[field.key] ? 'eye-off-outline' : 'eye-outline'}
                                        size={moderateScale(17)}
                                        color="#8A94A0"
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))}

                    <AppButton title="เปลี่ยนรหัสผ่าน" onPress={handleChangePassword} loading={savingPass} />
                </View>

                <View style={styles.infoRow}>
                    <AppIcon name="shield-checkmark-outline" size={moderateScale(15)} color={theme.colors.primary} />
                    <Text style={styles.infoText}>
                        ข้อมูลของคุณถูกเก็บรักษาตามนโยบายความเป็นส่วนตัวของระบบ
                    </Text>
                </View>
            </ScrollView>
        </View>
    );
};

export default AccountSettingsScreen;
