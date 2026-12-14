import { StyleSheet } from 'react-native';
import { scale, verticalScale, fontScale } from '../utils/responsive';

// สไตล์ของหน้า AccountSettingsScreen.tsx (ย้ายออกมาจากไฟล์หน้าจอ ค่าทั้งหมดคงเดิม)
export const accountSettingsStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#ffffff',
    },
    scroll: {
        flex: 1,
    },
    content: {
        paddingHorizontal: scale(16),
    },

    sectionTitle: {
        fontSize: fontScale(13),
        fontWeight: '700',
        color: '#1A1A2E',
        marginTop: verticalScale(6),
        marginBottom: verticalScale(8),
    },
    // การ์ดไม่มีกรอบ ใช้เงาบางๆ แยกตัวจากพื้นขาว เหมือนหน้าแรก
    card: {
        backgroundColor: '#ffffff',
        borderRadius: scale(16),
        padding: scale(14),
        marginBottom: verticalScale(18),
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
    },

    inputGroup: {
        marginBottom: verticalScale(12),
    },
    label: {
        fontSize: fontScale(11.5),
        fontWeight: '600',
        color: '#64748B',
        marginBottom: verticalScale(5),
    },
    input: {
        height: verticalScale(42),
        backgroundColor: '#F6F8FA',
        borderRadius: scale(11),
        paddingHorizontal: scale(12),
        fontSize: fontScale(13),
        color: '#1A1A2E',
    },
    inputDisabled: {
        color: '#98A2AE',
    },
    hint: {
        fontSize: fontScale(10),
        color: '#98A2AE',
        marginTop: verticalScale(4),
    },

    passWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        height: verticalScale(42),
        backgroundColor: '#F6F8FA',
        borderRadius: scale(11),
        paddingHorizontal: scale(12),
    },
    passInput: {
        flex: 1,
        fontSize: fontScale(13),
        color: '#1A1A2E',
        padding: 0,
    },

    // ปุ่มหลัก: พื้นขาว ขอบเขียว ตัวหนังสือเขียว ชุดเดียวกับปุ่มเข้าสู่ระบบ
    primaryBtn: {
        height: verticalScale(42),
        alignSelf: 'center',
        minWidth: scale(160),
        paddingHorizontal: scale(24),
        borderRadius: scale(12),
        backgroundColor: '#E8F5E9',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: verticalScale(4),
    },
    primaryBtnText: {
        color: '#1B5E20',
        fontSize: fontScale(13),
        fontWeight: 'bold',
    },
    btnDisabled: {
        opacity: 0.6,
    },

    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(8),
        paddingHorizontal: scale(4),
        marginBottom: verticalScale(8),
    },
    infoText: {
        flex: 1,
        fontSize: fontScale(10.5),
        color: '#8A94A0',
        lineHeight: fontScale(15),
    },
});
