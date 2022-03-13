import './App.css'
import Game from './game/game.js'
import { useEffect } from 'react'

function App() {

  useEffect(() => {
    let c = document.getElementById('board');
    let g = new Game();
    g.mountCanvas(c);
  }, [])

  return (
    <div className="App">
      <canvas id="board"/>
    </div>
  );
}

export default App;
