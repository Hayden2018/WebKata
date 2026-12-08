'use client'

import { useEffect, useRef } from 'react'

export default function PlotlyChart({ data, layout, config }) {
    const containerRef = useRef(null)

    useEffect(() => {
        let cancelled = false
        let plotlyModule = null
        const node = containerRef.current

        import('plotly.js-basic-dist-min').then((mod) => {
            if (cancelled || !node) return
            plotlyModule = mod.default || mod
            plotlyModule.react(node, data, layout, config)
        })

        return () => {
            cancelled = true
            if (plotlyModule && node) {
                plotlyModule.purge(node)
            }
        }
    }, [data, layout, config])

    return <div ref={containerRef} style={{ width: layout?.width, height: layout?.height }} />
}
