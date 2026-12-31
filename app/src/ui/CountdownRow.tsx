import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDate, type Countdown } from '../core';
import { describeCount } from './describeCount';
import { useTheme } from '../theme/colors';

interface Props {
  item: Countdown;
  /** 是不是這個區塊的第一列、最後一列。整個區塊合起來是一張圓角卡片。 */
  first: boolean;
  last: boolean;
  onEdit: () => void;
}

/** 清單裡的一列 */
export function CountdownRow({ item, first, last, onEdit }: Props) {
  const theme = useTheme();
  const { event, status, days, targetDate } = item;
  const date = `${formatDate(targetDate)}${event.repeatsYearly ? '，每年' : ''}`;
  const countColor = status === 'past' ? theme.textSecondary : theme.accentNumber;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${event.title}，${describeCount(item)}，${date}`}
      accessibilityHint="修改"
      onPress={onEdit}
      style={({ pressed }) => [
        styles.row,
        first && styles.first,
        last && styles.last,
        { borderColor: theme.borderSubtle, backgroundColor: pressed ? theme.surfaceElevated : theme.surfaceCard },
      ]}
    >
      {!first && <View style={[styles.separator, { backgroundColor: theme.borderSubtle }]} />}
      <View style={styles.text}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>{event.title}</Text>
        <View style={styles.dateLine}>
          <Text style={[styles.date, { color: theme.textSecondary }]}>{formatDate(targetDate)}</Text>
          {event.repeatsYearly && (
            <Text
              style={[
                styles.yearly,
                { color: theme.accentBadgeText, backgroundColor: theme.accentBadgeBg },
              ]}
            >
              每年
            </Text>
          )}
        </View>
      </View>
      {status === 'today' ? (
        <Text style={[styles.title, { color: theme.accentText }]}>今天</Text>
      ) : (
        <View style={styles.count}>
          <Text style={[styles.unit, { color: theme.textSecondary }]}>{status === 'past' ? '已過' : '還有'}</Text>
          <Text style={[styles.number, { color: countColor }]}>{days}</Text>
          <Text style={[styles.unit, { color: theme.textSecondary }]}>天</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginHorizontal: 24,
    paddingVertical: 13,
    paddingHorizontal: 17,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  first: { borderTopWidth: 1, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  last: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  separator: { position: 'absolute', top: 0, left: 17, right: 17, height: 1 },
  text: { flex: 1 },
  title: { fontSize: 17, fontWeight: '600', lineHeight: 25 },
  dateLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6 },
  yearly: {
    overflow: 'hidden',
    paddingHorizontal: 7,
    borderRadius: 9,
    fontSize: 12,
    lineHeight: 18,
  },
  date: { fontSize: 14, lineHeight: 21 },
  count: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  number: { fontSize: 30, fontWeight: '700', lineHeight: 38, fontVariant: ['tabular-nums'] },
  unit: { fontSize: 14 },
});
