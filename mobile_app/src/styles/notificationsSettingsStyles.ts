import { StyleSheet } from 'react-native';
import { scale, verticalScale, fontScale } from '../utils/responsive';
import { theme } from './theme';

// สไตล์ของหน้า NotificationsSettingsScreen.tsx (ย้ายออกมาจากไฟล์หน้าจอ ค่าทั้งหมดคงเดิม)
export const notificationsSettingsStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
    listContent: {
        padding: scale(16),
    },
    notifCard: {
        flexDirection: 'row',
        backgroundColor: '#ffffff',
        borderRadius: scale(16),
        padding: scale(16),
        marginBottom: verticalScale(12),
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.03)',
        alignItems: 'center',
    },
    unreadCard: {
        backgroundColor: '#FCFFFC',
        borderColor: '#E8F5E9',
        elevation: 2,
        shadowColor: theme.colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
    },
    notifIconBox: {
        width: scale(39),
        height: scale(39),
        borderRadius: scale(15),
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: scale(15),
    },
    notifContent: {
        flex: 1,
    },
    notifHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    notifTitle: {
        fontSize: fontScale(15),
        fontWeight: 'bold',
        color: '#1a1a2e',
        flex: 1,
    },
    unreadText: {
        color: '#000',
    },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: theme.colors.primary,
        marginLeft: 8,
    },
    notifMessage: {
        fontSize: fontScale(13),
        color: '#6c757d',
        marginBottom: 6,
    },
    notifTime: {
        fontSize: fontScale(11),
        color: '#B0B8C1',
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
});
