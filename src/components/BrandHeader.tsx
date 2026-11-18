import React from "react";
import {Image, Pressable, Text, View} from "react-native";
import {C} from "../ui";

/** Tek satırlık üst şerit: uygulama adı, bulunulan ekran ve "⋯ Daha fazla" (uzman araçları, ayarlar).
 *  Ana gezinme alttaki sekmelerdedir; bu yüzden üst şerit ekranı kaplamaz. */
export function BrandHeader({appName,section,menuLabel,openLabel,expanded,onOpen}: {
  appName:string;tagline?:string;section:string;menuLabel:string;openLabel:string;expanded:boolean;onOpen:()=>void;
}) {
  return (
    <View style={{borderBottomWidth:1,borderColor:C.line,paddingHorizontal:16,paddingVertical:10,flexDirection:"row",alignItems:"center",gap:10}}>
      <Image source={require("../../assets/icon.png")} accessible={false} style={{width:36,height:36,borderRadius:9,flexShrink:0}} />
      <View style={{flex:1,minWidth:0}}>
        <Text accessibilityRole="header" numberOfLines={1} style={{color:C.ink,fontSize:17,fontWeight:"800"}}>{appName}</Text>
        <Text numberOfLines={1} style={{color:C.muted,fontSize:12}}>{section}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={openLabel} accessibilityState={{expanded}} onPress={onOpen}
        style={({pressed})=>({minHeight:44,minWidth:44,paddingHorizontal:12,borderRadius:12,borderWidth:2,borderColor:C.line,
          backgroundColor:pressed?C.pick:"transparent",alignItems:"center",justifyContent:"center"})}>
        <Text style={{color:C.gold,fontSize:15,fontWeight:"700"}}>⋯ {menuLabel}</Text>
      </Pressable>
    </View>
  );
}
