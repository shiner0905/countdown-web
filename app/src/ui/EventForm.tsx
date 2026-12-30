import { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  getCountdown,
  MAX_TITLE_LENGTH,
  validateDraft,
  type CountdownEvent,
  type EventDraft,
} from '../core';
import { fromPickerDate, toPickerDate } from '../platform/pickerDate';
import { describeCount } from './CalendarPage';
import { useTheme } from './theme';

interface Props {
  /** 有給就是修改，沒給就是新增 */
  event?: CountdownEvent;
  today: string;
  onSave: (draft: EventDraft) => void;
  onDelete: () => void;
  onClose: () => void;
}

/** 新增和修改的表單。用 iPhone 內建的卡片樣式，往下滑也能關掉。 */
export function EventForm({ event, today, onSave, onDelete, onClose }: Props) {
  const theme = useTheme();
  const isNew = !event;
  const [draft, setDraft] = useState<EventDraft>(
    event ?? { title: '', date: today, repeatsYearly: false },
  );
  const [errors, setErrors] = useState<ReturnType<typeof validateDraft>>({});
  const change = (part: Partial<EventDraft>) => setDraft((current) => ({ ...current, ...part }));

  const submit = () => {
    const found = validateDraft(draft);
    setErrors(found);
    if (Object.keys(found).length === 0) onSave(draft);
  };

  const confirmDelete = () =>
    Alert.alert(`刪除「${event?.title}」？`, '刪除後無法復原。', [
      { text: '取消', style: 'cancel' },
      { text: '刪除', style: 'destructive', onPress: onDelete },
    ]);

  return (
    <Modal animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.content}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.bar}>
          <Pressable accessibilityRole="button" onPress={onClose} hitSlop={12}>
            <Text style={[styles.barButton, { color: theme.accent }]}>取消</Text>
          </Pressable>
          <Text accessibilityRole="header" style={[styles.heading, { color: theme.ink }]}>
            {isNew ? '新增倒數日' : '修改倒數日'}
          </Text>
          <Pressable accessibilityRole="button" onPress={submit} hitSlop={12}>
            <Text style={[styles.barButton, styles.save, { color: theme.accent }]}>儲存</Text>
          </Pressable>
        </View>

        <Text style={[styles.label, { color: theme.ink }]}>名稱</Text>
        <TextInput
          accessibilityLabel="名稱"
          value={draft.title}
          onChangeText={(title) => change({ title })}
          placeholder="例如：全家旅行"
          placeholderTextColor={theme.soft}
          maxLength={MAX_TITLE_LENGTH}
          autoFocus={isNew} // 修改時不搶焦點，免得鍵盤跳出來擋住畫面
          returnKeyType="done"
          clearButtonMode="while-editing"
          style={[
            styles.input,
            {
              color: theme.ink,
              backgroundColor: theme.field,
              borderColor: errors.title ? theme.accent : theme.line,
            },
          ]}
        />
        {errors.title && (
          <Text accessibilityRole="alert" style={[styles.error, { color: theme.accent }]}>
            {errors.title}
          </Text>
        )}

        <View style={[styles.field, { borderBottomColor: theme.line }]}>
          <View style={styles.fieldText}>
            <Text style={[styles.label, { color: theme.ink }]}>日期</Text>
            <Text style={[styles.hint, { color: theme.soft }]}>
              {describeCount(getCountdown({ ...draft, id: '' }, today))}
            </Text>
          </View>
          <DateTimePicker
            testID="date-picker"
            value={toPickerDate(draft.date)}
            mode="date"
            display="compact"
            locale="zh-Hant-TW"
            themeVariant={theme.dark ? 'dark' : 'light'}
            accentColor={theme.accent}
            onValueChange={(_event, date) => change({ date: fromPickerDate(date) })}
          />
        </View>

        <View style={[styles.field, { borderBottomColor: theme.line }]}>
          <View style={styles.fieldText}>
            <Text style={[styles.label, { color: theme.ink }]}>每年重複</Text>
            <Text style={[styles.hint, { color: theme.soft }]}>例如生日和紀念日</Text>
          </View>
          <Switch
            accessibilityLabel="每年重複"
            value={draft.repeatsYearly}
            onValueChange={(repeatsYearly) => change({ repeatsYearly })}
            trackColor={{ true: theme.wall }}
          />
        </View>

        {!isNew && (
          <Pressable accessibilityRole="button" onPress={confirmDelete} style={styles.delete}>
            <Text style={[styles.barButton, { color: theme.accent }]}>刪除</Text>
          </Pressable>
        )}
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  barButton: { fontSize: 17, lineHeight: 25 },
  save: { fontWeight: '600' },
  heading: { fontSize: 17, fontWeight: '600', lineHeight: 25 },
  label: { fontSize: 16, fontWeight: '600', lineHeight: 24 },
  input: {
    minHeight: 48,
    marginTop: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 10,
    fontSize: 16,
  },
  error: { marginTop: 6, fontSize: 15, lineHeight: 22 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  fieldText: { flex: 1 },
  hint: { fontSize: 15, lineHeight: 22 },
  delete: { alignItems: 'center', justifyContent: 'center', minHeight: 48, marginTop: 20 },
});
