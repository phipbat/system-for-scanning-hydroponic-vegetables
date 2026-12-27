// ไฟล์สำหรับหน้า PersonalInfoScreen (หน้าจอจัดการข้อมูลส่วนตัวของผู้ใช้)
import React, { useState, useEffect } from 'react';
import {
    View, ScrollView, TouchableOpacity,
    ActivityIndicator, Platform, StatusBar,
} from 'react-native';
import TextInput from '../../components/CustomTextInput';
import Text from '../../components/CustomText';
import AppButton from '../../components/AppButton';
import AppIcon from '../../components/AppIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '../../styles/theme';
import { scale, verticalScale, moderateScale, fontScale } from '../../utils/responsive';
import { getUser, apiUpdateUser, AuthUser } from '../../services/api';
import ActionBar from '../../components/ActionBar';
import { personalInfoStyles as styles } from '../../styles/personalInfoStyles';
import { AppAlert } from '../../components/AppAlert';

const PersonalInfoScreen: React.FC = ({ navigation }: any) => {
    const insets = useSafeAreaInsets();
    const [user, setUser] = useState<AuthUser | null>(null);
    const [name, setName] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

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

    const handleSave = async () => {
        if (!name.trim()) {
            AppAlert.alert('แจ้งเตือน', 'กรุณากรอกชื่อจริง');
            return;
        }

        try {
            setSaving(true);
            await apiUpdateUser({
                name: name.trim(),
                display_name: displayName.trim(),
            });
            AppAlert.alert('สำเร็จ', 'บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว');
        } catch (e: any) {
            AppAlert.alert('ข้อผิดพลาด', e.message || 'ไม่สามารถบันทึกข้อมูลได้');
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
                title="ข้อมูลส่วนตัว"
                subtitle="จัดการข้อมูลของคุณ"
                showBack={true}
                user={user}
            />

            <ScrollView
                style={styles.scroll}
                contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}
                showsVerticalScrollIndicator={false}
            >
                {/* Profile Image Summary */}
                <View style={styles.avatarSection}>
                    <View style={styles.avatarCircle}>
                        <Text style={styles.avatarInitial}>
                            {(displayName || name || 'U')[0].toUpperCase()}
                        </Text>
                    </View>
                    <TouchableOpacity style={styles.changeAvatarBtn}>
                        <Text style={styles.changeAvatarText}>เปลี่ยนรูปโปรไฟล์</Text>
                    </TouchableOpacity>
                </View>

                {/* Form */}
                <View style={styles.form}>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>ชื่อจริง</Text>
                        <View style={styles.inputWrapper}>
                            <AppIcon name="person-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                value={name}
                                onChangeText={setName}
                                placeholder="FullName"
                            />
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>ชื่อที่แสดง (Display Name)</Text>
                        <View style={styles.inputWrapper}>
                            <AppIcon name="id-card-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
                            <TextInput
                                style={styles.input}
                                value={displayName}
                                onChangeText={setDisplayName}
                                placeholder="Nickname or Display name"
                            />
                        </View>
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>อีเมล (ไม่สามารถแก้ไขได้)</Text>
                        <View style={[styles.inputWrapper, styles.disabledInput]}>
                            <AppIcon name="mail-outline" size={20} color="#999" style={styles.inputIcon} />
                            <TextInput
                                style={[styles.input, { color: '#999' }]}
                                value={email}
                                editable={false}
                            />
                        </View>
                    </View>

                    <AppButton
                        title="บันทึกข้อมูล"
                        icon="checkmark-circle-outline"
                        onPress={handleSave}
                        loading={saving}
                        style={{ marginTop: 10 }}
                    />
                </View>
            </ScrollView>
        </View>
    );
};

export default PersonalInfoScreen;
