import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, View, ViewStyle } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useTheme } from '../lib/theme';

type ScreenTransitionProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

export default function ScreenTransition({ children, style }: ScreenTransitionProps) {
  const isFocused = useIsFocused();
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isFocused) {
      opacity.setValue(0.85);
      translateX.setValue(10);

      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(translateX, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isFocused, opacity, translateX]);

  return (
    <View style={[{ flex: 1, backgroundColor: colors.canvas }, style]}>
      <Animated.View style={{ flex: 1, opacity, transform: [{ translateX }] }}>
        {children}
      </Animated.View>
    </View>
  );
}
