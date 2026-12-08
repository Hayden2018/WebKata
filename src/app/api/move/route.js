import { NextResponse } from 'next/server'
import { convertPosition, getKataQuery } from '@/server/backend-utils'
import { queryEngine } from '@/server/katago'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
    const dateString = new Date().toISOString()
    try {
        const { game } = await request.json()
        const { difficulty } = game
        const { qid, size, query } = getKataQuery(game)
        const result = await queryEngine(size, qid, query)

        if ('error' in result) {
            console.error(`${dateString} MOVE ERROR ${result.error}`)
            return NextResponse.json(result, { status: 400 })
        }

        const topMove = result.moveInfos[0]
        let x = 0,
            y = 0,
            pass = false
        if (topMove.move === 'pass') pass = true
        else [x, y] = convertPosition(topMove.move)

        console.log(`${dateString} MOVE ${difficulty}`)
        return NextResponse.json({
            x,
            y,
            pass,
            info: {
                score: topMove.scoreLead,
                wr: topMove.winrate,
            },
        })
    } catch (error) {
        console.error(`${dateString} MOVE ERROR ${error.message}`)
        return NextResponse.json({ error: 'Request Failed' }, { status: 400 })
    }
}
