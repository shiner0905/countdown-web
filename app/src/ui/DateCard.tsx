import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { formatDate, type DateString } from '../core';
import { fromPickerDate, toPickerDate } from '../platform/pickerDate';
import { addMonths, formatMonth, monthOf, weeksOf } from './calendar';
import { Icon } from './Icon';
import { onAccent, useTheme } from '../theme/colors';

const WEEKDAYS = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];

interface Props {
  value: DateString;
  today: DateString;
  /** 日期旁邊的小標籤，例如「還有 33 天」 */
  summary: string;
  onChange: (date: DateString) => void;
}

/**
 * 選日期的卡片，月曆直接展開。
 *
 * iPhone 內建的月曆沒辦法把選到的日子畫成紅底白字，所以月曆是自己畫的。
 * 要跳到很遠的年份時，按年月或右上的日期，會換成 iPhone 內建的滾輪。
 */
export function DateCard({ value, today, summary, onChange }: Props) {
  const theme = useTheme();
  const [month, setMonth] = useState(monthOf(value));
  const [wheel, setWheel] = useState(false);

  const toggleWheel = () => {
    Keyboard.dismiss();
    setMonth(monthOf(value)); // 從滾輪回來時，月曆停在選到的那個月
    setWheel(!wheel);
  };
  const [year, number, day] = value.split('-').map(Number);

  return (
    <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderSubtle }]}>
      <View style={[styles.header, { borderBottomColor: theme.borderSubtle }]}>
        <View style={styles.headerText}>
          <Text style={[styles.label, { color: theme.textPrimary }]}>日期</Text>
          <Text style={[styles.badge, { color: theme.accentBadgeText, backgroundColor: theme.accentBadgeBg }]}>
            {summary}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${formatDate(value)}，用滾輪選日期`}
          accessibilityState={{ expanded: wheel }}
          onPress={toggleWheel}
          hitSlop={6}
          style={({ pressed }) => [
            styles.chip,
            { backgroundColor: theme.surfaceElevated, opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Text style={[styles.chipText, { color: theme.textPrimary }]}>{`${year}/${number}/${day}`}</Text>
        </Pressable>
      </View>

      <View style={styles.months}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${formatMonth(wheel ? monthOf(value) : month)}，${wheel ? '回到月曆' : '選年份和月份'}`}
          onPress={toggleWheel}
          style={styles.month}
        >
          <Text style={[styles.monthText, { color: theme.textPrimary }]}>
            {formatMonth(wheel ? monthOf(value) : month)}
          </Text>
          <Icon name={wheel ? 'chevron.down' : 'chevron.right'} size={14} color={theme.accentPrimary} />
        </Pressable>
        {!wheel && (
          <View style={styles.arrows}>
            <Arrow label="上個月" icon="chevron.left" onPress={() => setMonth(addMonths(month, -1))} />
            <Arrow label="下個月" icon="chevron.right" onPress={() => setMonth(addMonths(month, 1))} />
          </View>
        )}
      </View>

      {wheel ? (
        <DateTimePicker
          testID="date-wheel"
          value={toPickerDate(value)}
          mode="date"
          display="spinner"
          locale="zh-Hant-TW"
          style={styles.wheel}
          themeVariant={theme.dark ? 'dark' : 'light'}
          onValueChange={(_event, date) => onChange(fromPickerDate(date))}
        />
      ) : (
        <>
          <View style={styles.week} accessibilityElementsHidden>
            {WEEKDAYS.map((name) => (
              <Text
                key={name}
                style={[styles.weekday, { color: theme.textMuted }]}
                maxFontSizeMultiplier={1.3}
              >
                {name}
              </Text>
            ))}
          </View>
          {weeksOf(month).map((week, index) => (
            <View key={index} style={styles.week}>
              {week.map((date, column) =>
                date ? (
                  <Day
                    key={date}
                    date={date}
                    selected={date === value}
                    isToday={date === today}
                    onPress={() => {
                      Keyboard.dismiss();
                      onChange(date);
                    }}
                  />
                ) : (
                  <View key={column} style={styles.cell} />
                ),
              )}
            </View>
          ))}
        </>
      )}
    </View>
  );
}

interface ArrowProps {
  label: string;
  icon: 'chevron.left' | 'chevron.right';
  onPress: () => void;
}

function Arrow({ label, icon, onPress }: ArrowProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.arrow, { opacity: pressed ? 0.5 : 1 }]}
    >
      <Icon name={icon} size={19} color={theme.accentPrimary} />
    </Pressable>
  );
}

interface DayProps {
  date: DateString;
  selected: boolean;
  isToday: boolean;
  onPress: () => void;
}

function Day({ date, selected, isToday, onPress }: DayProps) {
  const theme = useTheme();
  const color = selected ? onAccent : isToday ? theme.accentText : theme.textPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatDate(date)}${isToday ? '，今天' : ''}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={styles.cell}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.circle,
            selected && { backgroundColor: theme.accentPrimary },
            pressed && !selected && { backgroundColor: theme.surfaceElevated },
          ]}
        >
          <Text
            style={[styles.day, { color }, (selected || isToday) && styles.strong]}
            maxFontSizeMultiplier={1.3}
          >
            {Number(date.slice(8))}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 18, paddingBottom: 9, borderWidth: 1, borderRadius: 18 },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerText: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 9 },
  label: { fontSize: 16, fontWeight: '600', lineHeight: 24 },
  badge: {
    overflow: 'hidden',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 13,
    fontSize: 13,
    lineHeight: 18,
  },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 10 },
  chipText: { fontSize: 16, lineHeight: 22 },
  months: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
  month: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, paddingLeft: 17 },
  monthText: { fontSize: 17, fontWeight: '600', lineHeight: 24 },
  arrows: { flexDirection: 'row' },
  arrow: { alignItems: 'center', justifyContent: 'center', width: 45, height: 44, marginRight: 3 },
  wheel: { alignSelf: 'center' },
  week: { flexDirection: 'row', paddingHorizontal: 8 },
  weekday: { flex: 1, paddingBottom: 6, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 45 },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  day: { fontSize: 20, lineHeight: 26, fontVariant: ['tabular-nums'] },
  strong: { fontWeight: '700' },
});
