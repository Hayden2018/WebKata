function get2DArray(size, filler=0) {
  let i = size;
  let arr = new Array(size);
  while (i--) arr[size - i - 1] = new Array(size).fill(filler);
  return arr;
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
    initialStones: [],
    moves: game.moves.map(m => [m.side, m.position]),
    initialPlayer: 'B',
    komi: game.komi,
    boardXSize: 19,
    boardYSize: 19,
    maxVisits: visitMap[game.difficulty]
  }
  return JSON.stringify(query) + '\n'
}

module.exports = { get2DArray, convertCoordinate, convertPosition, deepCopy, getKataQuery }