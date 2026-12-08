import { COLORS, FONT_FAMILY } from '@constants/theme';
import { BaseToast, ErrorToast } from 'react-native-toast-message';
const CustomToast = {
    success: (props) => (
        <BaseToast
            {...props}
            style={{ borderLeftColor: 'green' }}
            contentContainerStyle={{ paddingHorizontal: 15 }}
            text1Style={{
                fontSize: 15,
                fontWeight: '400',
                fontFamily: FONT_FAMILY.urbanistBold
            }}
            text2Style={{
                fontSize: 13,
                fontFamily: FONT_FAMILY.urbanistBold,
                fontWeight: '400',
            }}
        />
    ),

    info: (props) => (
        <BaseToast
            {...props}
            style={{ borderLeftColor: COLORS.primaryThemeColor }}
            contentContainerStyle={{ paddingHorizontal: 15 }}
            text1NumberOfLines={3}
            text1Style={{
                fontSize: 15,
                fontWeight: '400',
                fontFamily: FONT_FAMILY.urbanistBold
            }}
        />
    ),

    error: (props) => (
        <ErrorToast
            {...props}
            text1Style={{
                fontSize: 15,
                fontFamily: FONT_FAMILY.urbanistBold,
                fontWeight: '400',
            }}
            text2Style={{
                fontSize: 13,
                fontFamily: FONT_FAMILY.urbanistBold,
                fontWeight: '400',
            }}
        />
    ),
};

export default CustomToast;
