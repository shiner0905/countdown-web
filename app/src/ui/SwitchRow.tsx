import { trace } from '../trace';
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
    <View style={styles.row} onLayout={(e) => console.error('診斷：那一列', JSON.stringify(e.nativeEvent.layout))}>
      <View style={styles.text}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>{title}</Text>
        <Text style={[styles.hint, { color: theme.textSecondary }]}>{hint}</Text>
      </View>
      {trace.mode === 'press' ? (
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel={title}
          accessibilityState={{ checked: value }}
          onPress={() => {
            console.error('診斷：開關變', !value);
            onChange(!value);
          }}
        >
          <Switch pointerEvents="none" value={value} trackColor={{ true: theme.accentPrimary }} />
        </Pressable>
      ) : (
      <Switch
        accessibilityLabel={title}
        accessibilityHint={hint}
        value={value}
        onValueChange={(v) => {
          console.error('診斷：開關變', v);
          onChange(v);
        }}
        onLayout={() => console.error('診斷：開關擺好')}
        trackColor={{ true: theme.accentPrimary }}
      />
      )}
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
