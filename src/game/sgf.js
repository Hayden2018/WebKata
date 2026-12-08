function toSGFPosition(pos) {
    if (pos === 'pass') return ''

    let characters = 'abcdefghijklmnopqrs'
    let standard = 'ABCDEFGHJKLMNOPQRST'

    let x = pos.charAt(0)
    x = standard.indexOf(x)
    x = characters.charAt(x)

    let y = parseInt(pos.slice(1), 10)
    y = characters.charAt(19 - y)

    return x + y
}

function getHandicapString(handicap) {
    let result = ['AB']
    if (handicap >= 2) {
        result.push('[pd]')
        result.push('[dp]')
    }
    if (handicap >= 3) result.push('[dd]')
    if (handicap >= 4) result.push('[pp]')
    if (handicap >= 5) result.push('[jj]')
    if (handicap >= 6) {
        result.pop()
        result.push('[dj]')
        result.push('[pj]')
    }
    if (handicap >= 7) result.push('[jj]')
    if (handicap >= 8) {
        result.pop()
        result.push('[jp]')
        result.push('[jd]')
    }
    if (handicap >= 9) result.push('[jj]')
    return result.join('')
}

export default function getSGFString(bplayer, wplayer, resultStr, game) {
    let sgf = `(;GM[1]FF[4]SZ[19]KM[${game.komi}]RU[${game.rules}]PB[${bplayer}]PW[${wplayer}]`
    if (game.handicap >= 2) sgf += getHandicapString(game.handicap)
    if (resultStr) sgf += `RE[${resultStr}]`

    game.moves.forEach((move) => {
        let pos = toSGFPosition(move.position)
        if (move.side === 'B') sgf += `;B[${pos}]`
        if (move.side === 'W') sgf += `;W[${pos}]`
        if (typeof move.wr === 'number') sgf += `C[B win rate:${move.wr.toFixed(3)}]`
    })

    sgf += ')'
    return sgf
}
