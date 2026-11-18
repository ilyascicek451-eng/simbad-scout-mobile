import React from "react";
import { Linking, Text } from "react-native";
import { AUTH_WEB_URL } from "../google";
import { parseLinked, target } from "../linked";
import { C } from "../ui";

type Nav = (screen: string, params?: Record<string, string>) => void;

/** Metindeki [[ad|/adres]] işaretleri dokunulabilir: telefonda o ekran açılır, yalnız web'de olan sayfa tarayıcıda.
 *  ``style``: çevredeki yazının biçimi (renk, boyut); bağlantı altın renkli ve altı çizili. */
export function Linked({ text, nav, style }: { text: string; nav?: Nav; style?: object }) {
  return <Text style={style}>{parseLinked(text).map((s, i) => {
    if (!s.href) return <Text key={i}>{s.text}</Text>;
    const go = target(s.href);
    return <Text key={i} accessibilityRole="link" suppressHighlighting={false}
      onPress={() => { if (go.screen && nav) nav(go.screen); else void Linking.openURL(AUTH_WEB_URL + (go.web ?? s.href)); }}
      style={{ color: C.gold, fontWeight: "700", textDecorationLine: "underline" }}>{s.text}</Text>;
  })}</Text>;
}
