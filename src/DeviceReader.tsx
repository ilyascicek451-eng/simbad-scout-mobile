import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";
import {
  HTTP_GRACE_MS, PAGE_TIMEOUT_MS, ReadQueue, extractionScript, failure, interimPage, navigationAllowed, parseExtracted, replyFor,
  type PageReply, type ReadRequest,
} from "./device-reader";

export type DeviceReaderHandle = {
  /** Queue one already-validated request; false when the queue is full (the caller answers "refused"). */
  read: (request: ReadRequest) => boolean;
};

/** A hidden second WebView that opens ONE public marketplace page at a time with the user's own connection.
 *  It is private (no shared or third-party cookies, no cache), so the user's own marketplace login never takes part.
 *  NOT `incognito`: on Android that calls CookieManager.removeAllCookies(), which is app-wide and wiped the main
 *  WebView's Scout session (search → sign-in screen loop, 29 Nov). It may only stay on the task's site; it can neither download nor open other apps. Only the
 *  reduced page (product cards + structured data) leaves it. */
export const DeviceReader = forwardRef<DeviceReaderHandle, { onReply: (reply: PageReply) => void }>(function DeviceReader({ onReply }, ref) {
  const queue = useRef(new ReadQueue()).current;
  const [task, setTask] = useState<ReadRequest | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pacing = useRef<ReturnType<typeof setTimeout> | null>(null);
  const httpError = useRef<ReturnType<typeof setTimeout> | null>(null);   // an error status waiting to see if the page moves on
  const reply = useRef(onReply);
  reply.current = onReply;

  const pump = useCallback(() => {
    const step = queue.next();
    if (!step) return;
    if ("waitMs" in step) {
      if (pacing.current) clearTimeout(pacing.current);
      pacing.current = setTimeout(pump, step.waitMs + 20);
      return;
    }
    setTask(step.request);
  }, [queue]);

  const done = useCallback((answer: PageReply) => {
    if (queue.current?.id !== answer.id) return;          // already answered (timeout raced the page)
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (httpError.current) { clearTimeout(httpError.current); httpError.current = null; }
    queue.finish(answer.id);
    setTask(null);
    reply.current(answer);
    pump();
  }, [queue, pump]);

  useEffect(() => {
    if (!task) return;
    timer.current = setTimeout(() => done(failure(task.id, "timeout")), PAGE_TIMEOUT_MS);
    return () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  }, [task, done]);

  useEffect(() => () => {
    if (pacing.current) clearTimeout(pacing.current);
    queue.clear();
  }, [queue]);

  useImperativeHandle(ref, () => ({
    read(request: ReadRequest) {
      const taken = queue.offer(request);
      if (taken) pump();
      return taken;
    },
  }), [queue, pump]);

  if (!task) return null;
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
      style={{ position: "absolute", left: -10, top: -10, width: 1, height: 1, opacity: 0, overflow: "hidden" }}>
      <WebView key={task.id} source={{ uri: task.url }} style={{ width: 390, height: 800 }}
        cacheEnabled={false} sharedCookiesEnabled={false} thirdPartyCookiesEnabled={false}
        domStorageEnabled javaScriptEnabled
        setSupportMultipleWindows={false} javaScriptCanOpenWindowsAutomatically={false}
        allowFileAccess={false} allowFileAccessFromFileURLs={false} allowUniversalAccessFromFileURLs={false}
        geolocationEnabled={false} mediaPlaybackRequiresUserAction allowsInlineMediaPlayback={false}
        originWhitelist={["https://*"]} focusable={false}
        onShouldStartLoadWithRequest={req => navigationAllowed(req.url, task.domain)}
        onFileDownload={() => undefined}
        injectedJavaScript={extractionScript(task.cards, task.ready)}
        onMessage={event => {
          const page = parseExtracted(event.nativeEvent.data);
          if (page && !interimPage(httpError.current !== null, page)) done(replyFor(task, page));
        }}
        onError={() => done(failure(task.id, "failed"))}
        onHttpError={event => {
          // not final yet: the site's own script may load the real page next (the script is injected again there)
          if (httpError.current) return;
          const reason = [401, 403, 429, 503].includes(event.nativeEvent.statusCode) ? "blocked" : "failed";
          httpError.current = setTimeout(() => done(failure(task.id, reason)), HTTP_GRACE_MS);
        }}
        onRenderProcessGone={() => done(failure(task.id, "failed"))} />
    </View>
  );
});
