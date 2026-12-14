const { withAppBuildGradle } = require('expo/config-plugins');

// android/ được sinh lại mỗi lần prebuild nên cấu hình ký phải chèn qua plugin.
module.exports = (config) =>
  withAppBuildGradle(config, (cfg) => {
    let gradle = cfg.modResults.contents;
    const replace = (pattern, value) => {
      if (!pattern.test(gradle)) throw new Error(`signing plugin: không thấy ${pattern} trong build.gradle`);
      gradle = gradle.replace(pattern, value);
    };

    replace(/versionCode \d+/, 'versionCode((System.getenv("LITE_VERSION_CODE") ?: "1").toInteger())');
    replace(
      /signingConfigs \{/,
      `signingConfigs {
        if (System.getenv("LITE_KEYSTORE")) {
            release {
                storeFile file(System.getenv("LITE_KEYSTORE"))
                storePassword System.getenv("LITE_KEYSTORE_PASSWORD")
                keyAlias System.getenv("LITE_KEY_ALIAS")
                keyPassword System.getenv("LITE_KEYSTORE_PASSWORD")
            }
        }`,
    );
    replace(
      /(release \{\s*(?:\/\/.*\n\s*)*)signingConfig signingConfigs\.debug/,
      '$1signingConfig System.getenv("LITE_KEYSTORE") ? signingConfigs.release : signingConfigs.debug',
    );

    cfg.modResults.contents = gradle;
    return cfg;
  });
