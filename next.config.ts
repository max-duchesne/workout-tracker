import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Screens that were merged into Home. An installed app can reopen on its last address.
  async redirects() {
    return ["/history", "/session/:date"].map((source) => ({
      source,
      destination: "/",
      permanent: false,
    }));
  },
};

export default nextConfig;
