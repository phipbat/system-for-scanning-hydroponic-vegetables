import { StyleSheet } from 'react-native';
import { theme } from './theme';
import { scale, verticalScale, moderateScale, fontScale } from '../utils/responsive';

export const historyStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    clearBtnDark: {
        width: scale(31),
        height: scale(31),
        borderRadius: scale(16),
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: scale(16),
        paddingBottom: verticalScale(23),
    },

    // ── Card ──
    card: {
        backgroundColor: theme.colors.white,
        borderRadius: scale(14),
        marginBottom: verticalScale(12),
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        overflow: 'hidden',
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: scale(12),
    },
    thumbnail: {
        width: scale(44),
        height: scale(44),
        borderRadius: scale(10),
        backgroundColor: theme.colors.border,
        marginRight: scale(12),
    },
    cardInfo: {
        flex: 1,
    },
    cardDate: {
        fontSize: fontScale(13),
        color: theme.colors.textSecondary,
        marginBottom: verticalScale(4),
    },
    cardPreview: {
        fontSize: fontScale(14),
        color: '#444',
        lineHeight: verticalScale(20),
    },

    // ── Expanded ──
    expandedContent: {
        padding: scale(12),
        paddingTop: 0,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
    },
    fullImage: {
        width: '100%',
        height: verticalScale(200),
        borderRadius: scale(10),
        marginVertical: verticalScale(10),
        backgroundColor: theme.colors.border,
    },
    resultText: {
        fontSize: fontScale(14),
        color: '#333',
        lineHeight: verticalScale(21),
        marginBottom: verticalScale(12),
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: scale(10),
    },
    chatButton: {
        flex: 1,
        backgroundColor: '#E8F5E9',
        padding: scale(11),
        borderRadius: scale(8),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: scale(6),
    },
    chatButtonText: {
        color: '#1B5E20',
        fontWeight: 'bold',
        fontSize: fontScale(14),
    },
    deleteButton: {
        padding: scale(11),
        borderRadius: scale(8),
        borderWidth: 1,
        borderColor: theme.colors.danger,
        alignItems: 'center',
        justifyContent: 'center',
    },

    // ── Empty State ──
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: scale(10),
    },
    emptyText: {
        fontSize: fontScale(15.5),
        color: '#999',
        fontWeight: '600',
    },
    emptySubtext: {
        fontSize: fontScale(14),
        color: '#bbb',
    },
});
