import React, { useRef, useState } from 'react';
import { Animated, Pressable, StyleProp, StyleSheet, Text, TextStyle, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';

interface HoldToRescueButtonProps {
  label: string;
  holdingLabel?: string;
  duration?: number;
  onComplete: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  fillColor?: string;
}

export default function HoldToRescueButton({
  label,
  holdingLabel = 'Keep holding...',
  duration = 1500,
  onComplete,
  style,
  textStyle,
  fillColor = '#059669',
}: HoldToRescueButtonProps) {
  const progress = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const [holding, setHolding] = useState(false);
  const completedRef = useRef(false);
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  const handlePressIn = () => {
    completedRef.current = false;
    setHolding(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();

    animRef.current = Animated.timing(progress, {
      toValue: 1,
      duration,
      useNativeDriver: false,
    });

    animRef.current.start(({ finished }) => {
      if (finished && !completedRef.current) {
        completedRef.current = true;
        setHolding(false);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
        }).start();
        progress.setValue(0);
        onComplete();
      }
    });
  };

  const handlePressOut = () => {
    if (completedRef.current) return;
    setHolding(false);
    animRef.current?.stop();

    Animated.parallel([
      Animated.timing(progress, {
        toValue: 0,
        duration: 180,
        useNativeDriver: false,
      }),
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const fillWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[styles.base, style]}
        accessibilityRole="button"
        accessibilityHint={`Press and hold for ${duration / 1000} seconds to confirm`}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.fill,
            {
              width: fillWidth,
              backgroundColor: fillColor,
            },
          ]}
        />
        <Text style={[styles.label, textStyle, holding && styles.holdingLabel]}>
          {holding ? holdingLabel : label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#00F0D1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
  },
  label: {
    fontWeight: 'bold',
    color: '#000',
    zIndex: 1,
  },
  holdingLabel: {
    color: '#FFF',
  },
});
