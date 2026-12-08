import {
    getInitialLife,
    getInitialGroup,
    getInitialBoard,
    convertCoordinate,
    deepCopy,
    convertPosition,
    convertBoardNumeric,
    getInitialMoves,
} from './utils.js'

import influence from '@sabaki/influence'
import API from '../API.js'

export default function Game(komi = 6.5, handicap = 0, rules = 'japanese', state = null) {
    let blackStone = new Image()
    let whiteStone = new Image()
    blackStone.src = '/image/black_stone.png'
    whiteStone.src = '/image/white_stone.png'
    this.bs = blackStone
    this.ws = whiteStone
    this.moveSound = new Audio('/audio/stone.wav')
    this.passSound = new Audio('/audio/pass.mp3')

    if (state) {
        this.komi = state.komi
        this.handicap = state.handicap
        this.rules = state.rules
        this.initialBoard = state.initialBoard
        this.initialGroup = state.initialGroup
        this.initialLife = state.initialLife
        this.initialMoves = state.initialMoves
        this.initialScore = state.initialScore
        this.initialWr = state.initialWr
        this.current = state.current
        this.currentBoard = state.currentBoard
        this.stoneGroup = state.stoneGroup
        this.groupLife = state.groupLife
        this.groupTop = state.groupTop
        this.moves = state.moves
        this.captures = state.captures
    } else {
        this.komi = komi
        this.handicap = handicap
        this.rules = rules
        this.initialBoard = getInitialBoard(handicap)
        this.initialGroup = getInitialGroup(handicap)
        this.initialLife = getInitialLife(handicap)
        this.initialMoves = getInitialMoves(handicap)
        this.initialScore = 0
        this.initialWr = 0.5
        this.current = handicap >= 2 ? 'W' : 'B'
        this.currentBoard = deepCopy(this.initialBoard)
        this.stoneGroup = deepCopy(this.initialGroup)
        this.groupLife = deepCopy(this.initialLife)
        this.groupTop = handicap
        this.moves = []
        this.captures = { B: 0, W: 0 }
    }

    // For confirm move feature
    this.waitConfirm = false
    this.preX = 0
    this.preY = 0
    this.preCapture = 0

    this._computeGroupLife = (g) => {
        let life = new Set()
        for (let i = 0; i < 19; ++i) {
            for (let j = 0; j < 19; ++j) {
                if (this.stoneGroup[i][j] !== g) continue
                if (i !== 0 && this.currentBoard[i - 1][j] === '_') life.add(convertCoordinate(i - 1, j))
                if (i !== 18 && this.currentBoard[i + 1][j] === '_') life.add(convertCoordinate(i + 1, j))
                if (j !== 0 && this.currentBoard[i][j - 1] === '_') life.add(convertCoordinate(i, j - 1))
                if (j !== 18 && this.currentBoard[i][j + 1] === '_') life.add(convertCoordinate(i, j + 1))
            }
        }
        return Array.from(life).length
    }

    this._joinGroup = (a, b) => {
        for (let i = 0; i < 19; ++i) {
            for (let j = 0; j < 19; ++j) {
                if (this.stoneGroup[i][j] === b) this.stoneGroup[i][j] = a
            }
        }
        this.groupLife[a] = this._computeGroupLife(a)
        delete this.groupLife[b]
        return true
    }

    this._repeatsBoard = (prevBoard, x, y) => {
        for (let i = 0; i < 19; ++i) {
            for (let j = 0; j < 19; ++j) {
                const candidate = i === x && j === y ? this.current : this.currentBoard[i][j]
                if (candidate !== prevBoard[i][j]) return false
            }
        }
        return true
    }

    this._tryMove = (x, y) => {
        // Remove captured stone if any
        let opponent = this.current === 'B' ? 'W' : 'B'
        let oppoGroups = new Set()
        let affectedGroups = new Set()
        let captures = 0
        let capturedX = -1
        let capturedY = -1
        let capturedGroup = -1
        if (x !== 0 && this.currentBoard[x - 1][y] === opponent) oppoGroups.add(this.stoneGroup[x - 1][y])
        if (x !== 18 && this.currentBoard[x + 1][y] === opponent) oppoGroups.add(this.stoneGroup[x + 1][y])
        if (y !== 0 && this.currentBoard[x][y - 1] === opponent) oppoGroups.add(this.stoneGroup[x][y - 1])
        if (y !== 18 && this.currentBoard[x][y + 1] === opponent) oppoGroups.add(this.stoneGroup[x][y + 1])

        // Prepare capture
        oppoGroups = Array.from(oppoGroups)
        oppoGroups.forEach((g) => {
            this.groupLife[g] -= 1
            if (this.groupLife[g] === 0) {
                delete this.groupLife[g]
                for (let i = 0; i < 19; ++i) {
                    for (let j = 0; j < 19; ++j) {
                        if (this.stoneGroup[i][j] !== g) continue
                        this.stoneGroup[i][j] = -1
                        this.currentBoard[i][j] = '_'
                        captures += 1
                        capturedX = i
                        capturedY = j
                        capturedGroup = g
                        if (i !== 0 && this.currentBoard[i - 1][j] === this.current)
                            affectedGroups.add(this.stoneGroup[i - 1][j])
                        if (i !== 18 && this.currentBoard[i + 1][j] === this.current)
                            affectedGroups.add(this.stoneGroup[i + 1][j])
                        if (j !== 0 && this.currentBoard[i][j - 1] === this.current)
                            affectedGroups.add(this.stoneGroup[i][j - 1])
                        if (j !== 18 && this.currentBoard[i][j + 1] === this.current)
                            affectedGroups.add(this.stoneGroup[i][j + 1])
                    }
                }
            }
        })

        // Handle KO (exact board-state repetition check vs 2 plies ago)
        if (captures === 1 && this.moves.length >= 2) {
            const prevBoard = this.moves[this.moves.length - 2].boardState
            if (this._repeatsBoard(prevBoard, x, y)) {
                this.currentBoard[capturedX][capturedY] = opponent
                this.stoneGroup[capturedX][capturedY] = capturedGroup
                oppoGroups.forEach((g) => {
                    if (g in this.groupLife) this.groupLife[g] += 1
                    else this.groupLife[g] = 1
                })
                return -1
            }
        }

        // Re-compute life of affected groups
        affectedGroups = Array.from(affectedGroups)
        affectedGroups.forEach((g) => {
            this.groupLife[g] = this._computeGroupLife(g)
        })

        // Attempt to perform the move and abort when invalid
        let life = 4
        if (x === 0 || this.currentBoard[x - 1][y] !== '_') life -= 1
        if (x === 18 || this.currentBoard[x + 1][y] !== '_') life -= 1
        if (y === 0 || this.currentBoard[x][y - 1] !== '_') life -= 1
        if (y === 18 || this.currentBoard[x][y + 1] !== '_') life -= 1
        let selfGroups = new Set()
        if (x !== 0 && this.currentBoard[x - 1][y] === this.current) selfGroups.add(this.stoneGroup[x - 1][y])
        if (x !== 18 && this.currentBoard[x + 1][y] === this.current) selfGroups.add(this.stoneGroup[x + 1][y])
        if (y !== 0 && this.currentBoard[x][y - 1] === this.current) selfGroups.add(this.stoneGroup[x][y - 1])
        if (y !== 18 && this.currentBoard[x][y + 1] === this.current) selfGroups.add(this.stoneGroup[x][y + 1])

        selfGroups = Array.from(selfGroups)
        selfGroups.sort((a, b) => this.groupLife[a] - this.groupLife[b])
        selfGroups.reverse()

        for (let i = 0; i < selfGroups.length; ++i) {
            let g = selfGroups[i]
            if (this.stoneGroup[x][y] === -1) {
                if (this.groupLife[g] + life > 1) {
                    this.stoneGroup[x][y] = g
                    this.currentBoard[x][y] = this.current
                    this.groupLife[g] = this._computeGroupLife(g)
                } else {
                    oppoGroups.forEach((g) => {
                        this.groupLife[g] += 1
                    })
                    selfGroups.forEach((g) => {
                        this.groupLife[g] = 1
                    })
                    return -1
                }
            } else this._joinGroup(this.stoneGroup[x][y], g)
        }

        if (selfGroups.length === 0) {
            if (life > 0) {
                this.currentBoard[x][y] = this.current
                this.stoneGroup[x][y] = this.groupTop
                this.groupLife[this.groupTop] = life
                this.groupTop += 1
            } else {
                oppoGroups.forEach((g) => {
                    this.groupLife[g] += 1
                })
                return -1
            }
        }
        return captures
    }

    this._canvasClick = (evt) => {
        let rect = this.canvas.getBoundingClientRect()
        let x = evt.clientX - rect.left
        let y = evt.clientY - rect.top
        x = Math.round((x - 0.031 * this.size) / (0.052 * this.size))
        y = Math.round((y - 0.031 * this.size) / (0.052 * this.size))
        this.playMove(x, y, {}, true)
    }

    this._drawScore = (deadstones) => {
        this.refreshCanvas()
        let board = convertBoardNumeric(this.currentBoard)
        deadstones.forEach((pos) => {
            let [x, y] = convertPosition(pos)
            board[x][y] = 0
        })

        let area = influence.map(board, { discrete: true, maxDistance: 7 })
        let scores = { B: 0, W: this.komi }
        let ctx = this.canvas.getContext('2d')
        for (let i = 0; i < 19; ++i) {
            for (let j = 0; j < 19; ++j) {
                if (area[i][j] === 1) {
                    if (this.rules === 'japanese') {
                        if (this.currentBoard[i][j] === 'W') scores['B'] += 2
                        if (this.currentBoard[i][j] === '_') scores['B'] += 1
                    }
                    if (this.rules === 'chinese') scores['B'] += 1
                    if (this.currentBoard[i][j] !== 'B') {
                        let x = i * 0.052 * this.size + 0.032 * this.size
                        let y = j * 0.052 * this.size + 0.032 * this.size
                        ctx.beginPath()
                        ctx.fillStyle = '#181818'
                        ctx.arc(x, y, this.size * 0.007, 0, 2 * Math.PI)
                        ctx.fill()
                    }
                } else if (area[i][j] === -1) {
                    if (this.rules === 'japanese') {
                        if (this.currentBoard[i][j] === 'B') scores['W'] += 2
                        if (this.currentBoard[i][j] === '_') scores['W'] += 1
                    }
                    if (this.rules === 'chinese') scores['W'] += 1
                    if (this.currentBoard[i][j] !== 'W') {
                        let x = i * 0.052 * this.size + 0.032 * this.size
                        let y = j * 0.052 * this.size + 0.032 * this.size
                        ctx.beginPath()
                        ctx.fillStyle = '#f5f5f5'
                        ctx.arc(x, y, this.size * 0.007, 0, 2 * Math.PI)
                        ctx.fill()
                    }
                } else if (this.rules === 'japanese' && deadstones.has(convertCoordinate(i, j))) {
                    if (this.currentBoard[i][j] === 'W') scores['B'] += 1
                    if (this.currentBoard[i][j] === 'B') scores['W'] += 1
                }
            }
        }

        if (this.rules === 'japanese') {
            scores['B'] += this.captures['B']
            scores['W'] += this.captures['W']
        }
        return scores
    }

    this.bindMoveHandler = (handler) => {
        this._moveHandler = handler
    }

    this.refreshCanvas = () => {
        if (!this.canvas) return
        let ctx = this.canvas.getContext('2d')
        let stone = { B: this.bs, W: this.ws }
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
        for (let i = 0; i < 19; ++i) {
            for (let j = 0; j < 19; ++j) {
                let s = this.currentBoard[i][j]
                if (s === '_') continue
                let x = i * 0.052 * this.size + 0.009 * this.size
                let y = j * 0.052 * this.size + 0.009 * this.size
                ctx.drawImage(stone[s], x, y, this.size / 21, this.size / 21)
            }
        }
        let length = this.moves.length
        if (length && this.moves[length - 1].position !== 'pass') {
            let [lx, ly] = convertPosition(this.moves[length - 1].position)
            lx = lx * 0.052 * this.size + 0.022 * this.size
            ly = ly * 0.052 * this.size + 0.022 * this.size
            ctx.fillStyle = '#20c820'
            ctx.fillRect(lx, ly, 0.022 * this.size, 0.022 * this.size)
        }
    }

    this.playMove = (x, y, info = {}, fromUI = false) => {
        let numCaptures = 0
        if (this.waitConfirm) this.undo(0)

        try {
            let error = new Error('IllegalMove')
            if (x < 0 || y < 0 || x > 18 || y > 18) throw error
            if (this.currentBoard[x][y] !== '_') throw error
            numCaptures = this._tryMove(x, y)
            if (numCaptures < 0) throw error
        } catch (error) {
            if (this.waitConfirm) {
                document.dispatchEvent(new CustomEvent('confirm-move', { detail: { confirm: false } }))
                document.dispatchEvent(new Event('cancel-confirm'))
            }
            return false
        }

        if (fromUI && this.requireMoveConfirm) {
            this.refreshCanvas()
            let ctx = this.canvas.getContext('2d')
            let stone = this.current === 'B' ? this.bs : this.ws
            let xx = x * 0.052 * this.size + 0.009 * this.size
            let yy = y * 0.052 * this.size + 0.009 * this.size
            ctx.globalAlpha = 0.7
            ctx.drawImage(stone, xx, yy, this.size / 21, this.size / 21)
            ctx.globalAlpha = 1.0

            this.preX = x
            this.preY = y
            this.preCapture = numCaptures
            if (this.waitConfirm) return true
            document.dispatchEvent(new Event('request-confirm'))
            this.waitConfirm = true

            document.addEventListener(
                'confirm-move',
                (evt) => {
                    if (evt.detail.confirm) {
                        this.waitConfirm = false
                        this.captures[this.current] += this.preCapture
                        this.moveSound.play().catch(() => {})

                        this.moves.push({
                            side: this.current,
                            position: convertCoordinate(this.preX, this.preY),
                            captures: deepCopy(this.captures),
                            boardState: deepCopy(this.currentBoard),
                            groupState: deepCopy(this.stoneGroup),
                            lifeState: deepCopy(this.groupLife),
                            ...info,
                        })

                        this.refreshCanvas()
                        this.current = this.current === 'B' ? 'W' : 'B'
                        this._moveHandler(this, this.preX, this.preY)
                    } else {
                        this.undo(0)
                        this.waitConfirm = false
                    }
                },
                { once: true },
            )
        } else {
            this.captures[this.current] += numCaptures
            this.moveSound.play().catch(() => {})

            this.moves.push({
                side: this.current,
                position: convertCoordinate(x, y),
                captures: deepCopy(this.captures),
                boardState: deepCopy(this.currentBoard),
                groupState: deepCopy(this.stoneGroup),
                lifeState: deepCopy(this.groupLife),
                ...info,
            })

            this.refreshCanvas()
            this.current = this.current === 'B' ? 'W' : 'B'
            if (fromUI) this._moveHandler(this, x, y)
        }
        return true
    }

    this.undo = (step = 2) => {
        let length = this.moves.length
        if (length < step) return false
        if (length === step) {
            this.moves = []
            this.captures = { B: 0, W: 0 }
            this.currentBoard = deepCopy(this.initialBoard)
            this.stoneGroup = deepCopy(this.initialGroup)
            this.groupLife = deepCopy(this.initialLife)
        } else {
            this.moves = this.moves.slice(0, length - step)
            let last = this.moves[this.moves.length - 1]
            this.captures = deepCopy(last.captures)
            this.currentBoard = deepCopy(last.boardState)
            this.stoneGroup = deepCopy(last.groupState)
            this.groupLife = deepCopy(last.lifeState)
        }
        if (step % 2 === 1) this.current = this.current === 'B' ? 'W' : 'B'
        this.refreshCanvas()
        return true
    }

    this.mountCanvas = (c, size = 800, requireMoveConfirm = false) => {
        c.height = size
        c.width = size
        c.getContext('2d').fillStyle = '#20c820'
        this.canvas = c
        this.size = size
        this.requireMoveConfirm = requireMoveConfirm
        c.style.background = 'url("/image/Blank_Go_board.svg")'
        c.style.backgroundSize = 'contain'
        c.onclick = this._canvasClick
        if (this.bs.complete && this.ws.complete) {
            this.refreshCanvas()
        } else {
            this.bs.onload = () => {
                if (this.ws.complete) this.refreshCanvas()
                else this.ws.onload = () => this.refreshCanvas()
            }
            this.ws.onload = () => {
                if (this.bs.complete) this.refreshCanvas()
            }
        }
    }

    this.pauseInput = () => {
        if (this.canvas) this.canvas.onclick = null
    }

    this.resumeInput = () => {
        if (this.canvas) this.canvas.onclick = this._canvasClick
    }

    this.pass = () => {
        this.moves.push({
            side: this.current,
            position: 'pass',
            captures: deepCopy(this.captures),
            boardState: deepCopy(this.currentBoard),
            groupState: deepCopy(this.stoneGroup),
            lifeState: deepCopy(this.groupLife),
        })

        this.passSound.play().catch(() => {})
        this.refreshCanvas()
        this.current = this.current === 'B' ? 'W' : 'B'

        if (this.moves.length >= 2) return this.moves[this.moves.length - 2].position === 'pass'
        else return false
    }

    this.estimateScore = async (scoreHandler) => {
        let board = convertBoardNumeric(this.currentBoard)
        let deadstones = new Set()
        try {
            let { vertices } = await API.removeDead(board)
            deadstones = new Set(vertices)
        } catch (error) {
            // Manual deadstones removal
        }

        let scores = this._drawScore(deadstones)
        scoreHandler(scores)

        this.canvas.onclick = (evt) => {
            let rect = this.canvas.getBoundingClientRect()
            let x = evt.clientX - rect.left
            let y = evt.clientY - rect.top
            x = Math.round((x - 0.031 * this.size) / (0.052 * this.size))
            y = Math.round((y - 0.031 * this.size) / (0.052 * this.size))

            if (x < 0 || y < 0 || x > 18 || y > 18) return

            let g = this.stoneGroup[x][y]
            if (g === -1) return

            for (let i = 0; i < 19; ++i) {
                for (let j = 0; j < 19; ++j) {
                    if (this.stoneGroup[i][j] !== g) continue
                    let pos = convertCoordinate(i, j)
                    if (deadstones.has(pos)) deadstones.delete(pos)
                    else deadstones.add(pos)
                }
            }
            let scores = this._drawScore(deadstones)
            scoreHandler(scores)
        }
    }

    this.getStateJSON = () => ({
        komi: this.komi,
        handicap: this.handicap,
        rules: this.rules,
        initialBoard: this.initialBoard,
        initialGroup: this.initialGroup,
        initialLife: this.initialLife,
        initialMoves: this.initialMoves,
        initialScore: this.initialScore,
        initialWr: this.initialWr,
        current: this.current,
        currentBoard: this.currentBoard,
        stoneGroup: this.stoneGroup,
        groupLife: this.groupLife,
        groupTop: this.groupTop,
        moves: this.moves,
        captures: this.captures,
    })
}
