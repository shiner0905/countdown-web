import { useEffect, useState } from 'react';
import { loadMode } from './src/trace';
import { ActivityIndicator, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatDate, groupCountdowns, type CountdownEvent } from './src/core';
import { AdBanner, MonetizationProvider, RemoveAdsSection } from './src/monetization';
import { EmptyCard, TearOffCard } from './src/ui/TearOffCard';
import { CountdownRow } from './src/ui/CountdownRow';
import { EventForm } from './src/ui/EventForm';
import { Icon } from './src/ui/Icon';
import { NoticeCard } from './src/ui/NoticeCard';
import { useMidnightNotice } from './src/notifications/useMidnightNotice';
import { optionsOf } from './src/platform/settingsStorage';
import { onAccent, useTheme } from './src/theme/colors';
import { useEvents } from './src/ui/useEvents';
import { useToday } from './src/ui/useToday';

export default function App() {
  const [go, setGo] = useState(false);
  useEffect(() => void loadMode().then(() => setGo(true)), []);
  if (!go) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <MonetizationProvider>
        <Home />
      </MonetizationProvider>
    </SafeAreaProvider>
  );
}

function Home() {
  const theme = useTheme();
  const insets = useSafeAreaInsets(); // 瀏海和底部橫條的空間
  const today = useToday();
  const { status, events, saveFailed, retry, settings, add, update, remove, setMidnightNotice } =
    useEvents();
  const notice = useMidnightNotice({
    ready: status === 'ready',
    events,
    settings,
    today,
    setEnabled: setMidnightNotice,
  });
  // null：表單沒開；'new'：新增；其他：正在修改的那一筆
  const [editing, setEditing] = useState<CountdownEvent | 'new' | null>(null);
  const [bannerShown, setBannerShown] = useState(false);
  const close = () => setEditing(null);

  if (status !== 'ready') {
    return (
      <View style={[styles.center, { backgroundColor: theme.bgPrimary }]}>
        {status === 'loading' ? (
          <ActivityIndicator color={theme.textSecondary} accessibilityLabel="讀取中" />
        ) : (
          <>
            <Text style={[styles.failed, { color: theme.textPrimary }]}>
              讀不到這支手機裡的倒數日。資料沒有被改動，請再試一次。
            </Text>
            <Button title="再試一次" onPress={retry} />
          </>
        )}
      </View>
    );
  }

  const { upcoming, past } = groupCountdowns(events, today);
  const all = [...upcoming, ...past];
  // 放大顯示的那筆：有置頂就放置頂的，沒有就放最近的（全部都過了，就放最近過去的）
  const pinned = all.find(({ event }) => event.id === settings.pinnedId);
  const main = pinned ?? all[0];
  const rest = all.filter((item) => item !== main);
  const sections = [
    { title: '接下來', data: rest.filter((item) => item.status !== 'past') },
    { title: '已經過了', data: rest.filter((item) => item.status === 'past') },
  ].filter((section) => section.data.length > 0);

  return (
    <View style={[styles.screen, { backgroundColor: theme.bgPrimary }]}>
      <SectionList
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingBottom: bannerShown ? 20 : insets.bottom + 20 }]}
        sections={sections}
        keyExtractor={(item) => item.event.id}
        stickySectionHeadersEnabled={false}
        renderItem={({ item, index, section }) => (
          <CountdownRow
            item={item}
            first={index === 0}
            last={index === section.data.length - 1}
            onEdit={() => setEditing(item.event)}
          />
        )}
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            {section.title}
          </Text>
        )}
        ListHeaderComponent={
          <View style={{ paddingTop: insets.top + 16 }}>
            <View style={styles.bar}>
              <View style={styles.barText}>
                <Text accessibilityRole="header" style={[styles.appTitle, { color: theme.textPrimary }]}>
                  倒數日
                </Text>
                <Text style={[styles.today, { color: theme.textSecondary }]}>今天是 {formatDate(today)}</Text>
              </View>
              <Button title="新增" plus onPress={() => setEditing('new')} />
            </View>
            {main ? (
              <TearOffCard
                countdown={main}
                pinned={main === pinned}
                onEdit={() => setEditing(main.event)}
              />
            ) : (
              <EmptyCard onAdd={() => setEditing('new')} />
            )}
            {saveFailed && (
              <Text
                accessibilityRole="alert"
                style={[styles.warning, { color: theme.accentText, backgroundColor: theme.accentBadgeBg }]}
              >
                這次的改動沒有存進手機，關掉 App 就會不見。請清出一些空間再試。
              </Text>
            )}
          </View>
        }
        // 內容不多時，說明貼在畫面最下面
        ListFooterComponentStyle={styles.footer}
        ListFooterComponent={
          <>
            {main && (
              <View style={styles.notice}>
                <NoticeCard {...notice} onToggle={notice.toggle} />
              </View>
            )}
            <RemoveAdsSection />
            <View style={styles.note}>
              <Icon name="lock" size={14} color={theme.textMuted} />
              <Text style={[styles.noteText, { color: theme.textMuted }]}>
                倒數日只存在這支手機，不會上傳。
              </Text>
            </View>
          </>
        }
      />
      {/* 往下捲時，內容不要跟狀態列的時間疊在一起 */}
      <View
        pointerEvents="none"
        style={[styles.statusBar, { height: insets.top, backgroundColor: theme.bgPrimary }]}
      />
      {/* 橫幅出現時清單會自己縮短，不會被蓋住 */}
      <AdBanner onShownChange={setBannerShown} />

      {editing && (
        <EventForm
          event={editing === 'new' ? undefined : editing}
          today={today}
          options={editing === 'new' ? { pinned: false, inNotice: true } : optionsOf(settings, editing.id)}
          pinnedTitle={editing === pinned?.event ? undefined : pinned?.event.title}
          onClose={close}
          onSave={(draft, options) => {
            if (editing === 'new') add(draft, options);
            else update(editing.id, draft, options);
            close();
          }}
          onDelete={() => {
            if (editing !== 'new') remove(editing.id);
            close();
          }}
        />
      )}
    </View>
  );
}

interface ButtonProps {
  title: string;
  /** 文字前面要不要放加號 */
  plus?: boolean;
  onPress: () => void;
}

function Button({ title, plus, onPress }: ButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.accentPrimary, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      {plus && <Icon name="plus" size={15} color={onAccent} />}
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1 },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 32 },
  failed: { fontSize: 17, lineHeight: 26, textAlign: 'center' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingHorizontal: 24,
  },
  barText: { flex: 1 },
  appTitle: { fontSize: 28, fontWeight: '700', lineHeight: 36, letterSpacing: -0.5 },
  today: { fontSize: 14, lineHeight: 21 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 999,
  },
  buttonText: { color: onAccent, fontSize: 16, fontWeight: '600' },
  sectionTitle: {
    paddingTop: 36,
    paddingBottom: 10,
    paddingHorizontal: 24,
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 28,
  },
  notice: { flexGrow: 1 },
  footer: { flexGrow: 1, justifyContent: 'flex-end' },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 16,
    paddingHorizontal: 24,
  },
  noteText: { flexShrink: 1, fontSize: 13, lineHeight: 20 },
  warning: {
    overflow: 'hidden',
    marginTop: 32,
    marginHorizontal: 24,
    padding: 16,
    borderRadius: 16,
    fontSize: 15,
    lineHeight: 22,
  },
});
