import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async redirects() {
    // The public sign-in page was a non-functional placeholder and public
    // registration is disabled. Staff sign in at /admin/login.
    return [{ source: '/login', destination: '/admin/login', permanent: false }];
  },
};
export default nextConfig;
