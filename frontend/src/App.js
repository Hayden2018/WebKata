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
import RecordModal from './components/recordModal'
import { convertCoordinate } from './game/utils'
import SettingModal from './components/settingModal'


const TopSection = styled.div`
  max-width: 640px;
  margin: auto;
  text-align: center;
  line-height: 60px;
  font-size: 22px;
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
  width: 165px;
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
var result = null;
var onMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

export default function App() {

  const [showNew, setShowNew] = useState(false);
  const [showRecord, setShowRecord] = useState(false);
  const [showSetting, setShowSetting] = useState(false);
  const [state, setState] = useState('');
  const [title, setTitle] = useState('New Game');
  const [bmove, setBmove] = useState('');
  const [wmove, setWmove] = useState('');
  const [bplayer, setBplayer] = useState('Name');
  const [wplayer, setWplayer] = useState('Name');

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
    setState('scoring');
    setBmove(scores['B'] + ' points');
    setWmove(scores['W'] + ' points');
    result = scores['B'] - scores['W'];
  }

  function scoreComplete() {
    setState('');
    if (result > 0) setTitle('Black Wins');
    else setTitle('White Wins');
  }

  async function engineMove(g, x, y) {
    g.pauseInput();
    moveUpdate(g.current, x, y);
    let { x: ex, y: ey, pass, info } = await API.playMove(cid, x, y);
    if (pass) game.pass();
    else game.playMove(ex, ey, info);
    moveUpdate(g.current, ex, ey, pass);
    g.resumeInput();
  }

  async function pass() {
    if (player === game?.current) {
      let end = game.pass();
      game.pauseInput();
      if (end) {
        setTitle('Click Deadstones');
        await game.estimateScore(showScore);
        return;
      }
      moveUpdate(game.current, 0, 0, true);
      let { x: ex, y: ey, pass } = await API.playMove(cid, 0, 0, true);
      if (pass) {
        game.pass();
        setTitle('Click Deadstones');
        await game.estimateScore(showScore);
        return;
      }
      else game.playMove(ex, ey);
      moveUpdate(game.current, ex, ey, pass);
      game.resumeInput();
    }
  }

  async function resign() {
    game.pauseInput();
    if (player === 'B') {
      setState('W+R');
      setTitle('White Win');
      setBmove('Resign');
      setWmove('');
    }
    if (player === 'W') {
      setState('B+R');
      setTitle('Black Win');
      setWmove('Resign');
      setBmove('');
    }
  }

  async function createGame(cfg) {
    
    if (cid) API.deleteGame(cid);
    let human = cfg.black === 'ai' ? 'W' : 'B';
    let difficulty = human === 'B' ? cfg.whiteDan : cfg.blackDan;
    let c = document.getElementById('board');

    let volume = game.moveSound.volume;
    game = new Game(cfg.komi, cfg.handicap, cfg.rules);
    game.moveSound.volume = volume;
    game.mountCanvas(c, window.innerWidth < 800 ? 540 : 620, onMobile);
    game.bindMoveHandler(engineMove);
    game.pauseInput();

    setBplayer(cfg.blackName);
    setWplayer(cfg.whiteName);
    setBmove('');
    setWmove('');
    setState('active');
    setTitle('Black Turn');

    let { gid, wr, score } = await API.createGame(human, cfg.rules, difficulty, cfg.komi, cfg.handicap);
    game.difficulty = difficulty;
    game.initialScore = score;
    game.initialWr = wr;
    player = human;
    cid = gid;
    if (human !== game.current) {
      let { x, y, info } = await API.playMove(cid, -1, 0);
      game.playMove(x, y, info);
    }

    game.resumeInput();
  }

  function getSetting() {
    if (cid) return {
      black: player === 'B' ? 'player' : 'ai',
      blackName: bplayer,
      blackDan: player === 'B' ? '2D' : game.difficulty,
      white: player === 'W' ? 'player' : 'ai',
      whiteName: wplayer,
      whiteDan: player === 'W' ? '2D' : game.difficulty,
      rules: game.rules,
      sound: game.moveSound.volume ? true : false
    }
    else return {sound: game.moveSound.volume ? true : false}
  }

  function applySetting(cfg) {
    game.moveSound.volume = cfg.sound ? 1 : 0;
    game.passSound.volume = cfg.sound ? 1 : 0;
    if (cfg.rules) {
      if (player === 'B') {
        API.changeConfig(cid, cfg.whiteDan, cfg.rules);
        game.difficulty = cfg.whiteDan;
      }
      else {
        API.changeConfig(cid, cfg.blackDan, cfg.rules);
        game.difficulty = cfg.blackDan;
      }
      setBplayer(cfg.blackName);
      setWplayer(cfg.whiteName);
      game.rules = cfg.rules;
    }
  }

  function undoMove() {
    if (game.current === player && state === 'active') {
      let valid = game.undo(2);
      if (valid) API.undoMove(cid);
    }
  }

  function confirmMove(confirm) {
    setState('active');
    if (confirm) document.dispatchEvent(new CustomEvent('confirm-move', {detail: {confirm: true}}));
    else document.dispatchEvent(new CustomEvent('confirm-move', {detail: {confirm: false}}));
  }


  useEffect(() => {
    let c = document.getElementById('board');
    game = new Game();
    game.mountCanvas(c, window.innerWidth < 800 ? 540 : 620, onMobile);
    game.pauseInput();
    document.addEventListener('request-confirm', () => setState('moving'));
    window.onbeforeunload = () => cid && API.deleteGame(cid);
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
        <canvas id='board' style={{margin: state ? 'auto' : '10px auto'}}/>
        <MenuSection>
          { state === 'active' && <Button margin='5px 10px 0px' color='#A01010' onClick={resign}>Resign</Button> }
          { state === 'active' && <Button margin='5px 10px 0px' color='#10A010' onClick={pass}>Pass</Button> }
          { state === 'moving' && <Button margin='5px 10px 0px' color='#A01010' onClick={() => confirmMove(false)}>Cancel</Button> }
          { state === 'moving' && <Button margin='5px 10px 0px' color='#10A010' onClick={() => confirmMove(true)}>Confirm</Button> }
          { state === 'scoring' && <Button margin='5px 10px 0px' color='#10A010' onClick={scoreComplete}>Confirm</Button> }
        </MenuSection>
      </BoardSection>

      <MenuSection>
        { (state || cid) && 
          <Button height='48px' width='40%' fontSize='18px' margin='8px' onClick={undoMove}>
            <Icon src={undoIcon}/>Undo
          </Button> 
        }
        <Button height='48px' width='40%' fontSize='18px' margin='8px' onClick={() => setShowNew(true)}>
          <Icon src={addIcon}/>New Game
        </Button>
        { (state || cid) &&
          <Button height='48px' width='40%' fontSize='18px' margin='8px' onClick={() => setShowRecord(true)}>
            <Icon src={menuIcon}/>Records
          </Button> 
        }
        <Button height='48px' width='40%' fontSize='18px' margin='8px' onClick={() => setShowSetting(true)}>
          <Icon src={settingIcon}/>Setting
        </Button>
      </MenuSection>

      { showNew && <NewGameModal setShow={setShowNew} createGame={createGame}/> }
      { showRecord && <RecordModal setShow={setShowRecord} cfg={{bp: bplayer, wp: wplayer, state: state, game: game}}/> }
      { showSetting && <SettingModal setShow={setShowSetting} apply={applySetting} current={getSetting()}/> }
    </div>
  );
}