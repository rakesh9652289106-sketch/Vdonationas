const config = {
  appId: 'com.vasavi.donations',
  appName: 'Sri Vasavi Donations',
  webDir: 'out',           // Next.js static export output folder
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
