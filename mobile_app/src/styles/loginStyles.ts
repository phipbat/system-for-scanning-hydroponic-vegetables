import { StyleSheet } from 'react-native';
import { scale, verticalScale, moderateScale, fontScale } from '../utils/responsive';

export const loginStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#ffffff',
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: scale(23),
        paddingBottom: verticalScale(39),
    },
    backButton: {
        position: 'absolute',
        top: verticalScale(60),
        left: scale(20),
        zIndex: 10,
        width: scale(34),
        height: scale(34),
        borderRadius: scale(17),
        justifyContent: 'center',
        alignItems: 'center',
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: verticalScale(40),
        marginTop: verticalScale(80),
    },
    iconCircle: {
        width: scale(62),
        height: scale(62),
        backgroundColor: 'transparent',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: verticalScale(20),
    },
    title: {
        fontSize: fontScale(23),
        fontWeight: 'bold',
        color: '#1a1a2e',
        marginBottom: verticalScale(8),
    },
    subtitle: {
        fontSize: fontScale(12.5),
        lineHeight: fontScale(18),
        color: '#666',
        textAlign: 'center',
    },
    formContainer: {
        width: '100%',
    },
    inputGroup: {
        marginBottom: verticalScale(16),
    },
    label: {
        fontSize: fontScale(12),
        fontWeight: '600',
        color: '#1a1a2e',
        marginBottom: verticalScale(8),
        marginLeft: scale(4),
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: scale(16),
        borderWidth: 1,
        borderColor: '#E0E0E0',
        paddingHorizontal: scale(15),
        height: verticalScale(46),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.02,
        shadowRadius: 4,
        elevation: 1,
    },
    inputWrapperActive: {
        borderColor: '#2E7D32',
        shadowColor: '#2E7D32',
        shadowOpacity: 0.1,
    },
    inputIcon: {
        marginRight: scale(10),
    },
    input: {
        flex: 1,
        fontSize: fontScale(13.5),
        color: '#1a1a2e',
        height: '100%',
    },
    eyeIcon: {
        padding: scale(5),
    },
    forgotPassword: {
        alignSelf: 'flex-end',
        marginBottom: verticalScale(30),
    },
    forgotPasswordText: {
        color: '#2E7D32',
        fontSize: fontScale(14),
        fontWeight: '600',
    },
    loginButton: {
        height: verticalScale(48),
        // หดตามความยาวข้อความแทนการกินเต็มความกว้าง แล้วจัดกึ่งกลาง
        alignSelf: 'center',
        minWidth: scale(180),
        maxWidth: '80%',
        paddingHorizontal: scale(22),
        backgroundColor: '#E8F5E9',
        borderRadius: scale(14),
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        shadowColor: '#2E7D32',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
        marginBottom: verticalScale(25),
    },
    loginButtonText: {
        color: '#1B5E20',
        fontSize: fontScale(15),
        fontWeight: 'bold',
    },
    registerContainer: {
        marginTop: verticalScale(22),
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    noAccountText: {
        color: '#666',
        fontSize: fontScale(12.5),
    },
    registerText: {
        color: '#2E7D32',
        fontSize: fontScale(12.5),
        fontWeight: 'bold',
        marginLeft: scale(5),
    }
});
