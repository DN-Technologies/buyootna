/**
 * Android App Links: lets a shared reel link (https://buyootna.cloud/reels/<id>)
 * open the Buyootna app (1.8.0 on: android.intentFilters in apps/mobile/app.config.ts).
 */
export const dynamic = "force-static";

const PACKAGE = "com.constyoussef.buyootna.login";

// SHA-256 of each key that signs the app: the EAS signing key (read from the
// 1.7.0 build). A Google Play app-signing key (Play Console → App integrity)
// goes here too if the app is installed from Play.
const FINGERPRINTS = [
  "00:91:F1:DB:1D:CE:0A:87:0C:B6:8E:4C:37:8E:F0:21:B4:AE:70:43:93:12:1E:70:B4:31:A2:BA:8D:E5:97:5C",
];

export function GET() {
  return Response.json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: PACKAGE,
        sha256_cert_fingerprints: FINGERPRINTS,
      },
    },
  ]);
}
