import { StyleSheet } from 'react-native';
import { theme } from './theme';
import { scale, verticalScale, moderateScale, fontScale } from '../utils/responsive';

export const chatStyles = StyleSheet.create({
    // พื้นเทาอ่อนมาก บับเบิลขาวของ AI จะได้แยกจากพื้นชัด
    container: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
    headerRightAction: {
        width: scale(31),
        height: scale(31),
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: scale(16),
    },
    keyboardAvoid: {
        flex: 1,
    },
    listContent: {
        paddingHorizontal: scale(16),
        paddingTop: verticalScale(16),
        paddingBottom: verticalScale(16),
    },
    messageWrapper: {
        flexDirection: 'row',
        marginBottom: verticalScale(16),
        alignItems: 'flex-end',
    },
    messageWrapperUser: {
        justifyContent: 'flex-end',
    },
    messageWrapperBot: {
        justifyContent: 'flex-start',
    },
    // อวตาร AI พื้นขาวขอบบาง ไอคอนสีเขียว ไม่ใช่วงกลมเขียวทึบ
    botAvatar: {
        width: scale(28),
        height: scale(28),
        borderRadius: scale(14),
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E3E8EC',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: scale(8),
        marginBottom: verticalScale(2),
    },
    // คอลัมน์ของข้อความหนึ่งชิ้น (รูป + บับเบิล) กว้างไม่เกิน 80%
    messageColumn: {
        maxWidth: '80%',
        gap: verticalScale(6),
        alignItems: 'flex-start',
    },
    messageColumnUser: {
        alignItems: 'flex-end',
    },
    messageBubble: {
        paddingHorizontal: scale(13),
        paddingVertical: verticalScale(9),
        borderRadius: scale(16),
    },
    // ผู้ใช้: เขียวอ่อนตัวอักษรเข้ม / AI: ขาวขอบบาง แทนบับเบิลเขียวทึบทั้งจอ
    userBubble: {
        backgroundColor: '#E6F2E7',
        borderBottomRightRadius: scale(5),
    },
    botBubble: {
        backgroundColor: '#F1F5F9',
        borderBottomLeftRadius: scale(5),
    },
    // การ์ดผลวิเคราะห์เต็มความกว้าง
    analysisWrap: {
        marginBottom: verticalScale(16),
    },
    messageText: {
        fontSize: fontScale(13),
        lineHeight: verticalScale(19),
    },
    userText: {
        color: '#173B1A',
    },
    chatImage: {
        width: scale(210),
        height: scale(158),
        borderRadius: scale(14),
        backgroundColor: '#EEF1F4',
        borderWidth: 1,
        borderColor: '#E8ECEF',
    },
    inputOuterContainer: {
        paddingHorizontal: scale(16),
        paddingVertical: verticalScale(12),
        backgroundColor: '#ffffff',
        borderTopWidth: 1,
        borderTopColor: 'rgba(0,0,0,0.05)',
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(8),
    },
    // ปุ่ม + และปุ่มส่ง ใช้ขนาดเดียวกันทั้งคู่ จะได้ดูสมดุลกัน
    mediaButton: {
        width: scale(38),
        height: scale(38),
        borderRadius: scale(19),
        justifyContent: 'center',
        alignItems: 'center',
    },
    inputContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F1F5F9',
        borderRadius: scale(19),
        paddingLeft: scale(14),
        paddingRight: scale(4),
        minHeight: scale(38),
    },
    input: {
        flex: 1,
        fontSize: fontScale(13.5),
        color: '#1a1a2e',
        maxHeight: verticalScale(90),
        paddingVertical: verticalScale(8),
        paddingRight: scale(6),
    },
    sendButton: {
        width: scale(30),
        height: scale(30),
        borderRadius: scale(15),
        backgroundColor: theme.colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },

    /* ── AI กำลังพิมพ์ ── */
    typingRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: scale(14),
        paddingBottom: verticalScale(8),
    },
    typingBubble: {
        backgroundColor: '#F1F5F9',
        borderRadius: scale(14),
        borderBottomLeftRadius: 4,
        paddingHorizontal: scale(14),
        paddingVertical: verticalScale(11),
    },

    /* ── ตัวคั่นเวลาแบบ transcript ── */
    timeDivider: {
        alignSelf: 'center',
        marginVertical: verticalScale(10),
        paddingHorizontal: scale(10),
        paddingVertical: verticalScale(3),
        borderRadius: scale(9),
        backgroundColor: '#F1F4F7',
    },
    timeDividerText: {
        fontSize: fontScale(9.5),
        color: '#94A3B8',
        fontWeight: '600',
    },

    /* ── คำถามแนะนำจากผลวิเคราะห์ ── */
    suggestWrap: {
        paddingHorizontal: scale(14),
        paddingBottom: verticalScale(8),
        gap: verticalScale(6),
    },
    suggestHint: {
        fontSize: fontScale(10),
        color: '#94A3B8',
        marginBottom: verticalScale(2),
    },
    suggestChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(7),
        backgroundColor: '#F6F8FA',
        borderRadius: scale(12),
        paddingHorizontal: scale(11),
        paddingVertical: verticalScale(9),
    },
    suggestText: {
        flex: 1,
        fontSize: fontScale(11.5),
        color: '#334155',
        lineHeight: fontScale(16),
    },

    /* ── เมนูเล็กเหนือปุ่ม + ── */
    attachBackdrop: {
        ...StyleSheet.absoluteFill,
    },
    attachMenu: {
        position: 'absolute',
        left: scale(16),
        backgroundColor: '#ffffff',
        borderRadius: scale(14),
        paddingVertical: verticalScale(4),
        minWidth: scale(168),
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.14,
        shadowRadius: 14,
    },
    attachItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(10),
        paddingHorizontal: scale(14),
        paddingVertical: verticalScale(11),
    },
    attachItemText: {
        fontSize: fontScale(13),
        color: '#1a1a2e',
        fontWeight: '600',
    },
    attachDivider: {
        height: 1,
        backgroundColor: '#F1F4F7',
        marginLeft: scale(42),
    },
    previewContainer: {
        flexDirection: 'row',
        paddingHorizontal: scale(16),
        paddingTop: verticalScale(10),
        paddingBottom: 0,
        backgroundColor: '#ffffff',
    },
    previewImage: {
        width: scale(50),
        height: scale(50),
        borderRadius: scale(12),
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.1)',
    },
    removePreview: {
        position: 'absolute',
        top: verticalScale(-4),
        left: scale(54),
        backgroundColor: '#ffffff',
        borderRadius: scale(14),
        elevation: 4,
    },

    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    /* ── หน้ารายการบทสนทนา ── */
    // ปุ่ม + บนหัว ใช้ชุดเดียวกับหน้าวิเคราะห์โรค ไม่มีพื้นหลัง
    addBtnHeader: {
        width: scale(38),
        height: scale(38),
        justifyContent: 'center',
        alignItems: 'center',
    },
    sessionListContent: {
        paddingHorizontal: scale(16),
        paddingTop: verticalScale(4),
        paddingBottom: verticalScale(24),
    },
    listHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: verticalScale(14),
    },
    listHeaderTitle: {
        fontSize: fontScale(15.5),
        fontWeight: 'bold',
        color: '#1E293B',
    },
    listHeaderRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(10),
    },
    countBadge: {
        backgroundColor: '#F1F5F9',
        paddingHorizontal: scale(10),
        paddingVertical: scale(4),
        borderRadius: scale(16),
    },
    countText: {
        fontSize: fontScale(11.5),
        color: '#64748B',
        fontWeight: 'bold',
    },
    clearAllBtn: {
        paddingVertical: scale(4),
    },
    clearAllText: {
        fontSize: fontScale(11.5),
        fontWeight: 'bold',
        color: theme.colors.danger,
    },

    sessionCard: {
        flexDirection: 'row',
        backgroundColor: '#F8FAFC',
        borderRadius: scale(14),
        padding: scale(12),
        marginBottom: verticalScale(9),
        alignItems: 'center',
    },
    sessionCardIcon: {
        width: scale(34),
        height: scale(34),
        borderRadius: scale(11),
        backgroundColor: theme.colors.primary + '12',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: scale(11),
    },
    sessionCardBody: {
        flex: 1,
    },
    sessionRowTop: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(8),
    },
    sessionRowBottom: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(8),
        marginTop: verticalScale(3),
    },
    sessionCardTitle: {
        flex: 1,
        fontSize: fontScale(13),
        fontWeight: 'bold',
        color: '#1e293b',
    },
    sessionCardTime: {
        fontSize: fontScale(10),
        color: '#94a3b8',
    },
    sessionCardLast: {
        flex: 1,
        fontSize: fontScale(11.5),
        color: '#64748b',
    },
    sessionDeleteBtn: {
        width: scale(22),
        height: scale(22),
        justifyContent: 'center',
        alignItems: 'center',
    },

    // ── Markdown styles ──
    markdownBase: {
        fontSize: fontScale(15),
        lineHeight: verticalScale(23),
        color: '#1a1a2e',
    },
    markdownHeader: {
        fontWeight: 'bold' as const,
        marginTop: verticalScale(4),
        marginBottom: verticalScale(2),
    },
    markdownEmptyLine: {
        height: verticalScale(4),
    },
    markdownBulletRow: {
        flexDirection: 'row' as const,
        marginBottom: verticalScale(2),
        paddingLeft: scale(2),
    },
    markdownBulletDot: {
        color: '#4a7c59',
        marginRight: scale(6),
        marginTop: verticalScale(1),
    },
    markdownNumberDot: {
        color: '#4a7c59',
        marginRight: scale(6),
        minWidth: scale(16),
    },
});
