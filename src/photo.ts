export const PHOTO_LONG_EDGE = 1280;
export const PHOTO_BASE64_LIMIT = 700_000;

type ManipulatedPhoto = { base64?: string | null };
type Manipulate = (
  uri: string,
  actions: { resize: { width?: number; height?: number } }[],
  options: { compress: number; format: "jpeg"; base64: true },
) => Promise<ManipulatedPhoto>;

/** Resize and encode a picked image so its JSON request remains below the API body limit. */
export async function preparePhoto(
  asset: { uri: string; width: number; height: number },
  manipulate: Manipulate,
): Promise<string | null> {
  const longest = Math.max(asset.width, asset.height);
  const actions = longest > PHOTO_LONG_EDGE
    ? [{ resize: asset.width >= asset.height ? { width: PHOTO_LONG_EDGE } : { height: PHOTO_LONG_EDGE } }]
    : [];

  for (const compress of [0.8, 0.5]) {
    const result = await manipulate(asset.uri, actions, { compress, format: "jpeg", base64: true });
    if (result.base64 && result.base64.length <= PHOTO_BASE64_LIMIT) return result.base64;
  }
  return null;
}
