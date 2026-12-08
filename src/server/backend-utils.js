import { randomUUID } from 'crypto'

export function getInitialMoves(handicap) {
    const moves = []
    if (handicap >= 2) {
        moves.push(['B', 'Q16'])
        moves.push(['B', 'D4'])
    }
    if (handicap >= 3) moves.push(['B', 'D16'])
    if (handicap >= 4) moves.push(['B', 'Q4'])
    if (handicap >= 5) moves.push(['B', 'K10'])
    if (handicap >= 6) {
        moves.pop()
        moves.push(['B', 'D10'])
        moves.push(['B', 'Q10'])
    }
    if (handicap >= 7) moves.push(['B', 'K10'])
    if (handicap >= 8) {
        moves.pop()
        moves.push(['B', 'K4'])
        moves.push(['B', 'K16'])
    }
    if (handicap >= 9) moves.push(['B', 'K10'])
    return moves
}

export function convertCoordinate(x, y) {
    let s = 'ABCDEFGHJKLMNOPQRST'
    return s.charAt(x) + (19 - y).toString()
}

export function convertPosition(pos) {
    let s = 'ABCDEFGHJKLMNOPQRST'
    let x = s.indexOf(pos.charAt(0))
    let y = 19 - parseInt(pos.slice(1), 10)
    return [x, y]
}

const visitMap = {
    '1D': 5,
    '2D': 10,
    '3D': 20,
    '4D': 60,
    '5D': 20,
    '6D': 50,
    '7D': 200,
    '8D': 10,
    '9D': 30,
    '10D': 90,
}

const sizeMap = {
    '1D': '6B',
    '2D': '6B',
    '3D': '6B',
    '4D': '6B',
    '5D': '10B',
    '6D': '10B',
    '7D': '10B',
    '8D': '18B',
    '9D': '18B',
    '10D': '18B',
}

export function getKataQuery(game) {
    const qid = randomUUID()
    const { difficulty } = game
    const visits = visitMap[difficulty]
    const size = sizeMap[difficulty]
    if (!visits || !size) {
        throw new Error(`Unsupported difficulty: ${difficulty}`)
    }
    const query = { id: qid, maxVisits: visits, ...game }
    delete query.difficulty
    return {
        qid,
        size,
        query: JSON.stringify(query) + '\n',
    }
}
