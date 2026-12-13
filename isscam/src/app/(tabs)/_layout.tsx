import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/tabs';
import { Platform, type ColorValue } from 'react-native';
import { colors } from '../../lib/theme';

type TabIcon = React.ComponentProps<typeof Ionicons>['name'];

const icon = (on: TabIcon, off: TabIcon) =>
  ({ color, focused }: { color: ColorValue; focused: boolean }) => <Ionicons name={focused ? on : off} size={24} color={color as string} />;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700', lineHeight: 16 },
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: colors.border,
          height: Platform.OS === 'ios' ? 88 : 72,
          paddingTop: 8,
          paddingBottom: Platform.OS === 'ios' ? 28 : 10,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Check', tabBarIcon: icon('shield-checkmark', 'shield-checkmark-outline') }} />
      <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: icon('time', 'time-outline') }} />
      <Tabs.Screen name="report" options={{ title: 'Report', tabBarIcon: icon('megaphone', 'megaphone-outline') }} />
      <Tabs.Screen name="learn" options={{ title: 'Learn', tabBarIcon: icon('school', 'school-outline') }} />
    </Tabs>
  );
}
