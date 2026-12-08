'use client'

import { useEffect, useState } from 'react'
import styled from 'styled-components'

const icon = '/image/webKata.ico'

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
    const [dots, setDots] = useState('')

    useEffect(() => {
        let anim = setInterval(() => {
            setDots((prev) => (prev === '...' ? '' : prev + '.'))
        }, 300)
        return () => clearInterval(anim)
    }, [])

    return (
        <Body>
            <Icon src={icon} alt="WebKata" />
            <Msg id="load">Loading{dots}</Msg>
        </Body>
    )
}
