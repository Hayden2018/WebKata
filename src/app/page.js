'use client'

import dynamic from 'next/dynamic'
import Loading from '@/components/loading'

const WebKataApp = dynamic(() => import('@/components/WebKataApp'), {
    ssr: false,
    loading: () => <Loading />,
})

export default function HomePage() {
    return <WebKataApp />
}
