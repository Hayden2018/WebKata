'use client'

import Game from '../game/game.js'
import { useEffect, useState } from 'react'
import styled from 'styled-components'
import API from '../API.js'

import { Button } from './uiComponent'

import NewGameModal from './newGameModal'
import RecordModal from './recordModal'
import { convertCoordinate, convertPosition } from '../game/utils'
import SettingModal from './settingModal'

import i18n from '../localizer'
import { useTranslation } from 'react-i18next'

const undoIcon = '/image/undo-icon.svg'
const addIcon = '/image/add-icon.svg'
const menuIcon = '/image/menu-icon.svg'
const settingIcon = '/image/setting-icon.svg'

const bs = '/image/black_stone.png'
const ws = '/image/white_stone.png'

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

const DEFAULT_NEW_GAME_CONFIG = {
    black: 'player',
    blackDan: '2D',
    white: 'ai',
    whiteDan: '2D',
    komi: 6.5,
    handicap: 0,
    rules: 'japanese',
}

let onMobile = false
let game = null
let cid = null
let human = null
let difficulty = null
let result = null
let resultStr = ''
let blackName = 'Name'
let whiteName = 'Name'
let newGameConfig = { ...DEFAULT_NEW_GAME_CONFIG }

function safeParseJSON(raw) {
    if (!raw) return null
    try {
        return JSON.parse(raw)
    } catch {
        return null
    }
}

function persistSave(g) {
    if (!cid || !g) return
    const payload = JSON.stringify({
        cid: cid,
        human: human,
        bplayer: blackName,
        wplayer: whiteName,
        difficulty: difficulty,
        state: g.getStateJSON(),
    })
    localStorage.setItem('save', payload)
}

function initClientGlobals() {
    if (typeof window === 'undefined') {
        return {
            save: null,
            initialState: '',
            initialTitle: 'new_game',
            initialBmove: '',
            initialWmove: '',
            initialBplayer: blackName,
            initialWplayer: whiteName,
            initialHasGame: false,
        }
    }

    onMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)

    const lang = localStorage.getItem('lang') || 'en'
    if (i18n.language !== lang) i18n.changeLanguage(lang)

    const storedNew = safeParseJSON(localStorage.getItem('new'))
    if (storedNew) newGameConfig = { ...DEFAULT_NEW_GAME_CONFIG, ...storedNew }

    const save = safeParseJSON(localStorage.getItem('save'))
    if (save && save.cid && save.state) {
        cid = save.cid
        human = save.human
        difficulty = save.difficulty
        whiteName = save.wplayer
        blackName = save.bplayer
        const numMoves = save.state.moves.length
        const isBlackTurn = save.state.current === 'B'
        return {
            save,
            initialState: 'active',
            initialTitle: isBlackTurn ? 'black_turn' : 'white_turn',
            initialBmove: !isBlackTurn && numMoves ? save.state.moves[numMoves - 1].position : '',
            initialWmove: isBlackTurn && numMoves ? save.state.moves[numMoves - 1].position : '',
            initialBplayer: blackName,
            initialWplayer: whiteName,
            initialHasGame: true,
        }
    }

    return {
        save: null,
        initialState: '',
        initialTitle: 'new_game',
        initialBmove: '',
        initialWmove: '',
        initialBplayer: blackName,
        initialWplayer: whiteName,
        initialHasGame: false,
    }
}

export default function WebKataApp() {
    const [boot] = useState(initClientGlobals)
    const [showNew, setShowNew] = useState(false)
    const [showRecord, setShowRecord] = useState(false)
    const [showSetting, setShowSetting] = useState(false)
    const [state, setState] = useState(boot.initialState)
    const [title, setTitle] = useState(boot.initialTitle)
    const [bmove, setBmove] = useState(boot.initialBmove)
    const [wmove, setWmove] = useState(boot.initialWmove)
    const [bplayer, setBplayer] = useState(boot.initialBplayer)
    const [wplayer, setWplayer] = useState(boot.initialWplayer)
    const [hasGame, setHasGame] = useState(boot.initialHasGame)

    const { t } = useTranslation()

    function moveUpdateUI(current, x, y, isPass = false) {
        if (current === 'B') {
            setBmove('')
            if (isPass) setWmove('pass')
            else setWmove(convertCoordinate(x, y))
            setTitle('black_turn')
        } else {
            setWmove('')
            if (isPass) setBmove('pass')
            else setBmove(convertCoordinate(x, y))
            setTitle('white_turn')
        }
    }

    function syncLastMoveUI(g) {
        if (g.moves.length === 0) {
            setBmove('')
            setWmove('')
            setTitle(g.current === 'B' ? 'black_turn' : 'white_turn')
            return
        }
        const last = g.moves[g.moves.length - 1]
        if (last.position === 'pass') {
            moveUpdateUI(g.current, 0, 0, true)
        } else {
            const [ex, ey] = convertPosition(last.position)
            moveUpdateUI(g.current, ex, ey, false)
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
        if (result > 0) {
            resultStr = `B+${Number(result.toFixed(1))}`
            setTitle('black_win')
        } else if (result < 0) {
            resultStr = `W+${Number((-result).toFixed(1))}`
            setTitle('white_win')
        } else {
            resultStr = '0'
            setTitle('draw')
        }
    }

    async function engineMove(g, x, y) {
        try {
            g.pauseInput()
            moveUpdateUI(g.current, x, y)
            let { x: ex, y: ey, pass: aiPass, info } = await API.playMove(cid, difficulty, g)
            if (aiPass) {
                let end = g.pass()
                persistSave(g)
                if (end) {
                    setTitle('remove_dead')
                    await g.estimateScore(showScore)
                    return
                }
            } else {
                g.playMove(ex, ey, info)
                persistSave(g)
            }
            moveUpdateUI(g.current, ex, ey, aiPass)
            g.resumeInput()
        } catch (error) {
            alert(t('connect_error'))
            g.undo(1)
            g.resumeInput()
            syncLastMoveUI(g)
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
            try {
                moveUpdateUI(game.current, 0, 0, true)
                let { x: ex, y: ey, pass: aiPass, info } = await API.playMove(cid, difficulty, game)
                if (aiPass) {
                    game.pass()
                    setTitle('remove_dead')
                    await game.estimateScore(showScore)
                    return
                } else {
                    game.playMove(ex, ey, info)
                    persistSave(game)
                }
                moveUpdateUI(game.current, ex, ey, aiPass)
                game.resumeInput()
            } catch (error) {
                alert(t('connect_error'))
                game.undo(1)
                game.resumeInput()
                syncLastMoveUI(game)
            }
        }
    }

    function resign() {
        if (window.confirm(t('resign_confirm'))) {
            localStorage.removeItem('save')
            game.pauseInput()
            if (human === 'B') {
                resultStr = 'W+R'
                setState('')
                setTitle('white_win')
                setBmove('resign')
                setWmove('')
            }
            if (human === 'W') {
                resultStr = 'B+R'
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
        resultStr = ''
        let c = document.getElementById('board')
        let volume = game ? game.moveSound.volume : 1

        delete cfg.blackName
        delete cfg.whiteName
        newGameConfig = cfg
        localStorage.setItem('new', JSON.stringify(cfg))

        try {
            if (onMobile) document.dispatchEvent(new CustomEvent('confirm-move', { detail: { confirm: false } }))

            let komi = parseFloat(cfg.komi)
            let handicap = parseInt(cfg.handicap, 10)

            setBplayer(blackName)
            setWplayer(whiteName)
            setBmove('')
            setWmove('')
            setState('active')
            setTitle(handicap >= 2 ? 'white_turn' : 'black_turn')

            let { gid, wr, score } = await API.createGame(cfg.rules, difficulty, komi, handicap)

            game = new Game(komi, handicap, cfg.rules)
            game.moveSound.volume = volume
            game.passSound.volume = volume
            game.initialScore = score
            game.initialWr = wr
            game.mountCanvas(c, window.innerWidth < 800 ? 540 : 620, onMobile)
            game.bindMoveHandler(engineMove)
            game.pauseInput()

            cid = gid
            setHasGame(true)
            if (human !== game.current) {
                let { x, y, pass: aiPass, info } = await API.playMove(cid, difficulty, game)
                if (aiPass) game.pass()
                else game.playMove(x, y, info)
                moveUpdateUI(game.current, x, y, aiPass)
            }
            persistSave(game)
            game.resumeInput()
        } catch (error) {
            alert(t('connect_error'))
            window.location.reload()
        }
    }

    function getSetting() {
        const soundOn = game ? Boolean(game.moveSound.volume) : true
        if (cid && game)
            return {
                black: human === 'B' ? 'player' : 'ai',
                blackName: bplayer,
                blackDan: human === 'B' ? '2D' : difficulty,
                white: human === 'W' ? 'player' : 'ai',
                whiteName: wplayer,
                whiteDan: human === 'W' ? '2D' : difficulty,
                rules: game.rules,
                sound: soundOn,
            }
        else return { sound: soundOn }
    }

    function applySetting(cfg) {
        if (!game) return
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
            persistSave(game)
        }
    }

    function undoMove() {
        if (game && game.current === human && state === 'active') {
            if (game.undo(2)) {
                syncLastMoveUI(game)
                persistSave(game)
            }
        }
    }

    function confirmMove(confirm) {
        setState('active')
        if (confirm) document.dispatchEvent(new CustomEvent('confirm-move', { detail: { confirm: true } }))
        else document.dispatchEvent(new CustomEvent('confirm-move', { detail: { confirm: false } }))
    }

    useEffect(() => {
        let c = document.getElementById('board')
        if (boot.save && boot.save.state) {
            game = new Game(0, 0, 'japanese', boot.save.state)
            game.bindMoveHandler(engineMove)
            game.mountCanvas(c, window.innerWidth < 800 ? 540 : 620, onMobile)
        } else {
            game = new Game()
            game.mountCanvas(c, window.innerWidth < 800 ? 540 : 620, onMobile)
            game.pauseInput()
        }

        const onRequestConfirm = () => setState('moving')
        const onCancelConfirm = () => setState('active')
        document.addEventListener('request-confirm', onRequestConfirm)
        document.addEventListener('cancel-confirm', onCancelConfirm)

        return () => {
            document.removeEventListener('request-confirm', onRequestConfirm)
            document.removeEventListener('cancel-confirm', onCancelConfirm)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    return (
        <div>
            <TopSection>
                <TopLeft>
                    <Stone src={bs} alt="" />
                    <Side>
                        <div>
                            {t('black')}
                            {bmove !== '' && ' - ' + (state === 'scoring' ? bmove + t('_points') : t(bmove))}
                        </div>
                        <div>{bplayer}</div>
                    </Side>
                </TopLeft>
                <Title len={t(title).length}>{t(title)}</Title>
                <TopRight>
                    <Side>
                        <div>
                            {wmove !== '' && (state === 'scoring' ? wmove + t('_points') : t(wmove)) + ' - '}
                            {t('white')}
                        </div>
                        <div>{wplayer}</div>
                    </Side>
                    <Stone src={ws} alt="" />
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
                {(state || hasGame) && (
                    <Button height="48px" width="40%" fontSize="18px" margin="8px" onClick={undoMove}>
                        <Icon src={undoIcon} alt="" />
                        {t('undo')}
                    </Button>
                )}
                <Button height="48px" width="40%" fontSize="18px" margin="8px" onClick={() => setShowNew(true)}>
                    <Icon src={addIcon} alt="" />
                    {t('new_game')}
                </Button>
                {(state || hasGame) && (
                    <Button height="48px" width="40%" fontSize="18px" margin="8px" onClick={() => setShowRecord(true)}>
                        <Icon src={menuIcon} alt="" />
                        {t('records')}
                    </Button>
                )}
                <Button height="48px" width="40%" fontSize="18px" margin="8px" onClick={() => setShowSetting(true)}>
                    <Icon src={settingIcon} alt="" />
                    {t('setting')}
                </Button>
            </MenuSection>

            {showNew && <NewGameModal setShow={setShowNew} createGame={createGame} cfg={newGameConfig} />}
            {showRecord && game && (
                <RecordModal
                    setShow={setShowRecord}
                    cfg={{ bp: bplayer, wp: wplayer, state: state, resultStr: resultStr, game: game }}
                />
            )}
            {showSetting && <SettingModal setShow={setShowSetting} apply={applySetting} current={getSetting()} />}
        </div>
    )
}
