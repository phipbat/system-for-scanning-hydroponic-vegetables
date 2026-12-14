import { StyleSheet } from 'react-native';
import { scale, verticalScale, fontScale } from '../utils/responsive';

// สไตล์หน้าโปรไฟล์ — ใช้ภาษาเดียวกับหน้าแรก:
// พื้นขาว การ์ดไม่มีกรอบ ไอคอนไม่มีพื้นหลัง ขนาดกระชับ
export const profileStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
    loadingScreen: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#ffffff',
    },
    loadingText: {
        marginTop: verticalScale(12),
        color: '#2E7D32',
        fontSize: fontScale(13),
        fontWeight: '600',
    },

    /* ── ส่วนหัว ── */
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: scale(16),
        paddingTop: verticalScale(16),
        paddingBottom: verticalScale(18),
        gap: scale(12),
    },
    avatar: {
        width: scale(56),
        height: scale(56),
        borderRadius: scale(28),
        backgroundColor: '#E8F5E9',
    },
    editBadge: {
        position: 'absolute',
        right: -scale(1),
        bottom: -scale(1),
        width: scale(20),
        height: scale(20),
        borderRadius: scale(10),
        backgroundColor: '#2E7D32',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#ffffff',
    },
    headerText: {
        flex: 1,
        minWidth: 0,
    },
    userName: {
        fontSize: fontScale(17),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    userEmail: {
        fontSize: fontScale(11.5),
        color: '#8A94A0',
        marginTop: verticalScale(2),
    },
    editLink: {
        width: scale(34),
        height: scale(34),
        justifyContent: 'center',
        alignItems: 'center',
    },

    /* ── แถบสถิติ ── */
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: scale(16),
        marginBottom: verticalScale(22),
        paddingVertical: verticalScale(12),
        backgroundColor: '#ffffff',
        borderRadius: scale(16),
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    statDivider: {
        width: 1,
        height: verticalScale(26),
        backgroundColor: '#EEF1F4',
    },
    statValue: {
        fontSize: fontScale(16),
        fontWeight: 'bold',
        color: '#2E7D32',
    },
    statValueDim: {
        color: '#B0B8C1',
    },
    statLabel: {
        fontSize: fontScale(10),
        color: '#8A94A0',
        marginTop: verticalScale(2),
    },

    /* ── เมนู ── */
    menuSection: {
        paddingHorizontal: scale(16),
        marginBottom: verticalScale(18),
    },
    sectionTitle: {
        fontSize: fontScale(13),
        fontWeight: '700',
        color: '#1A1A2E',
        marginBottom: verticalScale(8),
    },
    menuGroup: {
        backgroundColor: '#ffffff',
        borderRadius: scale(16),
        overflow: 'hidden',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: scale(14),
        paddingVertical: verticalScale(13),
        gap: scale(12),
    },
    menuLabel: {
        flex: 1,
        fontSize: fontScale(13),
        fontWeight: '600',
        color: '#1A1A2E',
    },
    menuDivider: {
        height: 1,
        backgroundColor: '#F1F4F7',
        marginLeft: scale(45),
    },

    /* ── ออกจากระบบ ── */
    logoutContainer: {
        paddingHorizontal: scale(16),
        marginTop: verticalScale(4),
        alignItems: 'center',
    },
    logoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
        gap: scale(7),
        backgroundColor: '#FFF5F5',
        paddingVertical: verticalScale(11),
        paddingHorizontal: scale(26),
        borderRadius: scale(14),
    },
    logoutText: {
        fontSize: fontScale(13),
        fontWeight: 'bold',
        color: '#D32F2F',
    },
});
