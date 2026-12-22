const { withAndroidManifest, AndroidConfig } = require("expo/config-plugins");

// Only registered by the local native test profile. The API guard separately
// requires a literal private LAN/loopback address.
module.exports = config => withAndroidManifest(config, config => {
  const app = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);
  app.$["android:usesCleartextTraffic"] = "true";
  return config;
});
