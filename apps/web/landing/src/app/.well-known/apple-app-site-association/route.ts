/**
 * iOS universal links: lets a shared reel link (https://buyootna.cloud/reels/<id>)
 * open the Buyootna app (1.8.0 on: ios.associatedDomains in apps/mobile/app.config.ts).
 * Apple reads it as JSON from this exact path, with no file extension.
 */
export const dynamic = "force-static";

// Apple Team ID + bundle id (apps/mobile/eas.json submit, app.config.ts)
const APP_ID = "WQK745C8P6.com.buyootna.app";

export function GET() {
  return Response.json({
    applinks: {
      details: [{ appIDs: [APP_ID], components: [{ "/": "/reels/*" }] }],
    },
  });
}
