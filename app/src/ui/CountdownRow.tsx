import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDate, type Countdown } from '../core';
import { describeCount } from './CalendarPage';
import { numberFont, useTheme } from './theme';

/** 清單裡的一列 */
export function CountdownRow({ item, onEdit }: { item: Countdown; onEdit: () => void }) {
  const theme = useTheme();
  const { event, status, days, targetDate } = item;
  const date = `${formatDate(targetDate)}${event.repeatsYearly ? '，每年' : ''}`;
  const countColor = status === 'past' ? theme.soft : theme.accent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${event.title}，${describeCount(item)}，${date}`}
      accessibilityHint="修改"
      onPress={onEdit}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: theme.line, backgroundColor: pressed ? theme.field : undefined },
      ]}
    >
      <View style={styles.text}>
        <Text style={[styles.title, { color: theme.ink }]}>{event.title}</Text>
        <Text style={[styles.date, { color: theme.soft }]}>{date}</Text>
      </View>
      {status === 'today' ? (
        <Text style={[styles.title, { color: countColor }]}>今天</Text>
      ) : (
        <View style={styles.count}>
          <Text style={[styles.unit, { color: theme.soft }]}>{status === 'past' ? '已過' : '還有'}</Text>
          <Text style={[styles.number, { color: countColor }]}>{days}</Text>
          <Text style={[styles.unit, { color: theme.soft }]}>天</Text>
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
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  text: { flex: 1 },
  title: { fontSize: 17, fontWeight: '600', lineHeight: 25 },
  date: { fontSize: 14, lineHeight: 21 },
  count: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  number: { fontFamily: numberFont, fontSize: 34, lineHeight: 40, fontVariant: ['tabular-nums'] },
  unit: { fontSize: 14 },
});
