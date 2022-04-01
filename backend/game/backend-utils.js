function get2DArray(size, filler=0) {
  let i = size
  let arr = new Array(size)
  while (i--) arr[size - i - 1] = new Array(size).fill(filler)
  return arr
}

function getInitialBoard(handicap) {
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

function getInitialGroup(handicap) {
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

function getInitialLife(handicap) {
  let life = {}
  if (handicap < 2) return life
  for (let i = 0; i < handicap; ++i) life[i] = 4
  return life
}

function getInitialMoves(handicap) {
  let moves = []
  if (handicap >= 2) {
    moves.push()
    moves.push(['B', 'Q16'])
    moves.push(['B', 'D4'])
  }
  if (handicap >= 3) moves.push(['B', 'D16'])
  if (handicap >= 4) moves.push(['B', 'Q4'])
  if (handicap >= 5) moves.push(['B', 'K11'])
  if (handicap >= 6) {
    moves.pop()
    moves.push(['B', 'D10'])
    moves.push(['B', 'Q10'])
  }
  if (handicap >= 7) moves.push(['B', 'K11'])
  if (handicap >= 8) {
    moves.pop()
    moves.push(['B', 'K4'])
    moves.push(['B', 'K16'])
  }
  if (handicap >= 9) moves.push(['B', 'K11'])
  return moves
}

function convertCoordinate(x, y) {
  let s = 'ABCDEFGHJKLMNOPQRST'
  return s.charAt(x) + (19 - y).toString()
}

function convertPosition(pos) {
  let s = 'ABCDEFGHJKLMNOPQRST'
  let x = s.indexOf(pos.charAt(0))
  let y = 19 - parseInt(pos.slice(1))
  return [x, y]
}

function deepCopy(o) {
  return JSON.parse(JSON.stringify(o))
}

function getKataQuery(qid, game) {
  let visitMap = {'1D': 2, '2D': 2, '3D': 30, '4D': 2, '5D': 30, '6D': 2, '7D': 30, '8D': 10, '9D': 100}
  let query = {
    id: qid,
    rules: game.rules,
    initialStones: game.initialMoves,
    moves: game.moves.map(m => [m.side, m.position]),
    initialPlayer: game.handicap >= 2 ? 'W' : 'B',
    komi: game.komi,
    boardXSize: 19,
    boardYSize: 19,
    maxVisits: visitMap[game.difficulty]
  }
  return JSON.stringify(query) + '\n'
}

module.exports = { 
  getInitialBoard,
  getInitialGroup,
  getInitialLife,
  getInitialMoves,
  convertCoordinate,
  convertPosition,
  deepCopy,
  getKataQuery
}