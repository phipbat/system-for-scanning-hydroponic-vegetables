// iOS 27 บังคับให้แอปใช้ UIScene lifecycle ถ้าไม่ใช้ แอปจะแครชทันทีที่เปิด
// (UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption)
//
// Expo 57 มี ExpoAppSceneDelegate มาให้แล้ว แต่ template ที่ prebuild สร้างยังไม่ได้เปิดใช้
// plugin นี้เปิดใช้ให้ทุกครั้งที่สร้างโฟลเดอร์ ios/ ใหม่ จะได้ไม่ต้องแก้มือซ้ำ
//   1. Info.plist  → ใส่ UIApplicationSceneManifest ชี้ไปที่ EXExpoAppSceneDelegate
//   2. AppDelegate → ประกาศ ExpoReactNativeFactoryProvider และเลิกสร้าง window เอง
//                    (scene delegate เป็นคนสร้าง window แล้วเริ่ม React Native ให้)
const { withInfoPlist, withAppDelegate } = require('expo/config-plugins');

const withSceneManifest = (config) =>
  withInfoPlist(config, (cfg) => {
    cfg.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: 'EXExpoAppSceneDelegate',
          },
        ],
      },
    };
    return cfg;
  });

const withSceneAppDelegate = (config) =>
  withAppDelegate(config, (cfg) => {
    if (cfg.modResults.language !== 'swift') {
      throw new Error('withIosSceneLifecycle รองรับเฉพาะ AppDelegate.swift');
    }
    let src = cfg.modResults.contents;

    src = src.replace(
      /class AppDelegate: ExpoAppDelegate \{/,
      'class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {'
    );

    // ตัดส่วนที่สร้าง window และเริ่ม React Native ใน didFinishLaunching ออก
    src = src.replace(
      /#if os\(iOS\) \|\| os\(tvOS\)\s*window = UIWindow\(frame: UIScreen\.main\.bounds\)[\s\S]*?#endif[ \t]*\n(?:[ \t]*\n)?/,
      ''
    );

    if (!src.includes('ExpoReactNativeFactoryProvider') || src.includes('UIScreen.main.bounds')) {
      throw new Error(
        'withIosSceneLifecycle: AppDelegate.swift ไม่ตรงรูปแบบที่คาดไว้ ต้องตรวจ template ของ Expo ใหม่'
      );
    }

    cfg.modResults.contents = src;
    return cfg;
  });

module.exports = (config) => withSceneAppDelegate(withSceneManifest(config));
