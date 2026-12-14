import { StyleSheet } from 'react-native';
import { scale, verticalScale, fontScale } from '../utils/responsive';
import { theme } from './theme';

// สไตล์ของหน้า PersonalInfoScreen.tsx (ย้ายออกมาจากไฟล์หน้าจอ ค่าทั้งหมดคงเดิม)
export const personalInfoStyles = StyleSheet.create({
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
        paddingTop: verticalScale(10),
    },
    avatarSection: {
        alignItems: 'center',
        marginVertical: verticalScale(30),
    },
    avatarCircle: {
        width: scale(78),
        height: scale(78),
        borderRadius: scale(39),
        backgroundColor: '#E8F5E9',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#C8E6C9',
        marginBottom: verticalScale(12),
    },
    avatarInitial: {
        fontSize: fontScale(34),
        fontWeight: 'bold',
        color: theme.colors.primary,
    },
    changeAvatarText: {
        color: theme.colors.primary,
        fontWeight: 'bold',
        fontSize: fontScale(14),
    },
    changeAvatarBtn: {
        paddingVertical: 8,
    },
    form: {
        marginTop: verticalScale(10),
    },
    inputGroup: {
        marginBottom: verticalScale(20),
    },
    label: {
        fontSize: fontScale(14),
        fontWeight: '700',
        color: '#1a1a2e',
        marginBottom: verticalScale(8),
        marginLeft: scale(4),
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: scale(16),
        borderWidth: 1,
        borderColor: '#E0E0E0',
        paddingHorizontal: scale(15),
        height: verticalScale(56),
    },
    disabledInput: {
        backgroundColor: '#F5F5F5',
        borderColor: '#EEEEEE',
    },
    inputIcon: {
        marginRight: scale(10),
    },
    input: {
        flex: 1,
        fontSize: fontScale(13.5),
        color: '#1a1a2e',
        height: '100%',
    },
    saveBtn: {
        height: verticalScale(56),
        backgroundColor: '#E8F5E9',
        borderRadius: scale(16),
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        marginTop: verticalScale(20),
        shadowColor: '#2E7D32',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 6,
    },
    saveBtnText: {
        color: '#1B5E20',
        fontSize: fontScale(13.5),
        fontWeight: 'bold',
    },
});
