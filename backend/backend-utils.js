function getInitialMoves(handicap) {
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

function getKataQuery(qid, game) {
  let visitMap = {'1D': 12, '2D': 12, '3D': 24, '4D': 12, '5D': 24, '6D': 18, '7D': 32, '8D': 24, '9D': 36}
  let visits  = visitMap[game.difficulty]
  delete game.difficulty
  let query = {...game, id: qid, maxVisits: visits}
  return JSON.stringify(query) + '\n'
}

module.exports = { 
  getInitialMoves,
  convertCoordinate,
  convertPosition,
  getKataQuery
}