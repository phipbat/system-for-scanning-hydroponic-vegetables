import React from 'react';
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import Text from '../components/CustomText';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import AppIcon from '../components/AppIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scale, verticalScale, moderateScale, fontScale } from '../utils/responsive';
import { theme } from '../styles/theme';
import { launchScanCamera } from '../utils/scanCamera';

const Tab = createBottomTabNavigator();

// Interface กำหนดโครงสร้าง props ของแต่ละแท็บ
interface TabScreen {
    name: string;
    component: React.ComponentType<any>;
    title: string;
    iconName: string;
    iconNameInactive?: string; // ใช้เมื่อไอคอนไม่มีเวอร์ชัน -outline
    iconType: 'Ionicons' | 'MaterialCommunityIcons';
    hideTabBar?: boolean;
    isCenterButton?: boolean; // เพิ่ม flag สำหรับปุ่มตรงกลาง
    opensCamera?: boolean; // กดแล้วเปิดกล้องถ่ายทันที แทนการสลับแท็บ
}

interface CustomBottomTabProps {
    screens: TabScreen[];
    initialRouteName: string;
}

// คอมโพเนนต์แท็บบาร์แบบกำหนดเองทั้งหมด (Full Custom)
function CustomTabBar({ state, descriptors, navigation }: any) {
    const insets = useSafeAreaInsets();
    const bottomPad = Math.max(insets.bottom, Platform.OS === 'android' ? 8 : 0);

    return (
        <View style={styles.tabBarWrapper}>
            <View style={[styles.tabBar, { paddingBottom: bottomPad + verticalScale(4) }]}>
                {state.routes.map((route: any, index: number) => {
                    const { options } = descriptors[route.key];
                    const screenConfig = options.__screenConfig as TabScreen;
                    const isFocused = state.index === index;

                    const onPress = () => {
                        if (screenConfig.opensCamera) {
                            launchScanCamera(navigation);
                            return;
                        }
                        const event = navigation.emit({
                            type: 'tabPress',
                            target: route.key,
                            canPreventDefault: true,
                        });
                        if (!isFocused && !event.defaultPrevented) {
                            navigation.navigate(route.name);
                        }
                    };

                    // กรณีเป็นปุ่มพิเศษตรงกลาง
                    if (screenConfig.isCenterButton) {
                        return (
                            <TouchableOpacity
                                key={route.key}
                                activeOpacity={0.8}
                                onPress={onPress}
                                style={styles.centerTabItem}
                            >
                                <View style={styles.centerButton}>
                                    <AppIcon
                                        name={screenConfig.iconName as any}
                                        size={moderateScale(26)}
                                        color="#ffffff"
                                    />
                                </View>
                                <Text style={[styles.tabLabel, { color: theme.colors.primary, marginTop: 4 }]}>
                                    {screenConfig.title}
                                </Text>
                            </TouchableOpacity>
                        );
                    }

                    // ปุ่มแท็บปกติ
                    // ไอคอนบางตัวไม่มีเวอร์ชัน -outline (จะขึ้นเป็น ? แทน)
                    // ให้ระบุ iconNameInactive เองได้ ถ้าไม่ระบุค่อยเติม -outline ให้อัตโนมัติ
                    const iconName = isFocused
                        ? screenConfig.iconName
                        : (screenConfig.iconNameInactive ?? `${screenConfig.iconName}-outline`);


                    return (
                        <TouchableOpacity
                            key={route.key}
                            activeOpacity={0.75}
                            onPress={onPress}
                            style={styles.tabItem}
                        >
                            <View style={[
                                styles.iconWrapper,
                                isFocused && styles.iconWrapperActive,
                            ]}>
                                <AppIcon
                                    name={iconName as any}
                                    size={moderateScale(21)}
                                    color={isFocused ? theme.colors.primary : '#B0B8C1'}
                                    variant={isFocused ? 'Bulk' : 'Linear'}
                                />
                            </View>
                            <Text style={[
                                styles.tabLabel,
                                isFocused ? styles.tabLabelActive : styles.tabLabelInactive,
                            ]}>
                                {screenConfig.title}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}

// คอมโพเนนต์หลักที่ใช้งาน
export default function CustomBottomTab({ screens, initialRouteName }: CustomBottomTabProps) {
    // กรองหน้าจอที่ต้องการแสดง (ไม่รวมหน้าที่ซ่อน)
    const visibleScreens = screens.filter(s => !s.hideTabBar);

    return (
        <Tab.Navigator
            initialRouteName={initialRouteName}
            tabBar={(props) => <CustomTabBar {...props} />}
            screenOptions={({ route }) => {
                const screen = visibleScreens.find(s => s.name === route.name);
                return {
                    headerShown: false,
                    tabBarHideOnKeyboard: true,
                    // สลับแท็บแบบเลื่อนจางนุ่มๆ แทนการตัดภาพทันที
                    animation: 'shift',
                    // แท็บที่ไม่ได้เปิดอยู่หยุดวาดใหม่ ลดการกระตุกตอนสลับ
                    freezeOnBlur: true,
                    ...(screen ? { __screenConfig: screen } as any : {}),
                };
            }}
        >
            {visibleScreens.map((screen) => (
                <Tab.Screen
                    key={screen.name}
                    name={screen.name}
                    component={screen.component}
                    options={{ __screenConfig: screen } as any}
                />
            ))}
        </Tab.Navigator>
    );
}

const styles = StyleSheet.create({
    // ยังเว้นขอบซ้ายขวาไว้ ไม่กินเต็มความกว้างจอ
    tabBarWrapper: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: scale(16),
        backgroundColor: 'transparent',
    },
    // ชนขอบล่างพอดี จึงมนเฉพาะมุมบน ส่วนมุมล่างตัดตรง
    tabBar: {
        flexDirection: 'row',
        backgroundColor: '#ffffff',
        borderTopLeftRadius: scale(24),
        borderTopRightRadius: scale(24),
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
        paddingTop: verticalScale(6),
        paddingHorizontal: scale(6),
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 }, // เงาทอดขึ้นบน
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 12,
        alignItems: 'flex-end', // ให้ปุ่มปกติอยู่ชิดล่าง
    },
    tabItem: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: verticalScale(2),
    },
    // สไตล์ปุ่มตรงกลาง
    centerTabItem: {
        flex: 1.2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    centerButton: {
        width: scale(52),
        height: scale(52),
        borderRadius: scale(26),
        backgroundColor: theme.colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: verticalScale(-24), // ดันปุ่มขึ้นไปให้ลอยพ้นแถบ
        shadowColor: theme.colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 10,
        borderWidth: 3,
        borderColor: '#ffffff', // ขอบขาวตัดกับปุ่ม
    },
    iconWrapper: {
        width: scale(34),
        height: scale(34),
        aspectRatio: 1, // บังคับให้เป็นจัตุรัสเป๊ะๆ
        borderRadius: 999,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: verticalScale(1),
        overflow: 'hidden', // กันสีพื้นหลังรั่วออกมาตอนสลับ
    },
    iconWrapperActive: {
        // ไม่มีพื้นหลังแล้ว สถานะ active ดูจากสีไอคอนและป้ายที่เป็นเขียวหนาแทน
    },
    tabLabel: {
        fontSize: fontScale(10),
        lineHeight: fontScale(13), // ล็อกไว้ ไม่ให้ lineHeight อัตโนมัติดันแถบให้สูง
        fontWeight: '600',
        letterSpacing: 0.2,
    },
    tabLabelActive: {
        color: theme.colors.primary,
        fontWeight: '700',
    },
    tabLabelInactive: {
        color: '#B0B8C1',
    },
});
