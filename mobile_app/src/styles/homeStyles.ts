import { StyleSheet } from 'react-native';
import { scale, verticalScale, moderateScale, screenWidth, fontScale } from '../utils/responsive';

export const homeStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
    scrollArea: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: scale(18),
        paddingTop: verticalScale(14),
    },
    heroCard: {
        backgroundColor: '#2E7D32',
        borderRadius: scale(28),
        padding: scale(24),
        minHeight: verticalScale(160),
        marginBottom: verticalScale(16),
        overflow: 'hidden',
        elevation: 10,
        shadowColor: '#2E7D32',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
    },
    heroContent: {
        zIndex: 2,
    },
    heroBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignSelf: 'flex-start',
        paddingHorizontal: scale(10),
        paddingVertical: verticalScale(5),
        borderRadius: scale(12),
        marginBottom: verticalScale(12),
    },
    heroBadgeText: {
        color: '#fff',
        fontSize: fontScale(12),
        fontWeight: '600',
    },
    heroTitle: {
        fontSize: fontScale(20),
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: verticalScale(8),
    },
    heroDesc: {
        fontSize: fontScale(13),
        color: 'rgba(255,255,255,0.85)',
        lineHeight: moderateScale(20),
        maxWidth: '85%',
    },
    heroBgIcon: {
        position: 'absolute',
        right: -20,
        bottom: -20,
        transform: [{ rotate: '-15deg' }],
        zIndex: 1,
    },
    // Monitoring Pills in Hero
    heroMonitorRow: {
        flexDirection: 'row',
        marginTop: verticalScale(16),
        gap: scale(12),
    },
    heroMonitorItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.15)',
        paddingHorizontal: scale(12),
        paddingVertical: verticalScale(6),
        borderRadius: scale(12),
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    heroMonitorLabel: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: fontScale(11),
        fontWeight: '600',
        marginRight: scale(6),
    },
    heroMonitorValue: {
        color: '#fff',
        fontSize: fontScale(14),
        fontWeight: 'bold',
    },
    // ชื่อหัวข้ออยู่ซ้าย คำอธิบายอยู่ขวา แถวเดียว ไม่ซ้อนกันจนดูอัด
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: scale(10),
        marginTop: verticalScale(22),
        marginBottom: verticalScale(12),
        paddingHorizontal: scale(4),
    },
    // ระยะห่างใต้บล็อกเนื้อหา ก่อนหัวข้อถัดไป
    blockGap: {
        marginBottom: verticalScale(6),
    },
    // บรรทัดบอกชนิดพืชกับเวลาสแกน วางท้ายหัวข้อ "สแกนล่าสุด"
    sectionHint: {
        flexShrink: 1,
        fontSize: fontScale(10),
        color: '#94A3B8',
    },
    sectionTitle: {
        fontSize: fontScale(15),
        fontWeight: '700',
        color: '#1a1a2e',
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        rowGap: verticalScale(14),
        marginBottom: verticalScale(24),
    },
    gridItem: {
        width: (screenWidth - scale(36) - scale(14)) / 2,
        backgroundColor: '#fff',
        borderRadius: scale(16),
        padding: scale(14),
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
    },
    iconBox: {
        width: scale(38),
        height: scale(38),
        borderRadius: scale(12),
        backgroundColor: '#EEF6EF',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: verticalScale(7),
    },
    gridTitle: {
        fontSize: fontScale(12.5),
        fontWeight: 'bold',
        color: '#1a1a2e',
        marginBottom: verticalScale(4),
    },
    gridDesc: {
        fontSize: fontScale(9.5),
        color: '#666',
        lineHeight: moderateScale(13),
    },
    listCard: {
        backgroundColor: '#fff',
        borderRadius: scale(18),
        flexDirection: 'row',
        alignItems: 'center',
        padding: scale(14),
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
    },
    listIconBox: {
        width: scale(38),
        height: scale(38),
        borderRadius: scale(11),
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: scale(12),
    },
    listCardContent: {
        flex: 1,
    },
    listCardTitle: {
        fontSize: fontScale(15),
        fontWeight: 'bold',
        color: '#1a1a2e',
        marginBottom: verticalScale(4),
    },
    listCardDesc: {
        fontSize: fontScale(12),
        color: '#888',
    },
    arrowBox: {
        width: scale(32),
        height: scale(32),
        borderRadius: scale(16),
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: scale(10),
    },
    statUnit: {
        fontSize: fontScale(9.5),
        color: '#aaa',
        marginTop: verticalScale(1),
    },

    /* ── แถวกล้อง ── */
    cameraRow: {
        paddingHorizontal: scale(4),
        // เว้นท้ายแถวไว้ ไม่ให้ชนหัวข้อถัดไป
        paddingBottom: verticalScale(6),
        gap: scale(10),
    },
    // กว้างพอให้ 4 กล้องพอดีหนึ่งแถว (มีมากกว่านั้นค่อยเลื่อนดู)
    cameraCard: {
        width: (screenWidth - scale(36) - scale(8) - scale(10) * 3) / 4,
        alignItems: 'center',
    },
    // ไม่มีพื้นหลังแล้ว เหลือแค่พื้นที่วางรูปกล้อง
    cameraThumbBox: {
        width: '100%',
        height: scale(44),
        justifyContent: 'center',
        alignItems: 'center',
    },
    cameraIcon: {
        width: '100%',
        height: '100%',
    },
    cameraNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(4),
        marginTop: verticalScale(3),
    },
    cameraDot: {
        width: scale(6),
        height: scale(6),
        borderRadius: scale(3),
    },
    cameraName: {
        flexShrink: 1,
        fontSize: fontScale(10),
        fontWeight: 'bold',
        color: '#1E293B',
    },
    cameraMeta: {
        fontSize: fontScale(8.5),
        color: '#94A3B8',
        textAlign: 'center',
    },

    /* ── แถบเลือกต้น (หน้าโฮมดูทีละต้น) ── */
    plantChipScroll: {
        marginHorizontal: -scale(16),
        marginBottom: verticalScale(12),
    },
    plantChipRow: {
        paddingHorizontal: scale(16),
        gap: scale(8),
    },
    plantChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
        maxWidth: scale(190),
        paddingHorizontal: scale(12),
        paddingVertical: verticalScale(7),
        borderRadius: scale(20),
        backgroundColor: '#F4F6F8',
        borderWidth: 1,
        borderColor: '#E8ECEF',
    },
    plantChipActive: {
        backgroundColor: '#2E7D32',
        borderColor: '#2E7D32',
    },
    plantChipCode: {
        fontSize: fontScale(10),
        fontWeight: 'bold',
        color: '#2E7D32',
    },
    plantChipName: {
        flexShrink: 1,
        fontSize: fontScale(11.5),
        fontWeight: '600',
        color: '#334155',
    },
    plantChipTextActive: {
        color: '#FFFFFF',
    },
});
