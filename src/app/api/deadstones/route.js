import { NextResponse } from 'next/server'
import deadstones from '@sabaki/deadstones'
import { convertCoordinate } from '@/server/backend-utils'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
    const dateString = new Date().toISOString()
    try {
        const { board } = await request.json()
        const rawVertices = await deadstones.guess(board, { finished: true, iterations: 200 })
        const vertices = rawVertices.map((v) => {
            const [y, x] = v
            return convertCoordinate(x, y)
        })
        console.log(`${dateString} COUNT`)
        return NextResponse.json({ vertices })
    } catch (error) {
        console.error(`${dateString} COUNT ERROR ${error.message}`)
        return NextResponse.json({ error: 'Request Failed' }, { status: 400 })
    }
}
