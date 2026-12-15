/**
 * iOS universal links: a shared link to a reel, company, office or ad opens
 * the app, where src/app/+native-intent.tsx routes it. Works on the domains
 * in the binary (ios.associatedDomains in apps/mobile/app.config.ts):
 * buyootna.cloud from 1.8.0, buyootna.com from the build after it, and
 * dev.buyootna.com in Buyootna Beta. Apple reads it as JSON from this exact
 * path, with no file extension.
 */
export const dynamic = "force-static";

// Apple Team ID + bundle id (apps/mobile/eas.json submit, app.config.ts)
const APP_IDS = ["WQK745C8P6.com.buyootna.app", "WQK745C8P6.com.buyootna.app.beta"];

// One thing's page (`?*`: at least one character), never the list above it.
// /property/ is the address older app versions shared ads with
const PATHS = ["/reels/*", "/companies/?*", "/offices/?*", "/properties/?*", "/property/?*"];

export function GET() {
  return Response.json({
    applinks: {
      details: [{ appIDs: APP_IDS, components: PATHS.map((path) => ({ "/": path })) }],
    },
  });
}
