import { StyleSheet } from 'react-native';
import { theme } from './theme';
import { scale, verticalScale, moderateScale, fontScale } from '../utils/responsive';

export const growthStyles = StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.colors.background },
    addBtnDark: {
        width: scale(31),
        height: scale(31),
        borderRadius: scale(16),
        justifyContent: 'center',
        alignItems: 'center',
    },

    // ── Empty State ──
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: scale(10) },
    emptyText: { fontSize: fontScale(15.5), color: '#999', fontWeight: '600' },
    emptySubtext: { fontSize: fontScale(14), color: '#bbb' },

    // ── Plant List ──
    plantCard: {
        backgroundColor: theme.colors.white,
        borderRadius: scale(14),
        padding: scale(14),
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: verticalScale(10),
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
    },
    plantIcon: {
        width: scale(41),
        height: scale(41),
        borderRadius: scale(14),
        backgroundColor: theme.colors.primaryLight,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: scale(12),
        overflow: 'hidden',
    },
    plantThumb: { width: scale(41), height: scale(41) },
    plantName: { fontSize: fontScale(14.5), fontWeight: 'bold', color: '#1a1a2e', marginBottom: verticalScale(3) },
    plantMeta: { fontSize: fontScale(12), color: '#999' },

    // ── Timeline ──
    /* ── การ์ดค่าวัดและตาราง ใช้ชุดเดียวกับหน้าวิเคราะห์และหน้ารายละเอียดประวัติ ── */
    measureContainer: {
        backgroundColor: '#fff',
        borderRadius: scale(16),
        padding: scale(14),
        marginBottom: verticalScale(12),
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    measureHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: verticalScale(16),
    },
    measureTitle: {
        fontSize: fontScale(14),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },

    chartLabel: {
        fontSize: fontScale(11),
        fontWeight: '700',
        color: '#475569',
        marginBottom: verticalScale(6),
        marginLeft: scale(4),
    },

    tableHeadRow: {
        flexDirection: 'row',
        backgroundColor: '#F8FAFC',
        paddingVertical: verticalScale(9),
        borderRadius: scale(8),
        marginBottom: verticalScale(4),
    },
    tableHeadCell: {
        width: scale(62),
        textAlign: 'center',
        fontSize: fontScale(10),
        fontWeight: 'bold',
        color: '#475569',
    },
    tableHeadCellDate: {
        width: scale(104),
        textAlign: 'center',
        fontSize: fontScale(10),
        fontWeight: 'bold',
        color: '#475569',
    },
    tableRow: {
        flexDirection: 'row',
        paddingVertical: verticalScale(9),
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    tableRowAlt: {
        backgroundColor: '#FCFDFE',
    },
    tableCell: {
        width: scale(62),
        textAlign: 'center',
        fontSize: fontScale(10.5),
        color: '#1A1A2E',
        fontWeight: '700',
    },
    tableCellDate: {
        width: scale(104),
        textAlign: 'center',
        fontSize: fontScale(9.5),
        color: '#64748B',
        fontWeight: '600',
    },

    /* ── รูปหลายจุดในไทม์ไลน์ ── */
    timelineSpotRow: {
        gap: scale(6),
        paddingVertical: verticalScale(4),
        marginBottom: verticalScale(8),
    },
    timelineSpot: {
        position: 'relative',
    },
    timelineSpotImg: {
        width: scale(96),
        height: scale(96),
        borderRadius: scale(12),
        backgroundColor: '#E2E8F0',
    },
    timelineSpotTag: {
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
    timelineSpotTagText: {
        fontSize: fontScale(8.5),
        fontWeight: 'bold',
        color: '#ffffff',
    },

    /* -- เมนูเลือกแหล่งรูป ชุดเดียวกับหน้าวิเคราะห์โรค -- */
    sourceOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.4)',
        justifyContent: 'flex-end',
    },
    sourceSheet: {
        backgroundColor: '#fff',
        borderTopLeftRadius: scale(32),
        borderTopRightRadius: scale(32),
        padding: scale(19),
        paddingBottom: verticalScale(31),
    },
    sourceTitle: {
        fontSize: fontScale(15.5),
        fontWeight: 'bold',
        color: '#1E293B',
        textAlign: 'center',
    },
    sourceSubtitle: {
        fontSize: fontScale(11),
        color: '#94A3B8',
        textAlign: 'center',
        marginTop: verticalScale(6),
        marginBottom: verticalScale(22),
        lineHeight: verticalScale(16),
    },
    sourceGrid: {
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
    sourceItem: {
        alignItems: 'center',
        gap: verticalScale(8),
        paddingHorizontal: scale(20),
    },
    sourceLabel: {
        fontSize: fontScale(12),
        color: '#475569',
        fontWeight: '600',
    },

    chipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: scale(4),
        marginBottom: verticalScale(6),
    },
    chip: {
        backgroundColor: '#F1F5F9',
        borderRadius: scale(8),
        paddingHorizontal: scale(8),
        paddingVertical: verticalScale(3),
    },
    chipText: {
        fontSize: fontScale(10),
        color: '#475569',
        fontWeight: '700',
    },
    chipWarm: {
        backgroundColor: '#FFF7ED',
        borderRadius: scale(8),
        paddingHorizontal: scale(8),
        paddingVertical: verticalScale(3),
    },
    chipWarmText: {
        fontSize: fontScale(10),
        color: '#92400E',
        fontWeight: '700',
    },

    sectionTitle: {
        fontSize: fontScale(14),
        fontWeight: 'bold',
        color: '#1A1A2E',
        marginBottom: verticalScale(12),
    },

    timelineItem: { flexDirection: 'row', marginBottom: verticalScale(5) },
    timelineLeft: { width: scale(28), alignItems: 'center' },
    timelineDot: {
        width: scale(12),
        height: scale(12),
        borderRadius: scale(6),
        backgroundColor: '#bbb',
        marginTop: verticalScale(4),
    },
    timelineLine: {
        width: 2,
        flex: 1,
        backgroundColor: '#ddd',
        marginTop: verticalScale(4),
    },
    timelineContent: {
        flex: 1,
        backgroundColor: theme.colors.white,
        borderRadius: scale(12),
        padding: scale(12),
        marginLeft: scale(8),
        marginBottom: verticalScale(10),
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
    },
    timelineDate: { fontSize: fontScale(12), color: '#888', marginBottom: verticalScale(8) },
    timelineImage: {
        width: '100%',
        height: verticalScale(180),
        borderRadius: scale(10),
        backgroundColor: theme.colors.border,
        marginBottom: verticalScale(8),
    },
    timelineNote: { fontSize: fontScale(14), color: '#444', lineHeight: verticalScale(20), marginBottom: verticalScale(6) },
    aiBox: {
        backgroundColor: theme.colors.primaryLight,
        padding: scale(10),
        borderRadius: scale(8),
        marginTop: verticalScale(4),
    },
    aiBoxTitle: { fontSize: fontScale(13), fontWeight: 'bold', color: theme.colors.primary, marginBottom: verticalScale(4) },
    aiBoxText: { fontSize: fontScale(13), color: '#555', lineHeight: verticalScale(19) },

    // ── Modals ──
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: scale(16),
    },
    modalBox: {
        backgroundColor: theme.colors.white,
        borderRadius: scale(16),
        padding: scale(16),
        width: '100%',
    },
    modalTitle: { fontSize: fontScale(17), fontWeight: 'bold', color: '#1a1a2e', marginBottom: verticalScale(15) },
    modalInput: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: scale(10),
        padding: scale(12),
        fontSize: fontScale(13.5),
        marginBottom: verticalScale(15),
    },
    modalActions: { flexDirection: 'row', gap: scale(10) },
    modalCancel: {
        flex: 1,
        padding: scale(13),
        borderRadius: scale(10),
        borderWidth: 1,
        borderColor: '#ddd',
        alignItems: 'center',
    },
    modalConfirm: {
        flex: 1,
        padding: scale(13),
        borderRadius: scale(10),
        backgroundColor: '#E8F5E9',
        alignItems: 'center',
    },

    // ── Add Entry Modal ──
    imagePickerRow: { flexDirection: 'row', gap: scale(12), marginBottom: verticalScale(15) },
    imgPickBtn: {
        flex: 1,
        padding: scale(16),
        borderRadius: scale(12),
        borderWidth: 2,
        borderColor: '#eee',
        borderStyle: 'dashed',
        alignItems: 'center',
        gap: scale(6),
    },
    imgPickText: { fontSize: fontScale(14), color: '#666' },
    previewImage: {
        width: '100%',
        height: verticalScale(200),
        borderRadius: scale(12),
        marginBottom: verticalScale(5),
    },
    changeImgBtn: {
        alignItems: 'center',
        padding: scale(8),
        marginBottom: verticalScale(10),
    },
    noteInput: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: scale(10),
        padding: scale(12),
        fontSize: fontScale(15),
        minHeight: verticalScale(60),
        textAlignVertical: 'top',
        marginBottom: verticalScale(15),
    },

    // ── Multi-Plot Selector ──
    plotList: {
        marginBottom: verticalScale(15),
    },
    plotCard: {
        width: scale(109),
        height: verticalScale(100),
        backgroundColor: theme.colors.white,
        borderRadius: scale(12),
        padding: scale(10),
        marginRight: scale(12),
        borderWidth: 2,
        borderColor: 'transparent',
        justifyContent: 'space-between',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 3,
    },
    plotCardActive: {
        borderColor: theme.colors.primary,
        backgroundColor: theme.colors.primaryLight,
    },
    plotCardTitle: {
        fontSize: fontScale(14),
        fontWeight: 'bold',
        color: '#1a1a2e',
    },
    plotCardMeta: {
        fontSize: fontScale(11),
        color: '#777',
    },
    addPlotCard: {
        width: scale(78),
        height: verticalScale(100),
        backgroundColor: 'rgba(46, 125, 50, 0.05)',
        borderRadius: scale(12),
        borderStyle: 'dashed',
        borderWidth: 2,
        borderColor: theme.colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },

    /* ── เลือกกล้องประจำแปลง ── */
    pickerLabel: {
        fontSize: fontScale(11.5),
        fontWeight: '700',
        color: '#64748B',
        marginTop: verticalScale(12),
        marginBottom: verticalScale(7),
    },
    pickerEmpty: {
        fontSize: fontScale(10.5),
        color: '#94A3B8',
        paddingVertical: verticalScale(8),
    },
    pickerRow: {
        gap: scale(7),
        paddingBottom: verticalScale(2),
    },
    pickerChip: {
        maxWidth: scale(150),
        paddingHorizontal: scale(12),
        paddingVertical: verticalScale(8),
        borderRadius: scale(11),
        backgroundColor: '#F1F5F9',
    },
    pickerChipActive: {
        backgroundColor: '#E8F5E9',
    },
    pickerChipText: {
        fontSize: fontScale(11.5),
        fontWeight: '700',
        color: '#64748B',
    },
    pickerChipTextActive: {
        color: '#1B5E20',
    },

    /* ── กล้องประจำแปลง ── */
    plantCameraShot: {
        width: '100%',
        aspectRatio: 16 / 9,
        borderRadius: scale(12),
        backgroundColor: '#E2E8F0',
    },
    plantCameraRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(7),
        marginTop: verticalScale(9),
    },
    plantCameraDot: {
        width: scale(7),
        height: scale(7),
        borderRadius: scale(4),
    },
    plantCameraName: {
        flex: 1,
        fontSize: fontScale(11.5),
        fontWeight: '700',
        color: '#334155',
    },
});
