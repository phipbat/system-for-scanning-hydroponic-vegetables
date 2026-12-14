import { StyleSheet } from 'react-native';
import { scale, verticalScale, fontScale } from '../utils/responsive';

// สไตล์ของหน้า SecurityScreen.tsx (ย้ายออกมาจากไฟล์หน้าจอ ค่าทั้งหมดคงเดิม)
export const securityStyles = StyleSheet.create({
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
        paddingTop: verticalScale(16),
    },
    form: {
        marginTop: verticalScale(10),
    },
    sectionTitle: {
        fontSize: fontScale(17),
        fontWeight: '800',
        color: '#1a1a2e',
        marginBottom: verticalScale(6),
    },
    sectionDesc: {
        fontSize: fontScale(13),
        color: '#6c757d',
        marginBottom: verticalScale(25),
        lineHeight: 18,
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
        height: verticalScale(46),
        alignSelf: 'center',
        minWidth: scale(170),
        paddingHorizontal: scale(26),
        backgroundColor: '#E8F5E9',
        borderRadius: scale(14),
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        marginTop: verticalScale(10),
    },
    saveBtnText: {
        color: '#1B5E20',
        fontSize: fontScale(13.5),
        fontWeight: 'bold',
    },
    infoCard: {
        flexDirection: 'row',
        backgroundColor: '#FFF9C4',
        borderRadius: scale(16),
        padding: scale(16),
        marginTop: verticalScale(30),
        alignItems: 'flex-start',
    },
    infoIconBox: {
        marginRight: scale(12),
        marginTop: 2,
    },
    infoContent: {
        flex: 1,
    },
    infoTitle: {
        fontSize: fontScale(14),
        fontWeight: 'bold',
        color: '#827717',
        marginBottom: 4,
    },
    infoText: {
        fontSize: fontScale(12),
        color: '#9E9D24',
        lineHeight: 16,
    },
});
