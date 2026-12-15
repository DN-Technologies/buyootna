import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // The app shared ads as /property/<id> (until Dec 2026), a page that never
  // existed: links already sent still reach the ad
  async redirects() {
    return [
      {
        source: "/property/:id",
        destination: "/properties/:id",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
