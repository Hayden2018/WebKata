/** @type {import('next').NextConfig} */
const nextConfig = {
    compiler: {
        styledComponents: true,
    },
    serverExternalPackages: ['@sabaki/deadstones'],
}

export default nextConfig
