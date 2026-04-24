import React from "react";
import { Stack } from "expo-router";

export default function ChatLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        // tabBarStyle: { display: "none" }, // Hide tab bar for chat stack
      }}
    >
      <Stack.Screen name="[matchId]" />
    </Stack>
  );
}
