import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { COLORS, MOTION } from '../theme/tokens';

export interface DonutSlice {
  key: string;
  label: string;
  value: number;
  percent: number;
  color: string;
}

interface DonutChartProps {
  slices: DonutSlice[];
  totalLabel: string;
  subLabel: string;
  activeKey?: string | null;
  size?: number;
  strokeWidth?: number;
}

export function DonutChart({
  slices,
  totalLabel,
  subLabel,
  activeKey = null,
  size = 156,
  strokeWidth = 22,
}: DonutChartProps): React.JSX.Element {
  const reduceMotion = useReduceMotion();
  const radius = (size - strokeWidth - 6) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  const activeSlices = useMemo(() => slices.filter((s) => s.value > 0), [slices]);
  const totalValue = useMemo(
    () => activeSlices.reduce((sum, s) => sum + s.value, 0),
    [activeSlices]
  );

  const sweepAnim = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const scaleAnim = useRef(new Animated.Value(reduceMotion ? 1 : 0.94)).current;
  const [sweepProgress, setSweepProgress] = useState(reduceMotion ? 1 : 0);

  const signature = useMemo(
    () => `${totalLabel}|${subLabel}|${activeSlices.map((s) => `${s.key}:${s.value}`).join(',')}`,
    [activeSlices, subLabel, totalLabel]
  );

  useEffect(() => {
    const listenerId = sweepAnim.addListener(({ value }) => {
      setSweepProgress(value);
    });

    if (reduceMotion) {
      sweepAnim.setValue(1);
      scaleAnim.setValue(1);
      setSweepProgress(1);
      return () => sweepAnim.removeListener(listenerId);
    }

    sweepAnim.setValue(0);
    scaleAnim.setValue(0.95);
    Animated.timing(sweepAnim, {
      toValue: 1,
      duration: 520,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    Animated.spring(scaleAnim, {
      toValue: 1,
      ...MOTION.easing.springFluid,
    }).start();

    return () => {
      sweepAnim.removeListener(listenerId);
    };
  }, [signature, reduceMotion, sweepAnim, scaleAnim]);

  const gapPx = activeSlices.length > 1 ? 3 : 0;
  let cumulativeFraction = 0;

  return (
    <Animated.View
      accessible={true}
      accessibilityLabel={`${subLabel} ${totalLabel}`}
      style={[
        styles.wrap,
        { width: size, height: size, transform: [{ scale: scaleAnim }] },
      ]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <G rotation={-90} origin={`${center}, ${center}`}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={COLORS.warmSand}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {totalValue > 0 &&
            activeSlices.map((slice) => {
              const fraction = (slice.value / totalValue) * sweepProgress;
              const rawArc = fraction * circumference;
              const visibleArc = Math.max(0, rawArc - (rawArc > gapPx + 2 ? gapPx : 0));
              const dashOffset = -(cumulativeFraction * circumference);
              cumulativeFraction += fraction;

              const isFocused = activeKey ? slice.key === activeKey : true;
              const isHighlighted = activeKey === slice.key;

              return (
                <Circle
                  key={slice.key}
                  cx={center}
                  cy={center}
                  r={radius}
                  stroke={slice.color}
                  strokeOpacity={isFocused ? 1 : 0.28}
                  strokeWidth={isHighlighted ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={`${visibleArc} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="butt"
                  fill="none"
                />
              );
            })}
        </G>
      </Svg>

      <View style={styles.centerContent} pointerEvents="none">
        <Text style={styles.centerTotal} numberOfLines={1} adjustsFontSizeToFit>
          {totalLabel}
        </Text>
        <Text style={styles.centerSub} numberOfLines={1}>
          {subLabel}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  centerContent: {
    position: 'absolute',
    width: '60%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTotal: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  centerSub: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginTop: 2,
    textAlign: 'center',
  },
});
