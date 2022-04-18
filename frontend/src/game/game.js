import bs from '../image/black_stone.png'
import ws from '../image/white_stone.png'
import { getInitialLife, getInitialGroup, getInitialBoard, convertCoordinate, deepCopy, convertPosition, convertBoardNumeric } from './utils.js'

import influence from '@sabaki/influence'
import API from '../API';

export default function Game(komi=6.5, handicap=0, rules='japanese') {

    let blackStone = new Image();
    let whiteStone = new Image();
    blackStone.src = bs;
    whiteStone.src = ws;
    this.bs = blackStone;
    this.ws = whiteStone;
    this.moveSound = new Audio('/audio/stone.wav');
    this.passSound = new Audio('/audio/pass.mp3');

    this.komi = komi;
    this.handicap = handicap;
    this.rules = rules;
    this.initialBoard = getInitialBoard(handicap);
    this.initialGroup = getInitialGroup(handicap);
    this.initialLife = getInitialLife(handicap);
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

    this._canvasClick = evt => {
        let rect = this.canvas.getBoundingClientRect();
        let x = evt.clientX - rect.left;
        let y = evt.clientY - rect.top;
        x = Math.round((x - 0.031 * this.size) / (0.052 * this.size));
        y = Math.round((y - 0.031 * this.size) / (0.052 * this.size));
        this.playMove(x, y, {}, true);
    }

    this.bindMoveHandler = handler => {
        this._moveHandler = handler;
    }

    this.refreshCanvas = () => {
        if (!this.canvas) return;
        let ctx = this.canvas.getContext('2d');
        let stone = {'B': this.bs, 'W': this.ws};
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        for (let i = 0; i < 19; ++i) {
            for (let j = 0; j < 19; ++j) {
                let s = this.currentBoard[i][j];
                if (s === '_') continue;
                let x = i * 0.052 * this.size + 0.009 * this.size;
                let y = j * 0.052 * this.size + 0.009 * this.size;
                ctx.drawImage(stone[s], x , y, this.size / 21, this.size / 21);
            }
        }
        let length = this.moves.length;
        if (length && this.moves[length - 1].position !== 'pass') {
            let [lx, ly] = convertPosition(this.moves[length - 1].position);
            lx = lx * 0.052 * this.size + 0.022 * this.size;
            ly = ly * 0.052 * this.size + 0.022 * this.size;
            ctx.fillRect(lx, ly, 0.022 * this.size, 0.022 * this.size);
        }
    }

    this.playMove = (x, y, info = {}, fromUI = false) => {
        if (x < 0 || y < 0 || x > 18 || y > 18) return false;
        if (this.currentBoard[x][y] !== '_') return false;
        if (this._KO(x, y)) return false;
        let numCaptures = this._performCapture(x, y);
        let valid = this._addStone(x, y);
        if (!valid) return false;

        this.captures[this.current] += numCaptures;
        this.moveSound.play();

        this.moves.push({
            side: this.current,
            position: convertCoordinate(x, y),
            captures: deepCopy(this.captures),
            boardState: deepCopy(this.currentBoard),
            groupState: deepCopy(this.stoneGroup),
            lifeState: deepCopy(this.groupLife),
            ...info
        });

        this.refreshCanvas();
        this.current = (this.current === 'B') ? 'W' : 'B';
        if (fromUI) this._moveHandler(this, x, y);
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
        this.refreshCanvas();
        return true;
    }

    this.mountCanvas = (c, size = 800) => {
        c.height = size;
        c.width = size;
        c.getContext('2d').fillStyle = '#20c820';
        this.size = size;
        this.canvas = c;
        c.style.background = 'url("/image/Blank_Go_board.svg")';
        c.style.backgroundSize = 'contain';
        c.onclick = this._canvasClick;
        this.refreshCanvas();
    }

    this.pauseInput = () => {
        this.canvas.onclick = null;
    }

    this.resumeInput = () => {
        this.canvas.onclick = this._canvasClick;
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

        this.passSound.play();
        this.refreshCanvas();
        this.current = (this.current === 'B') ? 'W' : 'B';
        if (this.moves.length >= 2) {
            return this.moves[this.moves.length - 2].position === 'pass';
        }
        else return false;
    }

    this._drawScore = (deadstones) => {
        this.refreshCanvas();
        let board = convertBoardNumeric(this.currentBoard);
        deadstones.forEach(pos => {
            let [x, y] = convertPosition(pos);
            board[x][y] = 0;
        })

        let area = influence.map(board, {discrete: true, maxDistance: 7});
        let scores = {'B': 0, 'W': this.komi};
        let ctx = this.canvas.getContext('2d');
        for (let i = 0; i < 19; ++i) {
            for (let j = 0; j < 19; ++j) {
                if (area[i][j] === 1) {
                    if (this.rules === 'japanese') {
                        if (this.currentBoard[i][j] === 'W') scores['B'] += 2;
                        if (this.currentBoard[i][j] === '_') scores['B'] += 1; 
                    }
                    if (this.rules === 'chinese') scores['B'] += 1;
                    if (this.currentBoard[i][j] !== 'B') {
                        let x = i * 0.052 * this.size + 0.032 * this.size;
                        let y = j * 0.052 * this.size + 0.032 * this.size;
                        ctx.beginPath();
                        ctx.fillStyle = '#181818';
                        ctx.arc(x, y, this.size * 0.007, 0, 2 * Math.PI);
                        ctx.fill();
                    }
                }
                if (area[i][j] === -1) {
                    if (this.rules === 'japanese') {
                        if (this.currentBoard[i][j] === 'B') scores['W'] += 2;
                        if (this.currentBoard[i][j] === '_') scores['W'] += 1; 
                    }
                    if (this.rules === 'chinese') scores['W'] += 1;
                    if (this.currentBoard[i][j] !== 'W') {
                        let x = i * 0.052 * this.size + 0.032 * this.size;
                        let y = j * 0.052 * this.size + 0.032 * this.size;
                        ctx.beginPath();
                        ctx.fillStyle = '#f5f5f5';
                        ctx.arc(x, y, this.size * 0.007, 0, 2 * Math.PI);
                        ctx.fill();
                    }
                }
            }
        }

        if (this.rules === 'japanese') {
            scores['B'] += this.captures['B'];
            scores['W'] += this.captures['W'];
        }
        return scores;
    }

    this.estimateScore = async (scoreHandler) => {
        let board = convertBoardNumeric(this.currentBoard);
        let { deadstones } = await API.removeDead(board);
        deadstones = new Set(deadstones);
        let scores = this._drawScore(deadstones);
        scoreHandler(scores);

        this.canvas.onclick = evt => {
            let rect = this.canvas.getBoundingClientRect();
            let x = evt.clientX - rect.left;
            let y = evt.clientY - rect.top;
            x = Math.round((x - 0.031 * this.size) / (0.052 * this.size));
            y = Math.round((y - 0.031 * this.size) / (0.052 * this.size));
            
            let g = this.stoneGroup[x][y];
            if (g === -1) return;

            for (let i = 0; i < 19; ++i) {
                for (let j = 0; j < 19; ++j) {
                    if (this.stoneGroup[i][j] !== g) continue;
                    let pos = convertCoordinate(i, j);
                    if (deadstones.has(pos)) deadstones.delete(pos);
                    else deadstones.add(pos);
                }
            }

            let scores = this._drawScore(deadstones);
            scoreHandler(scores);            
        }
    }
}