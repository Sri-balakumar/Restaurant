// src/screens/DeviceSetup/deviceRegistration.js
// Shared by the QR scanner and the Enter Code screen:
//   - parseRegistrationText(): read a QR payload or a pasted code
//   - submitRegistration(): call the server and turn the answer into
//     { ok } or a dialog to show.
//
// QR payload (server 19.0.3.1.0+): {"a":"ng_reg","d":"<db>","rid":<id>,"c":"NG-XXXX-XXXX"}
// Older servers send no "c" — then we fall back to "rid", as before.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as deviceApi from '@api/services/deviceApi';
import { getHardwareId } from '@api/services/deviceApi';

// Characters the server uses for codes (no 0/O/1/I).
const CODE_CHARS = /^[A-HJ-NP-Z2-9]{8}$/;

/** 'ng k7qf-29xm' → 'NG-K7QF-29XM', or '' when it is not a valid code. */
export function normalizeCode(raw) {
  let s = String(raw || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (s.startsWith('NG')) s = s.slice(2);
  if (!CODE_CHARS.test(s)) return '';
  return `NG-${s.slice(0, 4)}-${s.slice(4)}`;
}

/**
 * Accepts the QR JSON text or a plain code.
 * Returns { code, rid, db } (missing parts are null) or null when unusable.
 */
export function parseRegistrationText(text) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  if (raw.startsWith('{')) {
    try {
      const p = JSON.parse(raw);
      if (p.a !== 'ng_reg' || !p.d) return null;
      return { code: p.c ? normalizeCode(p.c) || null : null, rid: p.rid || null, db: p.d };
    } catch (_) {
      return null;
    }
  }
  const code = normalizeCode(raw);
  return code ? { code, rid: null, db: null } : null;
}

const MESSAGES = {
  invalid: { title: 'Wrong Code', message: 'Wrong or already used code. Check it, or ask your admin for a new one.' },
  expired: { title: 'Code Expired', message: 'This code has expired. Ask your admin to tap "New code" and try again.' },
  used: { title: 'Already Used', message: 'This QR or code has already been used. Ask your admin to tap New for a fresh one.' },
  too_many_attempts: { title: 'Too Many Tries', message: 'Too many wrong codes. Wait 10 minutes and try again.' },
};

/**
 * Registers the device. Returns:
 *   { ok: true }                       → caller navigates to Login
 *   { ok: false, title, message, retry } → caller shows a dialog
 * Throws only on network errors (caller shows "Cannot Reach Server").
 */
export async function submitRegistration({ serverUrl, databaseName, deviceUUID, deviceModel, code, rid }) {
  const result = await deviceApi.registerFromScan({
    baseUrl: serverUrl,
    databaseName,
    deviceId: deviceUUID,
    deviceName: deviceModel || 'NEXGENN Restaurant',
    // Prefer the code; send rid only when there is no code (older servers).
    code: code || null,
    recordId: code ? null : rid || null,
    // Same tablet after "Clear data": lets the server replace its old record.
    hardwareId: await getHardwareId(),
  });

  if (result.status === 'registered' || result.status === 'already_registered') {
    await AsyncStorage.multiSet([
      ['device_server_url', serverUrl.replace(/\/+$/, '')],
      ['device_db_name', databaseName],
      ['device_registered', 'true'],
    ]);
    return { ok: true };
  }
  if (result.status === 'blocked') {
    const serial = result.serial_no || '—';
    return {
      ok: false, retry: false, title: 'Device Blocked',
      message: `This device has been blocked by the administrator.\n\nSerial: ${serial}\n\nGive this Serial to your admin to unblock the device.`,
    };
  }
  const known = MESSAGES[result.status];
  if (known) return { ok: false, retry: true, ...known };
  return {
    ok: false, retry: true, title: 'Registration Failed',
    message: result.message || 'Could not register device. Try again.',
  };
}
