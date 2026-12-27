import type { NextConfig } from 'next';

// Leeway has no server: it builds to static files for the web and the Android app alike.
const config: NextConfig = { output: 'export', trailingSlash: true, reactStrictMode: true, images: { unoptimized: true } };
export default config;
