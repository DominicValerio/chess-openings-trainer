/** @type {import('next').NextConfig} */
const nextconfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com', // Whitelists Google Profile Photos
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com', // Whitelists GitHub avatars
        port: '',
        pathname: '/**',
      }
    ],
  },
};

export default nextconfig;