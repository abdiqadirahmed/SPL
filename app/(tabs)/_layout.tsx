import { Tabs } from 'expo-router';
import React from 'react';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { BlurView } from 'expo-blur';
import { StyleSheet, View, Platform } from 'react-native';

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#7C3AED', 
        tabBarInactiveTintColor: '#6B7280', 
        tabBarStyle: {
           position: 'absolute',
           bottom: Platform.OS === 'ios' ? 25 : 15,
           left: 15,
           right: 15,
           elevation: 0,
           backgroundColor: 'transparent',
           borderTopWidth: 0,
           height: 60,
           paddingBottom: 0,
        },
        tabBarBackground: () => (
          <View style={{ 
            ...StyleSheet.absoluteFillObject, 
            overflow: 'hidden', 
            borderRadius: 30, 
            backgroundColor: 'rgba(255, 255, 255, 0.95)', 
            borderWidth: 1, 
            borderColor: 'rgba(255, 255, 255, 0.8)',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
          }}>
            <BlurView intensity={70} style={StyleSheet.absoluteFill} tint="light" />
          </View>
        ),
        tabBarItemStyle: {
          height: 60,
          justifyContent: 'center',
          alignItems: 'center',
        },
        tabBarIconStyle: {
          width: 48,
          height: 48,
        },
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarShowLabel: false,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Standings',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.iconContainer, focused && styles.iconContainerFocused]}>
              <IconSymbol size={26} name="list.number" color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="fixtures"
        options={{
          title: 'Fixtures',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.iconContainer, focused && styles.iconContainerFocused]}>
              <IconSymbol size={26} name="calendar" color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Stats',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.iconContainer, focused && styles.iconContainerFocused]}>
              <IconSymbol size={26} name="chart.bar.fill" color={color} />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainerFocused: {
    backgroundColor: 'rgba(124, 58, 237, 0.08)',
  }
});
