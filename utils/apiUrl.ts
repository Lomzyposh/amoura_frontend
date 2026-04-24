import Constants from "expo-constants";

const getExpoHost = () => {
  // Expo gives us something like: "192.168.1.20:19000"
  const hostUri =
    Constants.expoConfig?.hostUri ??
    Constants.manifest2?.extra?.expoClient?.hostUri;

  if (!hostUri) return null;

  const host = hostUri.split(":")[0]; // extract IP only
  console.log("Detected Expo host:", host);
  return host;
};

export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (__DEV__ && getExpoHost() ? `http://${getExpoHost()}:5000/api` : "");
