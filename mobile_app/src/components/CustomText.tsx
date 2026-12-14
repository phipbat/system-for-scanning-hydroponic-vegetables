import React from 'react';
import { Text, TextProps, StyleSheet } from 'react-native';
import { resolveFontFamily, thaiLineHeight } from '../utils/typography';

const CustomText: React.FC<TextProps> = ({ style, ...props }) => {
    const flatStyle = { ...StyleSheet.flatten(style || {}) } as any;

    const fontFamily = resolveFontFamily(flatStyle.fontWeight);

    // ลบ fontWeight ออกเพื่อป้องกันบั๊กใน Android ที่มักจะตัด custom font ทิ้งถ้ามี fontWeight ผสมอยู่
    delete flatStyle.fontWeight;
    delete flatStyle.fontStyle;

    // ภาษาไทยมีวรรณยุกต์บนล่าง ถ้า lineHeight แน่นเกินจะอ่านแล้วอึดอัด
    const lineHeight = flatStyle.lineHeight ?? thaiLineHeight(flatStyle.fontSize);

    return (
        <Text
            {...props}
            style={[
                flatStyle,
                lineHeight ? { fontFamily, lineHeight } : { fontFamily },
            ]}
        />
    );
};

export default CustomText;
