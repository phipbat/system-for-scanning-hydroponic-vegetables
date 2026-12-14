import { StyleSheet } from 'react-native';
import { scale, verticalScale, fontScale } from '../utils/responsive';
import { theme } from './theme';

// สไตล์ของ PlantPickerSheet.tsx (แผ่นเลือกแปลงก่อนสแกน)
export const plantPickerStyles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.4)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#ffffff',
        borderTopLeftRadius: scale(24),
        borderTopRightRadius: scale(24),
        paddingHorizontal: scale(16),
        paddingTop: verticalScale(14),
        maxHeight: '80%',
    },
    grabber: {
        alignSelf: 'center',
        width: scale(38),
        height: verticalScale(4),
        borderRadius: scale(2),
        backgroundColor: '#E2E8F0',
        marginBottom: verticalScale(12),
    },
    title: {
        fontSize: fontScale(14),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    subtitle: {
        fontSize: fontScale(11),
        color: '#94A3B8',
        marginTop: verticalScale(2),
        marginBottom: verticalScale(12),
    },

    list: {
        paddingBottom: verticalScale(4),
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(10),
        paddingVertical: verticalScale(10),
        paddingHorizontal: scale(12),
        borderRadius: scale(12),
        backgroundColor: '#F8FAFC',
        marginBottom: verticalScale(8),
    },
    rowActive: {
        backgroundColor: theme.colors.primaryLight,
        borderWidth: 1,
        borderColor: '#C8E6C9',
    },
    rowBody: {
        flex: 1,
    },
    rowName: {
        fontSize: fontScale(12.5),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    rowMeta: {
        fontSize: fontScale(10.5),
        color: '#64748B',
        marginTop: verticalScale(2),
    },

    // ช่องสร้างแปลงใหม่ในแผ่นเดียวกัน จะได้ไม่ต้องออกไปหน้าอื่นกลางทางสแกน
    createRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(8),
        marginTop: verticalScale(4),
        marginBottom: verticalScale(6),
    },
    createInput: {
        flex: 1,
        height: verticalScale(42),
        backgroundColor: '#F6F8FA',
        borderRadius: scale(11),
        paddingHorizontal: scale(12),
        fontSize: fontScale(12.5),
        color: '#1A1A2E',
    },
    createBtn: {
        height: verticalScale(42),
        paddingHorizontal: scale(16),
        borderRadius: scale(11),
        backgroundColor: '#E8F5E9',
        justifyContent: 'center',
        alignItems: 'center',
    },
    createBtnText: {
        fontSize: fontScale(12.5),
        fontWeight: 'bold',
        color: '#1B5E20',
    },

    loadingBox: {
        paddingVertical: verticalScale(28),
        alignItems: 'center',
    },
    emptyText: {
        fontSize: fontScale(11.5),
        color: '#94A3B8',
        textAlign: 'center',
        paddingVertical: verticalScale(14),
    },
});
