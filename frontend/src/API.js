const API = {

  createGame: async (player, rules, difficulty, komi) => {
    let response = await fetch('/api/create', {
      method: 'POST',
      headers: new Headers({'Content-Type': 'application/json'}),
      body: JSON.stringify({
        player: player,
        rules: rules,
        difficulty: difficulty,
        komi: komi
      })
    })
    return await response.json();
  },

  playMove: async (gid, x, y) => {
    let response = await fetch('/api/move', {
      method: 'POST',
      headers: new Headers({'Content-Type': 'application/json'}),
      body: JSON.stringify({
        gid: gid,
        x: x,
        y: y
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
  }
  
}

export default API;