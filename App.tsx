
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GlobalProvider } from './context/global-provider';
import { LanguageProvider } from './context/language-provider';
import { FodderCartProvider } from './context/fodder-cart-provider';
import AppNavigator from './navigation/AppNavigator';

export default function App() {
    return (
        <SafeAreaProvider>
            <LanguageProvider>
                <GlobalProvider>
                    <FodderCartProvider>
                        <AppNavigator />
                        <StatusBar style="dark" backgroundColor="#fff" translucent={false} />
                    </FodderCartProvider>
                </GlobalProvider>
            </LanguageProvider>
        </SafeAreaProvider>
    );
}