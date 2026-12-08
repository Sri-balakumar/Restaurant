// src/screens/DeviceSetup/DeviceCodeEntryScreen.js
// Register the device by pasting the one-time code shown under the QR on the
// server's Device Registry form — for when there is no second screen to scan.
// Accepts a plain code (NG-XXXX-XXXX) or the whole QR text.

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Text from '@components/Text';
import { FONT_FAMILY } from '@constants/theme';
import StyledConfirmModal from '@components/Modal/StyledConfirmModal';
import { parseRegistrationText, submitRegistration } from './deviceRegistration';

const PURPLE = '#2E294E';
const ORANGE = '#F47B20';

const DeviceCodeEntryScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { deviceUUID, deviceModel, serverUrl, databaseName } = route.params || {};

  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [dialog, setDialog] = useState(null);

  const parsed = parseRegistrationText(text);
  const canSubmit = !!(parsed && (parsed.code || parsed.rid)) && !loading;
  const showHint = text.trim().length > 0 && !parsed;

  const pasteFromClipboard = async () => {
    try {
      // Loaded on tap, not at startup: a build without the native clipboard
      // module must not crash the whole app (red screen).
      const Clipboard = require('expo-clipboard');
      const clip = await Clipboard.getStringAsync();
      if (clip) setText(clip.trim());
    } catch (_) {
      // Ignore — the user can still long-press the box and paste.
    }
  };

  const register = async () => {
    if (!canSubmit) return;
    Keyboard.dismiss();

    if (parsed.db && databaseName && parsed.db !== databaseName) {
      setDialog({
        title: 'Wrong Database',
        message: `This code is for database "${parsed.db}", but you selected "${databaseName}".\n\nAsk your admin for a code from "${databaseName}", or go back and pick "${parsed.db}".`,
        confirmLabel: 'OK',
      });
      return;
    }

    setLoading(true);
    try {
      const res = await submitRegistration({
        serverUrl,
        databaseName: parsed.db || databaseName,
        deviceUUID,
        deviceModel,
        code: parsed.code,
        rid: parsed.rid,
      });
      if (res.ok) {
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        return;
      }
      setDialog({
        title: res.title,
        message: res.message,
        confirmLabel: 'OK',
        onConfirm: res.retry ? undefined : () => navigation.goBack(),
      });
    } catch (_) {
      setDialog({
        title: 'Cannot Reach Server',
        message: `Check that the device and server are on the same network.\n\nServer URL: ${serverUrl}\n\nMake sure the URL uses the network IP (not localhost).`,
        confirmLabel: 'OK',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtnTop}>
          <Text style={styles.topBtnText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.topTitle}>Enter Registration Code</Text>
        <View style={{ width: 80 }} />
      </View>

      <View style={styles.body}>
        <Text style={styles.help}>
          On the server open Device Registry → New, tap the copy icon next to the code,
          then paste it here.
        </Text>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="NG-XXXX-XXXX"
            placeholderTextColor="#aaa"
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={register}
          />
          <TouchableOpacity style={styles.pasteBtn} onPress={pasteFromClipboard}>
            <Text style={styles.pasteText}>Paste</Text>
          </TouchableOpacity>
        </View>
        {showHint ? (
          <Text style={styles.hint}>A code looks like NG-K7QF-29XM (8 letters/numbers).</Text>
        ) : null}

        <TouchableOpacity
          style={[styles.registerBtn, !canSubmit && styles.registerBtnOff]}
          onPress={register}
          disabled={!canSubmit}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.registerText}>Register Device</Text>}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.replace('DeviceQRScanner', route.params)}
          style={styles.switchLink}
        >
          <Text style={styles.switchText}>Have a second screen? Scan the QR instead</Text>
        </TouchableOpacity>
      </View>

      <StyledConfirmModal
        isVisible={!!dialog}
        title={dialog?.title}
        message={dialog?.message}
        confirmLabel={dialog?.confirmLabel || 'OK'}
        onConfirm={() => { const d = dialog; setDialog(null); d?.onConfirm?.(); }}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: PURPLE,
  },
  backBtnTop: { width: 80 },
  topBtnText: { color: '#fff', fontSize: 14, fontFamily: FONT_FAMILY.urbanistBold },
  topTitle: { color: '#fff', fontSize: 17, fontFamily: FONT_FAMILY.urbanistBold },
  body: { padding: 24 },
  help: { fontSize: 14, color: '#555', lineHeight: 21, marginBottom: 20, textAlign: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  input: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: PURPLE,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 20,
    letterSpacing: 1,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    color: '#222',
  },
  pasteBtn: {
    marginLeft: 10,
    backgroundColor: '#ECEAF4',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  pasteText: { color: PURPLE, fontFamily: FONT_FAMILY.urbanistBold, fontSize: 15 },
  hint: { color: '#C0392B', fontSize: 12, marginTop: 8 },
  registerBtn: {
    marginTop: 24,
    backgroundColor: ORANGE,
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
  },
  registerBtnOff: { opacity: 0.4 },
  registerText: { color: '#fff', fontFamily: FONT_FAMILY.urbanistBold, fontSize: 16 },
  switchLink: { marginTop: 20, alignItems: 'center' },
  switchText: { color: PURPLE, fontSize: 13, textDecorationLine: 'underline' },
});

export default DeviceCodeEntryScreen;
