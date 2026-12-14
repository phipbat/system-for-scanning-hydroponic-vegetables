import { StyleSheet } from 'react-native';
import { scale, verticalScale, fontScale } from '../utils/responsive';

// สไตล์ของหน้า Scanvegetables.tsx (ย้ายออกมาจากไฟล์หน้าจอ ค่าทั้งหมดคงเดิม)
export const scanVegetablesStyles = StyleSheet.create({
    // พื้นขาวให้ตรงกับหน้าอื่นในแอป
    container: { flex: 1, backgroundColor: '#ffffff' },
    // ปุ่มไอคอนล้วน ไม่มีพื้นหลัง กรอบ หรือเงา
    addBtnHeader: {
        width: scale(38),
        height: scale(38),
        justifyContent: 'center',
        alignItems: 'center'
    },
    emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: verticalScale(78), paddingHorizontal: scale(31) },
    emptyIconCircle: { width: scale(109), height: scale(109), borderRadius: scale(55), backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center', marginBottom: verticalScale(30) },
    emptyTitle: { fontSize: fontScale(18.5), fontWeight: 'bold', color: '#1E293B', marginBottom: verticalScale(12), textAlign: 'center' },
    emptySubtitle: { fontSize: fontScale(14), color: '#64748B', textAlign: 'center', lineHeight: 22, marginBottom: verticalScale(40) },
    primaryActionBtn: { alignSelf: 'center', minWidth: scale(190), paddingHorizontal: scale(26), height: verticalScale(46), borderRadius: scale(14), backgroundColor: '#E8F5E9', overflow: 'hidden' },
    primaryBtnGradient: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
    primaryBtnText: { color: '#1B5E20', fontSize: fontScale(13.5), fontWeight: 'bold', marginLeft: scale(10) },
    historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: verticalScale(20) },
    historyTitle: { fontSize: fontScale(15.5), fontWeight: 'bold', color: '#1E293B' },
    countBadge: { backgroundColor: '#F1F5F9', paddingHorizontal: scale(10), paddingVertical: scale(4), borderRadius: scale(16) },
    countText: { fontSize: fontScale(12), color: '#64748B', fontWeight: 'bold' },
    // space-between ทำให้เวลามีของไม่ครบแถว การ์ดถูกดันไปชิดสองขอบ เหลือช่องว่างกลางแถวใหญ่มาก
    // เปลี่ยนเป็นแบ่งช่องละ 25% แล้วเว้นระยะด้วย padding ในการ์ด การ์ดจะเรียงจากซ้ายเสมอ
    gridContainer: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -scale(5) },
    gridCard: { width: '25%', paddingHorizontal: scale(5), marginBottom: verticalScale(15), alignItems: 'center' },
    imageBox: { width: '100%', aspectRatio: 1, borderRadius: scale(12), overflow: 'hidden', backgroundColor: '#E2E8F0', position: 'relative' },
    img: { width: '100%', height: '100%' },
    statusDot: { position: 'absolute', top: scale(4), right: scale(4), width: scale(10), height: scale(10), borderRadius: scale(5), borderWidth: 2, borderColor: '#fff' },
    // ล็อกความสูงส่วนข้อความไว้ ทุกการ์ดจะสูงเท่ากันเสมอ ไม่ว่าวันที่จะสั้นยาวแค่ไหน
    metaBox: { marginTop: verticalScale(6), alignItems: 'center', minHeight: verticalScale(28), justifyContent: 'center' },
    dateText: { fontSize: fontScale(9), color: '#94A3B8', fontWeight: 'bold' },
    statusText: { fontSize: fontScale(10), fontWeight: 'bold' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.4)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#fff', borderTopLeftRadius: scale(32), borderTopRightRadius: scale(32), padding: scale(19), paddingBottom: verticalScale(31) },
    modalTitle: { fontSize: fontScale(15.5), fontWeight: 'bold', color: '#1E293B', textAlign: 'center', marginBottom: verticalScale(24) },
    modalGrid: { flexDirection: 'row', justifyContent: 'space-around' },
    modalItem: { alignItems: 'center', padding: scale(15) },
    modalLabel: { marginTop: scale(10), fontSize: fontScale(14), fontWeight: 'bold', color: '#475569' }
});
