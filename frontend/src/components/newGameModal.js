import styled from 'styled-components'
import { Button, DropDown, LineInput, OrderedSelector } from './uiComponent'
import { useEffect, useState } from 'react'

import blackStone from '../image/black_stone.png'
import whiteStone from '../image/white_stone.png'

const Background = styled.div`
  height: 100vh;
  width: 100vw;
  background-color: rgba(240, 240, 240, 0.8);
  position: fixed;
  top: 0px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: center;
`

const Modal = styled.div`
  width: 480px;
  height: 630px;
  padding: 30px 20px;
  margin: auto;
  border-radius: 8px;
  box-shadow: 0px 0px 12px #808080;
  background-color: white;
`

const Title = styled.div`
  text-align: center;
  font-size: 36px;
  font-weight: bold;
`

const Side = styled.div`
  display: inline-block;
  height: 170px;
  width: 170px;
  margin: 35px;
  font-size: 22px;
  font-weight: bold;
`

const Row = styled.div`
  padding-left: 100px;
  font-size: 18px;
  margin: 35px;
`

const FinalRow = styled.div`
  display: flex;
  justify-content: center;
  margin-top: 78px;
`

const Stone = styled.img`
  height: 36px;
  width: 36px;
  vertical-align: middle;
  margin-right : 15px;
`

const levels = [
  {display:'1D', value:'1D'},
  {display:'2D', value:'2D'},
  {display:'3D', value:'3D'},
  {display:'4D', value:'4D'},
  {display:'5D', value:'5D'},
  {display:'6D', value:'6D'},
  {display:'7D', value:'7D'},
  {display:'8D', value:'8D'},
  {display:'9D', value:'9D'}
]

const roles = [
  {display:'Human', value:'human'},
  {display:'AI', value:'ai'}
]

const rules = [
  {display:'Chinese', value:'chinese'},
  {display:'Japanese', value:'japanese'}
]

function NewGameModal({setShow, createGame}) {

  const [config, setConfig] = useState({
    black: 'player',
    blackName: 'Player',
    blackDan: '2D',
    white: 'ai',
    whiteName: 'AI (2D)',
    whiteDan: '2D',
    komi: 6.5,
    handicap: 0,
    rules: 'japanese'
  })

  useEffect(() => {
    if (config.black === 'ai') setConfig({...config, white: 'player', whiteName: 'Player', blackName: `AI (${config.blackDan})`});
    else setConfig({...config, white: 'ai', whiteName: `AI (${config.whiteDan})`, blackName: 'Player'});
  }, [config.black])

  useEffect(() => {
    if (config.white === 'ai') setConfig({...config, black: 'player', blackName: 'Player', whiteName: `AI (${config.whiteDan})`});
    else setConfig({...config, black: 'ai', blackName: `AI (${config.blackDan})`, whiteName: 'Player'});
  }, [config.white])

  function handleCreate() {
    setShow(false);
    createGame(config);
  }

  return (
    <Background>
      <Modal>
        <Title>New Game</Title>
        <Side>
          <Stone src={blackStone}/>Black
          {
            config.black === 'ai' ?
            <OrderedSelector width='170px' margin='35px 0px' onChange={v => setConfig({...config, blackDan: v, blackName: `AI (${v})`})}  options={levels} initial={1}/> :
            <LineInput width='150px' defaultValue={config.blackName} onChange={e => setConfig({...config, blackName: e.target.value})} margin='35px 0px'/>
          }
          <DropDown width='170px'  onChange={v => setConfig({...config, black: v})} options={roles} initial={config.black === 'ai' ? roles[1] : roles[0]}/>
        </Side>
        <Side>
          <Stone src={whiteStone}/>White
          {
            config.white === 'ai' ?
            <OrderedSelector width='170px' margin='35px 0px' onChange={v => setConfig({...config, whiteDan: v, whiteName: `AI (${v})`})}  options={levels} initial={1}/> :
            <LineInput width='150px' defaultValue={config.whiteName} onChange={e => setConfig({...config, whiteName: e.target.value})} margin='35px 0px'/>
          }
          <DropDown width='170px' onChange={v => setConfig({...config, white: v})}  options={roles} initial={config.white === 'ai' ? roles[1] : roles[0]}/>
        </Side>
        <Row>
          Komi<LineInput margin='0px 15px' width='60px' type='number' padding='0px 0px 0px 8px' defaultValue={config.komi} onChange={e => setConfig({...config, komi: e.target.value})}/>
        </Row>
        <Row>
          Handicap<LineInput margin='0px 15px' width='50px' type='number' min='0' max='9' padding='0px 0px 0px 8px' defaultValue={config.handicap} onChange={e => setConfig({...config, handicap: e.target.value})}/>
        </Row>
        <Row>
          Rules<DropDown width='130px' margin='0px 15px' onChange={v => setConfig({...config, rules: v})} options={rules} initial={config.rules === 'japanese' ? rules[1] : rules[0]}/>
        </Row>
        <FinalRow>
          <Button margin='0px 20px' color='#A01010' fontSize='20px' onClick={() => setShow(false)}>Cancel</Button>
          <Button margin='0px 20px' color='#10A010' fontSize='20px' onClick={handleCreate}>Confirm</Button>
        </FinalRow>
      </Modal>
    </Background>
  )
}

export default NewGameModal;