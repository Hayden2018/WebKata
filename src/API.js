const API = {
    createGame: async (rules, difficulty, komi, handicap) => {
        let response = await fetch('/api/create', {
            method: 'POST',
            headers: new Headers({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
                rules: rules,
                difficulty: difficulty,
                handicap: handicap,
                komi: komi,
            }),
        })
        if (!response.ok) throw new Error('Create game failed')
        return await response.json()
    },

    playMove: async (gid, difficulty, game) => {
        let gameState = {
            rules: game.rules,
            initialStones: game.initialMoves,
            moves: game.moves.map((m) => [m.side, m.position]),
            initialPlayer: game.handicap >= 2 ? 'W' : 'B',
            difficulty: difficulty,
            komi: game.komi,
            boardXSize: 19,
            boardYSize: 19,
        }

        let response = await fetch('/api/move', {
            method: 'POST',
            headers: new Headers({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
                gid: gid,
                game: gameState,
            }),
        })
        if (!response.ok) throw new Error('Play move failed')
        return await response.json()
    },

    removeDead: async (board) => {
        let response = await fetch('/api/deadstones', {
            method: 'POST',
            headers: new Headers({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
                board: board,
            }),
        })
        if (!response.ok) throw new Error('Deadstones request failed')
        return await response.json()
    },
}

export default API
