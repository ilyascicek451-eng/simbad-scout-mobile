import React, { useMemo, useState } from "react";
import { FlatList, Modal, Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C } from "../ui";

/** Tek satırlık seçim kutusu: dokununca seçenekler tam ekran listede açılır (uzun listede arama kutusu).
 *  Yer kaplayan kart listesi yerine kullanılır. */
export type Opt = { value: string; label: string; group?: string };
export function Select({ label, value, options, onChange, searchPlaceholder, closeText }: {
  label: string; value: string | null; options: Opt[]; onChange: (v: string) => void; searchPlaceholder?: string; closeText: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const insets = useSafeAreaInsets();
  const current = options.find(o => o.value === value);
  const shown = useMemo(() => {
    const t = q.trim().toLocaleLowerCase();
    return t ? options.filter(o => o.label.toLocaleLowerCase().includes(t) || o.value.toLowerCase() === t) : options;
  }, [q, options]);
  const close = () => { setOpen(false); setQ(""); };
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ color: C.muted, fontSize: 13, fontWeight: "700" }}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${current?.label ?? "—"}`} onPress={() => setOpen(true)}
        style={({ pressed }) => ({ minHeight: 54, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8,
          paddingHorizontal: 14, borderRadius: 14, borderWidth: 2, borderColor: pressed ? C.gold : C.line, backgroundColor: C.bg })}>
        <Text numberOfLines={1} style={{ color: current ? C.ink : C.muted, fontSize: 17, flexShrink: 1 }}>{current?.label ?? label}</Text>
        <Text style={{ color: C.gold, fontSize: 18 }}>▾</Text>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom, paddingHorizontal: 16, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <Text accessibilityRole="header" style={{ color: C.ink, fontSize: 20, fontWeight: "800", flexShrink: 1 }}>{label}</Text>
            <Pressable accessibilityRole="button" onPress={close} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 12,
              borderRadius: 12, borderWidth: 2, borderColor: C.gold }}>
              <Text style={{ color: C.gold, fontWeight: "800" }}>{closeText}</Text></Pressable>
          </View>
          {options.length > 12 ? <TextInput value={q} onChangeText={setQ} placeholder={searchPlaceholder} placeholderTextColor={C.muted}
            autoCorrect={false} accessibilityLabel={searchPlaceholder}
            style={{ minHeight: 50, borderRadius: 12, borderWidth: 2, borderColor: C.line, backgroundColor: C.panel, color: C.ink, paddingHorizontal: 12, fontSize: 16 }} /> : null}
          <FlatList data={shown} keyExtractor={(o, n) => `${o.group ?? ""}-${o.value}-${n}`} keyboardShouldPersistTaps="handled"
            renderItem={({ item: o, index }) => <View>
              {o.group && !q && shown[index - 1]?.group !== o.group ?
                <Text style={{ color: C.gold, fontSize: 13, fontWeight: "800", marginTop: index ? 14 : 0, marginBottom: 4 }}>{o.group}</Text> : null}
              <Pressable accessibilityRole="button" accessibilityState={{ selected: o.value === value }}
                onPress={() => { onChange(o.value); close(); }}
                style={({ pressed }) => ({ minHeight: 52, justifyContent: "center", paddingHorizontal: 12, borderBottomWidth: 1, borderColor: C.line,
                  backgroundColor: pressed || o.value === value ? C.pick : "transparent", borderRadius: 8 })}>
                <Text style={{ color: o.value === value ? C.gold : C.ink, fontSize: 17, fontWeight: o.value === value ? "800" : "400" }}>
                  {o.value === value ? "✓ " : ""}{o.label}</Text>
              </Pressable></View>} />
        </View>
      </Modal>
    </View>);
}
