import * as ImagePicker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { File } from "expo-file-system";
import { preparePhoto } from "./photo";

export const PROFILE_CAMERA_CAPABILITY = "window.__scoutProfileCamera = true; true;";

export function isProfileCameraPage(raw: string, site: string) {
  try {
    const url = new URL(raw);
    return url.origin === new URL(site).origin && url.pathname === "/profile/account";
  } catch {
    return false;
  }
}

export async function takeProfilePhoto(): Promise<{ image?: string; failed?: true }> {
  const temporary: string[] = [];
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { failed: true };
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], cameraType: ImagePicker.CameraType.front });
    if (result.canceled) return {};
    const asset = result.assets[0];
    temporary.push(asset.uri);
    const image = await preparePhoto(asset, async (uri, actions, options) => {
      const output = await manipulateAsync(uri, actions, { ...options, format: SaveFormat.JPEG });
      temporary.push(output.uri);
      return output;
    });
    return image ? { image } : { failed: true };
  } catch {
    return { failed: true };
  } finally {
    for (const uri of temporary) {
      try { new File(uri).delete(); } catch { /* The system may have cleared the picker cache. */ }
    }
  }
}
