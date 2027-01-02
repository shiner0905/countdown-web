import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useTheme } from '../theme/colors';

interface Props {
  title: string;
  hint: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

/** 左邊標題和說明，右邊開關 */
export function SwitchRow({ title, hint, value, onChange }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>{title}</Text>
        <Text style={[styles.hint, { color: theme.textSecondary }]}>{hint}</Text>
      </View>
      {/* iPhone 很忙時（例如 App 剛打開），內建開關偶爾會漏掉按下的動作，所以由外層接收。左右滑也算。 */}
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={title}
        accessibilityHint={hint}
        accessibilityState={{ checked: value }}
        hitSlop={10}
        onPress={() => onChange(!value)}
      >
        <Switch pointerEvents="none" value={value} trackColor={{ true: theme.accentPrimary }} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    padding: 16,
  },
  text: { flex: 1 },
  title: { fontSize: 16, fontWeight: '600', lineHeight: 24 },
  hint: { marginTop: 2, fontSize: 13, lineHeight: 19 },
});
