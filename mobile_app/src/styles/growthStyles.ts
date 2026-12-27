import { StyleSheet } from 'react-native';
import { scale, verticalScale, fontScale } from '../utils/responsive';
import { theme } from './theme';

// สไตล์ของ GrowthScreen.tsx (ฟาร์ม -> ต้น -> ผลสแกน) โทนเดียวกับหน้าโฮมและหน้าวิเคราะห์
const INK = '#1A1A2E';
const MUTED = '#94A3B8';
const LINE = '#EEF1F4';

export const growthStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
    content: {
        padding: scale(16),
    },
    headerBtn: {
        width: scale(38),
        height: scale(38),
        borderRadius: scale(19),
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: LINE,
        alignItems: 'center',
        justifyContent: 'center',
    },

    // ---- การ์ดพื้นฐาน ----
    card: {
        // ไม่มีกรอบ วางบนพื้นขาวเหมือนหน้าหลัก
        backgroundColor: 'transparent',
        borderRadius: scale(14),
        marginBottom: verticalScale(14),
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: verticalScale(10),
    },
    cardTitle: {
        fontSize: fontScale(13.5),
        fontWeight: 'bold',
        color: INK,
    },
    cardHint: {
        fontSize: fontScale(11),
        color: MUTED,
    },
    sectionTitle: {
        fontSize: fontScale(13.5),
        fontWeight: 'bold',
        color: INK,
        marginBottom: verticalScale(10),
        marginTop: verticalScale(2),
    },

    // ---- รายการฟาร์ม ----
    intro: {
        fontSize: fontScale(11.5),
        color: '#64748B',
        lineHeight: fontScale(18),
        marginBottom: verticalScale(14),
    },
    farmCard: {
        backgroundColor: '#F8FAFC',
        borderRadius: scale(14),
        padding: scale(14),
        marginBottom: verticalScale(12),
    },
    farmTop: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(12),
    },
    farmIcon: {
        width: scale(42),
        height: scale(42),
        borderRadius: scale(12),
        backgroundColor: '#EEF6EF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    farmName: {
        fontSize: fontScale(14),
        fontWeight: 'bold',
        color: INK,
    },
    farmMeta: {
        fontSize: fontScale(11),
        color: MUTED,
        marginTop: verticalScale(2),
    },
    farmStats: {
        flexDirection: 'row',
        marginTop: verticalScale(12),
        paddingTop: verticalScale(10),
        borderTopWidth: 1,
        borderTopColor: '#F3F5F7',
    },
    farmStat: {
        flex: 1,
    },
    farmStatValue: {
        fontSize: fontScale(15),
        fontWeight: 'bold',
        color: INK,
    },
    farmStatLabel: {
        fontSize: fontScale(10.5),
        color: MUTED,
        marginTop: verticalScale(1),
    },
    iconBtn: {
        padding: scale(6),
    },

    // ---- ตัวเลขสรุป ----
    statGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: scale(10),
        marginBottom: verticalScale(14),
    },
    statTile: {
        flexBasis: '47%',
        flexGrow: 1,
        backgroundColor: '#F8FAFC',
        borderRadius: scale(12),
        paddingVertical: verticalScale(12),
        paddingHorizontal: scale(12),
    },
    statIcon: {
        width: scale(28),
        height: scale(28),
        borderRadius: scale(8),
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: verticalScale(8),
    },
    statValue: {
        fontSize: fontScale(18),
        fontWeight: 'bold',
        color: INK,
    },
    statLabel: {
        fontSize: fontScale(10.5),
        color: '#64748B',
        marginTop: verticalScale(1),
    },

    // ---- หัวต้น ----
    plantHero: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(12),
    },
    plantThumb: {
        width: scale(56),
        height: scale(56),
        borderRadius: scale(12),
        backgroundColor: '#EEF6EF',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    plantThumbImg: {
        width: '100%',
        height: '100%',
    },
    codeTag: {
        alignSelf: 'flex-start',
        paddingHorizontal: scale(7),
        paddingVertical: verticalScale(2),
        borderRadius: scale(6),
        backgroundColor: '#EEF6EF',
    },
    codeTagText: {
        fontSize: fontScale(10.5),
        fontWeight: 'bold',
        color: theme.colors.primary,
        letterSpacing: 0.3,
    },
    plantName: {
        fontSize: fontScale(15),
        fontWeight: 'bold',
        color: INK,
        marginTop: verticalScale(3),
    },
    plantMeta: {
        fontSize: fontScale(11),
        color: MUTED,
        marginTop: verticalScale(2),
    },
    badge: {
        alignSelf: 'flex-start',
        paddingHorizontal: scale(8),
        paddingVertical: verticalScale(3),
        borderRadius: scale(7),
    },
    badgeText: {
        fontSize: fontScale(10.5),
        fontWeight: 'bold',
    },
    heroStats: {
        flexDirection: 'row',
        marginTop: verticalScale(12),
        paddingTop: verticalScale(10),
        borderTopWidth: 1,
        borderTopColor: '#F3F5F7',
    },

    // ---- ไม่มีข้อมูล ----
    emptyCard: {
        alignItems: 'center',
        paddingVertical: verticalScale(22),
        paddingHorizontal: scale(10),
    },
    emptyIcon: {
        width: scale(52),
        height: scale(52),
        borderRadius: scale(16),
        backgroundColor: '#EEF6EF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: verticalScale(10),
    },
    emptyTitle: {
        fontSize: fontScale(13.5),
        fontWeight: 'bold',
        color: INK,
        textAlign: 'center',
    },
    emptyText: {
        fontSize: fontScale(11.5),
        color: '#64748B',
        textAlign: 'center',
        lineHeight: fontScale(18),
        marginTop: verticalScale(4),
        marginBottom: verticalScale(12),
    },
    note: {
        fontSize: fontScale(11),
        color: MUTED,
        lineHeight: fontScale(17),
    },

    // ---- กราฟ ----
    metricRow: {
        gap: scale(6),
        paddingBottom: verticalScale(10),
    },
    metricChip: {
        paddingHorizontal: scale(11),
        height: verticalScale(30),
        borderRadius: scale(15),
        borderWidth: 1,
        borderColor: '#E5E9EE',
        backgroundColor: '#FFFFFF',
        justifyContent: 'center',
    },
    metricChipActive: {
        backgroundColor: theme.colors.primaryLight,
        borderColor: '#C8E6C9',
    },
    metricChipText: {
        fontSize: fontScale(11),
        color: '#64748B',
    },
    metricChipTextActive: {
        color: theme.colors.primaryDark,
        fontWeight: 'bold',
    },
    metricSummary: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: scale(8),
        marginBottom: verticalScale(6),
    },
    metricNow: {
        fontSize: fontScale(20),
        fontWeight: 'bold',
        color: INK,
    },
    metricUnit: {
        fontSize: fontScale(11),
        color: MUTED,
    },
    metricDelta: {
        fontSize: fontScale(11),
        fontWeight: 'bold',
    },
    chart: {
        marginLeft: -scale(10),
        borderRadius: scale(10),
    },

    // ---- ตาราง ----
    tableHeadRow: {
        flexDirection: 'row',
        paddingVertical: verticalScale(7),
        borderBottomWidth: 1,
        borderBottomColor: LINE,
    },
    tableHeadCellDate: {
        width: scale(96),
        fontSize: fontScale(10.5),
        color: MUTED,
        fontWeight: '600',
    },
    tableHeadCell: {
        width: scale(66),
        fontSize: fontScale(10.5),
        color: MUTED,
        fontWeight: '600',
        textAlign: 'right',
    },
    tableRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: verticalScale(8),
        borderBottomWidth: 1,
        borderBottomColor: '#F3F5F7',
    },
    tableCellDate: {
        width: scale(96),
        fontSize: fontScale(11),
        color: '#334155',
    },
    tableCell: {
        width: scale(66),
        fontSize: fontScale(11.5),
        color: INK,
        fontWeight: '600',
        textAlign: 'right',
    },
    tableDot: {
        width: scale(7),
        height: scale(7),
        borderRadius: scale(4),
        marginRight: scale(6),
    },

    // ---- กล้องประจำต้น ----
    cameraShot: {
        width: '100%',
        aspectRatio: 16 / 9,
        borderRadius: scale(10),
        backgroundColor: '#0F172A',
    },
    cameraRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(8),
        marginTop: verticalScale(8),
    },
    cameraDot: {
        width: scale(8),
        height: scale(8),
        borderRadius: scale(4),
    },
    cameraName: {
        flex: 1,
        fontSize: fontScale(12),
        color: '#334155',
    },
    chipRow: {
        gap: scale(8),
    },
    chip: {
        paddingHorizontal: scale(10),
        paddingVertical: verticalScale(5),
        borderRadius: scale(8),
        backgroundColor: '#F4F6F8',
    },
    chipText: {
        fontSize: fontScale(11),
        color: '#334155',
    },

    // ---- ประวัติการสแกน ----
    timelineItem: {
        flexDirection: 'row',
        gap: scale(10),
    },
    timelineLeft: {
        alignItems: 'center',
        width: scale(14),
        paddingTop: verticalScale(16),
    },
    timelineDot: {
        width: scale(10),
        height: scale(10),
        borderRadius: scale(5),
        backgroundColor: '#CBD5E1',
    },
    timelineLine: {
        flex: 1,
        width: 2,
        backgroundColor: '#E5E9EE',
        marginTop: verticalScale(4),
    },
    timelineCard: {
        flex: 1,
        backgroundColor: '#F8FAFC',
        borderRadius: scale(12),
        padding: scale(12),
        marginBottom: verticalScale(10),
    },
    timelineTop: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(8),
    },
    timelineDate: {
        flex: 1,
        fontSize: fontScale(11),
        color: '#64748B',
    },
    timelineImages: {
        gap: scale(6),
        marginTop: verticalScale(10),
    },
    timelineImage: {
        width: scale(84),
        height: scale(84),
        borderRadius: scale(8),
        backgroundColor: '#F1F4F6',
    },
    timelineSummary: {
        fontSize: fontScale(12),
        color: '#334155',
        lineHeight: fontScale(18),
        marginTop: verticalScale(8),
    },
    timelineMetrics: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: scale(6),
        marginTop: verticalScale(8),
    },
    dangerLink: {
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
        paddingVertical: verticalScale(10),
        paddingHorizontal: scale(16),
        marginTop: verticalScale(6),
    },
    dangerLinkText: {
        fontSize: fontScale(12),
        color: '#C62828',
        fontWeight: '600',
    },

    // ---- Modal ----
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.4)',
        justifyContent: 'center',
        padding: scale(24),
    },
    modalBox: {
        backgroundColor: '#FFFFFF',
        borderRadius: scale(18),
        padding: scale(18),
    },
    modalTitle: {
        fontSize: fontScale(15),
        fontWeight: 'bold',
        color: INK,
    },
    modalSub: {
        fontSize: fontScale(11.5),
        color: '#64748B',
        marginTop: verticalScale(3),
        marginBottom: verticalScale(12),
        lineHeight: fontScale(17),
    },
    modalLabel: {
        fontSize: fontScale(11.5),
        color: '#64748B',
        fontWeight: '600',
        marginBottom: verticalScale(6),
    },
    modalInput: {
        height: verticalScale(44),
        backgroundColor: '#F6F8FA',
        borderRadius: scale(11),
        paddingHorizontal: scale(12),
        fontSize: fontScale(13),
        color: INK,
        marginBottom: verticalScale(12),
    },
    modalActions: {
        flexDirection: 'row',
        gap: scale(10),
        marginTop: verticalScale(4),
    },
    sourceOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.4)',
        justifyContent: 'flex-end',
    },
    sourceSheet: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: scale(22),
        borderTopRightRadius: scale(22),
        padding: scale(18),
    },
    sourceGrid: {
        flexDirection: 'row',
        gap: scale(12),
        marginTop: verticalScale(4),
    },
    sourceItem: {
        flex: 1,
        alignItems: 'center',
        gap: verticalScale(8),
        paddingVertical: verticalScale(18),
        borderRadius: scale(14),
        borderWidth: 1,
        borderColor: LINE,
        backgroundColor: '#FAFBFC',
    },
    sourceLabel: {
        fontSize: fontScale(12.5),
        fontWeight: '600',
        color: INK,
    },
});
