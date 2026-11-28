import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
    async redirects() {
        return [
            { source: '/RU', destination: '/', statusCode: 301 },
            { source: '/RU/spetsialisty', destination: '/spetsialisty', statusCode: 301 },
            { source: '/RU/o-nas', destination: '/o-nas', statusCode: 301 },
        ]
    },
}

export default nextConfig
