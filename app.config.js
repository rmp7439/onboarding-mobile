export default ({ config }) => {
  const local = process.env.EXPO_PUBLIC_APP_MODE === "local";
  return {
    ...config,
    name: local ? "Onboarding Test" : "Onboarding",
    slug: "onboarding-app",
    version: "1.0.7",
    runtimeVersion: {
      policy: "appVersion"
    },
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: local ? "onboardingapp-test" : "onboardingapp",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    ios: {
      supportsTablet: true
    },
    android: {
      package: local ? "com.anonymous.onboardingapp.test" : "com.anonymous.onboardingapp",
      ...(!local ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON || "./google-services.json" } : {}),
      adaptiveIcon: {
        backgroundColor: "#E6F4FE",
        foregroundImage: "./assets/images/android-icon-foreground.png",
        backgroundImage: "./assets/images/android-icon-background.png",
        monochromeImage: "./assets/images/android-icon-monochrome.png"
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false
    },
    web: {
      output: "static",
      favicon: "./assets/images/favicon.png"
    },
    plugins: [
      "expo-router",
      ...(local ? ["./plugins/withLocalAndroidNetwork.cjs"] : []),
      ["expo-secure-store", { configureAndroidBackup: true }],
      [
        "expo-splash-screen",
        {
          image: "./assets/images/splash-icon.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#ffffff",
          dark: {
            backgroundColor: "#000000"
          }
        }
      ],
      [
        "expo-notifications",
        {
          icon: "./assets/images/icon.png",
          color: "#007AFF",
          defaultChannel: "default"
        }
      ]
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true
    },
    extra: {
      router: {},
      eas: {
        projectId: "42d3a85d-bb43-4d45-9f12-7416e5dcf6d5"
      }
    },
    updates: local ? { enabled: false } : {
      url: "https://u.expo.dev/42d3a85d-bb43-4d45-9f12-7416e5dcf6d5"
    }
  };
};