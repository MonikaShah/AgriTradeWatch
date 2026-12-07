import { Link, Stack } from 'expo-router';
import { StyleSheet, View, Text } from 'react-native';
import { useTranslation } from "@/hooks/useTranslation";

export default function NotFoundScreen() {
    const { t } = useTranslation();
    return (
        <>
            <Stack.Screen options={{ title: t.ui.oops }} />
            <View style={styles.container}>
                <Text style={styles.title}>{t.ui.pageNotFound}</Text>
                <Link href="/" style={styles.link}>
                    <Text style={styles.linkText}>{t.ui.goHome}</Text>
                </Link>
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    link: {
        marginTop: 15,
        paddingVertical: 15,
    },
    linkText: {
        fontSize: 14,
        color: '#2e78b7',
    },
});