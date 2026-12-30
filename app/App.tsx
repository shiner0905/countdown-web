import { useState } from 'react';
import { ActivityIndicator, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatDate, groupCountdowns, type CountdownEvent } from './src/core';
import { AdBanner, MonetizationProvider, RemoveAdsSection } from './src/monetization';
import { CalendarPage, EmptyPage } from './src/ui/CalendarPage';
import { CountdownRow } from './src/ui/CountdownRow';
import { EventForm } from './src/ui/EventForm';
import { useTheme } from './src/ui/theme';
import { useEvents } from './src/ui/useEvents';
import { useToday } from './src/ui/useToday';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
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
  const { status, events, saveFailed, retry, add, update, remove } = useEvents();
  // null：表單沒開；'new'：新增；其他：正在修改的那一筆
  const [editing, setEditing] = useState<CountdownEvent | 'new' | null>(null);
  const close = () => setEditing(null);

  if (status !== 'ready') {
    return (
      <View style={[styles.center, { backgroundColor: theme.wall }]}>
        {status === 'loading' ? (
          <ActivityIndicator color={theme.wallInk} accessibilityLabel="讀取中" />
        ) : (
          <>
            <Text style={[styles.failed, { color: theme.wallInk }]}>
              讀不到這支手機裡的倒數日。資料沒有被改動，請再試一次。
            </Text>
            <Button title="再試一次" onPress={retry} />
          </>
        )}
      </View>
    );
  }

  const { upcoming, past } = groupCountdowns(events, today);
  // 最近的一筆放大顯示；全部都過了，就放最近過去的那筆
  const [main, ...rest] = [...upcoming, ...past];
  const sections = [
    { title: '接下來', data: rest.filter((item) => item.status !== 'past') },
    { title: '已經過了', data: rest.filter((item) => item.status === 'past') },
  ].filter((section) => section.data.length > 0);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <SectionList
        style={styles.screen}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        sections={sections}
        keyExtractor={(item) => item.event.id}
        stickySectionHeadersEnabled={false}
        renderItem={({ item }) => <CountdownRow item={item} onEdit={() => setEditing(item.event)} />}
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: theme.ink }]}>
            {section.title}
          </Text>
        )}
        ListHeaderComponent={
          <>
            <View style={[styles.wall, { backgroundColor: theme.wall, paddingTop: insets.top + 20 }]}>
              {/* 往下拉過頭時，上面露出來的也是紅色 */}
              <View style={[styles.overscroll, { backgroundColor: theme.wall }]} />
              <View style={styles.bar}>
                <View style={styles.barText}>
                  <Text accessibilityRole="header" style={[styles.appTitle, { color: theme.wallInk }]}>
                    倒數日
                  </Text>
                  <Text style={[styles.today, { color: theme.wallInk }]}>今天是 {formatDate(today)}</Text>
                </View>
                <Button title="新增" onPress={() => setEditing('new')} />
              </View>
              {main ? (
                <CalendarPage countdown={main} onEdit={() => setEditing(main.event)} />
              ) : (
                <EmptyPage onAdd={() => setEditing('new')} />
              )}
            </View>
            {saveFailed && (
              <Text
                accessibilityRole="alert"
                style={[styles.warning, { color: theme.accent, backgroundColor: theme.field }]}
              >
                這次的改動沒有存進手機，關掉 App 就會不見。請清出一些空間再試。
              </Text>
            )}
          </>
        }
        ListFooterComponent={
          <>
            {events.length < 2 && (
              <Text style={[styles.note, { color: theme.soft }]}>倒數日只存在這支手機，不會上傳。</Text>
            )}
            <RemoveAdsSection />
          </>
        }
      />
      {/* 橫幅出現時清單會自己縮短，不會被蓋住 */}
      <AdBanner />

      {editing && (
        <EventForm
          event={editing === 'new' ? undefined : editing}
          today={today}
          onClose={close}
          onSave={(draft) => {
            if (editing === 'new') add(draft);
            else update(editing.id, draft);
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

function Button({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, { opacity: pressed ? 0.7 : 1 }]}
    >
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 32 },
  failed: { fontSize: 17, lineHeight: 26, textAlign: 'center' },
  wall: { paddingHorizontal: 20, paddingBottom: 44 },
  overscroll: { position: 'absolute', top: -1000, left: 0, right: 0, height: 1000 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  barText: { flex: 1 },
  appTitle: { fontSize: 28, fontWeight: '700', lineHeight: 36 },
  today: { fontSize: 15, lineHeight: 22 },
  button: {
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 22,
    backgroundColor: '#ffffff',
  },
  buttonText: { color: '#a81814', fontSize: 16, fontWeight: '600' },
  sectionTitle: {
    paddingTop: 28,
    paddingHorizontal: 20,
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 28,
  },
  note: { paddingTop: 28, paddingHorizontal: 20, fontSize: 15, lineHeight: 22 },
  warning: {
    margin: 20,
    marginBottom: 0,
    padding: 16,
    borderRadius: 10,
    fontSize: 15,
    lineHeight: 22,
  },
});
