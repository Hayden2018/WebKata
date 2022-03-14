export function get2DArray(size, filler=0) {
  let i = size;
  let arr = new Array(size);
  while (i--) arr[size - i - 1] = new Array(size).fill(filler);
  return arr;
}

export function convertCoordinate(x, y) {
  let s = 'ABCDEFGHIJKLMNOPQRST'
  return s.charAt(x) + (19 - y).toString();
}

export function deepCopy(o) {
  return JSON.parse(JSON.stringify(o));
}