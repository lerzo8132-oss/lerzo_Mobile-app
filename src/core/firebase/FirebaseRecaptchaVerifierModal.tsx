import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import type { FirebaseClientConfig } from './firebaseAuth';

const FIREBASE_CDN_VERSION = '12.15.0';

type Props = {
  firebaseConfig?: FirebaseClientConfig;
};

export type FirebaseRecaptchaVerifierModalRef = {
  type: 'recaptcha';
  verify: () => Promise<string>;
  /** Required by Firebase Auth SDK after signInWithPhoneNumber completes. */
  _reset: () => void;
};

function buildRecaptchaHtml(firebaseConfig: FirebaseClientConfig): string {
  return `<!DOCTYPE html><html>
<head>
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
  <script src="https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}/firebase-app-compat.js"></script>
  <script src="https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}/firebase-auth-compat.js"></script>
  <script>firebase.initializeApp(${JSON.stringify(firebaseConfig)});</script>
  <style>
    html, body { height: 100%; margin: 0; padding: 0; background: transparent; }
    #recaptcha-btn { width: 1px; height: 1px; opacity: 0; position: absolute; left: 0; top: 0; }
  </style>
</head>
<body>
  <button id="recaptcha-btn" type="button" onclick="onClickButton()">verify</button>
  <script>
    function post(type, extra) {
      window.ReactNativeWebView.postMessage(JSON.stringify(Object.assign({ type: type }, extra || {})));
    }
    function onVerify(token) {
      post('verify', { token: token });
    }
    function onLoad() {
      post('load');
      window.recaptchaVerifier = new firebase.auth.RecaptchaVerifier(
        'recaptcha-btn',
        { size: 'invisible', callback: onVerify }
      );
      window.recaptchaVerifier.render().then(function() {
        var btn = document.getElementById('recaptcha-btn');
        if (btn) btn.click();
      }).catch(function(err) {
        post('error', { message: String(err) });
      });
    }
    function onError() { post('error'); }
    function onClickButton() {}
    window.addEventListener('message', function(event) {
      if (event.data && event.data.verify) {
        var btn = document.getElementById('recaptcha-btn');
        if (btn) btn.click();
      }
    });
  </script>
  <script src="https://www.google.com/recaptcha/api.js?onload=onLoad&render=explicit" onerror="onError()"></script>
</body></html>`;
}

function RecaptchaWebView({
  firebaseConfig,
  verify,
  onVerify,
  onLoad,
  onError,
  style,
}: {
  firebaseConfig: FirebaseClientConfig;
  verify?: boolean;
  onVerify: (token: string) => void;
  onLoad: () => void;
  onError: (message?: string) => void;
  style?: object;
}) {
  const webViewRef = useRef<WebView>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (webViewRef.current && loaded && verify) {
      webViewRef.current.injectJavaScript(`
        (function(){
          window.dispatchEvent(new MessageEvent('message', { data: { verify: true } }));
        })();
        true;
      `);
    }
  }, [loaded, verify]);

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        switch (data.type) {
          case 'load':
            setLoaded(true);
            onLoad();
            break;
          case 'error':
            onError(data.message);
            break;
          case 'verify':
            onVerify(data.token);
            break;
        }
      } catch {
        onError('Invalid reCAPTCHA response');
      }
    },
    [onError, onLoad, onVerify],
  );

  return (
    <WebView
      ref={webViewRef}
      style={style}
      javaScriptEnabled
      domStorageEnabled
      automaticallyAdjustContentInsets
      scalesPageToFit
      mixedContentMode="always"
      originWhitelist={['*']}
      source={{
        baseUrl: `https://${firebaseConfig.authDomain}`,
        html: buildRecaptchaHtml(firebaseConfig),
      }}
      onMessage={handleMessage}
      onError={() => onError('WebView failed to load verification')}
      onHttpError={() => onError('Verification network error')}
    />
  );
}

export const FirebaseRecaptchaVerifierModal = forwardRef<
  FirebaseRecaptchaVerifierModalRef,
  Props
>(function FirebaseRecaptchaVerifierModal({ firebaseConfig }, ref) {
  const resolveRef = useRef<((token: string) => void) | null>(null);
  const rejectRef = useRef<((error: Error) => void) | null>(null);

  const [invisibleLoaded, setInvisibleLoaded] = useState(false);
  const [invisibleVerify, setInvisibleVerify] = useState(false);
  const [invisibleKey, setInvisibleKey] = useState(1);

  const finishVerify = useCallback((token: string) => {
    resolveRef.current?.(token);
    resolveRef.current = null;
    rejectRef.current = null;
    setInvisibleVerify(false);
    setInvisibleLoaded(false);
    setInvisibleKey((k) => k + 1);
  }, []);

  const failVerify = useCallback((message: string) => {
    console.error('[OTP] verification error:', message);
    rejectRef.current?.(new Error(message));
    resolveRef.current = null;
    rejectRef.current = null;
    setInvisibleVerify(false);
  }, []);

  const resetVerifier = useCallback(() => {
    resolveRef.current = null;
    rejectRef.current = null;
    requestAnimationFrame(() => {
      setInvisibleVerify(false);
      setInvisibleLoaded(false);
      setInvisibleKey((k) => k + 1);
    });
  }, []);

  useImperativeHandle(ref, (): FirebaseRecaptchaVerifierModalRef => ({
    type: 'recaptcha',
    verify: () =>
      new Promise<string>((resolve, reject) => {
        if (!firebaseConfig?.authDomain) {
          reject(new Error('Firebase config is not ready.'));
          return;
        }

        resolveRef.current = resolve;
        rejectRef.current = reject;
        setInvisibleVerify(true);
      }),
    _reset: resetVerifier,
  }));

  if (!firebaseConfig?.authDomain) {
    return null;
  }

  return (
    <View style={styles.hiddenHost} pointerEvents="none">
      <RecaptchaWebView
        key={`invisible-${invisibleKey}`}
        firebaseConfig={firebaseConfig}
        verify={invisibleLoaded && invisibleVerify}
        style={styles.hiddenWebView}
        onLoad={() => setInvisibleLoaded(true)}
        onError={(msg) =>
          failVerify(msg || 'Could not send OTP. Check your connection and try again.')
        }
        onVerify={finishVerify}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  hiddenHost: {
    position: 'absolute',
    width: 1,
    height: 1,
    left: -9999,
    top: 0,
    opacity: 0,
  },
  hiddenWebView: {
    width: 1,
    height: 1,
  },
});
