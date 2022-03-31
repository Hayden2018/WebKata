export function get2DArray(size, filler=0) {
  let i = size;
  let arr = new Array(size);
  while (i--) arr[size - i - 1] = new Array(size).fill(filler);
  return arr;
}

export function convertCoordinate(x, y) {
  let s = 'ABCDEFGHJKLMNOPQRST'
  return s.charAt(x) + (19 - y).toString();
}

export function convertPosition(pos) {
  let s = 'ABCDEFGHJKLMNOPQRST'
  let x = s.indexOf(pos.charAt(0))
  let y = 19 - parseInt(pos.slice(1))
  return [x, y]
}

export function convertBoardNumeric(board) {
  let map = {'B': 1, 'W': -1, '_': 0};
  return board.map(row => row.map(p => map[p]));
}

export function deepCopy(o) {
  return JSON.parse(JSON.stringify(o));
}