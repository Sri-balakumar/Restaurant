import Toast from 'react-native-toast-message';

// App-styled toast on every platform (was Android's native grey toast).
export const showToastMessage = (message) => {
  Toast.show({
    type: 'info',
    text1: String(message ?? ''),
    position: 'bottom',
    visibilityTime: 3000, // 3 seconds
  });
};
