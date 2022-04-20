const process = require('process')
const express = require('express')
const EventEmitter = require('events')
const { execFile } = require('child_process')
const { v4: generateID } = require('uuid')
const deadstones = require('@sabaki/deadstones')

const { Game } = require('./game/backend-game.js')
const { convertPosition, convertCoordinate, getKataQuery } = require('./game/backend-utils.js')

var Emitter = new EventEmitter()
var Engine = {}
var AllGames = {}
var ResultBuffer = {'1D': '', '2D': '', '4D': '', '6D': '', '8D': ''}
var QueryCache = {'1D': {}, '2D': {}, '4D': {}, '6D': {}, '8D': {}}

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

const exitHandle = (e) => {
  console.log(`Engine ${e} accidentally exit, restarting...`)

  if (['1D', '2D'].includes(e)) process.chdir('./katago-v1.10.0-eigen')
  if (['4D', '6D', '8D'].includes(e)) process.chdir('./katago-v1.10.0')
  ResultBuffer[e] = ''
  Engine[e] = execFile('./katago.exe', ['analysis', '-config', 'analysis_example.cfg',  '-model', weightFile[e]])
  if (e === '2D') Engine['3D'] = Engine[e]
  if (e === '4D') Engine['5D'] = Engine[e]
  if (e === '6D') Engine['7D'] = Engine[e]
  if (e === '8D') Engine['9D'] = Engine[e]
  process.chdir('../')

  Engine[e].stdout.on('data', data => {
    try {
      let result = JSON.parse(ResultBuffer[e] + data)
      let id = result.id
      ResultBuffer[e] = ''
      Emitter.emit(id, result)
    }
    catch (error) {
      ResultBuffer[e] += data
    }
  })

  Engine[e].on('close', () => exitHandle(e))
  for (const q in QueryCache[e]) Engine[e].stdin.write(QueryCache[e][q])
}

for (const e in Engine) { 
  Engine[e].stdout.on('data', data => {
    try {
      let result = JSON.parse(ResultBuffer[e] + data)
      let id = result.id
      ResultBuffer[e] = ''
      Emitter.emit(id, result)
    }
    catch (error) {
      ResultBuffer[e] += data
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
const port = 3002

app.use(express.json())
app.use(express.static('public'))

app.post('/api/create', (req, res) => {
  try {
    let id = generateID()
    let { player, rules, difficulty, komi, handicap } = req.body
    let game = new Game(player, komi, rules, difficulty, handicap)
    let query = getKataQuery(id, game)
    AllGames[id] = game
    Emitter.once(id, result => {
      delete QueryCache[game.difficulty][id]
      let topMove = result.moveInfos[0]
      let wr = topMove.winrate
      let score = topMove.scoreLead
      res.status(200).json({
        gid: id,
        wr: wr,
        score: score
      })
    })
    QueryCache[game.difficulty][id] = query
    Engine[game.difficulty].stdin.write(query)
  }
  catch (error) {
    console.log(error)
    res.status(400).send('Error')
  }
})

app.post('/api/move', (req, res) => {
  try {
    let { gid, x, y, pass } = req.body
    let game = AllGames[gid]

    if (pass) game.pass()
    else game.playMove(x, y)
    
    let qid = generateID()
    let query = getKataQuery(qid, game)
    Emitter.once(qid, result => {
      delete QueryCache[game.difficulty][qid]
      let topMove = result.moveInfos[0]
      let wr = topMove.winrate
      let score = topMove.scoreLead
      let x = 0, y = 0, pass = true
      if (topMove.move === 'pass') game.pass()
      else {
        [x, y] = convertPosition(topMove.move)
        pass = false
        game.playMove(x, y)
      }  
      setTimeout(() => res.status(200).json({
        x: x,
        y: y,
        pass: pass,
        info: {wr: wr, score: score}
      }), 150)
    })
    QueryCache[game.difficulty][qid] = query
    Engine[game.difficulty].stdin.write(query)
  }
  catch (error) {
    console.log(error)
    res.status(400).send('Error')
  }
})

app.post('/api/change', (req, res) => {
  try {
    let { gid, difficulty, rules } = req.body
    let game = AllGames[gid]
    game.difficulty = difficulty
    game.rules = rules

    res.status(200).json({
      success: true
    })
  }
  catch (error) {
    console.log(error)
    res.status(400).send('Error')
  }
})

app.post('/api/delete', (req, res) => {
  try {
    let { gid } = req.body
    delete AllGames[gid]
    res.status(200).json({
      success: true
    })
  }
  catch (error) {
    console.log(error)
    res.status(400).send('Error')
  }
})

app.post('/api/undo', (req, res) => {
  try {
    let { gid } = req.body
    AllGames[gid].undo(2)
    res.status(200).json({
      success: true
    })
  }
  catch (error) {
    console.log(error)
    res.status(400).send('Error')
  }
})

app.post('/api/deadstones', async (req, res) => {
  try {
    let { board } = req.body
    let vertices = await deadstones.guess(board, {finished: true, iterations: 200})
    vertices = vertices.map(v => {
      let [y, x] = v
      return convertCoordinate(x, y)
    })
    res.status(200).json({
      deadstones: vertices
    })
  }
  catch (error) {
    console.log(error)
    res.status(400).send('Error')
  }
})

app.listen(port, '0.0.0.0', () => console.log(`Server listening on port ${port}`))