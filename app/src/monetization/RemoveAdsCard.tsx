import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { AdsConsent, AdsConsentPrivacyOptionsRequirementStatus } from 'react-native-google-mobile-ads';
import { useTheme } from '../theme/colors';
import { startAds } from './ads';
import { PRIVACY_POLICY_URL } from './settings';
import type { RemoveAds } from './useRemoveAds';

/** 清單最下面的「去除廣告」。買過之後只剩一行說明。 */
export function RemoveAdsCard({ removeAds }: { removeAds: RemoveAds }) {
  const theme = useTheme();
  const { ownership, price, busy, message, buy, restore, reloadPrice } = removeAds;
  if (ownership === 'checking') return null;

  return (
    <View style={styles.card}>
      {ownership === 'owned' ? (
        <Text style={[styles.text, { color: theme.textSecondary }]}>已去除廣告，謝謝支持。</Text>
      ) : (
        <>
          <Text style={[styles.text, { color: theme.textSecondary }]}>買一次，以後都不會再有廣告。</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy, disabled: busy }}
            disabled={busy}
            onPress={price ? buy : reloadPrice}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: theme.surfaceElevated, opacity: pressed || busy ? 0.6 : 1 },
            ]}
          >
            {busy ? (
              <ActivityIndicator color={theme.accentText} accessibilityLabel="處理中" />
            ) : (
              <Text style={[styles.buttonText, { color: theme.accentText }]}>
                {price ? `去除廣告 ${price}` : '連不到 App Store，再試一次'}
              </Text>
            )}
          </Pressable>
          {message && (
            <Text accessibilityRole="alert" style={[styles.text, { color: theme.textPrimary }]}>
              {message}
            </Text>
          )}
          <View style={styles.links}>
            <TextButton title="恢復購買" onPress={restore} disabled={busy} />
            <AdPrivacyButton />
          </View>
        </>
      )}
      {PRIVACY_POLICY_URL !== null && (
        <TextButton title="隱私權說明" onPress={() => void Linking.openURL(PRIVACY_POLICY_URL!)} />
      )}
    </View>
  );
}

/** 有些地區（例如歐洲）規定要能隨時改廣告同意，Google 說需要時才出現。 */
function AdPrivacyButton() {
  const [required, setRequired] = useState(false);
  useEffect(() => {
    let mounted = true;
    void startAds()
      .then(() => AdsConsent.getConsentInfo())
      .then((info) => {
        const { REQUIRED } = AdsConsentPrivacyOptionsRequirementStatus;
        if (mounted) setRequired(info.privacyOptionsRequirementStatus === REQUIRED);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);
  if (!required) return null;
  return (
    <TextButton
      title="廣告隱私設定"
      onPress={() => void AdsConsent.showPrivacyOptionsForm().catch(() => {})}
    />
  );
}

interface TextButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
}

function TextButton({ title, onPress, disabled }: TextButtonProps) {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} style={styles.link}>
      <Text style={[styles.linkText, { color: theme.textSecondary }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: 10, paddingTop: 44, paddingHorizontal: 24 },
  text: { fontSize: 14, lineHeight: 21, textAlign: 'center' },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 220,
    paddingHorizontal: 24,
    borderRadius: 24,
  },
  buttonText: { fontSize: 16, fontWeight: '600' },
  links: { flexDirection: 'row', gap: 20 },
  link: { justifyContent: 'center', minHeight: 44 },
  linkText: { fontSize: 14, textDecorationLine: 'underline' },
});
