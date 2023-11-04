import { useEffect } from 'react'
import styled from 'styled-components'
import icon from './image/webKata.ico'

const Body = styled.div`
    height: 100vh;
`

const Msg = styled.div`
    color: #383838;
    font-size: 32px;
    font-weight: bold;
    text-align: center;
    font-family: Arial, Helvetica, sans-serif;
    margin: 28px 0px;
`

const Icon = styled.img`
    height: 128px;
    width: 128px;
    display: block;
    margin: auto;
    margin-top: 30vh;
`

export default function Loading() {
    useEffect(() => {
        let load = document.getElementById('load')
        let anim = setInterval(() => {
            if (load.innerHTML === 'Loading...') load.innerHTML = 'Loading'
            else load.innerHTML += '.'
        }, 300)
        return () => clearInterval(anim)
    }, [])

    return (
        <Body>
            <Icon src={icon} />
            <Msg id="load">Loading</Msg>
        </Body>
    )
}
