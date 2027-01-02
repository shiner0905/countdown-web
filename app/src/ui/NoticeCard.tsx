import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/colors';
import { SwitchRow } from './SwitchRow';

interface Props {
  on: boolean;
  blocked: boolean;
  onToggle: (on: boolean) => void;
}

/** 每晚通知的總開關，放在清單下面 */
export function NoticeCard({ on, blocked, onToggle }: Props) {
  const theme = useTheme();
  console.error('診斷：畫通知卡', on, blocked);
  return (
    <View
      style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderSubtle }]}
    >
      <SwitchRow
        title="每晚 12 點通知"
        hint="一則通知列出還沒到的倒數日"
        value={on}
        onChange={onToggle}
      />
      {blocked && (
        <View style={[styles.blocked, { borderTopColor: theme.borderSubtle }]}>
          <Text accessibilityRole="alert" style={[styles.text, { color: theme.textPrimary }]}>
            iPhone 沒有讓倒數日發通知。請到「設定」打開「允許通知」，再回到這裡。
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void Linking.openSettings()}
            style={styles.link}
          >
            <Text style={[styles.linkText, { color: theme.accentText }]}>打開設定</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 32, marginHorizontal: 24, borderWidth: 1, borderRadius: 16 },
  blocked: { marginHorizontal: 16, paddingTop: 12, borderTopWidth: 1 },
  text: { fontSize: 14, lineHeight: 21 },
  link: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 44 },
  linkText: { fontSize: 16, fontWeight: '600' },
});
