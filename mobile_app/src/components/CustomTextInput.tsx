import React from 'react';
import { TextInput, TextInputProps, StyleSheet } from 'react-native';
import { resolveFontFamily } from '../utils/typography';

const CustomTextInput: React.FC<TextInputProps> = ({ style, ...props }) => {
    const flatStyle = { ...StyleSheet.flatten(style || {}) } as any;

    const fontFamily = resolveFontFamily(flatStyle.fontWeight);

    // ลบ fontWeight ออกเพื่อป้องกันบั๊กใน Android
    delete flatStyle.fontWeight;
    delete flatStyle.fontStyle;

    return (
        <TextInput
            {...props}
            style={[
                flatStyle,
                { fontFamily },
            ]}
        />
    );
};

export default CustomTextInput;
