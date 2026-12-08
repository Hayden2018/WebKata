import { NextResponse } from 'next/server'
import { getInitialMoves, getKataQuery } from '@/server/backend-utils'
import { queryEngine } from '@/server/katago'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
    const dateString = new Date().toISOString()
    try {
        const { rules, difficulty, komi, handicap } = await request.json()
        const gameState = {
            rules,
            initialStones: getInitialMoves(handicap),
            initialPlayer: handicap >= 2 ? 'W' : 'B',
            difficulty,
            komi,
            moves: [],
            boardXSize: 19,
            boardYSize: 19,
        }
        const { qid, size, query } = getKataQuery(gameState)
        const result = await queryEngine(size, qid, query)

        if ('error' in result) {
            console.error(`${dateString} CREATE ERROR ${result.error}`)
            return NextResponse.json(result, { status: 400 })
        }

        const topMove = result.moveInfos[0]
        console.log(`${dateString} CREATE ${difficulty}`)
        return NextResponse.json({
            gid: qid,
            score: topMove.scoreLead,
            wr: topMove.winrate,
        })
    } catch (error) {
        console.error(`${dateString} CREATE ERROR ${error.message}`)
        return NextResponse.json({ error: 'Request Failed' }, { status: 400 })
    }
}
