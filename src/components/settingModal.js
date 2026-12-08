'use client'

import styled from 'styled-components'
import { Button, DropDown, HorizontalSelctor, LineInput, OrderedSelector, Switch } from './uiComponent'
import { useState } from 'react'

import { deepCopy } from '../game/utils'
import { useTranslation } from 'react-i18next'

const blackStone = '/image/black_stone.png'
const whiteStone = '/image/white_stone.png'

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
    margin-right: 15px;
`

const Languages = [
    { display: 'ENG', value: 'en' },
    { display: '中文', value: 'zh' },
]

function SettingModal({ setShow, apply, current }) {
    const [config, setConfig] = useState(deepCopy(current))
    const { t, i18n } = useTranslation()

    const Rules = [
        { display: t('cn_rule'), value: 'chinese' },
        { display: t('jp_rule'), value: 'japanese' },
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

    function handleLanguage(lang) {
        i18n.changeLanguage(lang)
        localStorage.setItem('lang', lang)
        const nextT = i18n.getFixedT(lang)
        setConfig((prev) => ({
            ...prev,
            blackName: prev.black === 'ai' ? `${nextT('ai')} (${nextT(prev.blackDan)})` : prev.blackName,
            whiteName: prev.white === 'ai' ? `${nextT('ai')} (${nextT(prev.whiteDan)})` : prev.whiteName,
        }))
    }

    function handleApply() {
        setShow(false)
        apply(config)
    }

    if (config.rules)
        return (
            <Background>
                <Modal>
                    <Title>{t('setting')}</Title>
                    <Side>
                        <Stone src={blackStone} alt="" />
                        {t('black')}
                        {config.black === 'ai' ? (
                            <OrderedSelector
                                width="170px"
                                margin="35px 0px"
                                onChange={(v) =>
                                    setConfig({
                                        ...config,
                                        blackDan: v,
                                        blackName: `${t('ai')} (${t(v)})`,
                                    })
                                }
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
                    </Side>
                    <Side>
                        <Stone src={whiteStone} alt="" />
                        {t('white')}
                        {config.white === 'ai' ? (
                            <OrderedSelector
                                width="170px"
                                margin="35px 0px"
                                onChange={(v) =>
                                    setConfig({
                                        ...config,
                                        whiteDan: v,
                                        whiteName: `${t('ai')} (${t(v)})`,
                                    })
                                }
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
                    </Side>
                    <Row>
                        {t('sound')}
                        <Switch
                            margin="0px 15px"
                            onChange={(v) => setConfig({ ...config, sound: v })}
                            initial={config.sound}
                        />
                    </Row>
                    <Row>
                        {t('language')}
                        <HorizontalSelctor
                            onChange={handleLanguage}
                            initial={i18n.language}
                            options={Languages}
                            margin="0px 12px"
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
                        <Button margin="0px 18px" color="#10A010" fontSize="22px" onClick={handleApply}>
                            {t('confirm')}
                        </Button>
                    </FinalRow>
                </Modal>
            </Background>
        )
    else
        return (
            <Background>
                <Modal>
                    <Title>{t('setting')}</Title>
                    <div style={{ height: '30px' }} />
                    <Row>
                        {t('sound')}
                        <Switch
                            margin="0px 15px"
                            onChange={(v) => setConfig({ ...config, sound: v })}
                            initial={config.sound}
                        />
                    </Row>
                    <Row>
                        {t('language')}
                        <HorizontalSelctor
                            onChange={handleLanguage}
                            initial={i18n.language}
                            options={Languages}
                            margin="0px 12px"
                        />
                    </Row>
                    <FinalRow>
                        <Button margin="0px 18px" color="#A01010" fontSize="22px" onClick={() => setShow(false)}>
                            {t('cancel')}
                        </Button>
                        <Button margin="0px 18px" color="#10A010" fontSize="22px" onClick={handleApply}>
                            {t('confirm')}
                        </Button>
                    </FinalRow>
                </Modal>
            </Background>
        )
}

export default SettingModal
