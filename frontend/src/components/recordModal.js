import styled from 'styled-components'
import Plot from 'react-plotly.js'
import { Button } from './uiComponent'
import { useTranslation } from 'react-i18next'

import getSGFString from '../game/sgf'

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
    padding: 30px 20px 60px;
    margin: auto;
    border-radius: 8px;
    box-shadow: 0px 0px 12px #808080;
    background-color: white;
`

const Title = styled.div`
    text-align: center;
    font-size: 36px;
    font-weight: bold;
    margin-bottom: 20px;
`

const Info = styled.div`
    margin-top: 35px;
    margin-bottom: 50px;
    font-size: 20px;
    font-weight: bold;
    color: #383838;
    text-align: center;
    line-height: 40px;
    white-space: pre;
`

function RecordModal({ setShow, cfg }) {
    const { t } = useTranslation()

    let { bp, wp, state, game } = cfg

    let i = 0
    let x = []
    let wr = []
    let score = []
    let maxScore = 0
    game.moves.forEach((m) => {
        i += 1
        if (m.wr) {
            x.push(i)
            wr.push(m.wr)
            score.push(m.score)
            if (Math.abs(m.score) > maxScore) maxScore = Math.abs(m.score)
        }
    })

    if (score.length === 0) {
        score = [game.initialScore]
        wr = [game.initialWr]
        x = [1]
    }

    let data = [
        { x: x, y: score, type: 'line', name: `${t('score')} (${t('black')})` },
        { x: x, y: wr, type: 'line', name: `${t('wr')} (${t('black')})`, yaxis: 'y2' },
    ]

    let layout = {
        height: 260,
        width: 480,
        margin: { t: 30, r: 80, b: 30, l: 80 },
        legend: { x: 0, y: -0.4 },
        xaxis: { title: 'Steps' },
        yaxis: {
            title: t('score'),
            range: [-maxScore - 2, maxScore + 2],
        },
        yaxis2: {
            side: 'right',
            title: t('wr'),
            range: [0, 1],
            overlaying: 'y',
        },
    }

    let lastScore = score[score.length - 1].toFixed(1)
    let displayScore = lastScore > 0 ? 'B + ' + lastScore : 'W + ' + -lastScore

    function download() {
        let sgf = getSGFString(bp, wp, state, game)
        let element = document.createElement('a')
        element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(sgf))
        element.setAttribute('download', `${bp} vs ${wp}.sgf`)
        element.click()
    }

    return (
        <Background>
            <Modal>
                <Title>{t('game_record')}</Title>
                <Plot data={data} layout={layout} config={{ staticPlot: true }} />
                <Info>
                    <div>
                        {t('black_wr')}: {wr[wr.length - 1].toFixed(3)}
                    </div>
                    <div>
                        {t('estimated_score')}: {displayScore}
                    </div>
                </Info>
                <Button
                    margin="20px auto"
                    color="#10A010"
                    fontSize="22px"
                    width="250px"
                    height="45px"
                    onClick={download}
                >
                    {t('download_sgf')}
                </Button>
                <Button
                    margin="20px auto"
                    color="#A01010"
                    fontSize="22px"
                    width="250px"
                    height="45px"
                    onClick={() => setShow(false)}
                >
                    {t('back')}
                </Button>
            </Modal>
        </Background>
    )
}

export default RecordModal
