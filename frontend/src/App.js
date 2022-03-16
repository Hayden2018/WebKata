import './App.css'
import Game from './game/game.js'
import { useEffect } from 'react'
import styled from 'styled-components'
import API from './API.js'

const BoardSection = styled.div`
  padding: 15px 0px;
  background-color: #f9f9f9;
`

const TopSection = styled.div`
  height: 50px;
`

const Button = styled.div`
  line-height: ${p => p.height|| '40px'};
  width: ${p => p.height|| '160px'};
  margin: ${p => p.margin|| '10px'};
  font-size: ${p => p.fontSize || '17px'};
  color: ${p => p.color || '#282828'};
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

function App() {

  useEffect(() => {
    let c = document.getElementById('board');
    let g = new Game();
    g.mountCanvas(c, 620);
    g.pauseInput();
    
    (async () => {
      let { gid } = await API.createGame('B', g.rules, '9D', g.komi);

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
    </div>
  );
}

export default App;
