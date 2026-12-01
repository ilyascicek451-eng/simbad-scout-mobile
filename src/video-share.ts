import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { toByteArray } from "base64-js";

const MAX_BYTES = 100 * 1024 * 1024;
const MAX_CHUNK = 256 * 1024;
const TYPES = { mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm" } as const;

export const VIDEO_SHARE_CAPABILITY = "window.__scoutVideoShare = true; true;";

export function createVideoShare(reply: (id: string, ok: boolean) => void) {
  let transfer: { id: string; file: File; handle: ReturnType<File["open"]>; size: number; written: number; mime: string } | null = null;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let sharing = false;

  function reset() {
    clearTimeout(timeout);
    if (!transfer) return;
    const stale = transfer;
    transfer = null;
    try { stale.handle.close(); } catch { /* already closed */ }
    try { stale.file.delete(); } catch { /* cache was already cleared */ }
  }

  async function receive(raw: string, from: string, webUrl: string): Promise<void> {
    if (raw.length > Math.ceil(MAX_CHUNK / 3) * 4 + 256) return;
    let msg;
    try {
      const url = new URL(from);
      if (url.origin !== new URL(webUrl).origin || url.pathname !== "/marketing/video") return;
      msg = JSON.parse(raw);
    } catch { return; }
    if (!msg || msg.type !== "scout.videoShare" || typeof msg.id !== "string"
        || !/^[a-f0-9-]{36}$/.test(msg.id)) return;
    const id = msg.id;
    try {
      if (sharing) throw new Error("Share is already open");
      if (msg.part === "start") {
        if (transfer || !Number.isInteger(msg.size) || msg.size < 1 || msg.size > MAX_BYTES
            || !Object.hasOwn(TYPES, msg.ext)) throw new Error("Invalid video");
        // Keep files briefly for applications that read them after Android dismisses the sheet.
        for (const item of Paths.cache.list()) {
          if (item instanceof File && /^scout-video-[a-f0-9-]+\.(mp4|mov|webm)$/.test(item.name)
              && item.modificationTime && Date.now() - item.modificationTime > 60 * 60 * 1000) item.delete();
        }
        const ext = msg.ext as keyof typeof TYPES;
        const file = new File(Paths.cache, `scout-video-${id}.${ext}`);
        file.create();
        transfer = { id, file, handle: file.open(), size: msg.size, written: 0, mime: TYPES[ext] };
      } else {
        if (!transfer || transfer.id !== id) throw new Error("Transfer expired");
        if (msg.part === "chunk") {
          if (msg.offset !== transfer.written || typeof msg.data !== "string"
              || !/^[A-Za-z0-9+/]+={0,2}$/.test(msg.data) || msg.data.length % 4 !== 0) throw new Error("Invalid chunk");
          const bytes = toByteArray(msg.data);
          if (bytes.length > MAX_CHUNK || transfer.written + bytes.length > transfer.size) throw new Error("Invalid chunk size");
          transfer.handle.writeBytes(bytes);
          transfer.written += bytes.length;
        } else if (msg.part === "finish" && transfer.written === transfer.size) {
          const ready = transfer;
          ready.handle.close();
          transfer = null;
          clearTimeout(timeout);
          sharing = true;
          try {
            await Sharing.shareAsync(ready.file.uri, { mimeType: ready.mime });
          } catch (error) {
            ready.file.delete();
            throw error;
          } finally {
            sharing = false;
          }
          reply(id, true);
          return;
        } else throw new Error("Invalid transfer");
      }
      clearTimeout(timeout);
      timeout = setTimeout(reset, 15_000);
      reply(id, true);
    } catch {
      if (transfer?.id === id) reset();
      reply(id, false);
    }
  }

  return { receive, reset };
}
