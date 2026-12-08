// AppAlert.js
// App-styled replacement for React Native's Alert.alert.
// Call appAlert(title, message, buttons?, options?) exactly like Alert.alert;
// <AppAlertHost /> (mounted once in App.js) shows it with StyledConfirmModal.
import React, { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import StyledConfirmModal from './StyledConfirmModal';

let pushAlert = null; // set while the host is mounted
const queue = [];

export function appAlert(title, message, buttons, options) {
  if (!pushAlert) {
    // Host not mounted (should not happen): keep the old behaviour.
    Alert.alert(title, message, buttons, options);
    return;
  }
  pushAlert({ title, message, buttons, options });
}

export function AppAlertHost() {
  const [current, setCurrent] = useState(null);
  const [visible, setVisible] = useState(false);

  const busy = useRef(false); // an alert is on screen (or closing)

  useEffect(() => {
    pushAlert = (a) => {
      queue.push(a);
      if (busy.current) return; // the next one waits in the queue
      busy.current = true;
      setCurrent(queue.shift());
      setVisible(true);
    };
    return () => { pushAlert = null; };
  }, []);

  const showNext = () => {
    const next = queue.shift() || null;
    busy.current = !!next;
    setCurrent(next);
    setVisible(!!next);
  };

  // Close first, then run the button's action (it may open another alert).
  const run = (btn) => {
    setVisible(false);
    setTimeout(() => {
      showNext();
      if (btn && typeof btn.onPress === 'function') btn.onPress();
    }, 320);
  };

  if (!current) return null;

  const list = Array.isArray(current.buttons) && current.buttons.length
    ? current.buttons.slice(0, 3)
    : [{ text: 'OK' }];
  const cancelBtn = list.find((b) => b.style === 'cancel');
  const others = list.filter((b) => b !== cancelBtn);
  const confirmBtn = others[0] || cancelBtn;
  const extraBtn = others[1];
  const cancelable = current.options?.cancelable !== false;
  const dismiss = () => {
    if (cancelBtn) return run(cancelBtn);
    if (list.length === 1) return run(list[0]);
    if (cancelable) return run(null);
  };

  return (
    <StyledConfirmModal
      isVisible={visible}
      title={current.title}
      message={current.message}
      confirmLabel={confirmBtn?.text || 'OK'}
      onConfirm={() => run(confirmBtn)}
      extraLabel={extraBtn?.text}
      onExtra={extraBtn ? () => run(extraBtn) : undefined}
      cancelLabel={cancelBtn && cancelBtn !== confirmBtn ? (cancelBtn.text || 'Cancel') : undefined}
      onCancel={dismiss}
    />
  );
}

export default appAlert;
