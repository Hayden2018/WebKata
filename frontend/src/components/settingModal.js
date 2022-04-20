import styled from 'styled-components'
import { Button, DropDown, LineInput, OrderedSelector, Switch } from './uiComponent'
import { useState } from 'react'

import blackStone from '../image/black_stone.png'
import whiteStone from '../image/white_stone.png'
import { deepCopy } from '../game/utils'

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
  padding: 30px 20px 70px;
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
  height: 100px;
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
  margin-top: 75px;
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

const rules = [
  {display:'Chinese', value:'chinese'},
  {display:'Japanese', value:'japanese'}
]

function SettingModal({setShow, apply, current}) {

  const [config, setConfig] = useState(deepCopy(current));

  function handleApply() {
    setShow(false);
    apply(config);
  }

  if (config.rules) {
    const whiteDan = parseInt(current.whiteDan.charAt(0));
    const blackDan = parseInt(current.blackDan.charAt(0));
    return (
      <Background>
        <Modal>
          <Title>Setting</Title>
          <Side>
            <Stone src={blackStone}/>Black
            {
              config.black === 'ai' ?
              <OrderedSelector width='170px' margin='35px 0px' onChange={v => setConfig({...config, blackDan: v, blackName: `AI (${v})`})}  options={levels} initial={blackDan - 1}/> :
              <LineInput width='150px' defaultValue={config.blackName} onChange={e => setConfig({...config, blackName: e.target.value})} margin='35px 0px'/>
            }
          </Side>
          <Side>
            <Stone src={whiteStone}/>White
            {
              config.white === 'ai' ?
              <OrderedSelector width='170px' margin='35px 0px' onChange={v => setConfig({...config, whiteDan: v, whiteName: `AI (${v})`})}  options={levels} initial={whiteDan - 1}/> :
              <LineInput width='150px' defaultValue={config.whiteName} onChange={e => setConfig({...config, whiteName: e.target.value})} margin='35px 0px'/>
            }
          </Side>
          <Row>
            Sound Effect<Switch margin='0px 15px' onChange={v => setConfig({...config, sound: v})} initial={config.sound}/>
          </Row>
          <Row>
            Rules<DropDown width='140px' margin='0px 15px' onChange={v => setConfig({...config, rules: v})} options={rules} initial={config.rules === 'japanese' ? rules[1] : rules[0]}/>
          </Row>
          <FinalRow>
            <Button margin='0px 18px' color='#A01010' fontSize='22px' onClick={() => setShow(false)}>Cancel</Button>
            <Button margin='0px 18px' color='#10A010' fontSize='22px' onClick={handleApply}>Confirm</Button>
          </FinalRow>
        </Modal>
      </Background>
    )
  }
  else {
    return (
      <Background>
        <Modal>
          <Title>Setting</Title>
          <div style={{height: '30px'}}/>
          <Row>
            Sound Effect<Switch margin='0px 15px' onChange={v => setConfig({...config, sound: v})} initial={config.sound}/>
          </Row>
          <FinalRow>
            <Button margin='0px 18px' color='#A01010' fontSize='22px' onClick={() => setShow(false)}>Cancel</Button>
            <Button margin='0px 18px' color='#10A010' fontSize='22px' onClick={handleApply}>Confirm</Button>
          </FinalRow>
        </Modal>
      </Background>
    )
  }
}

export default SettingModal;