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
import {
  getCountdown,
  MAX_TITLE_LENGTH,
  validateDraft,
  type CountdownEvent,
  type EventDraft,
} from '../core';
import { DateCard } from './DateCard';
import { describeCount } from './describeCount';
import { cardRadius, useTheme } from './theme';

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

  const card = { backgroundColor: theme.paper, borderColor: theme.line };

  return (
    <Modal
      animationType="slide"
      presentationStyle="pageSheet"
      backdropColor={theme.background}
      onRequestClose={onClose}
    >
      <View style={[styles.grabber, { backgroundColor: theme.faint }]} />
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" onPress={onClose} hitSlop={12}>
          <Text style={[styles.barButton, { color: theme.soft }]}>取消</Text>
        </Pressable>
        <Text accessibilityRole="header" style={[styles.heading, { color: theme.ink }]}>
          {isNew ? '新增倒數日' : '修改倒數日'}
        </Text>
        <Pressable accessibilityRole="button" onPress={submit} hitSlop={12}>
          <Text style={[styles.heading, { color: theme.accent }]}>儲存</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={[styles.fieldName, { color: theme.soft }]}>名稱</Text>
        <TextInput
          accessibilityLabel="名稱"
          value={draft.title}
          onChangeText={(title) => change({ title })}
          placeholder="例如：全家旅行"
          placeholderTextColor={theme.faint}
          maxLength={MAX_TITLE_LENGTH}
          autoFocus={isNew} // 修改時不搶焦點，免得鍵盤跳出來擋住畫面
          returnKeyType="done"
          clearButtonMode="always"
          style={[
            styles.input,
            card,
            { color: theme.ink },
            errors.title ? { borderColor: theme.accent } : null,
          ]}
        />
        {errors.title && (
          <Text accessibilityRole="alert" style={[styles.error, { color: theme.accent }]}>
            {errors.title}
          </Text>
        )}

        <DateCard
          value={draft.date}
          today={today}
          summary={describeCount(getCountdown({ ...draft, id: '' }, today))}
          onChange={(date) => change({ date })}
        />

        <View style={[styles.repeat, card]}>
          <View style={styles.repeatText}>
            <Text style={[styles.label, { color: theme.ink }]}>每年重複</Text>
            <Text style={[styles.hint, { color: theme.soft }]}>例如生日和紀念日</Text>
          </View>
          <Switch
            accessibilityLabel="每年重複"
            value={draft.repeatsYearly}
            onValueChange={(repeatsYearly) => change({ repeatsYearly })}
            trackColor={{ true: theme.button }}
          />
        </View>

        {!isNew && (
          <Pressable
            accessibilityRole="button"
            onPress={confirmDelete}
            style={({ pressed }) => [styles.delete, card, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[styles.label, { color: theme.accent }]}>刪除</Text>
          </Pressable>
        )}
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  grabber: { alignSelf: 'center', width: 36, height: 5, marginTop: 6, borderRadius: 3, opacity: 0.5 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 13,
    paddingBottom: 12,
    paddingHorizontal: 22,
  },
  barButton: { fontSize: 17, lineHeight: 25 },
  heading: { fontSize: 17, fontWeight: '600', lineHeight: 25 },
  content: { paddingTop: 20, paddingHorizontal: 22, paddingBottom: 40 },
  fieldName: { fontSize: 15, lineHeight: 22 },
  input: {
    minHeight: 48,
    marginTop: 7,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: cardRadius,
    fontSize: 17,
  },
  error: { marginTop: 6, fontSize: 15, lineHeight: 22 },
  repeat: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginTop: 18,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: cardRadius,
  },
  repeatText: { flex: 1 },
  label: { fontSize: 17, lineHeight: 25 },
  hint: { fontSize: 14, lineHeight: 21 },
  delete: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    marginTop: 18,
    borderWidth: 1,
    borderRadius: cardRadius,
  },
});
