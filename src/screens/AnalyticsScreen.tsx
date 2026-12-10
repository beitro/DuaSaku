import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDuaSaku } from '../context/DuaSakuContext';
import { DailyTrendChart } from '../components/DailyTrendChart';
import { DashboardHero } from '../components/DashboardHero';
import { DonutChart, type DonutSlice } from '../components/DonutChart';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { COLORS, MOTION, RADII, SHADOWS, SPACING } from '../theme/tokens';
import type { TransactionType } from '../types';
import {
  formatMonthLabel,
  formatRp,
  formatShortDateId,
  getLocalTzOffset,
} from '../utils/format';
import { triggerHapticLight, triggerHapticSelection } from '../utils/haptics';

const CHART_PALETTE = [
  '#C86446',
  '#4D7353',
  '#D08E35',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#14B8A6',
  '#64748B',
] as const;

function formatCompactChartTotal(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) {
    return `Rp ${(n / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    return `Rp ${(n / 1_000_000).toFixed(2).replace('.', ',')} jt`;
  }
  return formatRp(n);
}

function getDaysInMonth(monthKey: string): number {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return 30;
  return new Date(y, m, 0).getDate();
}

interface AnimatedProgressBarProps {
  percent: number;
  color: string;
}

function AnimatedProgressBar({ percent, color }: AnimatedProgressBarProps): React.JSX.Element {
  const reduceMotion = useReduceMotion();
  const clamped = Math.min(100, Math.max(2, Math.round(percent)));
  const anim = useRef(new Animated.Value(reduceMotion ? clamped : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      anim.setValue(clamped);
      return;
    }
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: clamped,
      duration: 460,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [clamped, reduceMotion, anim]);

  const widthInterpolated = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.track}>
      <Animated.View
        style={[
          styles.fill,
          { width: widthInterpolated, backgroundColor: color },
        ]}
      />
    </View>
  );
}

export function AnalyticsScreen(): React.JSX.Element {
  const { selectedMonth, analytics, transactions } = useDuaSaku();
  const [chartType, setChartType] = useState<TransactionType>('expense');
  const [focusedCategoryId, setFocusedCategoryId] = useState<string | null>(null);
  const [detailCategoryId, setDetailCategoryId] = useState<string | null>(null);
  const [detailSort, setDetailSort] = useState<'amount' | 'date'>('amount');

  const reduceMotion = useReduceMotion();
  const detailOpacity = useRef(new Animated.Value(1)).current;
  const detailTranslateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!detailCategoryId) return;
    if (reduceMotion) {
      detailOpacity.setValue(1);
      detailTranslateY.setValue(0);
    } else {
      detailOpacity.setValue(0);
      detailTranslateY.setValue(10);
      Animated.timing(detailOpacity, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      Animated.spring(detailTranslateY, {
        toValue: 0,
        ...MOTION.easing.springFluid,
      }).start();
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setDetailCategoryId(null);
      return true;
    });
    return () => sub.remove();
  }, [detailCategoryId, reduceMotion, detailOpacity, detailTranslateY]);

  const totals = analytics?.totals ?? {
    totalIncome: 0,
    totalExpense: 0,
    netBalance: 0,
    savingsRate: 0,
    transactionCount: 0,
  };

  const activeTotal = chartType === 'expense' ? totals.totalExpense : totals.totalIncome;

  const { chartSlices, legendItems, rankedCategories } = useMemo(() => {
    const categories = analytics?.byCategory ?? [];
    const items = categories
      .map((cat, idx) => {
        const value = chartType === 'expense' ? cat.expense : cat.income;
        const rawPct = chartType === 'expense' ? cat.expensePercent : cat.incomePercent;
        const percent =
          activeTotal > 0 ? (rawPct > 0 ? rawPct : (value / activeTotal) * 100) : 0;
        const color = cat.color || CHART_PALETTE[idx % CHART_PALETTE.length];
        return {
          ...cat,
          value,
          percent,
          sliceColor: color,
        };
      })
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);

    const usedColors = new Set<string>();
    const coloredItems = items.map((item, idx) => {
      let c = item.sliceColor;
      if (usedColors.has(c)) {
        c = CHART_PALETTE.find((p) => !usedColors.has(p)) ?? CHART_PALETTE[idx % CHART_PALETTE.length];
      }
      usedColors.add(c);
      return { ...item, sliceColor: c };
    });

    const slices: DonutSlice[] = coloredItems.map((item) => ({
      key: item.categoryId,
      label: item.categoryName,
      value: item.value,
      percent: item.percent,
      color: item.sliceColor,
    }));

    let legend: DonutSlice[] = [];
    if (slices.length <= 5) {
      legend = slices;
    } else {
      const top4 = slices.slice(0, 4);
      const rest = slices.slice(4);
      const otherValue = rest.reduce((sum, s) => sum + s.value, 0);
      const otherPercent = rest.reduce((sum, s) => sum + s.percent, 0);
      legend = [
        ...top4,
        {
          key: 'other',
          label: 'Lainnya',
          value: otherValue,
          percent: otherPercent,
          color: '#76675D',
        },
      ];
    }

    return {
      chartSlices: slices,
      legendItems: legend,
      rankedCategories: coloredItems,
    };
  }, [analytics?.byCategory, activeTotal, chartType]);

  const detailCategory = useMemo(
    () => rankedCategories.find((c) => c.categoryId === detailCategoryId) ?? null,
    [rankedCategories, detailCategoryId]
  );

  const { detailTransactions, dailySeries, detailTotal, daysInMonth } = useMemo(() => {
    const days = getDaysInMonth(selectedMonth);
    const daily = new Array<number>(days).fill(0);
    if (!detailCategoryId) {
      return { detailTransactions: [], dailySeries: daily, detailTotal: 0, daysInMonth: days };
    }

    const tzOffsetMin = getLocalTzOffset();
    const filtered = transactions.filter(
      (tx) => tx.categoryId === detailCategoryId && tx.type === chartType
    );

    let sum = 0;
    for (const tx of filtered) {
      sum += Number(tx.amount) || 0;
      const localDate = new Date(new Date(tx.occurredAt).getTime() + tzOffsetMin * 60_000);
      const dayOfMonth = localDate.getUTCDate();
      if (dayOfMonth >= 1 && dayOfMonth <= days) {
        daily[dayOfMonth - 1] += Number(tx.amount) || 0;
      }
    }

    const sorted = [...filtered].sort((a, b) => {
      if (detailSort === 'amount') {
        return Number(b.amount) - Number(a.amount);
      }
      return new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime();
    });

    return {
      detailTransactions: sorted,
      dailySeries: daily,
      detailTotal: sum,
      daysInMonth: days,
    };
  }, [detailCategoryId, selectedMonth, transactions, chartType, detailSort]);

  const handleToggleType = (nextType: TransactionType) => {
    if (chartType === nextType) return;
    triggerHapticSelection();
    setFocusedCategoryId(null);
    setDetailCategoryId(null);
    setChartType(nextType);
  };

  const handleSelectLegend = (categoryId: string) => {
    if (categoryId === 'other') return;
    triggerHapticSelection();
    setFocusedCategoryId((prev) => (prev === categoryId ? null : categoryId));
  };

  const handleOpenDetail = (categoryId: string) => {
    triggerHapticLight();
    setDetailCategoryId(categoryId);
  };

  if (detailCategory) {
    const avgPerDay = Math.round(detailTotal / Math.max(1, daysInMonth));
    const accent = detailCategory.sliceColor;

    return (
      <Animated.View
        style={[
          styles.container,
          { opacity: detailOpacity, transform: [{ translateY: detailTranslateY }] },
        ]}
        testID="analytics-detail-screen"
      >
        {/* Detail Header */}
        <View style={styles.detailHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => {
              triggerHapticSelection();
              setDetailCategoryId(null);
            }}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke ringkasan grafik"
            testID="analytics-detail-back"
          >
            <Text style={styles.backBtnText}>‹ Kembali</Text>
          </TouchableOpacity>
          <View style={styles.detailTitleWrap}>
            <Text style={styles.detailTitle} numberOfLines={1}>
              {detailCategory.icon} {detailCategory.categoryName}
            </Text>
          </View>
          <View style={styles.monthPill}>
            <Text style={styles.monthPillText}>{formatMonthLabel(selectedMonth)}</Text>
          </View>
        </View>

        {/* Daily Trend Card */}
        <View style={styles.chartCard} testID="analytics-detail-chart-card">
          <View style={styles.detailKpiRow}>
            <View>
              <Text style={styles.detailKpiLabel}>Total {chartType === 'expense' ? 'Keluar' : 'Masuk'}</Text>
              <Text
                style={
                  chartType === 'expense' ? styles.detailTotalExpense : styles.detailTotalIncome
                }
              >
                {formatRp(detailTotal)}
              </Text>
            </View>
            <View style={styles.detailKpiRight}>
              <Text style={styles.detailKpiLabel}>Rata-rata / hari</Text>
              <Text style={styles.detailAvgText}>{formatRp(avgPerDay)}</Text>
            </View>
          </View>

          <DailyTrendChart
            month={selectedMonth}
            dailyValues={dailySeries}
            accentColor={accent}
          />
        </View>

        {/* Sort Header */}
        <View style={styles.detailListHeader}>
          <Text style={styles.sectionTitleNoMargin}>
            {chartType === 'expense' ? 'Pengeluaran' : 'Masuk ke Saku'} ({detailTransactions.length})
          </Text>
          <View style={styles.sortPillWrap}>
            <TouchableOpacity
              style={[styles.sortBtn, detailSort === 'amount' && styles.sortBtnActive]}
              onPress={() => {
                if (detailSort !== 'amount') {
                  triggerHapticSelection();
                  setDetailSort('amount');
                }
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: detailSort === 'amount' }}
              accessibilityLabel="Urutkan dari nominal terbesar"
              testID="analytics-sort-amount"
            >
              <Text style={[styles.sortText, detailSort === 'amount' && styles.sortTextActive]}>
                Terbesar
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sortBtn, detailSort === 'date' && styles.sortBtnActive]}
              onPress={() => {
                if (detailSort !== 'date') {
                  triggerHapticSelection();
                  setDetailSort('date');
                }
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: detailSort === 'date' }}
              accessibilityLabel="Urutkan dari tanggal terbaru"
              testID="analytics-sort-date"
            >
              <Text style={[styles.sortText, detailSort === 'date' && styles.sortTextActive]}>
                Terbaru
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Individual Transactions */}
        {detailTransactions.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.mutedText}>Belum ada transaksi pada kategori ini di bulan terpilih.</Text>
          </View>
        ) : (
          detailTransactions.map((tx) => {
            const pct = detailTotal > 0 ? (Number(tx.amount) / detailTotal) * 100 : 0;
            return (
              <View key={tx.id} style={styles.card} testID={`analytics-detail-tx-${tx.id}`}>
                <View style={styles.rowBetween}>
                  <View style={styles.catLeft}>
                    <View style={[styles.catIconCircle, { backgroundColor: `${accent}22` }]}>
                      <Text style={styles.catIconText}>{detailCategory.icon}</Text>
                    </View>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {tx.note || detailCategory.categoryName}
                    </Text>
                  </View>
                  <Text
                    style={
                      chartType === 'expense' ? styles.expenseAmountText : styles.incomeAmountText
                    }
                  >
                    {formatRp(tx.amount)}
                  </Text>
                </View>

                <AnimatedProgressBar percent={pct} color={accent} />

                <View style={styles.rowBetween}>
                  <Text style={styles.mutedText}>
                    {formatShortDateId(tx.occurredAt)} · {tx.partnerName}
                  </Text>
                  <Text style={styles.pctBadge}>{pct.toFixed(2)}%</Text>
                </View>
              </View>
            );
          })
        )}
      </Animated.View>
    );
  }

  return (
    <View style={styles.container} testID="analytics-screen">
      {/* Monthly Overview */}
      <DashboardHero kicker={`Analitik — ${formatMonthLabel(selectedMonth)}`}>
        <View style={styles.kpiGrid}>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiLabel}>Masuk ke Saku</Text>
            <Text style={styles.kpiIncome}>{formatRp(totals.totalIncome)}</Text>
          </View>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiLabel}>Pengeluaran</Text>
            <Text style={styles.kpiExpense}>{formatRp(totals.totalExpense)}</Text>
          </View>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiLabel}>Savings Rate</Text>
            <Text style={styles.kpiLight}>{Math.round(totals.savingsRate)}%</Text>
          </View>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiLabel}>Transaksi</Text>
            <Text style={styles.kpiLight}>{totals.transactionCount}x</Text>
          </View>
        </View>
      </DashboardHero>

      {/* Type Segmented Control: Pengeluaran vs Masuk ke Saku */}
      <View style={styles.segmentWrap} testID="analytics-type-toggle">
        <TouchableOpacity
          style={[
            styles.segmentBtn,
            chartType === 'expense' && styles.segmentExpenseActive,
          ]}
          onPress={() => handleToggleType('expense')}
          accessibilityRole="button"
          accessibilityState={{ selected: chartType === 'expense' }}
          testID="analytics-type-expense"
        >
          <Text
            style={[
              styles.segmentText,
              chartType === 'expense' && styles.segmentTextActive,
            ]}
          >
            Pengeluaran
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.segmentBtn,
            chartType === 'income' && styles.segmentIncomeActive,
          ]}
          onPress={() => handleToggleType('income')}
          accessibilityRole="button"
          accessibilityState={{ selected: chartType === 'income' }}
          testID="analytics-type-income"
        >
          <Text
            style={[
              styles.segmentText,
              chartType === 'income' && styles.segmentTextActive,
            ]}
          >
            Masuk ke Saku
          </Text>
        </TouchableOpacity>
      </View>

      {/* Donut Chart + Legend Card */}
      <View style={styles.chartCard} testID="analytics-donut-card">
        <View style={styles.chartRow}>
          <DonutChart
            slices={chartSlices}
            totalLabel={formatCompactChartTotal(activeTotal)}
            subLabel={chartType === 'expense' ? 'Total Keluar' : 'Total Masuk'}
            activeKey={focusedCategoryId}
          />

          <View style={styles.legendCol}>
            {legendItems.length === 0 ? (
              <Text style={styles.emptyLegendText}>
                Belum ada {chartType === 'expense' ? 'pengeluaran' : 'pemasukan'} di{' '}
                {formatMonthLabel(selectedMonth)}.
              </Text>
            ) : (
              legendItems.map((item) => {
                const isSelected = focusedCategoryId === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.legendRow, isSelected && styles.legendRowSelected]}
                    onPress={() => handleSelectLegend(item.key)}
                    activeOpacity={0.75}
                    disabled={item.key === 'other'}
                    hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected, disabled: item.key === 'other' }}
                    accessibilityLabel={`${item.label}, ${item.percent.toFixed(1)} persen`}
                  >
                    <View style={styles.legendLeft}>
                      <View
                        style={[
                          styles.legendRing,
                          { borderColor: item.color },
                        ]}
                      />
                      <Text style={styles.legendLabel} numberOfLines={1}>
                        {item.label}
                      </Text>
                    </View>
                    <Text style={styles.legendPct}>{item.percent.toFixed(1)}%</Text>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </View>
      </View>

      {/* Category Breakdown */}
      <Text style={styles.sectionTitle}>
        {chartType === 'expense'
          ? `Rincian Pengeluaran — ${formatMonthLabel(selectedMonth)}`
          : `Rincian Masuk ke Saku — ${formatMonthLabel(selectedMonth)}`}
      </Text>
      {rankedCategories.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.mutedText}>
            Belum ada data {chartType === 'expense' ? 'pengeluaran' : 'masuk ke saku'} pada bulan ini.
          </Text>
        </View>
      ) : (
        rankedCategories.map((cat) => {
          const isSelected = focusedCategoryId === cat.categoryId;
          return (
            <TouchableOpacity
              key={cat.categoryId}
              style={[styles.card, isSelected && styles.cardFocused]}
              onPress={() => handleOpenDetail(cat.categoryId)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`${cat.categoryName}, ${formatRp(cat.value)}, ${cat.percent.toFixed(1)} persen, ${cat.transactionCount} transaksi`}
              accessibilityHint="Ketuk untuk melihat tren harian dan daftar transaksi"
              testID={`analytics-cat-${cat.categoryId}`}
            >
              <View style={styles.rowBetween}>
                <View style={styles.catLeft}>
                  <View style={[styles.catIconCircle, { backgroundColor: `${cat.sliceColor}22` }]}>
                    <Text style={styles.catIconText}>{cat.icon}</Text>
                  </View>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {cat.categoryName}
                  </Text>
                </View>
                <Text
                  style={
                    chartType === 'expense' ? styles.expenseAmountText : styles.incomeAmountText
                  }
                >
                  {formatRp(cat.value)}
                </Text>
              </View>
              <AnimatedProgressBar percent={cat.percent} color={cat.sliceColor} />
              <View style={styles.rowBetween}>
                <Text style={styles.mutedText}>{cat.transactionCount} transaksi · Ketuk untuk detail ›</Text>
                <Text style={styles.pctBadge}>{cat.percent.toFixed(2)}%</Text>
              </View>
            </TouchableOpacity>
          );
        })
      )}

      {/* Partner Breakdown */}
      <Text style={styles.sectionTitle}>Kontribusi Pasangan</Text>
      {(analytics?.byPartner || []).map((partner) => (
        <View key={partner.partnerId} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>
              {partner.partnerName} ({partner.roleLabel})
            </Text>
            <Text style={styles.mutedText}>{partner.transactionCount} transaksi</Text>
          </View>
          <View style={styles.rowBetween}>
            <Text style={styles.incomeText}>
              Masuk ke Saku: {formatRp(partner.income)} ({Math.round(partner.incomePercent)}%)
            </Text>
            <Text style={styles.expenseText}>
              Keluar: {formatRp(partner.expense)} ({Math.round(partner.expensePercent)}%)
            </Text>
          </View>
          <Text style={styles.netText}>Kontribusi Bersih: {formatRp(partner.net)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
    gap: 8,
  },
  backBtn: {
    backgroundColor: COLORS.warmSand,
    borderRadius: RADII.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  detailTitleWrap: {
    flex: 1,
    alignItems: 'center',
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  monthPill: {
    backgroundColor: COLORS.terracottaSoft,
    borderRadius: RADII.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  monthPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.terracottaDark,
  },
  detailKpiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  detailKpiRight: {
    alignItems: 'flex-end',
  },
  detailKpiLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  detailTotalExpense: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.terracottaDark,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  detailTotalIncome: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.sageDark,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  detailAvgText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  detailListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    marginTop: SPACING.xs,
    gap: 8,
  },
  sectionTitleNoMargin: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  sortPillWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.warmSand,
    borderRadius: RADII.pill,
    padding: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sortBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: RADII.pill,
  },
  sortBtnActive: {
    backgroundColor: COLORS.heroCocoa,
  },
  sortText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  sortTextActive: {
    color: COLORS.white,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  kpiItem: {
    width: '46%',
  },
  kpiLabel: {
    fontSize: 11,
    color: COLORS.heroSubtle,
  },
  kpiIncome: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.heroIncome,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  kpiExpense: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.heroExpense,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  kpiLight: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textOnDark,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.warmSand,
    borderRadius: RADII.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 10,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentExpenseActive: {
    backgroundColor: COLORS.terracottaBtn,
    ...SHADOWS.card,
  },
  segmentIncomeActive: {
    backgroundColor: COLORS.sageBtn,
    ...SHADOWS.card,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  segmentTextActive: {
    color: COLORS.white,
  },
  chartCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  legendCol: {
    flex: 1,
    gap: 6,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    minHeight: 36,
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: RADII.sm,
  },
  legendRowSelected: {
    backgroundColor: COLORS.warmSand,
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  legendRing: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 3,
    backgroundColor: COLORS.surface,
  },
  legendLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
    flex: 1,
  },
  legendPct: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  emptyLegendText: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
    marginTop: SPACING.xs,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
    ...SHADOWS.card,
  },
  cardFocused: {
    borderColor: COLORS.terracotta,
    borderWidth: 1.5,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  catIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catIconText: {
    fontSize: 15,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  expenseAmountText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.terracottaDark,
    fontVariant: ['tabular-nums'],
  },
  incomeAmountText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.sageDark,
    fontVariant: ['tabular-nums'],
  },
  pctBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 8,
    backgroundColor: COLORS.warmSand,
    borderRadius: RADII.pill,
    overflow: 'hidden',
    marginBottom: 6,
  },
  fill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  incomeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.sageDark,
  },
  expenseText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.terracottaDark,
  },
  mutedText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  netText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
});
