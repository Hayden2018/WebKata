const process = require('process')
const { execFile } = require('child_process')

process.chdir('./katago-v1.10.0')
var kata12900 = execFile('./katago.exe', ['analysis', '-config', 'analysis_example.cfg',  '-model', './kata1-b15c192-12200.txt.gz']);
// var kata12900 = execFile('python', ['iotest.py']);
kata12900.stdout.on('data', data => console.log(data))
kata12900.stdin.write('{"id":"foo","initialStones":[["B","Q4"],["B","C4"]],"moves":[["W","P5"],["B","P6"]],"rules":"tromp-taylor","komi":7.5,"boardXSize":19,"boardYSize":19}\n')



const express = require('express')
const app = express()
const port = 3000

app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
