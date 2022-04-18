const API = {

  createGame: async (player, rules, difficulty, komi, handicap) => {
    let response = await fetch('/api/create', {
      method: 'POST',
      headers: new Headers({'Content-Type': 'application/json'}),
      body: JSON.stringify({
        player: player,
        rules: rules,
        difficulty: difficulty,
        handicap: handicap,
        komi: komi
      })
    })
    return await response.json();
  },

  playMove: async (gid, x, y, pass = false) => {
    let response = await fetch('/api/move', {
      method: 'POST',
      headers: new Headers({'Content-Type': 'application/json'}),
      body: JSON.stringify({
        gid: gid,
        x: x,
        y: y,
        pass: pass
      })
    })
    return await response.json();
  },

  deleteGame: async (gid) => {
    let response = await fetch('/api/delete', {
      method: 'POST',
      headers: new Headers({'Content-Type': 'application/json'}),
      body: JSON.stringify({
        gid: gid
      })
    })
    return await response.json();
  },

  undoMove: async (gid) => {
    let response = await fetch('/api/undo', {
      method: 'POST',
      headers: new Headers({'Content-Type': 'application/json'}),
      body: JSON.stringify({
        gid: gid
      })
    })
    return await response.json();
  },

  removeDead: async (board) => {
    let response = await fetch('/api/deadstones', {
      method: 'POST',
      headers: new Headers({'Content-Type': 'application/json'}),
      body: JSON.stringify({
        board: board
      })
    })
    return await response.json();
  },

  changeConfig: async (gid, difficulty, rules) => {
    let response = await fetch('/api/change', {
      method: 'POST',
      headers: new Headers({'Content-Type': 'application/json'}),
      body: JSON.stringify({
        gid: gid,
        difficulty: difficulty,
        rules: rules
      })
    })
    return await response.json();
  }
}

export default API;