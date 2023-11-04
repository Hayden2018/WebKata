const express = require('express')
const fs = require('fs')
const EventEmitter = require('events')
const { execFile } = require('child_process')
const deadstones = require('@sabaki/deadstones')

const {
    convertPosition,
    convertCoordinate,
    getKataQuery,
    getInitialMoves,
} = require('./backend-utils.js')

const ENGINE_FOLDER = './katago-v1.12.4-cuda11.2-windows-x64'
const ENGINE_PATH = './katago-v1.12.4-cuda11.2-windows-x64/katago.exe'
const ENGINE_CFG = './katago-v1.12.4-cuda11.2-windows-x64/analysis_example.cfg'

const Emitter = new EventEmitter()
const ResultBuffer = { '6B': '', '10B': '', '18B': '' }
const QueryCache = { '6B': {}, '10B': {}, '18B': {} }

const weightFile = {
    '6B': ENGINE_FOLDER + '/b6c96-10000.txt.gz',
    '10B': ENGINE_FOLDER + '/b10c128-11500.txt.gz',
    '18B': ENGINE_FOLDER + '/b18c384-13500.bin.gz',
}

const Engines = {
    '6B': execFile(ENGINE_PATH, ['analysis', '-config', ENGINE_CFG, '-model', weightFile['6B']]),
    '10B': execFile(ENGINE_PATH, ['analysis', '-config', ENGINE_CFG, '-model', weightFile['10B']]),
    '18B': execFile(ENGINE_PATH, ['analysis', '-config', ENGINE_CFG, '-model', weightFile['18B']]),
}

prodLog = fs.createWriteStream('prod.log', { flags: 'a' })
testLog = fs.createWriteStream('test.log', { flags: 'a' })

function log(port, content) {
    console.log(content)
    if (port === 80) {
        prodLog.write(content + '\n')
    } else {
        testLog.write(content + '\n')
    }
}

const exitHandle = (size) => {
    console.log(`${new Date().toISOString()} Engine ${size} accidentally exited`)

    ResultBuffer[size] = ''
    Engines[size] = execFile(ENGINE_PATH, [
        'analysis',
        '-config',
        ENGINE_CFG,
        '-model',
        weightFile[size],
    ])

    Engines[size].stdout.on('data', (chunk) => {
        try {
            const result = JSON.parse(ResultBuffer[size] + chunk)
            const { id } = result
            ResultBuffer[size] = ''
            Emitter.emit(id, result)
        } catch {
            ResultBuffer[size] += chunk
        }
    })

    Engines[size].stderr.on('data', (data) => {
        try {
            const result = JSON.parse(data)
            const { id } = result
            Emitter.emit(id, result)
        } catch {
            // Should not enter here
        }
    })

    Engines[size].on('close', () => exitHandle(size))
    for (const qid in QueryCache[size]) {
        Engines[size].stdin.write(QueryCache[size][qid])
    }
}

for (const size in Engines) {
    Engines[size].stdout.on('data', (chunk) => {
        try {
            const result = JSON.parse(ResultBuffer[size] + chunk)
            const { id } = result
            ResultBuffer[size] = ''
            Emitter.emit(id, result)
        } catch {
            ResultBuffer[size] += chunk
        }
    })

    Engines[size].stderr.on('data', (data) => {
        try {
            const result = JSON.parse(data)
            const { id } = result.id
            Emitter.emit(id, result)
        } catch {
            // Should not enter here
        }
    })

    Engines[size].on('close', () => exitHandle(size))
}

const app = express()
app.use(express.static('public'))
app.use(express.json())

app.post('/api/create', (req, res) => {
    const port = req.socket.localPort
    const dateString = new Date().toISOString()
    try {
        const { rules, difficulty, komi, handicap } = req.body
        const gameState = {
            rules,
            initialStones: getInitialMoves(handicap),
            initialPlayer: handicap >= 2 ? 'W' : 'B',
            difficulty,
            komi,
            moves: [],
            boardXSize: 19,
            boardYSize: 19,
        }
        const { qid, size, query } = getKataQuery(gameState)
        Emitter.once(qid, (result) => {
            if ('error' in result) {
                log(port, `${dateString} ${req.ip} CREATE ERROR ${result.error}`)
                res.status(400).json(result)
                return
            }
            const topMove = result.moveInfos[0]
            log(port, `${dateString} ${req.ip} CREATE ${difficulty}`)
            res.status(200).json({
                gid: qid,
                score: topMove.scoreLead,
                wr: topMove.winrate,
            })
        })
        QueryCache[size][qid] = query
        Engines[size].stdin.write(query)
    } catch (error) {
        res.status(400).send('Request Failed')
        log(port, `${dateString} ${req.ip} CREATE ERROR ${error.message}`)
    }
})

app.post('/api/move', (req, res) => {
    const port = req.socket.localPort
    const dateString = new Date().toISOString()
    try {
        const { game } = req.body
        const { difficulty } = game
        const { qid, size, query } = getKataQuery(game)
        Emitter.once(qid, (result) => {
            if ('error' in result) {
                log(port, `${dateString} ${req.ip} MOVE ERROR ${result.error}`)
                res.status(400).json(result)
                return
            }
            const topMove = result.moveInfos[0]
            let x = 0,
                y = 0,
                pass = false
            if (topMove.move === 'pass') pass = true
            else [x, y] = convertPosition(topMove.move)
            log(port, `${dateString} ${req.ip} MOVE ${difficulty}`)
            res.status(200).json({
                x,
                y,
                pass,
                info: {
                    score: topMove.scoreLead,
                    wr: topMove.winrate,
                },
            })
        })
        QueryCache[size][qid] = query
        Engines[size].stdin.write(query)
    } catch (error) {
        res.status(400).send('Request Failed')
        log(port, `${dateString} ${req.ip} MOVE ERROR ${error.message}`)
    }
})

app.post('/api/deadstones', async (req, res) => {
    const port = req.socket.localPort
    const dateString = new Date().toISOString()
    try {
        const { board } = req.body
        const vertices = await deadstones.guess(board, { finished: true, iterations: 200 })
        vertices = vertices.map((v) => {
            const [y, x] = v
            return convertCoordinate(x, y)
        })
        log(port, `${dateString} ${req.ip} COUNT`)
        res.status(200).json({ vertices })
    } catch (error) {
        res.status(400).send('Request Failed')
        log(port, `${dateString} ${req.ip} COUNT ERROR ${error.message}`)
    }
})

app.listen(80, '0.0.0.0')
app.listen(3002, '0.0.0.0')
console.log('Server Online')
