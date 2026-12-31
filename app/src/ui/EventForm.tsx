import { useRef, useState, type ComponentRef } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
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
import { Icon } from './Icon';
import { SwitchRow } from './SwitchRow';
import type { EventOptions } from '../platform/settingsStorage';
import { useTheme } from '../theme/colors';

interface Props {
  /** 有給就是修改，沒給就是新增 */
  event?: CountdownEvent;
  today: string;
  options: EventOptions;
  /** 現在置頂的是別的哪一筆 */
  pinnedTitle?: string;
  onSave: (draft: EventDraft, options: EventOptions) => void;
  onDelete: () => void;
  onClose: () => void;
}

/** 新增和修改的表單。用 iPhone 內建的卡片樣式，往下滑也能關掉。 */
export function EventForm({ event, today, pinnedTitle, onSave, onDelete, onClose, ...rest }: Props) {
  const theme = useTheme();
  const isNew = !event;
  const [draft, setDraft] = useState<EventDraft>(
    event ?? { title: '', date: today, repeatsYearly: false },
  );
  const [options, setOptions] = useState(rest.options);
  const nameInput = useRef<ComponentRef<typeof TextInput>>(null);
  const change = (part: Partial<EventDraft>) => setDraft((current) => ({ ...current, ...part }));

  const nameless = draft.title.trim() === ''; // 沒有名稱就不能存

  const submit = () => {
    if (Object.keys(validateDraft(draft)).length === 0) onSave(draft, options);
  };

  const confirmDelete = () =>
    Alert.alert(`刪除「${event?.title}」？`, '刪除後無法復原。', [
      { text: '取消', style: 'cancel' },
      { text: '刪除', style: 'destructive', onPress: onDelete },
    ]);

  const card = { backgroundColor: theme.surfaceCard, borderColor: theme.borderSubtle };

  return (
    <Modal
      animationType="slide"
      presentationStyle="pageSheet"
      backdropColor={theme.bgSheet}
      onRequestClose={onClose}
    >
      <View style={[styles.grabber, { backgroundColor: theme.borderSubtle }]} />
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" onPress={onClose} hitSlop={12}>
          <Text style={[styles.barButton, { color: theme.textSecondary }]}>取消</Text>
        </Pressable>
        <Text accessibilityRole="header" style={[styles.heading, { color: theme.textPrimary }]}>
          {isNew ? '新增倒數日' : '修改倒數日'}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: nameless }}
          disabled={nameless}
          onPress={submit}
          hitSlop={12}
          style={{ opacity: nameless ? 0.4 : 1 }}
        >
          <Text style={[styles.barButton, styles.save, { color: theme.accentText }]}>儲存</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={[styles.fieldName, { color: theme.textSecondary }]}>名稱</Text>
        <View style={[styles.field, card]}>
          <TextInput
            accessibilityLabel="名稱"
            ref={nameInput}
            // 只給一開始的字，之後由 iPhone 自己管。每打一字就從這裡塞回去的話，打得快會掉字
            defaultValue={event?.title}
            onChangeText={(title) => change({ title })}
            placeholder="例如：全家旅行"
            placeholderTextColor={theme.textMuted}
            maxLength={MAX_TITLE_LENGTH}
            autoFocus={isNew} // 修改時不搶焦點，免得鍵盤跳出來擋住畫面
            returnKeyType="done"
            selectionColor={theme.accentPrimary}
            style={[styles.input, { color: theme.textPrimary }]}
          />
          {draft.title !== '' && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="清除名稱"
              onPress={() => {
                nameInput.current?.clear();
                change({ title: '' });
              }}
              style={styles.clear}
            >
              <Icon name="xmark.circle.fill" size={18} color={theme.textMuted} />
            </Pressable>
          )}
        </View>

        <DateCard
          value={draft.date}
          today={today}
          summary={describeCount(getCountdown({ ...draft, id: '' }, today))}
          onChange={(date) => change({ date })}
        />

        <View style={[styles.card, card]}>
          <SwitchRow
            title="每年重複"
            hint="例如生日和紀念日"
            value={draft.repeatsYearly}
            onChange={(repeatsYearly) => change({ repeatsYearly })}
          />
        </View>

        <View style={[styles.card, card]}>
          <SwitchRow
            title="置頂"
            hint={
              pinnedTitle && !options.pinned
                ? `固定放在大日曆卡上，會換掉「${pinnedTitle}」`
                : '固定放在大日曆卡上'
            }
            value={options.pinned}
            onChange={(pinned) => setOptions({ ...options, pinned })}
          />
          <View style={[styles.separator, { backgroundColor: theme.borderSubtle }]} />
          <SwitchRow
            title="列入每晚通知"
            hint="每晚 12 點的通知會列出這一筆"
            value={options.inNotice}
            onChange={(inNotice) => setOptions({ ...options, inNotice })}
          />
        </View>

        {!isNew && (
          <Pressable
            accessibilityRole="button"
            onPress={confirmDelete}
            style={({ pressed }) => [styles.delete, card, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text style={[styles.label, { color: theme.accentText }]}>刪除</Text>
          </Pressable>
        )}
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  grabber: { alignSelf: 'center', width: 36, height: 4, marginTop: 6, borderRadius: 2 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 13,
    paddingBottom: 12,
    paddingHorizontal: 20,
  },
  barButton: { fontSize: 16, lineHeight: 25 },
  save: { fontWeight: '600' },
  heading: { fontSize: 17, fontWeight: '700', lineHeight: 25 },
  content: { paddingTop: 20, paddingHorizontal: 20, paddingBottom: 40 },
  fieldName: { fontSize: 14, lineHeight: 21, marginBottom: 8 },
  field: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 14 },
  input: { flex: 1, minHeight: 50, paddingLeft: 16, fontSize: 17 },
  clear: { alignItems: 'center', justifyContent: 'center', width: 46, height: 44 },
  card: { marginTop: 18, borderWidth: 1, borderRadius: 16 },
  separator: { height: 1, marginHorizontal: 16 },
  label: { fontSize: 16, fontWeight: '600', lineHeight: 24 },
  delete: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    marginTop: 18,
    borderWidth: 1,
    borderRadius: 16,
  },
});
