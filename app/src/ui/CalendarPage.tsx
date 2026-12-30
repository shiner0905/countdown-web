import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { formatDate, type Countdown } from '../core';
import { numberFont, paperInk, useTheme } from './theme';

/** 最上面那張大日曆紙：離今天最近的倒數日。 */
export function CalendarPage({ countdown, onEdit }: { countdown: Countdown; onEdit: () => void }) {
  const { event, status, days, targetDate } = countdown;
  const width = usePageWidth();
  // 數字越多位就縮越小，五位數也放得進日曆紙
  const numberSize = Math.min(168, (width - 140) / (String(days).length * 0.56));
  const date = `${formatDate(targetDate)}${event.repeatsYearly ? '，每年' : ''}`;

  return (
    <Page onPress={onEdit} label={`${event.title}，${describeCount(countdown)}，${date}`} hint="修改">
      <Text style={styles.title}>{event.title}</Text>
      {status === 'today' ? (
        <Text style={styles.today}>就是今天</Text>
      ) : (
        <View style={styles.count}>
          <Text style={styles.unit}>{status === 'past' ? '已經過了' : '還有'}</Text>
          <Text
            style={[styles.number, { fontSize: numberSize, lineHeight: numberSize * 1.15 }]}
            maxFontSizeMultiplier={1}
          >
            {days}
          </Text>
          <Text style={styles.unit}>天</Text>
        </View>
      )}
      <Text style={styles.date}>{date}</Text>
    </Page>
  );
}

/** 還沒有任何倒數日時，日曆紙就是「新增」按鈕。 */
export function EmptyPage({ onAdd }: { onAdd: () => void }) {
  return (
    <Page onPress={onAdd} label="在等哪一天？點這裡加第一個倒數日">
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>在等哪一天？</Text>
        <Text style={styles.date}>點這裡加第一個倒數日</Text>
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
      style={({ pressed }) => [styles.stack, { width, opacity: pressed ? 0.85 : 1 }]}
    >
      {/* 下面還疊著幾張紙 */}
      <View style={[styles.sheet, { bottom: -8, left: 2, right: 2, backgroundColor: '#cdbfbb' }]} />
      <View style={[styles.sheet, { bottom: -4, left: 1, right: 1, backgroundColor: '#e4dad7' }]} />
      <View style={styles.binding} />
      <View style={[styles.page, { backgroundColor: theme.paper }]}>{children}</View>
    </Pressable>
  );
}

export function describeCount({ status, days }: Pick<Countdown, 'status' | 'days'>): string {
  if (status === 'today') return '就是今天';
  return status === 'past' ? `已經過了 ${days} 天` : `還有 ${days} 天`;
}

const styles = StyleSheet.create({
  stack: {
    alignSelf: 'center',
    marginTop: 28,
    boxShadow: '0px 18px 24px rgba(60, 0, 0, 0.3)',
    borderRadius: 6,
  },
  sheet: { position: 'absolute', height: 24, borderRadius: 6 },
  // 上面的裝訂條
  binding: {
    height: 14,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    backgroundColor: paperInk.binding,
  },
  page: {
    alignItems: 'center',
    paddingTop: 22,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
  title: {
    color: paperInk.text,
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 30,
    textAlign: 'center',
  },
  count: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 8 },
  number: {
    color: paperInk.accent,
    fontFamily: numberFont,
    fontVariant: ['tabular-nums'],
  },
  unit: { color: paperInk.text, fontSize: 18 },
  today: {
    paddingVertical: 34,
    color: paperInk.accent,
    fontSize: 52,
    fontWeight: '800',
    lineHeight: 64,
  },
  date: { color: paperInk.soft, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 42 },
  emptyTitle: { color: paperInk.text, fontSize: 30, fontWeight: '600', lineHeight: 40 },
});
