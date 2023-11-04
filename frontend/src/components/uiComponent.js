import styled from 'styled-components'
import { useEffect, useState } from 'react'
import arrow from '../image/arrow.svg'

// Standard Button
export const Button = styled.div`
    line-height: ${(p) => p.height || '45px'};
    width: ${(p) => p.width || '180px'};
    margin: ${(p) => p.margin || '0px'};
    font-size: ${(p) => p.fontSize || '20px'};

    color: ${(p) => p.color || '#303030'};
    background: ${(p) => p.background || 'white'};
    cursor: pointer;

    border-radius: 8px;
    box-shadow: 0px 0px 5px #808080;
    font-weight: 600;
    text-align: center;

    &:hover {
        box-shadow: 0px 0px 7px #808080;
    }

    &:active {
        box-shadow: 0px 0px 4px #808080;
    }
`

//  Single Line Input
export const LineInput = styled.input`
    width: ${(p) => p.width || '160px'};
    line-height: ${(p) => p.height || '30px'};
    font-size: ${(p) => p.fontSize || '18px'};
    margin: ${(p) => p.margin || '0px'};
    padding: ${(p) => p.padding || '0px 8px'};
    text-align: ${(p) => p.textAlign || 'left'};

    border: none;
    border-bottom: 2px solid #a0a0a0;

    color: #303030;

    &:focus {
        outline: none;
        border-bottom: 2px solid #303030;
    }
`

// Drop Down Selector
const DropDownMenu = styled.div`
    width: ${(p) => p.width || '180px'};
    border-radius: 6px;
    box-shadow: 0px 0px 4px #808080;
    background-color: white;

    z-index: 10;
    position: absolute;
    top: ${(p) => p.offset || '35px'};
`

const DropDownButton = styled.div`
    width: 100%;
    background: white;
    border-radius: 6px;
    box-shadow: 0px 0px 4px #808080;
    font-weight: 600;
    text-align: center;

    &:hover {
        box-shadow: 0px 0px 6px #808080;
    }

    &:focus {
        box-shadow: 0px 0px 5px 1px #808080;
    }
`

const DropDownBase = styled.div`
    line-height: ${(p) => p.height || '32px'};
    width: ${(p) => p.width || '180px'};
    margin: ${(p) => p.margin || '0px'};
    font-size: ${(p) => p.fontSize || '16px'};

    border: none;
    cursor: default;

    display: inline-block;
    position: relative;
    color: #303030;
`

const DropDownItem = styled.div`
    line-height: ${(p) => p.height || '32px'};
    text-align: center;
    width: 100%;
    &:hover {
        background-color: #e7e7f5;
    }

    border-bottom: 1px solid #808080;
    &:last-child {
        border-bottom: none;
    }
`

export function DropDown({ options, initial, onChange, height, width, fontSize, margin }) {
    const [current, setCurrent] = useState(initial.display)
    const [drop, setDrop] = useState(false)

    useEffect(() => setCurrent(initial.display), [initial])

    return (
        <DropDownBase
            tabIndex="0"
            height={height}
            width={width}
            fontSize={fontSize}
            margin={margin}
            onBlur={() => setDrop(false)}
        >
            <DropDownButton onClick={() => setDrop((prev) => !prev)}>{current}</DropDownButton>
            <DropDownMenu width={width} hidden={!drop}>
                {options.map((opt) => (
                    <DropDownItem
                        key={'drop_' + opt.value}
                        onClick={() => {
                            setCurrent(opt.display)
                            onChange(opt.value)
                            setDrop(false)
                        }}
                    >
                        {opt.display}
                    </DropDownItem>
                ))}
            </DropDownMenu>
        </DropDownBase>
    )
}

// Ordered Selector
const OrderedBase = styled.div`
    width: ${(p) => p.width || '150px'};
    margin: ${(p) => p.margin || '0px'};
    font-size: 16px;
    text-align: center;

    color: #303030;
    cursor: default;
`

const OrderedDisplay = styled.div`
    line-height: 28px;
    display: inline-block;
    width: calc(100% - 60px);
    border-top: 1px inset #808080;
    border-bottom: 1px inset #808080;
`

const UpButton = styled.div`
    height: 20px;
    width: 20px;
    padding: 5px;
    background-color: #d8d8d8;
    box-shadow: inset 0px 0px 5px #808080;
    border-top-left-radius: 6px;
    border-bottom-left-radius: 6px;
    float: left;

    &:hover {
        box-shadow: inset 0px 0px 3px #808080;
    }

    &:active {
        box-shadow: inset 0px 0px 5px #808080;
    }
`

const DownButton = styled.div`
    height: 20px;
    width: 20px;
    padding: 5px;
    background-color: #d8d8d8;
    box-shadow: inset 0px 0px 5px #808080;
    border-top-right-radius: 6px;
    border-bottom-right-radius: 6px;
    float: right;

    &:hover {
        box-shadow: inset 0px 0px 3px #808080;
    }

    &:active {
        box-shadow: inset 0px 0px 5px #808080;
    }

    & img {
        transform: scaleY(-1);
    }
`

const Arrow = styled.img`
    height: 18px;
    width: 18px;
`

export function OrderedSelector({ options, initial, onChange, width, margin }) {
    const [current, setCurrent] = useState(options.findIndex((opt) => opt.value === initial))
    const increment = () => {
        if (current + 1 < options.length) {
            onChange(options[current + 1].value)
            setCurrent((prev) => prev + 1)
        }
    }
    const decrement = () => {
        if (current > 0) {
            onChange(options[current - 1].value)
            setCurrent((prev) => prev - 1)
        }
    }

    return (
        <OrderedBase width={width} margin={margin}>
            <UpButton onClick={increment}>
                <Arrow src={arrow} />
            </UpButton>
            <OrderedDisplay>{options[current].display}</OrderedDisplay>
            <DownButton onClick={decrement}>
                <Arrow src={arrow} />
            </DownButton>
        </OrderedBase>
    )
}

// Boolean Switch
const SwitchBase = styled.div`
    display: inline-block;
    position: relative;
    width: 52px;
    height: 24px;
    border-radius: 12px;
    vertical-align: top;

    background-color: ${(p) => (p.active ? '#383838' : '#DCDCDC')};
    margin: ${(p) => p.margin || '0px'};
`

const SwitchCircle = styled.div`
    position: absolute;
    width: 16px;
    height: 16px;
    border-radius: 8px;
    background-color: white;

    top: 4px;
    left: ${(p) => (p.active ? '32px' : '4px')};
    transition: 0.2s;
`

export function Switch({ initial, onChange, margin }) {
    const [current, setCurrent] = useState(initial)
    const handleClick = () =>
        setCurrent((prev) => {
            onChange(!prev)
            return !prev
        })

    return (
        <SwitchBase margin={margin} active={current} onClick={handleClick}>
            <SwitchCircle active={current} />
        </SwitchBase>
    )
}

// Horizontal Tab
const HorizontalBase = styled.div`
    display: inline-block;
    width: fit-content;
    height: fit-content;
    padding: 5px 3px;
    border-radius: 5px;
    background-color: #ececec;
    margin: 0px 10px;
    cursor: pointer;

    font-size: ${(p) => p.size || '16px'};
    margin: ${(p) => p.margin || '0px'};
`

const HorizontalTab = styled.div`
    display: inline-block;
    width: fit-content;
    height: fit-content;
    padding: 0px 5px;
    margin: 0px 3px;
    border-radius: 4px;
    color: #383838;
    background-color: transparent;

    line-height: 1.8em;

    &.selected {
        background-color: #383838;
        color: white;
    }
`

export function HorizontalSelctor({ options, initial, onChange, size, margin }) {
    const [current, setCurrent] = useState(initial)
    const handleClick = (value) => {
        setCurrent(value)
        onChange(value)
    }

    return (
        <HorizontalBase size={size} margin={margin}>
            {options.map((opt) => (
                <HorizontalTab
                    className={current === opt.value && 'selected'}
                    onClick={() => handleClick(opt.value)}
                    key={opt.value}
                >
                    {opt.display}
                </HorizontalTab>
            ))}
        </HorizontalBase>
    )
}
