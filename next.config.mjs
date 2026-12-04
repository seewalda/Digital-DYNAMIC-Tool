/** @type {import('next').NextConfig} */
const nextConfig = {
  // Statischen Export aktivieren
  output: 'export',
  
  // Trailing slash für bessere nginx Kompatibilität
  trailingSlash: true,
  
  // Bilder ohne Optimierung (für statischen Export)
  images: {
    unoptimized: true,
  },
  
  // Asset prefix falls du einen Subdomain/Pfad verwendest
  // assetPrefix: '/network-theory',
  
  // Base path falls die App nicht im Root läuft
  // basePath: '/network-theory',
};

export default nextConfig;