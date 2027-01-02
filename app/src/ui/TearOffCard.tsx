import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { formatDate, type Countdown } from '../core';
import { onAccent, useTheme } from '../theme/colors';
import { describeCount } from './describeCount';
import { Icon } from './Icon';

/** 主畫面那張撕曆卡片：置頂的，或離今天最近的倒數日。 */
interface Props {
  countdown: Countdown;
  pinned: boolean;
  onEdit: () => void;
}

export function TearOffCard({ countdown, pinned, onEdit }: Props) {
  const theme = useTheme();
  const { width, maxNumber, todaySize } = useCardSize();
  const { event, status, days, targetDate } = countdown;
  // 位數多就縮小。78 是左右「還有」「天」和間距佔的寬度，0.66 是一個數字的寬度比例。
  const numberSize = Math.min(maxNumber, (width - 48 - 78) / (String(days).length * 0.66));
  const date = `${formatDate(targetDate)}${event.repeatsYearly ? '，每年' : ''}`;

  return (
    <Sheet
      onPress={onEdit}
      label={`${pinned ? '置頂，' : ''}${event.title}，${describeCount(countdown)}，${date}`}
      hint="修改"
      pinned={pinned}
    >
      <Text style={[styles.title, { color: theme.textPrimary }]} lineBreakStrategyIOS="push-out">
        {event.title}
      </Text>
      {status === 'today' ? (
        <Text
          style={[
            styles.number,
            { color: theme.accentNumber, fontSize: todaySize, lineHeight: todaySize * 1.65 },
          ]}
          maxFontSizeMultiplier={1}
        >
          就是今天
        </Text>
      ) : (
        <View style={styles.count}>
          <Text style={[styles.unit, { color: theme.textSecondary }]} maxFontSizeMultiplier={1.2}>
            {status === 'past' ? '已過' : '還有'}
          </Text>
          <Text
            style={[
              styles.number,
              { color: theme.accentNumber, fontSize: numberSize, lineHeight: numberSize * 1.05 },
              { letterSpacing: numberSize * -0.02 },
            ]}
            maxFontSizeMultiplier={1}
          >
            {days}
          </Text>
          <Text style={[styles.unit, { color: theme.textSecondary }]} maxFontSizeMultiplier={1.2}>
            天
          </Text>
        </View>
      )}
      <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />
      <Text style={[styles.date, { color: theme.textSecondary }]}>{date}</Text>
    </Sheet>
  );
}

/** 還沒有任何倒數日時，同一張卡片就是「新增」按鈕。 */
export function EmptyCard({ onAdd }: { onAdd: () => void }) {
  const theme = useTheme();
  return (
    <Sheet onPress={onAdd} label="在等哪一天？點這裡加第一個倒數日">
      <View style={styles.empty}>
        <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>在等哪一天？</Text>
        <Text style={[styles.date, { color: theme.textSecondary }]}>點這裡加第一個倒數日</Text>
      </View>
    </Sheet>
  );
}

/**
 * 卡片寬度和字級，都跟著螢幕寬度走。
 * 大數字照設計圖：440 寬的 iPhone 是 170（規格寫 108 到 120，後來決定用圖上的大小）。
 */
function useCardSize() {
  const screen = useWindowDimensions().width;
  return {
    width: Math.min(420, screen - 48),
    maxNumber: Math.min(170, (screen * 170) / 440),
    todaySize: Math.min(72, Math.max(65, (screen * 72) / 440)), // 四個中文字排成一行
  };
}

interface SheetProps {
  onPress: () => void;
  label: string;
  hint?: string;
  pinned?: boolean;
  children: ReactNode;
}

function Sheet({ onPress, label, hint, pinned, children }: SheetProps) {
  const theme = useTheme();
  const { width } = useCardSize();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.stack,
        { width, opacity: pressed ? 0.85 : 1, boxShadow: `0px 10px 32px ${theme.shadow}` },
      ]}
    >
      {/* 下面還疊著兩張紙 */}
      <View style={[styles.paper, styles.lowerPaper, { backgroundColor: theme.stack[1] }]} />
      <View style={[styles.paper, styles.upperPaper, { backgroundColor: theme.stack[0] }]} />
      <View style={[styles.binding, { backgroundColor: theme.accentBinding }]}>
        {pinned && (
          <>
            <Icon name="pin.fill" size={12} color={onAccent} />
            <Text style={styles.pinned} maxFontSizeMultiplier={1.2}>
              置頂
            </Text>
          </>
        )}
      </View>
      <View style={[styles.page, { backgroundColor: theme.surfaceCard }]}>
        <TearLine width={width} color={theme.borderTearLine} />
        {children}
      </View>
    </Pressable>
  );
}

/** 撕裂虛線。iPhone 不支援只畫一邊的虛線邊框，所以用一段一段的短線排出來。 */
function TearLine({ width, color }: { width: number; color: string }) {
  return (
    <View style={styles.tearLine}>
      {Array.from({ length: Math.ceil(width / 7) }, (_, index) => (
        <View key={index} style={[styles.dash, { backgroundColor: color }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { alignSelf: 'center', marginTop: 32, borderRadius: 16 },
  paper: { position: 'absolute', height: 40, borderRadius: 16 },
  upperPaper: { bottom: -4, left: 3, right: 3 },
  lowerPaper: { bottom: -8, left: 6, right: 6 },
  binding: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    height: 28,
    paddingHorizontal: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  pinned: { color: onAccent, fontSize: 13, fontWeight: '600' },
  page: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  tearLine: {
    position: 'absolute',
    top: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 3,
    overflow: 'hidden',
  },
  dash: { width: 4, height: 1 },
  title: { fontSize: 22, fontWeight: '700', lineHeight: 30, textAlign: 'center' },
  count: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 8 },
  number: { marginTop: 8, fontWeight: '800', fontVariant: ['tabular-nums'] },
  unit: { fontSize: 16, fontWeight: '500' },
  divider: { width: '80%', height: 1, marginVertical: 20 },
  date: { fontSize: 15, fontWeight: '500', lineHeight: 22, textAlign: 'center' },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 48 },
  emptyTitle: { fontSize: 30, fontWeight: '700', lineHeight: 40, textAlign: 'center' },
});
