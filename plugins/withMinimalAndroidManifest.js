const { withAndroidManifest } = require('expo/config-plugins');

const REMOVED_PERMISSIONS = new Set([
  'android.permission.RECORD_AUDIO',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
  'android.permission.SYSTEM_ALERT_WINDOW',
]);

function stripAndroidManifest(cfg) {
  return withAndroidManifest(cfg, (config) => {
    const manifest = config.modResults.manifest;
    if (Array.isArray(manifest['uses-permission'])) {
      manifest['uses-permission'] = manifest['uses-permission'].filter((entry) => {
        const name = entry?.$?.['android:name'];
        return !REMOVED_PERMISSIONS.has(name);
      });
    }
    return config;
  });
}

module.exports = function withMinimalAndroidManifest(config) {
  return stripAndroidManifest(config);
};
