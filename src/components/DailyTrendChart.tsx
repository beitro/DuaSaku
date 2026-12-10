import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Polyline } from 'react-native-svg';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { COLORS, MOTION } from '../theme/tokens';
import { ID_MONTHS_SHORT } from '../utils/format';

interface DailyTrendChartProps {
  month: string;
  dailyValues: number[];
  accentColor: string;
}

function formatAxisCompact(n: number): string {
  if (n <= 0) return '0';
  if (n >= 1_000_000) {
    const val = n / 1_000_000;
    return `${Number.isInteger(val) ? val : val.toFixed(1).replace('.', ',')}jt`;
  }
  if (n >= 1_000) {
    return `${Math.round(n / 1_000)}rb`;
  }
  return String(Math.round(n));
}

export function DailyTrendChart({
  month,
  dailyValues,
  accentColor,
}: DailyTrendChartProps): React.JSX.Element {
  const reduceMotion = useReduceMotion();
  const [containerWidth, setContainerWidth] = useState(300);

  const opacityAnim = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const translateYAnim = useRef(new Animated.Value(reduceMotion ? 0 : 8)).current;

  const signature = `${month}|${dailyValues.join(',')}`;

  useEffect(() => {
    if (reduceMotion) {
      opacityAnim.setValue(1);
      translateYAnim.setValue(0);
      return;
    }
    opacityAnim.setValue(0);
    translateYAnim.setValue(8);
    Animated.timing(opacityAnim, {
      toValue: 1,
      duration: 240,
      useNativeDriver: true,
    }).start();
    Animated.spring(translateYAnim, {
      toValue: 0,
      ...MOTION.easing.springFluid,
    }).start();
  }, [signature, reduceMotion, opacityAnim, translateYAnim]);

  const monthIdx = Number(month.split('-')[1] || '1') - 1;
  const monthShort = ID_MONTHS_SHORT[monthIdx] || '';

  const chartHeight = 148;
  const padLeft = 44;
  const padRight = 10;
  const padTop = 12;
  const padBottom = 24;
  const plotW = Math.max(120, containerWidth - padLeft - padRight);
  const plotH = chartHeight - padTop - padBottom;

  const { maxVal, midVal, points, areaPoints, coords } = useMemo(() => {
    const rawMax = Math.max(0, ...dailyValues);
    const niceMax = rawMax > 0 ? Math.ceil(rawMax / 1000) * 1000 : 1000;
    const count = Math.max(1, dailyValues.length);
    const stepX = count > 1 ? plotW / (count - 1) : plotW;

    const pts = dailyValues.map((v, i) => {
      const x = padLeft + i * stepX;
      const ratio = niceMax > 0 ? v / niceMax : 0;
      const y = padTop + plotH - ratio * plotH;
      return { x, y, value: v, day: i + 1 };
    });

    const lineStr = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const baseY = (padTop + plotH).toFixed(1);
    const firstX = pts[0]?.x.toFixed(1) ?? String(padLeft);
    const lastX = pts[pts.length - 1]?.x.toFixed(1) ?? String(padLeft + plotW);
    const areaStr = pts.length > 0 ? `${firstX},${baseY} ${lineStr} ${lastX},${baseY}` : '';

    return {
      maxVal: rawMax > 0 ? niceMax : 0,
      midVal: rawMax > 0 ? niceMax / 2 : 0,
      points: lineStr,
      areaPoints: areaStr,
      coords: pts,
    };
  }, [dailyValues, plotH, plotW]);

  const xTicks = [1, 8, 15, 22, 29].filter((d) => d <= dailyValues.length);

  const activeDaysCount = dailyValues.filter((v) => v > 0).length;

  return (
    <Animated.View
      accessible={true}
      accessibilityLabel={`Grafik tren harian bulan ${monthShort}, ${activeDaysCount} hari bertransaksi, puncak harian ${formatAxisCompact(maxVal)}`}
      style={[
        styles.wrap,
        { opacity: opacityAnim, transform: [{ translateY: translateYAnim }] },
      ]}
      onLayout={(e) => {
        const w = Math.round(e.nativeEvent.layout.width);
        if (w > 0 && w !== containerWidth) {
          setContainerWidth(w);
        }
      }}
    >
      <Svg width={containerWidth} height={chartHeight}>
        {/* Horizontal Gridlines */}
        {[0, 0.5, 1].map((ratio) => {
          const y = padTop + plotH * (1 - ratio);
          return (
            <Line
              key={ratio}
              x1={padLeft}
              y1={y}
              x2={padLeft + plotW}
              y2={y}
              stroke={COLORS.border}
              strokeWidth={1}
              strokeDasharray={ratio === 0 ? undefined : '3,3'}
            />
          );
        })}

        {/* Vertical Axis Line */}
        <Line
          x1={padLeft}
          y1={padTop}
          x2={padLeft}
          y2={padTop + plotH}
          stroke={COLORS.borderStrong}
          strokeWidth={1}
        />

        {/* Soft Area Fill */}
        {areaPoints.length > 0 && (
          <Polygon points={areaPoints} fill={accentColor} fillOpacity={0.12} />
        )}

        {/* Line */}
        {points.length > 0 && (
          <Polyline
            points={points}
            fill="none"
            stroke={accentColor}
            strokeWidth={2.2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Data Dots */}
        {coords.map((pt) => (
          <Circle
            key={pt.day}
            cx={pt.x}
            cy={pt.y}
            r={pt.value > 0 ? 3.5 : 2}
            fill={pt.value > 0 ? accentColor : COLORS.borderStrong}
            stroke={pt.value > 0 ? COLORS.surface : 'none'}
            strokeWidth={pt.value > 0 ? 1.2 : 0}
          />
        ))}
      </Svg>

      {/* Y-Axis Labels */}
      <Text style={[styles.yLabel, { top: padTop - 6 }]}>{formatAxisCompact(maxVal)}</Text>
      <Text style={[styles.yLabel, { top: padTop + plotH / 2 - 6 }]}>
        {formatAxisCompact(midVal)}
      </Text>
      <Text style={[styles.yLabel, { top: padTop + plotH - 6 }]}>0</Text>

      {/* X-Axis Labels */}
      <View style={[styles.xRow, { left: padLeft, width: plotW }]}>
        {xTicks.map((day) => {
          const pctLeft =
            dailyValues.length > 1 ? ((day - 1) / (dailyValues.length - 1)) * 100 : 0;
          return (
            <Text
              key={day}
              style={[
                styles.xLabel,
                {
                  left: `${pctLeft}%`,
                  transform: [{ translateX: day === 1 ? 0 : -10 }],
                },
              ]}
            >
              {day === 1 ? `1 ${monthShort}` : String(day)}
            </Text>
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    position: 'relative',
    marginTop: 4,
  },
  yLabel: {
    position: 'absolute',
    left: 0,
    width: 38,
    textAlign: 'right',
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textMuted,
    fontVariant: ['tabular-nums'],
  },
  xRow: {
    position: 'absolute',
    bottom: 2,
    height: 16,
  },
  xLabel: {
    position: 'absolute',
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textMuted,
    fontVariant: ['tabular-nums'],
  },
});
