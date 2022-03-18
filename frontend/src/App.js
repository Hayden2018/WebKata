import './App.css'
import Game from './game/game.js'
import { useEffect } from 'react'
import styled from 'styled-components'
import API from './API.js'

import undoIcon from './image/undo-icon.svg'
import addIcon from './image/add-icon.svg'
import menuIcon from './image/menu-icon.svg'
import settingIcon from './image/setting-icon.svg'

const TopSection = styled.div`
  height: 50px;
`

const BoardSection = styled.div`
  padding: 15px 0px;
  background-color: #f5f5f5;
`

const Button = styled.div`
  line-height: ${p => p.height|| '40px'};
  width: ${p => p.width|| '160px'};
  margin: ${p => p.margin|| '10px'};
  font-size: ${p => p.fontSize || '17px'};
  color: ${p => p.color || '#303030'};
  background: ${p => p.background || 'white'};

  border-radius: 8px;
  box-shadow: 0px 0px 5px #808080;
  font-weight: 600;
  text-align: center;
  
  cursor: pointer;

  &:hover {
    box-shadow: 0px 0px 7px #808080;
  }

  &:active {
    box-shadow: 0px 0px 4px #808080;
  }
`

const MenuSection = styled.div`
  max-width: 620px;
  margin: auto;
  margin-top: 8px;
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

function App() {

  useEffect(() => {
    let c = document.getElementById('board');
    let g = new Game();
    g.mountCanvas(c, 620);
    g.pauseInput();
    
    (async () => {
      let { gid } = await API.createGame('B', g.rules, '7D', g.komi);

      async function engineMove(game, x, y) {
        game.pauseInput();
        let { x: ex, y: ey } = await API.playMove(gid, x, y);
        game.playMove(ex, ey);
        game.resumeInput();
      }

      g.bindMoveHandler(engineMove);
      g.resumeInput();
    })()
    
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
        <Button height='48px' width='40%' fontSize='18px' margin='10px'>
          <Icon src={undoIcon}/>Undo
        </Button>
        <Button height='48px' width='40%' fontSize='18px' margin='10px'>
          <Icon src={addIcon}/>New Game
        </Button>
        <Button height='48px' width='40%' fontSize='18px' margin='10px'>
          <Icon src={menuIcon}/>Records
        </Button>
        <Button height='48px' width='40%' fontSize='18px' margin='10px'>
          <Icon src={settingIcon}/>Setting
        </Button>
      </MenuSection>
      
    </div>
  );
}

export default App;
