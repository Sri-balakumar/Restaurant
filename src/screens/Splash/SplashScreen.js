import React, { useEffect, useState } from 'react';
import { View, Image, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as Font from 'expo-font';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, FONT_FAMILY } from '@constants/theme';
import { useAuthStore } from '@stores/auth';
import Constants from 'expo-constants'
import { getConfig } from '@utils/config';
import { useCurrencyStore } from '@stores/currency';
import * as deviceApi from '@api/services/deviceApi';
import { getDeviceName } from '@utils/deviceInfo';
import { showToastMessage } from '@components/Toast';

const SplashScreen = () => {
    const navigation = useNavigation();
    const [fontsLoaded, setFontsLoaded] = useState(false);
    const setLoggedInUser = useAuthStore(state => state.login);
    const setCurrency = useCurrencyStore((state) => state.setCurrency); // Function to set currency in currency store

    useEffect(() => {
        // Get app name and config based on app name
        const appName = Constants.expoConfig.name;
        const config = getConfig(appName);

        // Set currency based on package name from config
        setCurrency(config.packageName);

        // Load custom fonts
        async function loadFonts() {
            await Font.loadAsync({
                'Urbanist-Black': require('@assets/fonts/Urbanist/Urbanist-Black.ttf'),
                'Urbanist-Bold': require('@assets/fonts/Urbanist/Urbanist-Bold.ttf'),
                'Urbanist-ExtraBold': require('@assets/fonts/Urbanist/Urbanist-ExtraBold.ttf'),
                'Urbanist-ExtraLight': require('@assets/fonts/Urbanist/Urbanist-ExtraLight.ttf'),
                'Urbanist-Light': require('@assets/fonts/Urbanist/Urbanist-Light.ttf'),
                'Urbanist-Medium': require('@assets/fonts/Urbanist/Urbanist-Medium.ttf'),
                'Urbanist-Regular': require('@assets/fonts/Urbanist/Urbanist-Regular.ttf'),
                'Urbanist-SemiBold': require('@assets/fonts/Urbanist/Urbanist-SemiBold.ttf'),
                'Urbanist-Thin': require('@assets/fonts/Urbanist/Urbanist-Thin.ttf'),
            });
            setFontsLoaded(true);
        }
        loadFonts();
    }, []);

    useEffect(() => {
        async function checkUserData() {
            // Step 1: Check if device config exists in AsyncStorage
            const pairs = await AsyncStorage.multiGet([
                'device_uuid',
                'device_server_url',
                'device_db_name',
                'device_registered',
            ]);
            const deviceUuid = pairs[0][1];
            const deviceServerUrl = pairs[1][1];
            const deviceDbName = pairs[2][1];
            const deviceRegistered = pairs[3][1];

            // First launch, never finished registration, or the old 'skipped'
            // value (no longer supported) → Device Setup.
            if (!deviceServerUrl || !deviceDbName || deviceRegistered !== 'true') {
                navigation.reset({ index: 0, routes: [{ name: 'DeviceSetup' }] });
                return;
            }

            // Step 2: heartbeat + status gate. A blocked or deactivated device is
            // sent back to Device Setup. Bounded by 6 s; offline → proceed.
            if (deviceUuid) {
                try {
                    const initRes = await Promise.race([
                        deviceApi.initDevice({
                            baseUrl: deviceServerUrl,
                            databaseName: deviceDbName,
                            deviceId: deviceUuid,
                            deviceName: getDeviceName(),
                        }),
                        new Promise((resolve) => setTimeout(() => resolve(null), 6000)),
                    ]);
                    const status = initRes?.status;
                    if (status === 'blocked' || status === 'deactivated') {
                        try { await AsyncStorage.removeItem('device_registered'); } catch (_) {}
                        showToastMessage(
                            status === 'blocked'
                                ? `Device blocked (Serial ${initRes?.serial_no || '—'}). Contact your administrator.`
                                : "This device's session ended. Please register it again."
                        );
                        navigation.reset({ index: 0, routes: [{ name: 'DeviceSetup' }] });
                        return;
                    }
                } catch (_) {
                    // Server unreachable — can't verify status, proceed as normal.
                }
            }

            // Step 3: device approved — restore user session if any, else Login
            let userData = null;
            try {
                const storedUserData = await AsyncStorage.getItem('userData');
                if (storedUserData) userData = JSON.parse(storedUserData);
            } catch (_) {
                userData = null;
            }
            if (userData) {
                if (userData?.session_id) {
                    await AsyncStorage.setItem('odoo_session_id', userData.session_id);
                }
                setLoggedInUser(userData);
                navigation.reset({ index: 0, routes: [{ name: 'AppNavigator' }] });
            } else {
                navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
            }
        }
        if (fontsLoaded) {
            checkUserData();
        }
    }, [fontsLoaded, navigation]);

    if (!fontsLoaded) {
        return null;
    }

    return (
        <View style={styles.container}>
            <Image
                source={require('@assets/images/Splash/splash.png')}
                style={styles.image}
                resizeMode="contain"
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    versionText: {
        position: 'absolute',
        bottom: 30,
        fontSize: 16,
        marginTop: 20,
        color: COLORS.primaryThemeColor,
        fontFamily: FONT_FAMILY.urbanistBold,
    },
});

export default SplashScreen;
