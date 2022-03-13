function get2DArray(size, filler=0) {
  let i = size;
  let arr = new Array(size);
  while (i--) arr[size - i - 1] = new Array(size).fill(filler);
  return arr;
}

function convertCoordinate(x, y) {
  let s = 'ABCDEFGHIJKLMNOPQRST'
  return s.charAt(x) + (19 - y).toString();
}

function deepCopy(o) {
  return JSON.parse(JSON.stringify(o));
}

module.exports = {
  get2DArray: get2DArray,
  convertCoordinate: convertCoordinate,
  deepCopy: deepCopy
}