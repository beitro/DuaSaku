import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { COLORS } from '../theme/tokens';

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
  size?: number;
  strokeWidth?: number;
}

export function DonutChart({
  slices,
  totalLabel,
  subLabel,
  size = 152,
  strokeWidth = 22,
}: DonutChartProps): React.JSX.Element {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  const activeSlices = slices.filter((s) => s.value > 0);
  const totalValue = activeSlices.reduce((sum, s) => sum + s.value, 0);
  const gapPx = activeSlices.length > 1 ? 3 : 0;

  let cumulativeFraction = 0;

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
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
              const fraction = slice.value / totalValue;
              const rawArc = fraction * circumference;
              const visibleArc = Math.max(2, rawArc - gapPx);
              const dashOffset = -(cumulativeFraction * circumference);
              cumulativeFraction += fraction;

              return (
                <Circle
                  key={slice.key}
                  cx={center}
                  cy={center}
                  r={radius}
                  stroke={slice.color}
                  strokeWidth={strokeWidth}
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
    </View>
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
    width: '62%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTotal: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  centerSub: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginTop: 2,
    textAlign: 'center',
  },
});
