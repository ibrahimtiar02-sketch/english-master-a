import React, { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { BackButton } from '@/components/BackButton';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import {
  getLastSyncAt,
  getSavedSession,
  isSupabaseConfigured,
  saveSession,
  signInWithEmail,
  signUpWithEmail,
  type SupabaseSession,
} from '@/services/supabase';
import {
  exportBackupSnapshot,
  importBackupSnapshot,
  pullCloudBackup,
  pushCloudBackup,
} from '@/services/sync';
import { useVocab } from '@/store/vocabStore';
import { useGrammar } from '@/store/grammarStore';
import { usePractice } from '@/store/practiceStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/colors';
import { font } from '@/theme/fonts';
import { fmt } from '@/i18n/format';
import { useT } from '@/i18n';

export default function SyncScreen() {
  const t = useT();
  const { colors } = useTheme();
  const hydrateVocab = useVocab((s) => s.hydrate);
  const hydrateGrammar = useGrammar((s) => s.hydrate);
  const hydratePractice = usePractice((s) => s.hydrate);

  const configured = isSupabaseConfigured();
  const [session, setSession] = useState<SupabaseSession | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [backupJson, setBackupJson] = useState('');

  useEffect(() => {
    void Promise.all([getSavedSession(), getLastSyncAt()]).then(([s, ls]) => {
      setSession(s);
      setLastSync(ls);
    });
  }, []);

  async function rehydrateAll() {
    await Promise.all([hydrateVocab(), hydrateGrammar(), hydratePractice()]);
  }

  async function handleAuth(mode: 'signin' | 'signup') {
    if (!email.trim() || !password || busy) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const next = mode === 'signin'
        ? await signInWithEmail(email, password)
        : await signUpWithEmail(email, password);
      setSession(next);
      setPassword('');
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Auth failed');
    } finally {
      setBusy(false);
    }
  }

  async function handlePush() {
    if (!session || busy) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const ts = await pushCloudBackup(session);
      setLastSync(ts);
      setStatusMsg(t.sync.successPush);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Sync failed');
    } finally {
      setBusy(false);
    }
  }

  async function handlePull() {
    if (!session || busy) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const ts = await pullCloudBackup(session);
      if (!ts) {
        setStatusMsg(t.sync.noCloudBackup);
      } else {
        await rehydrateAll();
        setLastSync(ts);
        setStatusMsg(t.sync.successPull);
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Restore failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleExportLocal() {
    setErrorMsg(null);
    setStatusMsg(null);
    const snap = await exportBackupSnapshot();
    setBackupJson(JSON.stringify(snap, null, 2));
  }

  async function handleImportLocal() {
    if (!backupJson.trim() || busy) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await importBackupSnapshot(backupJson);
      await rehydrateAll();
      setStatusMsg(t.sync.successImport);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Invalid JSON');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <BackButton />
      <View>
        <AppText variant="title" accessibilityRole="header">{t.sync.title}</AppText>
        <AppText muted>{t.sync.subtitle}</AppText>
      </View>

      <Card style={s.card}>
        <AppText variant="heading" style={{ color: configured ? colors.success : colors.warning }}>
          {configured ? t.sync.supabaseConnected : t.sync.supabaseNotConfigured}
        </AppText>
        {!configured ? (
          <AppText variant="caption" muted>{t.sync.supabaseHint}</AppText>
        ) : session ? (
          <View style={s.section}>
            <AppText>{fmt(t.sync.signedInAs, { email: session.email })}</AppText>
            {lastSync ? (
              <AppText variant="caption" muted>{fmt(t.sync.lastSync, { date: lastSync.slice(0, 16).replace('T', ' ') })}</AppText>
            ) : null}
            <Button label={t.sync.pushCloud} disabled={busy} onPress={() => { void handlePush(); }} />
            <Button variant="ghost" label={t.sync.pullCloud} disabled={busy} onPress={() => { void handlePull(); }} />
            <Button
              variant="ghost"
              label={t.sync.signOut}
              onPress={() => { void saveSession(null).then(() => setSession(null)); }}
            />
          </View>
        ) : (
          <View style={s.section}>
            <TextField
              value={email}
              onChangeText={setEmail}
              placeholder={t.sync.emailLabel}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <TextField
              value={password}
              onChangeText={setPassword}
              placeholder={t.sync.passwordLabel}
              secureTextEntry
            />
            <Button label={t.sync.signIn} disabled={busy} onPress={() => { void handleAuth('signin'); }} />
            <Button variant="ghost" label={t.sync.signUp} disabled={busy} onPress={() => { void handleAuth('signup'); }} />
          </View>
        )}
      </Card>

      {statusMsg ? (
        <Card style={{ borderColor: colors.success, borderWidth: 1 }}>
          <AppText style={{ color: colors.success }}>{statusMsg}</AppText>
        </Card>
      ) : null}
      {errorMsg ? (
        <Card style={{ borderColor: colors.danger, borderWidth: 1 }}>
          <AppText style={{ color: colors.danger }}>{errorMsg}</AppText>
        </Card>
      ) : null}

      <Card style={s.card}>
        <AppText variant="heading">{t.sync.localBackupTitle}</AppText>
        <AppText variant="caption" muted>{t.sync.localBackupBody}</AppText>
        <Button variant="ghost" label={t.sync.exportBtn} onPress={() => { void handleExportLocal(); }} />
        <TextInput
          value={backupJson}
          onChangeText={setBackupJson}
          placeholder={t.sync.importPlaceholder}
          placeholderTextColor={colors.textMuted}
          multiline
          textAlignVertical="top"
          style={[s.jsonInput, { color: colors.text, backgroundColor: colors.surfaceAlt }]}
        />
        <Button label={t.sync.importBtn} disabled={!backupJson.trim() || busy} onPress={() => { void handleImportLocal(); }} />
      </Card>
    </Screen>
  );
}

const s = StyleSheet.create({
  card: { gap: 12 },
  section: { gap: 10 },
  jsonInput: {
    minHeight: 110,
    maxHeight: 200,
    borderRadius: radius.md,
    padding: 12,
    fontFamily: font.regular,
    fontSize: 12,
    writingDirection: 'ltr',
    textAlign: 'left',
  },
});
