import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { formatDate, type Countdown } from '../core';
import { describeCount } from './describeCount';
import { useTheme } from './theme';

/** 最上面那張大日曆紙：離今天最近的倒數日。 */
export function CalendarPage({ countdown, onEdit }: { countdown: Countdown; onEdit: () => void }) {
  const theme = useTheme();
  const { event, status, days, targetDate } = countdown;
  const width = usePageWidth();
  // 數字越多位就縮越小，五位數也放得進日曆紙
  const numberSize = Math.min(168, (width - 148) / (String(days).length * 0.63));
  const date = `${formatDate(targetDate)}${event.repeatsYearly ? '，每年' : ''}`;

  return (
    <Page onPress={onEdit} label={`${event.title}，${describeCount(countdown)}，${date}`} hint="修改">
      <Text style={[styles.title, { color: theme.ink }]}>{event.title}</Text>
      {status === 'today' ? (
        <Text style={[styles.today, { color: theme.accent }]} maxFontSizeMultiplier={1.2}>
          就是今天
        </Text>
      ) : (
        <View style={styles.count}>
          <Text style={[styles.unit, { color: theme.soft }]} maxFontSizeMultiplier={1.2}>
            {status === 'past' ? '已經過了' : '還有'}
          </Text>
          <Text
            style={[
              styles.number,
              { color: theme.accent, fontSize: numberSize, lineHeight: numberSize },
              { letterSpacing: -numberSize * 0.03 },
            ]}
            maxFontSizeMultiplier={1}
          >
            {days}
          </Text>
          <Text style={[styles.unit, { color: theme.soft }]} maxFontSizeMultiplier={1.2}>
            天
          </Text>
        </View>
      )}
      <View style={[styles.divider, { backgroundColor: theme.line }]} />
      <Text style={[styles.date, { color: theme.soft }]}>{date}</Text>
    </Page>
  );
}

/** 還沒有任何倒數日時，日曆紙就是「新增」按鈕。 */
export function EmptyPage({ onAdd }: { onAdd: () => void }) {
  const theme = useTheme();
  return (
    <Page onPress={onAdd} label="在等哪一天？點這裡加第一個倒數日">
      <View style={styles.empty}>
        <Text style={[styles.emptyTitle, { color: theme.ink }]}>在等哪一天？</Text>
        <Text style={[styles.date, { color: theme.soft }]}>點這裡加第一個倒數日</Text>
      </View>
    </Page>
  );
}

const usePageWidth = () => Math.min(360, useWindowDimensions().width - 40);

interface PageProps {
  onPress: () => void;
  label: string;
  hint?: string;
  children: ReactNode;
}

function Page({ onPress, label, hint, children }: PageProps) {
  const theme = useTheme();
  const width = usePageWidth();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.stack,
        { width, opacity: pressed ? 0.85 : 1, boxShadow: `0px 14px 26px ${theme.shadow}` },
      ]}
    >
      {/* 下面還疊著兩張紙 */}
      <View style={[styles.sheet, styles.lowerSheet, { backgroundColor: theme.sheets[1] }]} />
      <View style={[styles.sheet, styles.upperSheet, { backgroundColor: theme.sheets[0] }]} />
      <View style={[styles.band, { backgroundColor: theme.band }]} />
      <View style={[styles.page, { backgroundColor: theme.paper }]}>
        <Perforation width={width} color={theme.line} />
        {children}
      </View>
    </Pressable>
  );
}

/** 撕下日曆紙的那條虛線。iPhone 不支援只畫一邊的虛線邊框，所以用一段一段的短線排出來。 */
function Perforation({ width, color }: { width: number; color: string }) {
  return (
    <View style={styles.perforation}>
      {Array.from({ length: Math.ceil(width / 6.5) }, (_, index) => (
        <View key={index} style={[styles.dash, { backgroundColor: color }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { alignSelf: 'center', marginTop: 42, borderRadius: 8 },
  sheet: { position: 'absolute', height: 24, borderRadius: 9 },
  upperSheet: { bottom: -5, left: 5, right: 5 },
  lowerSheet: { bottom: -10, left: 9, right: 9 },
  band: { height: 30, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  page: {
    alignItems: 'center',
    paddingTop: 33,
    paddingBottom: 25,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 9,
    borderBottomRightRadius: 9,
  },
  perforation: {
    position: 'absolute',
    top: 7,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 2.5,
    overflow: 'hidden',
  },
  dash: { width: 4, height: 1.2 },
  title: { fontSize: 22, fontWeight: '600', lineHeight: 30, textAlign: 'center' },
  count: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 8,
    marginTop: 5,
  },
  number: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  unit: { fontSize: 18 },
  today: { paddingTop: 40, paddingBottom: 24, fontSize: 52, fontWeight: '800', lineHeight: 64 },
  divider: { alignSelf: 'stretch', height: 1, marginTop: 17, marginBottom: 19, marginHorizontal: 6 },
  date: { fontSize: 15, lineHeight: 22, textAlign: 'center' },
  empty: { alignItems: 'center', gap: 8, paddingTop: 46, paddingBottom: 56 },
  emptyTitle: { fontSize: 30, fontWeight: '600', lineHeight: 40 },
});
