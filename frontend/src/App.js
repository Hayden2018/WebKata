import './App.css'
import Game from './game/game.js'
import { useEffect, useState } from 'react'
import styled from 'styled-components'
import API from './API.js'

import undoIcon from './image/undo-icon.svg'
import addIcon from './image/add-icon.svg'
import menuIcon from './image/menu-icon.svg'
import settingIcon from './image/setting-icon.svg'

import { Button } from './components/uiComponent'

import NewGameModal from './components/newGameModal'

const TopSection = styled.div`
  height: 60px;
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

  async function engineMove(g, x, y) {
    g.pauseInput();
    let { x: ex, y: ey } = await API.playMove(cid, x, y);
    g.playMove(ex, ey);
    g.resumeInput();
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

    let { gid } = await API.createGame(human, cfg.rules, difficulty, cfg.komi);
    player = human;
    cid = gid;
    if (human === 'W') {
      let { x, y } = await API.playMove(cid, -1, -1);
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

      </TopSection>
      <BoardSection>
        <canvas id='board'/>
        <Button margin='15px auto 0px'>Pass</Button>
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
