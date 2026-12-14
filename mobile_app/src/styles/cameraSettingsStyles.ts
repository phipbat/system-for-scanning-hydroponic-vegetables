import { StyleSheet } from 'react-native';
import { scale, verticalScale, fontScale } from '../utils/responsive';

// สไตล์ของหน้า CameraSettingsScreen.tsx (ย้ายออกมาจากไฟล์หน้าจอ ค่าทั้งหมดคงเดิม)
export const cameraSettingsStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: scale(16),
        paddingVertical: verticalScale(15),
    },
    countText: {
        fontSize: fontScale(14),
        fontWeight: '700',
        color: '#6c757d',
    },
    addBtn: {
        flexDirection: 'row',
        backgroundColor: '#E8F5E9',
        paddingHorizontal: scale(12),
        paddingVertical: verticalScale(8),
        borderRadius: scale(12),
        alignItems: 'center',
    },
    addBtnText: {
        color: '#1B5E20',
        fontWeight: 'bold',
        fontSize: fontScale(12),
        marginLeft: 4,
    },
    listContent: {
        paddingHorizontal: scale(16),
    },
    cameraCard: {
        flexDirection: 'row',
        backgroundColor: '#ffffff',
        borderRadius: scale(16),
        padding: scale(16),
        marginBottom: verticalScale(12),
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.03)',
        alignItems: 'center',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
    },
    cameraIconBox: {
        width: scale(42),
        height: scale(42),
        borderRadius: scale(14),
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: scale(15),
    },
    cameraInfo: {
        flex: 1,
    },
    cameraName: {
        fontSize: fontScale(13.5),
        fontWeight: 'bold',
        color: '#1a1a2e',
        marginBottom: 2,
    },
    cameraUrl: {
        fontSize: fontScale(12),
        color: '#6c757d',
        marginBottom: 6,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 6,
    },
    statusText: {
        fontSize: fontScale(12),
        color: '#6c757d',
    },
    deleteBtn: {
        padding: scale(8),
    },
    centeredLoading: {
        position: 'absolute',
        top: '50%',
        alignSelf: 'center',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: verticalScale(100),
        paddingHorizontal: scale(31),
    },
    emptyTitle: {
        fontSize: fontScale(15.5),
        fontWeight: 'bold',
        color: '#1a1a2e',
        marginTop: verticalScale(20),
    },
    emptySub: {
        fontSize: fontScale(14),
        color: '#6c757d',
        textAlign: 'center',
        marginTop: verticalScale(8),
    },
    // Modal styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: scale(16),
    },
    modalContent: {
        width: '100%',
        backgroundColor: '#fff',
        borderRadius: scale(19),
        padding: scale(19),
    },
    modalTitle: {
        fontSize: fontScale(17),
        fontWeight: 'bold',
        color: '#1a1a2e',
        marginBottom: verticalScale(20),
        textAlign: 'center',
    },
    inputGroup: {
        marginBottom: verticalScale(15),
    },
    label: {
        fontSize: fontScale(14),
        fontWeight: '700',
        color: '#1a1a2e',
        marginBottom: verticalScale(8),
    },
    input: {
        backgroundColor: '#F5F7FA',
        borderRadius: scale(12),
        padding: scale(15),
        fontSize: fontScale(13.5),
        color: '#1a1a2e',
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: verticalScale(10),
    },
    cancelBtn: {
        flex: 1,
        paddingVertical: verticalScale(14),
        alignItems: 'center',
    },
    cancelBtnText: {
        fontSize: fontScale(13.5),
        color: '#6c757d',
        fontWeight: 'bold',
    },
    confirmBtn: {
        flex: 1,
        backgroundColor: '#E8F5E9',
        paddingVertical: verticalScale(14),
        borderRadius: scale(12),
        alignItems: 'center',
        marginLeft: 10,
    },
    confirmBtnText: {
        fontSize: fontScale(13.5),
        color: '#1B5E20',
        fontWeight: 'bold',
    },
});
