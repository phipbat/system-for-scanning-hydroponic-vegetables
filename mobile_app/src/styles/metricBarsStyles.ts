import { StyleSheet } from 'react-native';
import { scale, verticalScale, fontScale } from '../utils/responsive';

// สไตล์ของ MetricBars.tsx (แถบเปอร์เซ็นต์ค่าการเติบโต)
export const metricBarsStyles = StyleSheet.create({
    row: {
        marginBottom: verticalScale(10),
    },
    labelRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: verticalScale(4),
    },
    label: {
        fontSize: fontScale(11),
        color: '#374151',
        fontWeight: '700',
    },
    value: {
        fontSize: fontScale(11),
        fontWeight: 'bold',
    },
    track: {
        height: verticalScale(8),
        backgroundColor: '#F1F5F9',
        borderRadius: scale(8),
        overflow: 'hidden',
    },
    fill: {
        height: '100%',
        borderRadius: scale(8),
    },
});
