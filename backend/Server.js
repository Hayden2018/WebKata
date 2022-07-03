const process = require('process')
const express = require('express')
const http = require ('http')
const fs = require('fs')
const EventEmitter = require('events')
const { execFile } = require('child_process')
const { v4: generateID } = require('uuid')
const deadstones = require('@sabaki/deadstones')

const { convertPosition, convertCoordinate, getKataQuery, getInitialMoves } = require('./backend-utils.js')

var Emitter = new EventEmitter()
var ResultBuffer = {'1D': '', '2D': '', '4D': '', '6D': '', '8D': ''}
var QueryCache = {'1D': {}, '2D': {}, '4D': {}, '6D': {}, '8D': {}}
var Engine = {}

var weightFile = {
  '1D': './kata1-b6c96-9000.txt.gz',
  '2D': './kata1-b6c96-10000.txt.gz',
  '4D': './kata1-b10c128-11500.txt.gz',
  '6D': './kata1-b15c192-12200.txt.gz',
  '8D': './kata1-b20c256-12900.bin.gz'
}

process.chdir('./katago-v1.10.0-eigen')

Engine['1D'] = execFile('./katago.exe', ['analysis', '-config', 'analysis_example.cfg',  '-model', './kata1-b6c96-9000.txt.gz'])
Engine['2D'] = execFile('./katago.exe', ['analysis', '-config', 'analysis_example.cfg',  '-model', './kata1-b6c96-10000.txt.gz'])

process.chdir('../katago-v1.10.0')

Engine['4D'] = execFile('./katago.exe', ['analysis', '-config', 'analysis_example.cfg',  '-model', './kata1-b10c128-11500.txt.gz'])
Engine['6D'] = execFile('./katago.exe', ['analysis', '-config', 'analysis_example.cfg',  '-model', './kata1-b15c192-12200.txt.gz'])
Engine['8D'] = execFile('./katago.exe', ['analysis', '-config', 'analysis_example.cfg',  '-model', './kata1-b20c256-12900.bin.gz'])

process.chdir('../')
prodLog = fs.createWriteStream('prod.log', {flags : 'a'})
testLog = fs.createWriteStream('test.log', {flags : 'a'})

function log(port, content) {
  if (port === 80) prodLog.write(content)
  else testLog.write(content)
}

const exitHandle = (e) => {

  console.log(`${new Date().toISOString()} Engine ${e} accidentally exited`)

  if (['1D', '2D'].includes(e)) process.chdir('./katago-v1.10.0-eigen')
  if (['4D', '6D', '8D'].includes(e)) process.chdir('./katago-v1.10.0')
  ResultBuffer[e] = ''
  Engine[e] = execFile('./katago.exe', ['analysis', '-config', 'analysis_example.cfg',  '-model', weightFile[e]])
  if (e === '2D') Engine['3D'] = Engine[e]
  if (e === '4D') Engine['5D'] = Engine[e]
  if (e === '6D') Engine['7D'] = Engine[e]
  if (e === '8D') Engine['9D'] = Engine[e]
  process.chdir('../')

  Engine[e].stdout.on('data', chunk => {
    try {
      let result = JSON.parse(ResultBuffer[e] + chunk)
      let id = result.id
      ResultBuffer[e] = ''
      Emitter.emit(id, result)
    }
    catch (error) {
      ResultBuffer[e] += chunk
    }
  })

  Engine[e].stderr.on('data', data => {
    try {
      let result = JSON.parse(data)
      let id = result.id
      Emitter.emit(id, result)
    }
    catch {
      // Should not enter here
    }
  })

  Engine[e].on('close', () => exitHandle(e))
  for (const q in QueryCache[e]) Engine[e].stdin.write(QueryCache[e][q])
}


for (const e in Engine) {

  Engine[e].stdout.on('data', chunk => {
    try {
      let result = JSON.parse(ResultBuffer[e] + chunk)
      let id = result.id
      ResultBuffer[e] = ''
      Emitter.emit(id, result)
    }
    catch (error) {
      ResultBuffer[e] += chunk
    }
  })

  Engine[e].stderr.on('data', data => {
    try {
      let result = JSON.parse(data)
      let id = result.id
      Emitter.emit(id, result)
    }
    catch {
      // Should not enter here
    }
  })

  Engine[e].on('close', () => exitHandle(e))
}

Engine['3D'] = Engine['2D']
Engine['5D'] = Engine['4D']
Engine['7D'] = Engine['6D']
Engine['9D'] = Engine['8D']

QueryCache['3D'] = QueryCache['2D']
QueryCache['5D'] = QueryCache['4D']
QueryCache['7D'] = QueryCache['6D']
QueryCache['9D'] = QueryCache['8D']

const app = express()

app.use('/', (req, res, next) => {
  let port = req.socket.localPort
  let page = req.path === '/' || req.path === '/index.html'
  if (page) log(port, `${new Date().toISOString()} ${req.ip} PAGE\n`)
  next()
})

app.use(express.static('public'))
app.use(express.json())

app.post('/api/create', (req, res) => {
  let port = req.socket.localPort
  try {
    let id = generateID()
    let { rules, difficulty, komi, handicap } = req.body
    let gameState = {
      rules: rules,
      initialStones: getInitialMoves(handicap),
      moves: [],
      initialPlayer: handicap >= 2 ? 'W' : 'B',
      difficulty: difficulty,
      komi: komi,
      boardXSize: 19,
      boardYSize: 19
    }
    let query = getKataQuery(id, gameState)
    Emitter.once(id, result => {
      delete QueryCache[difficulty][id]
      if ('error' in result) {
        log(port, `${new Date().toISOString()} ${req.ip} CREATE ERROR ${result.error}\n`)
        res.status(400).json(result)
        return
      }
      let topMove = result.moveInfos[0]
      let wr = topMove.winrate
      let score = topMove.scoreLead
      log(port, `${new Date().toISOString()} ${req.ip} CREATE ${difficulty}\n`)
      res.status(200).json({
        gid: id,
        wr: wr,
        score: score
      })
    })
    QueryCache[difficulty][id] = query
    Engine[difficulty].stdin.write(query)
  }
  catch (error) {
    res.status(400).send('Request Failed')
    log(port, `${new Date().toISOString()} ${req.ip} CREATE ERROR ${error.message}\n`)
  }
})

app.post('/api/move', (req, res) => {
  let port = req.socket.localPort
  try {
    let { game } = req.body
    let difficulty = game.difficulty
    let qid = generateID()
    let query = getKataQuery(qid, game)
    Emitter.once(qid, result => {
      delete QueryCache[difficulty][qid]
      if ('error' in result) {
        log(port, `${new Date().toISOString()} ${req.ip} MOVE ERROR ${result.error}\n`)
        res.status(400).json(result)
        return
      }
      let topMove = result.moveInfos[0]
      let wr = topMove.winrate
      let score = topMove.scoreLead
      let x = 0, y = 0, pass = false
      if (topMove.move === 'pass') pass = true
      else [x, y] = convertPosition(topMove.move)

      log(port, `${new Date().toISOString()} ${req.ip} MOVE ${difficulty}\n`)
      setTimeout(() => res.status(200).json({
        x: x,
        y: y,
        pass: pass,
        info: {wr: wr, score: score}
      }), 150)
    })
    QueryCache[difficulty][qid] = query
    Engine[difficulty].stdin.write(query)
    
  }
  catch (error) {
    res.status(400).send('Request Failed')
    log(port, `${new Date().toISOString()} ${req.ip} MOVE ERROR ${error.message}\n`)
  }
})

app.post('/api/deadstones', async (req, res) => {
  let port = req.socket.localPort
  try {
    let { board } = req.body
    let vertices = await deadstones.guess(board, {finished: true, iterations: 200})
    vertices = vertices.map(v => {
      let [y, x] = v
      return convertCoordinate(x, y)
    })
    log(port, `${new Date().toISOString()} ${req.ip} COUNT\n`)
    res.status(200).json({
      vertices: vertices
    })
  }
  catch (error) {
    res.status(400).send('Request Failed')
    log(port, `${new Date().toISOString()} ${req.ip} COUNT ERROR ${error.message}\n`)
  }
})

app.listen(80, '0.0.0.0')
app.listen(3002, '0.0.0.0')
console.log('Server Online')