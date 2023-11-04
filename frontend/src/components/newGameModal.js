import styled from 'styled-components'
import { Button, DropDown, LineInput, OrderedSelector } from './uiComponent'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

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
    margin-top: 75px;
`

const Stone = styled.img`
    height: 36px;
    width: 36px;
    vertical-align: middle;
    margin-right: 15px;
`

function NewGameModal({ setShow, createGame, cfg }) {
    const { t } = useTranslation()

    const roles = [
        { display: t('player'), value: 'human' },
        { display: t('ai'), value: 'ai' },
    ]

    const levels = [
        { display: t('1D'), value: '1D' },
        { display: t('2D'), value: '2D' },
        { display: t('3D'), value: '3D' },
        { display: t('4D'), value: '4D' },
        { display: t('5D'), value: '5D' },
        { display: t('6D'), value: '6D' },
        { display: t('7D'), value: '7D' },
        { display: t('8D'), value: '8D' },
        { display: t('9D'), value: '9D' },
        { display: t('10D'), value: '10D' },
    ]

    const Rules = [
        { display: t('cn_rule'), value: 'chinese' },
        { display: t('jp_rule'), value: 'japanese' },
    ]

    const [config, setConfig] = useState({
        ...cfg,
        blackName: t('player'),
        whiteName: t('player'),
    })

    useEffect(() => {
        if (config.black === 'ai') setConfig({ ...config, white: 'player' })
        else setConfig({ ...config, white: 'ai' })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [config.black])

    useEffect(() => {
        if (config.white === 'ai') setConfig({ ...config, black: 'player' })
        else setConfig({ ...config, black: 'ai' })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [config.white])

    function handleCreate() {
        setShow(false)
        let cfg = deepCopy(config)
        if (cfg.black === 'ai') cfg.blackName = `${t('ai')} (${t(config.blackDan)})`
        if (cfg.white === 'ai') cfg.whiteName = `${t('ai')} (${t(config.whiteDan)})`
        createGame(cfg)
    }

    return (
        <Background>
            <Modal>
                <Title>{t('new_game')}</Title>
                <Side>
                    <Stone src={blackStone} />
                    {t('black')}
                    {config.black === 'ai' ? (
                        <OrderedSelector
                            width="170px"
                            margin="35px 0px"
                            onChange={(v) => setConfig({ ...config, blackDan: v })}
                            options={levels}
                            initial={config.blackDan}
                        />
                    ) : (
                        <LineInput
                            width="150px"
                            defaultValue={config.blackName}
                            onChange={(e) => setConfig({ ...config, blackName: e.target.value })}
                            margin="35px 0px"
                        />
                    )}
                    <DropDown
                        width="170px"
                        onChange={(v) => setConfig({ ...config, black: v })}
                        options={roles}
                        initial={config.black === 'ai' ? roles[1] : roles[0]}
                    />
                </Side>
                <Side>
                    <Stone src={whiteStone} />
                    {t('white')}
                    {config.white === 'ai' ? (
                        <OrderedSelector
                            width="170px"
                            margin="35px 0px"
                            onChange={(v) => setConfig({ ...config, whiteDan: v })}
                            options={levels}
                            initial={config.whiteDan}
                        />
                    ) : (
                        <LineInput
                            width="150px"
                            defaultValue={config.whiteName}
                            onChange={(e) => setConfig({ ...config, whiteName: e.target.value })}
                            margin="35px 0px"
                        />
                    )}
                    <DropDown
                        width="170px"
                        onChange={(v) => setConfig({ ...config, white: v })}
                        options={roles}
                        initial={config.white === 'ai' ? roles[1] : roles[0]}
                    />
                </Side>
                <Row>
                    {t('komi')}
                    <LineInput
                        margin="0px 15px"
                        width="60px"
                        type="number"
                        padding="0px 0px 0px 8px"
                        defaultValue={config.komi}
                        onChange={(e) => setConfig({ ...config, komi: e.target.value })}
                    />
                </Row>
                <Row>
                    {t('handicap')}
                    <LineInput
                        margin="0px 15px"
                        width="50px"
                        type="number"
                        min="0"
                        max="9"
                        padding="0px 0px 0px 8px"
                        defaultValue={config.handicap}
                        onChange={(e) => setConfig({ ...config, handicap: e.target.value })}
                    />
                </Row>
                <Row>
                    {t('rules')}
                    <DropDown
                        width="140px"
                        margin="0px 15px"
                        onChange={(v) => setConfig({ ...config, rules: v })}
                        options={Rules}
                        initial={config.rules === 'japanese' ? Rules[1] : Rules[0]}
                    />
                </Row>
                <FinalRow>
                    <Button margin="0px 18px" color="#A01010" fontSize="22px" onClick={() => setShow(false)}>
                        {t('cancel')}
                    </Button>
                    <Button margin="0px 18px" color="#10A010" fontSize="22px" onClick={handleCreate}>
                        {t('confirm')}
                    </Button>
                </FinalRow>
            </Modal>
        </Background>
    )
}

export default NewGameModal
