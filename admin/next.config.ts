import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/admin",
  outputFileTracingRoot: process.cwd(),
  /* config options here */
  images:{
    remotePatterns:[
      {
        protocol:"https",
        hostname:"images.pexels.com",
      }
    ]
  }
};

export default nextConfig;
