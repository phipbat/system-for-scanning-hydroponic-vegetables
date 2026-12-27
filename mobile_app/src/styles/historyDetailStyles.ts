import { StyleSheet } from 'react-native';
import { scale, verticalScale, fontScale } from '../utils/responsive';
import { theme } from './theme';

// สไตล์ของหน้า HistoryDetail.tsx (ย้ายออกมาจากไฟล์หน้าจอ ค่าทั้งหมดคงเดิม)
export const historyDetailStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
    // ใช้ตอนกำลังโหลดข้อมูล
    centerBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollPadding: {
        paddingHorizontal: scale(16),
        paddingTop: verticalScale(16),
    },
    imageCard: {
        width: '100%',
        height: verticalScale(260),
        borderRadius: scale(19),
        backgroundColor: '#fff',
        overflow: 'hidden',
        marginBottom: verticalScale(20),
    },
    mainImage: {
        width: '100%',
        height: '100%',
    },
    imageOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: '40%',
    },
    imageTag: {
        position: 'absolute',
        bottom: scale(16),
        left: scale(16),
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: scale(10),
        paddingVertical: scale(4),
        borderRadius: scale(12),
        gap: scale(4),
    },
    imageTagText: {
        color: '#fff',
        fontSize: fontScale(11),
        fontWeight: 'bold',
    },
    measureContainer: {
        // ไม่มีกรอบ วางบนพื้นขาวเหมือนหน้าหลัก
        backgroundColor: 'transparent',
        borderRadius: scale(16),
        marginBottom: verticalScale(20),
    },
    measureHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
        marginBottom: verticalScale(16),
    },
    measureTitle: {
        fontSize: fontScale(15),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    // การ์ดกราฟสีใบ ใช้ค่าชุดเดียวกับการ์ดกราฟในหน้าวิเคราะห์
    chartCard: {
        // ไม่มีกรอบ วางบนพื้นขาวเหมือนหน้าหลัก
        backgroundColor: 'transparent',
        borderRadius: scale(14),
        marginBottom: verticalScale(12),
    },
    // เว้นจากแถวกล่องตัวเลขด้านบน แล้วขีดเส้นคั่นบางๆ
    metricBarsBox: {
        marginTop: verticalScale(14),
        paddingTop: verticalScale(12),
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },

    /* ── แถบรูปหลายจุดของการสแกนครั้งเดียวกัน ── */
    spotRow: {
        gap: scale(8),
        paddingBottom: verticalScale(12),
    },
    spotThumb: {
        position: 'relative',
    },
    spotThumbImg: {
        width: scale(64),
        height: scale(64),
        borderRadius: scale(12),
        backgroundColor: '#E2E8F0',
    },
    spotTag: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingVertical: verticalScale(2),
        backgroundColor: 'rgba(15, 23, 42, 0.62)',
        borderBottomLeftRadius: scale(12),
        borderBottomRightRadius: scale(12),
        alignItems: 'center',
    },
    spotTagText: {
        fontSize: fontScale(8.5),
        fontWeight: 'bold',
        color: '#ffffff',
    },

    /* ── การ์ดสรุปและการ์ดผลวิเคราะห์ ค่าทั้งหมดยกมาจาก cameraAnalyzeStyles ให้สองหน้าเหมือนกัน ── */
    summaryCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(10),
        backgroundColor: theme.colors.primaryLight,
        borderRadius: scale(14),
        padding: scale(14),
        marginBottom: verticalScale(12),
    },
    summaryInfo: {
        flex: 1,
    },
    plantName: {
        fontSize: fontScale(13.5),
        fontWeight: 'bold',
        color: theme.colors.primaryDark,
        marginBottom: verticalScale(3),
    },
    confidenceText: {
        fontSize: fontScale(11),
        color: theme.colors.primary,
        fontWeight: '600',
    },
    healthBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(4),
        paddingHorizontal: scale(10),
        paddingVertical: verticalScale(5),
        borderRadius: scale(10),
    },
    healthBadgeText: {
        fontSize: fontScale(11),
        fontWeight: 'bold',
    },
    detailCard: {
        // ไม่มีกรอบ วางบนพื้นขาวเหมือนหน้าหลัก
        backgroundColor: 'transparent',
        borderRadius: scale(14),
        marginBottom: verticalScale(12),
        gap: verticalScale(7),
    },
    infoCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(4),
        marginBottom: verticalScale(2),
    },
    infoCardTitle: {
        fontSize: fontScale(11),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    countChip: {
        marginLeft: 'auto',
        fontSize: fontScale(10),
        color: '#94A3B8',
    },
    infoProblemText: {
        fontSize: fontScale(11),
        color: '#78350f',
        fontWeight: '600',
        marginBottom: verticalScale(2),
    },
    infoBulletRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: scale(5),
    },
    infoDot: {
        width: scale(4),
        height: scale(4),
        borderRadius: scale(2),
        backgroundColor: '#94A3B8',
        marginTop: verticalScale(6),
    },
    infoBulletText: {
        flex: 1,
        fontSize: fontScale(10),
        color: '#374151',
        lineHeight: verticalScale(16),
    },
    stepNumber: {
        width: scale(16),
        fontSize: fontScale(10.5),
        fontWeight: 'bold',
        color: '#94A3B8',
        marginTop: verticalScale(1),
    },

    actionContainer: {
        flexDirection: 'row',
        gap: scale(12),
        marginTop: verticalScale(24),
    },
    shareBtn: {
        flex: 1,
        height: verticalScale(50),
        borderRadius: scale(16),
        backgroundColor: '#fff',
        borderWidth: 1.5,
        borderColor: '#E8F5E9',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: scale(8),
    },
    shareBtnText: {
        color: '#2E7D32',
        fontSize: fontScale(14),
        fontWeight: 'bold',
    },
    chatBtn: {
        flex: 1.5,
        height: verticalScale(50),
        borderRadius: scale(16),
        overflow: 'hidden',
        elevation: 4,
        shadowColor: '#2E7D32',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    chatBtnInner: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: scale(8),
    },
    chatBtnText: {
        color: '#fff',
        fontSize: fontScale(14),
        fontWeight: 'bold',
    },
});
