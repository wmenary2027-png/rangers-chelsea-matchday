const fs = require("fs");
const path = require("path");
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require("expo/config-plugins");

const LEANBACK = "android.intent.category.LEANBACK_LAUNCHER";

/**
 * Lets TV sticks and boxes install the app and show it on their home screen: a touchscreen is not required, the
 * launcher entry is offered to TV home screens with its banner, and the screen is free to lie on its side (the app
 * turns it itself, from the layout the user chose).
 * Also requests a larger heap and hardware acceleration so Fire OS does less GC thrashing while navigating.
 */
module.exports = function withAndroidTv(config) {
  config = withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    const features = (manifest["uses-feature"] ??= []);
    for (const name of ["android.hardware.touchscreen", "android.software.leanback"]) {
      const found = features.find((f) => f.$["android:name"] === name);
      if (found) found.$["android:required"] = "false";
      else features.push({ $: { "android:name": name, "android:required": "false" } });
    }
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);
    app.$["android:banner"] = "@drawable/tv_banner";
    app.$["android:largeHeap"] = "true";
    app.$["android:hardwareAccelerated"] = "true";
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(config.modResults);
    activity.$["android:screenOrientation"] = "unspecified";
    for (const filter of activity["intent-filter"] ?? []) {
      const names = (filter.category ?? []).map((c) => c.$["android:name"]);
      if (names.includes("android.intent.category.LAUNCHER") && !names.includes(LEANBACK)) {
        filter.category.push({ $: { "android:name": LEANBACK } });
      }
    }
    return config;
  });
  return withDangerousMod(config, [
    "android",
    async (config) => {
      const dir = path.join(config.modRequest.platformProjectRoot, "app/src/main/res/drawable-xhdpi");
      fs.mkdirSync(dir, { recursive: true });
      fs.copyFileSync(path.join(config.modRequest.projectRoot, "assets/tv-banner.png"), path.join(dir, "tv_banner.png"));
      return config;
    },
  ]);
};
