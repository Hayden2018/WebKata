function get2DArray(size, filler = 0) {
    let i = size
    let arr = new Array(size)
    while (i--) arr[size - i - 1] = new Array(size).fill(filler)
    return arr
}

export function getInitialBoard(handicap) {
    let board = get2DArray(19, '_')
    if (handicap >= 2) {
        board[15][3] = 'B'
        board[3][15] = 'B'
    }
    if (handicap >= 3) board[3][3] = 'B'
    if (handicap >= 4) board[15][15] = 'B'
    if (handicap >= 5) board[9][9] = 'B'
    if (handicap >= 6) {
        board[9][9] = '_'
        board[3][9] = 'B'
        board[15][9] = 'B'
    }
    if (handicap >= 7) board[9][9] = 'B'
    if (handicap >= 8) {
        board[9][9] = '_'
        board[9][15] = 'B'
        board[9][3] = 'B'
    }
    if (handicap >= 9) board[9][9] = 'B'
    return board
}

export function getInitialGroup(handicap) {
    let board = get2DArray(19, -1)
    let g = 0
    if (handicap >= 2) {
        board[15][3] = g++
        board[3][15] = g++
    }
    if (handicap >= 3) board[3][3] = g++
    if (handicap >= 4) board[15][15] = g++
    if (handicap >= 5) board[9][9] = g
    if (handicap >= 6) {
        board[9][9] = -1
        board[3][9] = g++
        board[15][9] = g++
    }
    if (handicap >= 7) board[9][9] = g
    if (handicap >= 8) {
        board[9][9] = -1
        board[9][15] = g++
        board[9][3] = g++
    }
    if (handicap >= 9) board[9][9] = g
    return board
}

export function getInitialLife(handicap) {
    let life = {}
    if (handicap < 2) return life
    for (let i = 0; i < handicap; ++i) life[i] = 4
    return life
}

export function getInitialMoves(handicap) {
    let moves = []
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

export function convertBoardNumeric(board) {
    let map = { B: 1, W: -1, _: 0 }
    return board.map((row) => row.map((p) => map[p]))
}

export function deepCopy(o) {
    return JSON.parse(JSON.stringify(o))
}
