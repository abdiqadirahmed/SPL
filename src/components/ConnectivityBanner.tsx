import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, Animated, Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { BlurView } from 'expo-blur';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function ConnectivityBanner() {
  const [isConnected, setIsConnected] = useState<boolean | null>(true);
  const [showBackOnline, setShowBackOnline] = useState(false);
  const translateY = React.useRef(new Animated.Value(-100)).current;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const currentStatus = state.isConnected;
      
      if (isConnected === false && currentStatus === true) {
        // Transition from offline to online
        setShowBackOnline(true);
        setTimeout(() => setShowBackOnline(false), 3000);
      }
      
      setIsConnected(currentStatus);
    });

    return () => unsubscribe();
  }, [isConnected]);

  useEffect(() => {
    const shouldShow = isConnected === false || showBackOnline;
    Animated.spring(translateY, {
      toValue: shouldShow ? insets.top + 10 : -100,
      useNativeDriver: true,
      tension: 50,
      friction: 8,
    }).start();
  }, [isConnected, showBackOnline, insets.top]);

  if (isConnected === true && !showBackOnline) {
      // Allow animation to finish before potentially returning null
      // But for simplicity in React Native, we can just keep it rendered but hidden at -100
  }

  return (
    <Animated.View 
        style={[
            styles.container, 
            { transform: [{ translateY }] }
        ]}
    >
      <BlurView intensity={90} tint={showBackOnline ? 'light' : 'dark'} style={styles.banner}>
        <View style={[styles.content, showBackOnline && styles.contentOnline]}>
          <IconSymbol 
            name={showBackOnline ? "wifi" : "wifi.slash"} 
            size={18} 
            color={showBackOnline ? "#10B981" : "#FFF"} 
          />
          <Text style={[styles.text, showBackOnline && styles.textOnline]}>
            {showBackOnline ? 'Back Online' : 'Currently Offline'}
          </Text>
        </View>
      </BlurView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    zIndex: 9999,
  },
  banner: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  contentOnline: {
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
  text: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 8,
  },
  textOnline: {
    color: '#10B981',
  },
});
