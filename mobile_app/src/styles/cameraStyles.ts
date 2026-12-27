import { StyleSheet } from 'react-native';
import { scale, verticalScale, fontScale } from '../utils/responsive';
import { theme } from './theme';

// สไตล์ของหน้า MonitorLiveScreen.tsx (ย้ายออกมาจากไฟล์หน้าจอ ค่าทั้งหมดคงเดิม)
export const cameraStyles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#ffffff' },

    // Camera List
    addBtn: { width: scale(38), height: scale(38), borderRadius: scale(19), justifyContent: 'center', alignItems: 'center' },
    emptyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: scale(10) },
    emptyTitle: { fontSize: fontScale(15.5), color: '#999', fontWeight: 'bold' },
    emptySubtitle: { fontSize: fontScale(14), color: '#bbb' },
    cameraCard: { backgroundColor: '#fff', borderRadius: scale(14), padding: scale(14), flexDirection: 'row', alignItems: 'center', marginBottom: scale(12), elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 4 },
    thumbBox: { width: scale(47), height: scale(47), borderRadius: scale(12), backgroundColor: '#f0f0f0', marginRight: scale(14), overflow: 'hidden', position: 'relative' },
    thumb: { width: '100%', height: '100%' },
    statusDot: { position: 'absolute', bottom: scale(4), right: scale(4), width: scale(10), height: scale(10), borderRadius: scale(5), borderWidth: 2, borderColor: '#fff' },
    cardName: { fontSize: fontScale(13.5), fontWeight: 'bold', color: '#1a1a2e', marginBottom: scale(3) },
    cardStatus: { fontSize: fontScale(12), fontWeight: '600' },
    trashBtn: { padding: scale(8) },

    // Modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
    modalBox: { backgroundColor: '#fff', borderTopLeftRadius: scale(24), borderTopRightRadius: scale(24), padding: scale(19), paddingBottom: scale(31) },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: scale(20) },
    modalTitle: { fontSize: fontScale(15.5), fontWeight: 'bold', color: '#1a1a2e' },
    input: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: scale(12), padding: scale(13), fontSize: fontScale(14), marginBottom: scale(14), backgroundColor: '#F8FAFC' },
    modalBtns: { flexDirection: 'row', gap: scale(10), marginTop: scale(4) },
    cancelBtn: { flex: 1, padding: scale(13), borderRadius: scale(12), borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center' },
    saveBtn: { flex: 1, padding: scale(13), borderRadius: scale(12), backgroundColor: theme.colors.primary, alignItems: 'center' },

    // Live View
    iconBtn: { width: scale(36), height: scale(36), borderRadius: scale(18), justifyContent: 'center', alignItems: 'center' },
    videoBox: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000', overflow: 'hidden' },
    videoLoading: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000' },
    loadingText: { color: '#fff', marginTop: scale(10), fontSize: fontScale(13), opacity: 0.7 },
    statusBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: scale(16), paddingVertical: scale(10), backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    liveIndicator: { flexDirection: 'row', alignItems: 'center', gap: scale(6), backgroundColor: '#FEE2E2', paddingHorizontal: scale(10), paddingVertical: scale(4), borderRadius: scale(16) },
    liveDot: { width: scale(7), height: scale(7), borderRadius: scale(4), backgroundColor: '#EF4444' },
    liveText: { fontSize: fontScale(11), fontWeight: 'bold', color: '#EF4444' },
    cameraNameText: { fontSize: fontScale(13), fontWeight: 'bold', color: '#64748B' },

    // History
    historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: scale(16), paddingVertical: scale(14) },
    historyTitle: { fontSize: fontScale(13.5), fontWeight: 'bold', color: '#1a1a2e' },
    historyCard: { marginHorizontal: scale(16), backgroundColor: '#fff', borderRadius: scale(14), padding: scale(13), marginBottom: scale(10), elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3 },
    historyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: scale(8) },
    historyDate: { fontSize: fontScale(11), color: '#94A3B8' },
    statusBadge: { paddingHorizontal: scale(8), paddingVertical: scale(3), borderRadius: scale(16) },
    historyImg: { width: '100%', height: verticalScale(110), borderRadius: scale(10), marginBottom: scale(8) },
    historyDesc: { fontSize: fontScale(12), color: '#475569', lineHeight: 18 },
    emptyHistory: { alignItems: 'center', paddingVertical: scale(23) },

    /* ── แผ่นตั้งเวลาวิเคราะห์อัตโนมัติ ── */
    scheduleSheet: {
        backgroundColor: '#fff',
        borderTopLeftRadius: scale(24),
        borderTopRightRadius: scale(24),
        padding: scale(20),
        paddingBottom: verticalScale(28),
        marginTop: 'auto',
    },
    scheduleTitle: {
        fontSize: fontScale(15.5),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    scheduleSubtitle: {
        fontSize: fontScale(11.5),
        color: '#64748B',
        lineHeight: fontScale(17),
        marginTop: verticalScale(4),
        marginBottom: verticalScale(14),
    },
    scheduleStatus: {
        backgroundColor: '#F1F8F2',
        borderRadius: scale(12),
        paddingVertical: verticalScale(10),
        paddingHorizontal: scale(12),
        marginBottom: verticalScale(12),
    },
    scheduleStatusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
    },
    scheduleStatusText: {
        fontSize: fontScale(12.5),
        fontWeight: '600',
        color: '#1B5E20',
    },
    scheduleStatusHint: {
        fontSize: fontScale(11),
        color: '#64748B',
        lineHeight: fontScale(16),
        marginTop: verticalScale(4),
    },
    scheduleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(10),
        paddingVertical: verticalScale(11),
        paddingHorizontal: scale(13),
        borderRadius: scale(12),
        backgroundColor: '#F8FAFC',
        marginBottom: verticalScale(7),
    },
    scheduleLabel: {
        fontSize: fontScale(13),
        fontWeight: '700',
        color: '#334155',
    },
    scheduleHint: {
        fontSize: fontScale(10.5),
        color: '#94A3B8',
        marginTop: 2,
    },

    /* ── ช่องกรอกช่วงเวลาเอง ── */
    customBox: {
        backgroundColor: '#F8FAFC',
        borderRadius: scale(12),
        padding: scale(13),
        marginTop: verticalScale(2),
        marginBottom: verticalScale(7),
    },
    // วางวงล้อชั่วโมงกับนาทีคู่กัน กว้างเท่ากัน
    customFieldRow: {
        flexDirection: 'row',
        gap: scale(10),
        backgroundColor: '#fff',
        borderRadius: scale(12),
        paddingHorizontal: scale(6),
    },
    customPreview: {
        fontSize: fontScale(11),
        color: '#64748B',
        textAlign: 'center',
        marginTop: verticalScale(9),
    },

    /* ── เวลาที่ตั้งไว้ ── */
    timeChipWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: scale(7),
        marginBottom: verticalScale(10),
    },
    timeChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
        backgroundColor: '#E8F5E9',
        borderRadius: scale(10),
        paddingLeft: scale(11),
        paddingRight: scale(8),
        paddingVertical: verticalScale(7),
    },
    timeChipText: {
        fontSize: fontScale(12.5),
        fontWeight: 'bold',
        color: '#1B5E20',
    },
    timeEmpty: {
        fontSize: fontScale(11.5),
        color: '#94A3B8',
        textAlign: 'center',
        paddingVertical: verticalScale(14),
    },
    timeColon: {
        alignSelf: 'center',
        fontSize: fontScale(19),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },

    /* ── แถบควบคุมกล้อง 5 ปุ่ม ── */
    controlBar: {
        flexDirection: 'row',
        gap: scale(6),
        paddingHorizontal: scale(16),
        marginTop: verticalScale(14),
        marginBottom: verticalScale(4),
    },
    controlBtn: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: verticalScale(4),
        paddingVertical: verticalScale(10),
        paddingHorizontal: scale(2),
        borderRadius: scale(12),
        backgroundColor: '#F8FAFC',
    },
    controlBtnActive: {
        backgroundColor: '#E8F5E9',
    },
    controlLabel: {
        // จอแคบข้อความจะย่อลงเองแทนที่จะดันปุ่มข้างๆ
        maxWidth: '100%',
        fontSize: fontScale(9),
        fontWeight: '700',
        color: '#64748B',
        textAlign: 'center',
    },
    controlLabelActive: {
        color: '#1B5E20',
    },

    /* ── โหมดเต็มจอ ── */
    fullscreenBox: {
        flex: 1,
        backgroundColor: '#000',
    },
    fullscreenWeb: {
        flex: 1,
        backgroundColor: '#000',
    },
    // ป้าย LIVE ชิดซ้ายบน กันชนแถบปุ่มด้วยการจำกัดขอบขวาไว้
    fullscreenTop: {
        position: 'absolute',
        top: scale(12),
        left: scale(16),
        right: scale(96),
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(10),
    },
    fullscreenName: {
        flexShrink: 1,
        fontSize: fontScale(12),
        fontWeight: 'bold',
        color: '#fff',
    },
    // แถบปุ่มเป็นแถวเดียวชิดขอบล่าง แนวนอนมีที่กว้างอยู่แล้ว ไม่ต้องเรียงลงมาให้ชนป้ายบน
    fullscreenTools: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: scale(12),
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: scale(8),
        paddingHorizontal: scale(16),
    },
    fullscreenBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: scale(5),
        minWidth: scale(64),
        paddingHorizontal: scale(11),
        paddingVertical: scale(7),
        borderRadius: scale(20),
        backgroundColor: 'rgba(0,0,0,0.6)',
    },
    fullscreenClose: {
        backgroundColor: 'rgba(220,38,38,0.7)',
    },
    fullscreenBtnText: {
        fontSize: fontScale(9.5),
        fontWeight: '700',
        color: '#fff',
    },

    // ---- ผลวิเคราะห์จากกล้องนี้ไปอยู่ที่ไหน ----
    linkCard: {
        marginHorizontal: scale(16),
        marginTop: verticalScale(12),
        padding: scale(13),
        borderRadius: scale(14),
        backgroundColor: '#F8FAFC',
    },
    linkTitle: {
        fontSize: fontScale(11),
        color: '#94A3B8',
        fontWeight: '600',
        marginBottom: verticalScale(8),
    },
    linkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(10),
    },
    linkIcon: {
        width: scale(36),
        height: scale(36),
        borderRadius: scale(10),
        backgroundColor: '#EEF6EF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    linkIconWarn: {
        backgroundColor: '#FFF7DB',
    },
    linkName: {
        fontSize: fontScale(13),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    linkHint: {
        fontSize: fontScale(11),
        color: '#64748B',
        marginTop: verticalScale(1),
        lineHeight: fontScale(16),
    },
    linkBtn: {
        paddingHorizontal: scale(12),
        height: verticalScale(32),
        borderRadius: scale(16),
        backgroundColor: '#E8F5E9',
        justifyContent: 'center',
    },
    linkBtnText: {
        fontSize: fontScale(11.5),
        fontWeight: 'bold',
        color: '#1B5E20',
    },

    // ---- ประวัติการวิเคราะห์ ----
    histHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: scale(16),
        paddingTop: verticalScale(18),
        paddingBottom: verticalScale(4),
    },
    histTitle: {
        fontSize: fontScale(14),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    histSub: {
        fontSize: fontScale(11),
        color: '#94A3B8',
        paddingHorizontal: scale(16),
        marginBottom: verticalScale(10),
    },
    histClear: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(4),
        paddingHorizontal: scale(10),
        paddingVertical: verticalScale(5),
        borderRadius: scale(14),
        backgroundColor: '#FFF5F5',
    },
    histClearText: {
        fontSize: fontScale(11),
        fontWeight: '600',
        color: '#D32F2F',
    },
    histCard: {
        flexDirection: 'row',
        gap: scale(12),
        marginHorizontal: scale(16),
        marginBottom: verticalScale(10),
        padding: scale(10),
        borderRadius: scale(14),
        backgroundColor: '#F8FAFC',
    },
    histThumb: {
        width: scale(84),
        height: scale(84),
        borderRadius: scale(10),
        backgroundColor: '#F1F4F6',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    histThumbImg: {
        width: '100%',
        height: '100%',
    },
    histBody: {
        flex: 1,
        minWidth: 0,
    },
    histTop: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
    },
    histBadge: {
        paddingHorizontal: scale(7),
        paddingVertical: verticalScale(2),
        borderRadius: scale(6),
    },
    histBadgeText: {
        fontSize: fontScale(10.5),
        fontWeight: 'bold',
    },
    histTime: {
        flex: 1,
        fontSize: fontScale(10.5),
        color: '#94A3B8',
    },
    histDelete: {
        width: scale(30),
        height: scale(30),
        borderRadius: scale(15),
        backgroundColor: '#FFF5F5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    histSummary: {
        fontSize: fontScale(12),
        color: '#334155',
        lineHeight: fontScale(17),
        marginTop: verticalScale(5),
    },
    histMeta: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: scale(6),
        marginTop: verticalScale(6),
    },
    histChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(4),
        paddingHorizontal: scale(7),
        paddingVertical: verticalScale(2),
        borderRadius: scale(6),
        backgroundColor: '#F4F6F8',
    },
    histChipText: {
        fontSize: fontScale(10.5),
        color: '#475569',
    },
    histChipPlant: {
        backgroundColor: '#EEF6EF',
    },
    histChipPlantText: {
        color: '#2E7D32',
        fontWeight: '600',
    },
    histEmpty: {
        alignItems: 'center',
        marginHorizontal: scale(16),
        paddingVertical: verticalScale(26),
        borderRadius: scale(14),
        borderStyle: 'dashed',
        backgroundColor: '#F8FAFC',
    },
    histEmptyTitle: {
        fontSize: fontScale(13),
        fontWeight: 'bold',
        color: '#1A1A2E',
        marginTop: verticalScale(8),
    },
    histEmptyText: {
        fontSize: fontScale(11.5),
        color: '#64748B',
        textAlign: 'center',
        marginTop: verticalScale(4),
        paddingHorizontal: scale(20),
        lineHeight: fontScale(17),
    },
});
