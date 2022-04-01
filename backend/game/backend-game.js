const { getInitialBoard, convertCoordinate, deepCopy, getInitialMoves, getInitialGroup, getInitialLife } = require('./backend-utils.js') 

function Game(p, komi, rules, difficulty, handicap) {

  this.player = p;
  this.komi = komi;
  this.rules = rules;
  this.difficulty = difficulty;

  this.initialBoard = getInitialBoard(handicap);
  this.initialGroup = getInitialGroup(handicap);
  this.initialLife = getInitialLife(handicap);
  this.initialMoves = getInitialMoves(handicap);
  this.current = handicap >= 2 ? 'W' : 'B';
  this.currentBoard = deepCopy(this.initialBoard);
  this.stoneGroup = deepCopy(this.initialGroup);
  this.groupLife = deepCopy(this.initialLife);
  this.groupTop = handicap;
  this.moves = [];
  this.captures = {'B': 0, 'W': 0};

  this._KO = (x, y) => {
    let numMove = this.moves.length;
    if (numMove > 6) {
      let pos = convertCoordinate(x, y);
      if (pos === this.moves[numMove - 2].position && this.moves[numMove - 1].captures === 1) return true;
    }
    return false;
  }

  this._computeGroupLife = g => {
      let life = new Set();
      for (let i = 0; i < 19; ++i) {
        for (let j = 0; j < 19; ++j) {
          if (this.stoneGroup[i][j] !== g) continue;
          if (i !== 0 && this.currentBoard[i-1][j] === '_') life.add(convertCoordinate(i - 1, j));
          if (i !== 18 && this.currentBoard[i+1][j] === '_') life.add(convertCoordinate(i + 1, j));
          if (j !== 0 && this.currentBoard[i][j-1] === '_') life.add(convertCoordinate(i, j - 1));
          if (j !== 18 && this.currentBoard[i][j+1] === '_') life.add(convertCoordinate(i, j + 1));
        }
      }
      return Array.from(life).length;
  }

  this._performCapture = (x, y) => {
    let opponent = (this.current === 'B') ? 'W' : 'B';
    let groups = new Set();
    let captures = 0;
    if (x !== 0 && this.currentBoard[x-1][y] === opponent) groups.add(this.stoneGroup[x-1][y]);
    if (x !== 18 && this.currentBoard[x+1][y] === opponent) groups.add(this.stoneGroup[x+1][y]);
    if (y !== 0 && this.currentBoard[x][y-1] === opponent) groups.add(this.stoneGroup[x][y-1]);
    if (y !== 18 && this.currentBoard[x][y+1] === opponent) groups.add(this.stoneGroup[x][y+1]);
    groups = Array.from(groups);
    groups.forEach(g => {
      this.groupLife[g] -= 1;
      if (this.groupLife[g] === 0) {
        delete this.groupLife[g];
        for (let i = 0; i < 19; ++i) {
          for (let j = 0; j < 19; ++j) {
            if (this.stoneGroup[i][j] !== g) continue;
            this.stoneGroup[i][j] = -1;
            this.currentBoard[i][j] = '_';
            captures += 1;
            if (i !== 0 && this.currentBoard[i-1][j] === this.current) this.groupLife[this.stoneGroup[i-1][j]] += 1;
            if (i !== 18 && this.currentBoard[i+1][j] === this.current) this.groupLife[this.stoneGroup[i+1][j]] += 1;
            if (j !== 0 && this.currentBoard[i][j-1] === this.current) this.groupLife[this.stoneGroup[i][j-1]] += 1;
            if (j !== 18 && this.currentBoard[i][j+1] === this.current) this.groupLife[this.stoneGroup[i][j+1]] += 1;
          }
        }
      } 
    });
    return captures;
  }

  this._joinGroup = (a, b) => {
    for (let i = 0; i < 19; ++i) {
      for (let j = 0; j < 19; ++j) {
        if (this.stoneGroup[i][j] === b) this.stoneGroup[i][j] = a;
      }
    }
    this.groupLife[a] = this._computeGroupLife(a);
    delete this.groupLife[b];
    return true;
  }

  this._restoreOpponentLife = (x, y) => {
    let opponent = (this.current === 'B') ? 'W' : 'B';
    if (x !== 0 && this.currentBoard[x-1][y] === opponent) this.groupLife[this.stoneGroup[x-1][y]] = this._computeGroupLife(this.stoneGroup[x-1][y]);
    if (x !== 18 && this.currentBoard[x+1][y] === opponent) this.groupLife[this.stoneGroup[x-1][y]] = this._computeGroupLife(this.stoneGroup[x+1][y]);
    if (y !== 0 && this.currentBoard[x][y-1] === opponent) this.groupLife[this.stoneGroup[x-1][y]] = this._computeGroupLife(this.stoneGroup[x][y-1]);
    if (y !== 18 && this.currentBoard[x][y+1] === opponent) this.groupLife[this.stoneGroup[x-1][y]] = this._computeGroupLife(this.stoneGroup[x][y+1]);
  }

  this._addStone = (x, y) => {
      
    let life = 4;
    if (x === 0 || this.currentBoard[x-1][y] !== '_') life -= 1;
    if (x === 18 || this.currentBoard[x+1][y] !== '_') life -= 1;
    if (y === 0 || this.currentBoard[x][y-1] !== '_') life -= 1;
    if (y === 18 || this.currentBoard[x][y+1] !== '_') life -= 1;
    let groups = new Set();
    if (x !== 0 && this.currentBoard[x-1][y] === this.current) groups.add(this.stoneGroup[x-1][y]);
    if (x !== 18 && this.currentBoard[x+1][y] === this.current) groups.add(this.stoneGroup[x+1][y]);
    if (y !== 0 && this.currentBoard[x][y-1] === this.current) groups.add(this.stoneGroup[x][y-1]);
    if (y !== 18 && this.currentBoard[x][y+1] === this.current) groups.add(this.stoneGroup[x][y+1]);

    groups = Array.from(groups);
    groups.sort((a, b) => this.groupLife[a] - this.groupLife[b]);
    groups.reverse();
    let groupLifeBackup = groups.map(g => ({group: g, life: this.groupLife[g]}));

    for (let i = 0; i < groups.length; ++i) {
      let g = groups[i];
      if (this.stoneGroup[x][y] === -1) {
          if (this.groupLife[g] + life > 1) {
              this.stoneGroup[x][y] = g;
              this.currentBoard[x][y] = this.current;
              this.groupLife[g] = this._computeGroupLife(g);
          }
          else {
              this._restoreOpponentLife(x, y);
              groupLifeBackup.forEach(b => {this.groupLife[b.group] = b.life});
              return false;
          } 
      }
      else this._joinGroup(this.stoneGroup[x][y], g);
    }
    if (groups.length === 0) {
      if (life > 0) {
        this.currentBoard[x][y] = this.current;
        this.stoneGroup[x][y] = this.groupTop;
        this.groupLife[this.groupTop] = life;
        this.groupTop += 1;
      }
      else {
          this._restoreOpponentLife(x, y);
          return false;
      }
    }
    return true;
  }

  this.playMove = (x, y) => {
    if (x < 0 || y < 0 || x > 18 || y > 18) return false;
    if (this.currentBoard[x][y] !== '_') return false;
    if (this._KO(x, y)) return false;
    let numCaptures = this._performCapture(x, y);
    let valid = this._addStone(x, y);
    if (!valid) return false;

    this.captures[this.current] += numCaptures;

    this.moves.push({
      side: this.current,
      position: convertCoordinate(x, y),
      captures: deepCopy(this.captures),
      boardState: deepCopy(this.currentBoard),
      groupState: deepCopy(this.stoneGroup),
      lifeState: deepCopy(this.groupLife)
    });

    this.current = (this.current === 'B') ? 'W' : 'B';
    return true;
  }

  this.undo = (step = 2) => {
    let length = this.moves.length;
    if (length < step) return false;
    if (length === step) {
      this.moves = [];
      this.captures = {'B': 0, 'W': 0};
      this.currentBoard = deepCopy(this.initialBoard);
      this.stoneGroup = deepCopy(this.initialGroup);
      this.groupLife = deepCopy(this.initialLife);
    }
    else {
      this.moves = this.moves.slice(0, length - step);
      let last = this.moves[this.moves.length - 1];
      this.captures = deepCopy(last.captures);
      this.currentBoard = deepCopy(last.boardState);
      this.stoneGroup = deepCopy(last.groupState);
      this.groupLife = deepCopy(last.lifeState);
    }
    return true;
  }

  this.pass = () => {
    this.moves.push({
      side: this.current,
      position: 'pass',
      captures: deepCopy(this.captures),
      boardState: deepCopy(this.currentBoard),
      groupState: deepCopy(this.stoneGroup),
      lifeState: deepCopy(this.groupLife)
    });

    this.current = (this.current === 'B') ? 'W' : 'B';
  }
}

module.exports = { Game }