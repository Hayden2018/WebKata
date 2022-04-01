import './App.css'
import Game from './game/game.js'
import { useEffect, useState } from 'react'
import styled from 'styled-components'
import API from './API.js'

import undoIcon from './image/undo-icon.svg'
import addIcon from './image/add-icon.svg'
import menuIcon from './image/menu-icon.svg'
import settingIcon from './image/setting-icon.svg'

import bs from './image/black_stone.png'
import ws from './image/white_stone.png'

import { Button } from './components/uiComponent'

import NewGameModal from './components/newGameModal'
import { convertCoordinate } from './game/utils'

const TopSection = styled.div`
  max-width: 640px;
  margin: auto;
  text-align: center;
  line-height: 60px;
  font-size: 28px;
  font-weight: bold;
`

const TopLeft = styled.div`
  float: left;
  height: 60px;
  width: fit-content;
  font-size: 14px;
  text-align: left;
`

const TopRight = styled.div`
  float: right;
  height: 60px;
  width: fit-content;
  text-align: right;
`

const Side = styled.div`
  display: inline-block;
  height: 60px;
  width: 170px;
  line-height: 25px;
  font-size: 17px;

  & div:first-child {
    margin-top: 5px;
    color: #181818;
  }

  & div:last-child {
    margin-bottom: 5px;
    color: #808080;
  }
`

const Stone = styled.img`
  vertical-align: top;
  height: 36px;
  width: 36px;
  margin: 12px 9px;
`

const BoardSection = styled.div`
  padding: 15px 0px;
  background-color: #f2f2f2f2;
`

const MenuSection = styled.div`
  max-width: 620px;
  margin: auto;
  margin-top: 10px;
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
`

const Icon = styled.img`
  height: 20px;
  width: 20px;
  vertical-align: text-bottom;
  margin-right: 8px;
`

var game = null;
var cid = null;
var player = null;

function App() {

  const [newGame, setNewGame] = useState(false);
  const [title, setTitle] = useState('New Game');
  const [bmove, setBmove] = useState('');
  const [wmove, setWmove] = useState('');
  const [bplayer, setBplayer] = useState('...');
  const [wplayer, setWplayer] = useState('...');

  function moveUpdate(side, x, y, pass) {
    if (side === 'B') {
      setBmove('');
      if (pass) setWmove('Pass');
      else setWmove(convertCoordinate(x, y));
      setTitle('Black Turn');
    }
    else {
      setWmove('');
      if (pass) setBmove('Pass');
      else setBmove(convertCoordinate(x, y));
      setTitle('White Turn');
    }
  }

  function showScore(scores) {
    setBmove(scores['B'] + ' points');
    setWmove(scores['W'] + ' points');
    if (scores['B'] > scores['W']) setTitle('Black Wins');
    if (scores['B'] < scores['W']) setTitle('White Wins');
    if (scores['B'] === scores['W']) setTitle('Deaw');
  }

  async function engineMove(g, x, y) {
    g.pauseInput();
    moveUpdate(g.current, x, y);
    let { x: ex, y: ey, pass: pass } = await API.playMove(cid, x, y);
    if (pass) game.pass();
    else game.playMove(ex, ey);
    moveUpdate(g.current, ex, ey, pass);
    g.resumeInput();
  }

  async function playerPass() {
    if (player === game?.current) {
      let end = game.pass();
      game.pauseInput();
      if (end) {
        let scores = await game.estimateScore();
        showScore(scores);
        return;
      }
      moveUpdate(game.current, 0, 0, true);
      let { x: ex, y: ey, pass: pass } = await API.playMove(cid, 0, 0, true);
      if (pass) {
        game.pass();
        let scores = await game.estimateScore();
        showScore(scores);
        return;
      }
      else game.playMove(ex, ey);
      moveUpdate(game.current, ex, ey, pass);
      game.resumeInput();
    }
  }

  async function createGame(cfg) {
    
    if (cid) API.deleteGame(cid);
    let human = cfg.black === 'ai' ? 'W' : 'B';
    let difficulty = human === 'B' ? cfg.whiteDan : cfg.blackDan;
    let c = document.getElementById('board');

    game = new Game(cfg.komi, cfg.handicap, cfg.rules);
    game.mountCanvas(c,  window.innerWidth < 800 ? 540 : 620);
    game.bindMoveHandler(engineMove);
    game.pauseInput();

    setBplayer(cfg.blackName);
    setWplayer(cfg.whiteName);
    setBmove('');
    setWmove('');
    setTitle('Black Turn');

    let { gid } = await API.createGame(human, cfg.rules, difficulty, cfg.komi, cfg.handicap);
    player = human;
    cid = gid;
    if (human !== game.current) {
      let { x, y } = await API.playMove(cid, -1, 0);
      game.playMove(x, y);
    }

    game.resumeInput();
  }

  function undoMove() {
    if (player === game.current) {
      let valid = game.undo(2);
      if (valid) API.undoMove(cid);
    }
  }

  useEffect(() => {
    let c = document.getElementById('board');
    game = new Game();
    game.mountCanvas(c,  window.innerWidth < 800 ? 540 : 620);
    game.pauseInput();
    window.onbeforeunload = () => (cid && API.deleteGame(cid));
  }, [])

  return (
    <div>
      <TopSection>
        <TopLeft>
          <Stone src={bs}/>
          <Side>
            <div>Black {bmove && `- ${bmove}`}</div>
            <div>{bplayer}</div>
          </Side>
        </TopLeft>
        {title}
        <TopRight>
          <Side>
            <div>{wmove && `${wmove} -`} White</div>
            <div>{wplayer}</div>
          </Side>
          <Stone src={ws}/>
        </TopRight>
      </TopSection>
      <BoardSection>
        <canvas id='board'/>
        <Button margin='15px auto 0px' onClick={playerPass}>Pass</Button>
      </BoardSection>
      <MenuSection>
        <Button height='48px' width='40%' fontSize='18px' margin='10px' onClick={undoMove}>
          <Icon src={undoIcon}/>Undo
        </Button>
        <Button height='48px' width='40%' fontSize='18px' margin='10px' onClick={() => setNewGame(true)}>
          <Icon src={addIcon}/>New Game
        </Button>
        <Button height='48px' width='40%' fontSize='18px' margin='10px'>
          <Icon src={menuIcon}/>Records
        </Button>
        <Button height='48px' width='40%' fontSize='18px' margin='10px'>
          <Icon src={settingIcon}/>Setting
        </Button>
      </MenuSection>
      { newGame && <NewGameModal setShow={setNewGame} createGame={createGame}/> }
    </div>
  );
}

export default App;
