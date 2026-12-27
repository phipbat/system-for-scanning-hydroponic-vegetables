import { StyleSheet } from 'react-native';
import { theme } from './theme';
import { scale, verticalScale, moderateScale, fontScale } from '../utils/responsive';

export const cameraAnalyzeStyles = StyleSheet.create({

    // ── Layout ──
    screen: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    scrollContent: {
        paddingHorizontal: scale(14),
        paddingTop: verticalScale(8),
    },

    // ── Header ──

    // ── Image Card ──
    imageCard: {
        width: '100%',
        aspectRatio: 16 / 11,
        borderRadius: scale(14),
        overflow: 'hidden',
        backgroundColor: '#111',
        marginBottom: verticalScale(14),
    },
    imageCardImg: {
        width: '100%',
        height: '100%',
    },
    imageAnalyzingOverlay: {
        ...StyleSheet.absoluteFill,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'center',
        alignItems: 'center',
        gap: verticalScale(10),
    },
    scanPulse: {
        position: 'absolute',
        width: scale(125),
        height: scale(125),
        borderRadius: scale(62),
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    scanText: {
        color: '#fff',
        fontSize: fontScale(14),
        fontWeight: '600',
        marginTop: verticalScale(8),
    },
    imageBadge: {
        position: 'absolute',
        bottom: verticalScale(10),
        right: scale(10),
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.55)',
        borderRadius: scale(16),
        paddingHorizontal: scale(10),
        paddingVertical: verticalScale(4),
        gap: scale(4),
    },
    imageBadgeText: {
        color: '#fff',
        fontSize: fontScale(11),
        fontWeight: '600',
    },

    // ── Pre-analyze panel ──
    prePanel: {
        gap: verticalScale(14),
        marginBottom: verticalScale(6),
    },
    thumbRow: {
        gap: scale(10),
        paddingRight: scale(4),
    },
    thumb: {
        position: 'relative',
    },
    thumbImg: {
        width: scale(50),
        height: scale(50),
        borderRadius: scale(12),
        borderWidth: 2,
        borderColor: theme.colors.primary,
    },
    thumbRemove: {
        position: 'absolute',
        top: verticalScale(-5),
        right: scale(-5),
        backgroundColor: '#ef4444',
        width: scale(18),
        height: scale(18),
        borderRadius: scale(9),
        justifyContent: 'center',
        alignItems: 'center',
    },
    thumbAdd: {
        width: scale(50),
        height: scale(50),
        borderRadius: scale(12),
        backgroundColor: theme.colors.primaryLight,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: theme.colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    thumbAddText: {
        color: theme.colors.primary,
        fontSize: fontScale(10),
        fontWeight: '600',
        marginTop: verticalScale(1),
    },

    // ── Loading box ──
    // แถบความคืบหน้าตอนวิเคราะห์
    progressHead: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        width: '100%',
        marginBottom: verticalScale(8),
    },
    progressPct: {
        fontSize: fontScale(13),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    progressTrack: {
        width: '100%',
        height: verticalScale(4),
        borderRadius: scale(2),
        backgroundColor: '#EDF0F3',
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: scale(2),
        backgroundColor: theme.colors.primary,
    },
    detailCard: {
        // ไม่มีกรอบ วางบนพื้นขาวเหมือนหน้าหลัก
        backgroundColor: 'transparent',
        borderRadius: scale(14),
        marginBottom: verticalScale(12),
        gap: verticalScale(7),
    },
    countChip: {
        marginLeft: 'auto',
        fontSize: fontScale(10),
        color: '#94A3B8',
    },
    stepNumber: {
        width: scale(16),
        fontSize: fontScale(10.5),
        fontWeight: 'bold',
        color: '#94A3B8',
        marginTop: verticalScale(1),
    },
    chartCard: {
        // ไม่มีกรอบ วางบนพื้นขาวเหมือนหน้าหลัก
        backgroundColor: 'transparent',
        borderRadius: scale(14),
        marginBottom: verticalScale(12),
    },
    loadingBox: {
        alignItems: 'center',
        paddingVertical: verticalScale(25),
        gap: verticalScale(8),
    },
    loadingTitle: {
        fontSize: fontScale(13.5),
        fontWeight: 'bold',
        color: '#1a1a2e',
        marginTop: verticalScale(6),
    },
    loadingSub: {
        fontSize: fontScale(13),
        color: '#888',
    },

    // ── Result ──
    resultBox: {
        gap: verticalScale(12),
    },

    // Summary Card
    summaryCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.colors.primaryLight,
        borderRadius: scale(14),
        padding: scale(14),
    },
    summaryInfo: {
        flex: 1,
    },
    plantName: {
        fontSize: fontScale(16),
        fontWeight: 'bold',
        color: '#1A1A2E',
        marginBottom: verticalScale(2),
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

    // Stats
    /* ── ตารางรูปในการ์ดหลัก แสดงครบทุกจุดที่ถ่าย ── */
    imageGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        width: '100%',
        height: '100%',
    },
    imageGridCell: {
        position: 'relative',
        // เส้นคั่นบางๆ ระหว่างรูป ไม่ให้ภาพสองใบกลืนกันจนดูเป็นรูปเดียว
        borderWidth: 0.5,
        borderColor: 'rgba(255,255,255,0.35)',
    },
    imageGridHalf: {
        width: '50%',
        height: '100%',
    },
    imageGridQuarter: {
        width: '50%',
        height: '50%',
    },
    imageGridWide: {
        width: '100%',
        height: '50%',
    },
    imageGridTag: {
        position: 'absolute',
        left: scale(6),
        top: verticalScale(6),
        paddingHorizontal: scale(6),
        paddingVertical: verticalScale(2),
        borderRadius: scale(8),
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
    },
    imageGridTagText: {
        fontSize: fontScale(9),
        fontWeight: 'bold',
        color: '#ffffff',
    },

    /* ── ป้ายจุดที่ถ่าย และเมนูเลือกแหล่งรูป ── */
    thumbSpot: {
        position: 'absolute',
        // เว้นจากขอบ 2 พอดีความหนาเส้นขอบรูปย่อ แถบจะได้ไม่ทับขอบเขียว
        left: 2,
        right: 2,
        bottom: 2,
        borderBottomLeftRadius: scale(10),
        borderBottomRightRadius: scale(10),
        paddingVertical: verticalScale(2),
        backgroundColor: 'rgba(15, 23, 42, 0.62)',
        alignItems: 'center',
    },
    thumbSpotText: {
        fontSize: fontScale(8.5),
        fontWeight: 'bold',
        color: '#ffffff',
    },
    spotHint: {
        fontSize: fontScale(10),
        color: '#94A3B8',
        marginTop: verticalScale(8),
        lineHeight: verticalScale(15),
    },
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
        marginBottom: verticalScale(24),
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

    // เว้นจากแถวกล่องตัวเลขด้านบน แล้วขีดเส้นคั่นบางๆ
    metricBarsBox: {
        marginTop: verticalScale(14),
        paddingTop: verticalScale(12),
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },

    /* ── แถวเลือกแปลงก่อนวิเคราะห์ ── */
    plantRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(10),
        marginTop: verticalScale(14),
        paddingVertical: verticalScale(10),
        paddingHorizontal: scale(12),
        borderRadius: scale(12),
        backgroundColor: '#F8FAFC',
    },
    plantRowBody: {
        flex: 1,
    },
    plantRowLabel: {
        fontSize: fontScale(10),
        color: '#94A3B8',
        fontWeight: '700',
    },
    plantRowValue: {
        fontSize: fontScale(12.5),
        fontWeight: 'bold',
        color: '#1A1A2E',
        marginTop: verticalScale(2),
    },
    plantRowAction: {
        fontSize: fontScale(11.5),
        fontWeight: 'bold',
        color: theme.colors.primary,
    },
    plantChip: {
        alignSelf: 'flex-start',
        marginTop: verticalScale(10),
        paddingHorizontal: scale(10),
        paddingVertical: verticalScale(5),
        borderRadius: scale(10),
        backgroundColor: '#F1F5F9',
    },
    plantChipText: {
        fontSize: fontScale(10.5),
        fontWeight: 'bold',
        color: '#475569',
    },

    measureHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
        marginBottom: verticalScale(16),
    },
    measureTitle: {
        fontSize: fontScale(14),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },

    // Analysis Section
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(6),
    },
    sectionTitle: {
        fontSize: fontScale(14),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },
    verdictBox: {
        backgroundColor: '#F8F9FA',
        borderRadius: scale(14),
        padding: scale(14),
    },

    // Action buttons
    chatBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#E8F5E9',
        borderRadius: scale(14),
        height: verticalScale(52),
        gap: scale(8),
        shadowColor: theme.colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 4,
    },
    chatBtnText: {
        color: '#1B5E20',
        fontSize: fontScale(15),
        fontWeight: 'bold',
    },
    bottomActions: {
        flexDirection: 'row',
        gap: scale(10),
    },
    resetBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: scale(6),
        height: verticalScale(46),
        backgroundColor: '#fff',
        borderRadius: scale(12),
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    resetBtnText: {
        color: '#555',
        fontWeight: '600',
        fontSize: fontScale(13),
    },
    homeBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: scale(6),
        height: verticalScale(46),
        backgroundColor: '#F5F5F5',
        borderRadius: scale(12),
    },
    homeBtnText: {
        color: '#555',
        fontWeight: '600',
        fontSize: fontScale(13),
    },

    // ── Info Cards (ปัญหา + วิธีแก้) ──
    infoRow: {
        flexDirection: 'row',
        gap: scale(10),
    },
    infoCard: {
        flex: 1,
        borderRadius: scale(14),
        padding: scale(12),
        gap: verticalScale(6),
        minHeight: verticalScale(120),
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
        fontSize: fontScale(11.5),
        color: '#374151',
        lineHeight: verticalScale(18),
    },

    // ── Markdown (fallback) ──
    mdBase: {
        fontSize: fontScale(14),
        lineHeight: verticalScale(22),
        color: '#374151',
    },
    mdHeader: {
        fontWeight: 'bold',
        fontSize: fontScale(15),
        marginTop: verticalScale(10),
        marginBottom: verticalScale(2),
        color: '#111827',
    },
    mdEmptyLine: {
        height: verticalScale(5),
    },
    mdBulletRow: {
        flexDirection: 'row',
        marginBottom: verticalScale(3),
    },
    mdBulletDot: {
        color: theme.colors.primary,
        marginRight: scale(7),
        marginTop: verticalScale(1),
    },
    mdNumberDot: {
        color: theme.colors.primary,
        marginRight: scale(7),
        minWidth: scale(20),
    },

    /* ════ หน้าวิเคราะห์แบบใหม่ (การ์ดขาว ขอบบาง สีหลักเขียว) ════ */
    card: {
        // ไม่มีกรอบ วางบนพื้นขาวเหมือนหน้าหลัก
        backgroundColor: 'transparent',
        borderRadius: scale(14),
        gap: verticalScale(8),
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(7),
        marginBottom: verticalScale(2),
    },
    cardTitle: {
        fontSize: fontScale(13),
        fontWeight: 'bold',
        color: '#1A1A2E',
    },

    // ระหว่างวิเคราะห์
    loadingCard: {
        backgroundColor: '#F8FAFC',
        borderRadius: scale(14),
        padding: scale(14),
    },
    stepList: { marginTop: verticalScale(14), gap: verticalScale(10) },
    stepRow: { flexDirection: 'row', alignItems: 'center', gap: scale(10) },
    stepDot: {
        width: scale(20), height: scale(20), borderRadius: scale(10),
        borderWidth: 1.5, borderColor: '#D5DBE1',
        alignItems: 'center', justifyContent: 'center',
    },
    stepDotDone: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
    stepDotActive: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryLight },
    stepText: { fontSize: fontScale(12), color: '#A0AAB4' },
    stepTextOn: { color: '#1A1A2E', fontWeight: '600' },

    // สรุปผล
    summaryTop: { flexDirection: 'row', alignItems: 'center', gap: scale(10) },
    summarySub: { fontSize: fontScale(11), color: '#64748B' },
    scoreRow: {
        flexDirection: 'row',
        marginTop: verticalScale(8),
        paddingTop: verticalScale(12),
        borderTopWidth: 1,
        borderTopColor: '#F1F4F7',
    },
    scoreBox: { flex: 1 },
    scoreDivider: { width: 1, backgroundColor: '#F1F4F7', marginHorizontal: scale(14) },
    scoreValue: { fontSize: fontScale(22), fontWeight: 'bold', color: '#1A1A2E' },
    scoreUnit: { fontSize: fontScale(11), fontWeight: '600', color: '#94A3B8' },
    scoreLabel: { fontSize: fontScale(10.5), color: '#64748B', marginTop: 1, marginBottom: verticalScale(7) },
    meterTrack: { height: 5, borderRadius: 3, backgroundColor: '#EEF1F4', overflow: 'hidden' },
    meterFill: { height: '100%', borderRadius: 3 },

    // ตารางข้อมูลสำคัญ 2x2
    factGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: scale(10) },
    factTile: {
        width: '47.8%',
        flexGrow: 1,
        backgroundColor: '#F8FAFC',
        borderRadius: scale(12),
        padding: scale(12),
    },
    factIcon: {
        width: scale(28), height: scale(28), borderRadius: scale(9),
        backgroundColor: theme.colors.primaryLight,
        alignItems: 'center', justifyContent: 'center',
        marginBottom: verticalScale(8),
    },
    factLabel: { fontSize: fontScale(10), color: '#94A3B8', fontWeight: '600' },
    factValue: { fontSize: fontScale(13.5), fontWeight: 'bold', color: '#1A1A2E', marginTop: 2 },

    // รายการจุดที่ตรวจพบ
    spotRow: { flexDirection: 'row', alignItems: 'center', gap: scale(9), paddingVertical: verticalScale(3) },
    spotNum: {
        width: scale(20), height: scale(20), borderRadius: scale(10),
        alignItems: 'center', justifyContent: 'center',
    },
    spotNumText: { color: '#FFFFFF', fontSize: fontScale(10), fontWeight: 'bold' },
    spotText: { flex: 1, fontSize: fontScale(11.5), color: '#374151' },
    spotImg: { fontSize: fontScale(10), color: '#94A3B8' },

    // ปัญหา / วิธีแก้
    problemText: { fontSize: fontScale(13), fontWeight: 'bold' },
    causeBox: {
        marginTop: verticalScale(4),
        backgroundColor: '#F8FAFC',
        borderRadius: scale(10),
        padding: scale(10),
    },
    causeLabel: { fontSize: fontScale(10), fontWeight: '700', color: '#94A3B8', marginBottom: 2 },
    causeText: { fontSize: fontScale(11.5), color: '#374151', lineHeight: verticalScale(17) },
    stepItem: { flexDirection: 'row', alignItems: 'flex-start', gap: scale(9) },
    stepBadge: {
        width: scale(20), height: scale(20), borderRadius: scale(10),
        backgroundColor: theme.colors.primaryLight,
        alignItems: 'center', justifyContent: 'center',
    },
    stepBadgeText: { fontSize: fontScale(10), fontWeight: 'bold', color: theme.colors.primary },

    // รูปเดียว: ชั้นมืดบางๆ ทับพื้นหลังเบลอ ให้ภาพหลักเด่น
    imageBlurDim: { backgroundColor: 'rgba(0,0,0,0.18)' },
    expandHint: {
        position: 'absolute',
        top: verticalScale(10),
        right: scale(10),
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(4),
        paddingHorizontal: scale(9),
        paddingVertical: verticalScale(4),
        borderRadius: scale(12),
        backgroundColor: 'rgba(0,0,0,0.45)',
    },
    expandHintText: { color: '#FFFFFF', fontSize: fontScale(10), fontWeight: '600' },
});
