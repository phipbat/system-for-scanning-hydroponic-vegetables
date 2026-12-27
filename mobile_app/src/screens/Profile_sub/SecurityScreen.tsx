// ไฟล์สำหรับหน้า SecurityScreen (หน้าจอกำหนดค่าความปลอดภัยและการเปลี่ยนรหัสผ่าน)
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
import { getUser, apiChangePassword, AuthUser } from '../../services/api';
import ActionBar from '../../components/ActionBar';
import { securityStyles as styles } from '../../styles/securityStyles';
import { AppAlert } from '../../components/AppAlert';

const SecurityScreen: React.FC = ({ navigation }: any) => {
    const insets = useSafeAreaInsets();
    const [user, setUser] = useState<AuthUser | null>(null);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const data = await getUser();
            if (data) setUser(data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleChangePassword = async () => {
        if (!currentPassword || !newPassword || !confirmPassword) {
            AppAlert.alert('แจ้งเตือน', 'กรุณากรอกข้อมูลให้ครบถ้วน');
            return;
        }

        if (newPassword !== confirmPassword) {
            AppAlert.alert('แจ้งเตือน', 'รหัสผ่านใหม่ไม่ตรงกัน');
            return;
        }

        if (newPassword.length < 8) {
            AppAlert.alert('แจ้งเตือน', 'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 8 ตัวอักษร');
            return;
        }

        try {
            setSaving(true);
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
            AppAlert.alert('ข้อผิดพลาด', e.message || 'ไม่สามารถเปลี่ยนรหัสผ่านได้ (ตรวจสอบรหัสผ่านปัจจุบันอีกครั้ง)');
        } finally {
            setSaving(false);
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
            <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
            <ActionBar
                title="ความปลอดภัย"
                subtitle="จัดการรหัสผ่านของคุณ"
                showBack={true}
                user={user}
            />

            <ScrollView
                style={styles.scroll}
                contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.form}>
                    <Text style={styles.sectionTitle}>เปลี่ยนรหัสผ่าน</Text>
                    <Text style={styles.sectionDesc}>โปรดรักษารหัสผ่านของคุณไว้เป็นความลับและเข้าสู่ระบบด้วยรหัสผ่านที่คุณจำได้เท่านั้น</Text>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>รหัสผ่านปัจจุบัน</Text>
                        <View style={styles.inputWrapper}>
                            <AppIcon name="lock-closed-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                value={currentPassword}
                                onChangeText={setCurrentPassword}
                                placeholder="Current Password"
                                secureTextEntry={!showCurrentPassword}
                            />
                            <TouchableOpacity onPress={() => setShowCurrentPassword(!showCurrentPassword)}>
                                <AppIcon name={showCurrentPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#999" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>รหัสผ่านใหม่</Text>
                        <View style={styles.inputWrapper}>
                            <AppIcon name="key-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                value={newPassword}
                                onChangeText={setNewPassword}
                                placeholder="New Password (8+ characters)"
                                secureTextEntry={!showNewPassword}
                            />
                            <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)}>
                                <AppIcon name={showNewPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#999" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>ยืนยันรหัสผ่านใหม่</Text>
                        <View style={styles.inputWrapper}>
                            <AppIcon name="shield-checkmark-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                placeholder="Confirm New Password"
                                secureTextEntry={!showConfirmPassword}
                            />
                            <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                                <AppIcon name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#999" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <AppButton
                        title="อัปเดตรหัสผ่าน"
                        icon="shield-outline"
                        onPress={handleChangePassword}
                        loading={saving}
                        style={{ marginTop: 10 }}
                    />
                </View>

                {/* Account Security Info Card */}
                <View style={styles.infoCard}>
                    <View style={styles.infoIconBox}>
                        <AppIcon name="alert-circle-outline" size={24} color="#FF9800" />
                    </View>
                    <View style={styles.infoContent}>
                        <Text style={styles.infoTitle}>คำแนะนำด้านความปลอดภัย</Text>
                        <Text style={styles.infoText}>ควรใช้รหัสผ่านที่คาดเดาได้ยาก (ผสมตัวเลขและสัญลักษณ์) และไม่ควรใช้รหัสผ่านซ้ำกับแอปพลิเคชันอื่น</Text>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
};

export default SecurityScreen;
