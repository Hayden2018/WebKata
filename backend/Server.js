const process = require('process')
const EventEmitter = require('events')
const { execFile } = require('child_process')
const { v4: generateID } = require('uuid')
const deadstones = require('@sabaki/deadstones')

const { Game } = require('./game/backend-game.js')
const { convertPosition, getKataQuery } = require('./game/backend-utils.js')

var Emitter = new EventEmitter()
var Engine = {}
var ResultBuffer = {'1D': '', '2D': '', '4D': '', '6D': '', '8D': ''}

process.chdir('./katago-v1.10.0-eigen')

Engine['1D'] = execFile('./katago.exe', ['analysis', '-config', 'analysis_example.cfg',  '-model', './kata1-b6c96-9000.txt.gz'])
Engine['2D'] = execFile('./katago.exe', ['analysis', '-config', 'analysis_example.cfg',  '-model', './kata1-b6c96-10000.txt.gz'])

process.chdir('../katago-v1.10.0')

Engine['4D'] = execFile('./katago.exe', ['analysis', '-config', 'analysis_example.cfg',  '-model', './kata1-b10c128-11500.txt.gz'])
Engine['6D'] = execFile('./katago.exe', ['analysis', '-config', 'analysis_example.cfg',  '-model', './kata1-b15c192-12200.txt.gz'])
Engine['8D'] = execFile('./katago.exe', ['analysis', '-config', 'analysis_example.cfg',  '-model', './kata1-b20c256-12900.bin.gz'])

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
}

Engine['3D'] = Engine['2D']
Engine['5D'] = Engine['4D']
Engine['7D'] = Engine['6D']
Engine['9D'] = Engine['8D']

var AllGames = {}

const express = require('express')
const app = express()
const port = 3002

app.use(express.json())

app.post('/api/create', (req, res) => {
  try {
    let id = generateID()
    let { player, rules, difficulty, komi, handicap } = req.body
    AllGames[id] = new Game(player, komi, rules, difficulty, handicap)
    res.status(200).json({
      gid: id
    })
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
      let topMove = result.moveInfos[0]
      if (topMove.move === 'pass') {
        game.pass()
        setTimeout(() => res.status(200).json({x: 0, y: 0, pass: true}), 180)
      }
      else {
        let [x, y] = convertPosition(topMove.move)
        game.playMove(x, y)
        setTimeout(() => res.status(200).json({x: x, y: y, pass: false}), 180)
      }
    })
    Engine[game.difficulty].stdin.write(query)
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
    res.status(200).json({
      vertices: vertices
    })
  }
  catch (error) {
    console.log(error)
    res.status(400).send('Error')
  }
})

app.listen(port, () => console.log(`Server listening on port ${port}`))

