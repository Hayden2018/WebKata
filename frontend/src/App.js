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
import { convertCoordinate, convertPosition } from './game/utils'
import SettingModal from './components/settingModal'

import i18n from './localizer'
import { useTranslation } from 'react-i18next'

const TopSection = styled.div`
    max-width: 640px;
    height: 60px;
    margin: auto;
    font-weight: bold;
`

const Title = styled.div`
    display: inline-block;
    vertical-align: bottom;
    text-align: center;
    font-size: 20px;
    width: calc(100% - 398px);
    white-space: pre-line;

    margin-top: ${(p) => (p.len > 15 ? '6px' : '16px')};
`

const TopLeft = styled.div`
    float: left;
    height: 60px;
    text-align: left;
`

const TopRight = styled.div`
    float: right;
    height: 60px;
    text-align: right;
`

const Side = styled.div`
    display: inline-block;
    height: 60px;
    width: 145px;
    line-height: 25px;
    font-size: 15px;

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

var onMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)

var game = null
var cid = null
var human = null
var difficulty = null
var result = null
var blackName = 'Name'
var whiteName = 'Name'
var newGameConfig = {
    black: 'player',
    blackDan: '2D',
    white: 'ai',
    whiteDan: '2D',
    komi: 6.5,
    handicap: 0,
    rules: 'japanese',
}

var save = localStorage.getItem('save')
if (save) {
    save = JSON.parse(save)
    cid = save.cid
    human = save.human
    difficulty = save.difficulty
    whiteName = save.wplayer
    blackName = save.bplayer
}

var configString = localStorage.getItem('new')
if (configString) newGameConfig = JSON.parse(configString)

var lang = localStorage.getItem('lang') || 'en'
i18n.changeLanguage(lang)

export default function App() {
    const [showNew, setShowNew] = useState(false)
    const [showRecord, setShowRecord] = useState(false)
    const [showSetting, setShowSetting] = useState(false)
    const [state, setState] = useState('')
    const [title, setTitle] = useState('new_game')
    const [bmove, setBmove] = useState('')
    const [wmove, setWmove] = useState('')
    const [bplayer, setBplayer] = useState(blackName)
    const [wplayer, setWplayer] = useState(whiteName)

    const { t } = useTranslation()

    function moveUpdateUI(current, x, y, pass) {
        if (current === 'B') {
            setBmove('')
            if (pass) setWmove('pass')
            else setWmove(convertCoordinate(x, y))
            setTitle('black_turn')
        } else {
            setWmove('')
            if (pass) setBmove('pass')
            else setBmove(convertCoordinate(x, y))
            setTitle('white_turn')
        }
    }

    function showScore(scores) {
        setState('scoring')
        setBmove(scores['B'])
        setWmove(scores['W'])
        result = scores['B'] - scores['W']
    }

    function scoreComplete() {
        setState('')
        game.pauseInput()
        localStorage.removeItem('save')
        if (result > 0) setTitle('black_win')
        else setTitle('white_win')
    }

    async function engineMove(g, x, y) {
        try {
            g.pauseInput()
            moveUpdateUI(g.current, x, y)
            let { x: ex, y: ey, pass, info } = await API.playMove(cid, difficulty, g)
            if (pass) g.pass()
            else {
                g.playMove(ex, ey, info)
                let state = g.getStateJSON()
                let save = JSON.stringify({
                    cid: cid,
                    human: human,
                    bplayer: blackName,
                    wplayer: whiteName,
                    difficulty: difficulty,
                    state: state,
                })
                localStorage.setItem('save', save)
            }
            moveUpdateUI(g.current, ex, ey, pass)
            g.resumeInput()
        } catch (error) {
            alert(t('connect_error'))
            g.undo(1)
            g.resumeInput()
            let [ex, ey] = convertPosition(g.moves[g.moves.length - 1].position)
            moveUpdateUI(g.current, ex, ey)
        }
    }

    async function pass() {
        if (human === game.current) {
            let end = game.pass()
            game.pauseInput()
            if (end) {
                setTitle('remove_dead')
                await game.estimateScore(showScore)
                return
            }
            moveUpdateUI(game.current, 0, 0, true)
            let { x: ex, y: ey, pass } = await API.playMove(cid, difficulty, game)
            if (pass) {
                game.pass()
                setTitle('remove_dead')
                await game.estimateScore(showScore)
                return
            } else game.playMove(ex, ey)
            moveUpdateUI(game.current, ex, ey, pass)
            game.resumeInput()
        }
    }

    function resign() {
        if (window.confirm(t('resign_confirm'))) {
            localStorage.removeItem('save')
            game.pauseInput()
            if (human === 'B') {
                setState('')
                setTitle('white_win')
                setBmove('resign')
                setWmove('')
            }
            if (human === 'W') {
                setState('')
                setTitle('black_win')
                setWmove('resign')
                setBmove('')
            }
        }
    }

    async function createGame(cfg) {
        human = cfg.black === 'ai' ? 'W' : 'B'
        difficulty = human === 'B' ? cfg.whiteDan : cfg.blackDan
        blackName = cfg.blackName
        whiteName = cfg.whiteName
        let c = document.getElementById('board')
        let volume = game.moveSound.volume

        delete cfg.blackName
        delete cfg.whiteName
        newGameConfig = cfg
        localStorage.setItem('new', JSON.stringify(cfg))

        try {
            if (onMobile) document.dispatchEvent(new CustomEvent('confirm-move', { detail: { confirm: false } }))

            setBplayer(blackName)
            setWplayer(whiteName)
            setBmove('')
            setWmove('')
            setState('active')
            setTitle('black_turn')

            let komi = parseFloat(cfg.komi)
            let handicap = parseInt(cfg.handicap)

            let { gid, wr, score } = await API.createGame(cfg.rules, difficulty, komi, handicap)

            game = new Game(komi, handicap, cfg.rules)
            game.moveSound.volume = volume
            game.initialScore = score
            game.initialWr = wr
            game.mountCanvas(c, window.innerWidth < 800 ? 540 : 620, onMobile)
            game.bindMoveHandler(engineMove)
            game.pauseInput()

            cid = gid
            if (human !== game.current) {
                let { x, y, info } = await API.playMove(cid, difficulty, game)
                game.playMove(x, y, info)
            }
            game.resumeInput()
        } catch (error) {
            alert(t('connect_error'))
            window.location.reload()
        }
    }

    function getSetting() {
        if (cid)
            return {
                black: human === 'B' ? 'player' : 'ai',
                blackName: bplayer,
                blackDan: human === 'B' ? '2D' : difficulty,
                white: human === 'W' ? 'player' : 'ai',
                whiteName: wplayer,
                whiteDan: human === 'W' ? '2D' : difficulty,
                rules: game.rules,
                sound: game.moveSound.volume ? true : false,
            }
        else return { sound: game.moveSound.volume ? true : false }
    }

    function applySetting(cfg) {
        game.moveSound.volume = cfg.sound ? 1 : 0
        game.passSound.volume = cfg.sound ? 1 : 0
        if (cfg.rules) {
            if (human === 'B') difficulty = cfg.whiteDan
            else difficulty = cfg.blackDan
            setBplayer(cfg.blackName)
            setWplayer(cfg.whiteName)
            whiteName = cfg.whiteName
            blackName = cfg.blackName
            game.rules = cfg.rules
        }
    }

    function undoMove() {
        if (game.current === human && state === 'active') {
            game.undo(2)
            let [ex, ey] = convertPosition(game.moves[game.moves.length - 1].position)
            moveUpdateUI(game.current, ex, ey)
        }
    }

    function confirmMove(confirm) {
        setState('active')
        if (confirm) document.dispatchEvent(new CustomEvent('confirm-move', { detail: { confirm: true } }))
        else document.dispatchEvent(new CustomEvent('confirm-move', { detail: { confirm: false } }))
    }

    useEffect(() => {
        let c = document.getElementById('board')
        if (cid) {
            game = new Game(0, 0, 0, save.state)
            game.bindMoveHandler(engineMove)
            game.mountCanvas(c, window.innerWidth < 800 ? 540 : 620, onMobile)
            let numMoves = save.state.moves.length
            setState('active')
            if (game.current === 'B') {
                setTitle('black_turn')
                numMoves && setWmove(save.state.moves[numMoves - 1].position)
            } else {
                setTitle('white_turn')
                numMoves && setBmove(save.state.moves[numMoves - 1].position)
            }
        } else {
            game = new Game()
            game.mountCanvas(c, window.innerWidth < 800 ? 540 : 620, onMobile)
            game.pauseInput()
        }
        // For handle move confirm or cancel due to illegal position
        document.addEventListener('request-confirm', () => setState('moving'))
        document.addEventListener('cancel-confirm', () => setState('active'))
    }, [])

    return (
        <div>
            <TopSection>
                <TopLeft>
                    <Stone src={bs} />
                    <Side>
                        <div>
                            {t('black')}
                            {bmove && ' - ' + (state === 'scoring' ? bmove + t('_points') : t(bmove))}
                        </div>
                        <div>{bplayer}</div>
                    </Side>
                </TopLeft>
                <Title len={t(title).length}>{t(title)}</Title>
                <TopRight>
                    <Side>
                        <div>
                            {wmove && (state === 'scoring' ? wmove + t('_points') : t(wmove)) + ' - '}
                            {t('white')}
                        </div>
                        <div>{wplayer}</div>
                    </Side>
                    <Stone src={ws} />
                </TopRight>
            </TopSection>

            <BoardSection>
                <canvas id="board" style={{ margin: state ? 'auto' : '10px auto' }} />
                <MenuSection>
                    {state === 'active' && (
                        <Button margin="5px 10px 0px" color="#A01010" onClick={resign}>
                            {t('resign')}
                        </Button>
                    )}
                    {state === 'active' && (
                        <Button margin="5px 10px 0px" color="#10A010" onClick={pass}>
                            {t('pass')}
                        </Button>
                    )}
                    {state === 'moving' && (
                        <Button margin="5px 10px 0px" color="#A01010" onClick={() => confirmMove(false)}>
                            {t('cancel')}
                        </Button>
                    )}
                    {state === 'moving' && (
                        <Button margin="5px 10px 0px" color="#10A010" onClick={() => confirmMove(true)}>
                            {t('confirm')}
                        </Button>
                    )}
                    {state === 'scoring' && (
                        <Button margin="5px 10px 0px" color="#10A010" onClick={scoreComplete}>
                            {t('confirm')}
                        </Button>
                    )}
                </MenuSection>
            </BoardSection>

            <MenuSection>
                {(state || cid) && (
                    <Button height="48px" width="40%" fontSize="18px" margin="8px" onClick={undoMove}>
                        <Icon src={undoIcon} />
                        {t('undo')}
                    </Button>
                )}
                <Button height="48px" width="40%" fontSize="18px" margin="8px" onClick={() => setShowNew(true)}>
                    <Icon src={addIcon} />
                    {t('new_game')}
                </Button>
                {(state || cid) && (
                    <Button height="48px" width="40%" fontSize="18px" margin="8px" onClick={() => setShowRecord(true)}>
                        <Icon src={menuIcon} />
                        {t('records')}
                    </Button>
                )}
                <Button height="48px" width="40%" fontSize="18px" margin="8px" onClick={() => setShowSetting(true)}>
                    <Icon src={settingIcon} />
                    {t('setting')}
                </Button>
            </MenuSection>

            {showNew && <NewGameModal setShow={setShowNew} createGame={createGame} cfg={newGameConfig} />}
            {showRecord && (
                <RecordModal setShow={setShowRecord} cfg={{ bp: bplayer, wp: wplayer, state: state, game: game }} />
            )}
            {showSetting && <SettingModal setShow={setShowSetting} apply={applySetting} current={getSetting()} />}
        </div>
    )
}
