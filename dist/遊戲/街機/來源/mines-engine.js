/* 1cto/minesweeper MIT. Full notice in Minesweeper-LICENSE.txt. */
window.MinesEngine = (() => {
const BEGINNER = {
    name: "Beginner",
    width: 9,
    height: 9,
    mines: 10
};
const INTERMEDIATE = {
    name: "Intermediate",
    width: 16,
    height: 16,
    mines: 40
};
const EXPERT = {
    name: "Expert",
    width: 30,
    height: 16,
    mines: 99
};
const DIFFICULTIES = [
    BEGINNER,
    INTERMEDIATE,
    EXPERT
];
const open = (game)=>game;
const seal = (held)=>held;
function newGame(difficulty, options) {
    const mines = options.layout && new Set(options.layout.map((cell)=>indexOf(difficulty, cell)));
    return seal({
        difficulty,
        random: options.random,
        status: "ready",
        mines,
        revealed: new Set(),
        markers: new Map()
    });
}
function applyAction(game, action) {
    const held = open(game);
    if (held.status === "won" || held.status === "lost") return game;
    return seal(clocked(held, play(held, action), action.now));
}
function clocked(before, after, now) {
    const starts = before.status === "ready" && after.status !== "ready";
    const ends = after.status === "won" || after.status === "lost";
    if (!starts && !ends) return after;
    return {
        ...after,
        startedAt: starts ? now : after.startedAt,
        endedAt: ends ? now : undefined
    };
}
function play(held, action) {
    switch(action.type){
        case "reveal":
            return reveal(held, action.cell);
        case "cycleMarker":
            return cycleMarker(held, action.cell, action.questionsEnabled);
        case "chord":
            return chord(held, action.cell);
    }
}
function chord(held, cell) {
    const { difficulty, mines } = held;
    if (!mines || !held.revealed.has(indexOf(difficulty, cell))) return held;
    const neighbors = neighborsOf(difficulty, cell);
    const flagged = (neighbor)=>held.markers.get(indexOf(difficulty, neighbor)) === "flag";
    if (neighbors.filter(flagged).length !== clueAt(difficulty, mines, cell)) return held;
    const others = neighbors.filter((neighbor)=>!flagged(neighbor));
    return uncover(held, mines, others);
}
function cycleMarker(held, cell, questionsEnabled) {
    const index = indexOf(held.difficulty, cell);
    if (held.revealed.has(index)) return held;
    const markers = new Map(held.markers);
    const current = markers.get(index);
    if (current === undefined) markers.set(index, "flag");
    else if (current === "flag" && questionsEnabled) markers.set(index, "question");
    else markers.delete(index);
    return {
        ...held,
        markers
    };
}
function reveal(held, cell) {
    const target = indexOf(held.difficulty, cell);
    if (held.markers.get(target) === "flag") return held;
    const mines = held.mines ?? placeMines(held.difficulty, target, held.random);
    return uncover(held, mines, [
        cell
    ]);
}
function uncover(held, mines, cells) {
    const { difficulty } = held;
    const exploded = new Set(cells.map((cell)=>indexOf(difficulty, cell)).filter((index)=>mines.has(index)));
    const revealed = new Set(held.revealed);
    const markers = new Map(held.markers);
    const pending = cells.filter((cell)=>!mines.has(indexOf(difficulty, cell)));
    for(let next = pending.pop(); next; next = pending.pop()){
        const index = indexOf(difficulty, next);
        if (revealed.has(index) || markers.get(index) === "flag") continue;
        revealed.add(index);
        markers.delete(index);
        if (clueAt(difficulty, mines, next) === 0) pending.push(...neighborsOf(difficulty, next));
    }
    if (exploded.size > 0) return {
        ...held,
        mines,
        status: "lost",
        exploded,
        revealed,
        markers
    };
    const won = revealed.size === difficulty.width * difficulty.height - mines.size;
    if (won) for (const mine of mines)markers.set(mine, "flag");
    return {
        ...held,
        mines,
        status: won ? "won" : "playing",
        revealed,
        markers
    };
}
function layoutOf(game) {
    const { difficulty, mines } = open(game);
    if (!mines) return undefined;
    const { width } = difficulty;
    return [
        ...mines
    ].map((index)=>({
            row: Math.floor(index / width),
            col: index % width
        }));
}
function mineCount(held) {
    return held.mines?.size ?? held.difficulty.mines;
}
function mineCounter(game) {
    const held = open(game);
    const flags = [
        ...held.markers.values()
    ].filter((marker)=>marker === "flag").length;
    return mineCount(held) - flags;
}
function difficultyOf(game) {
    return open(game).difficulty;
}
function statusOf(game) {
    return open(game).status;
}
const MAX_TIMER_SECONDS = 999;
function elapsedSeconds(game, now) {
    const { startedAt, endedAt } = open(game);
    if (startedAt === undefined) return 0;
    const seconds = Math.floor(((endedAt ?? now) - startedAt) / 1000);
    return Math.min(Math.max(seconds, 0) + 1, MAX_TIMER_SECONDS);
}
function finalSeconds(game) {
    const { endedAt } = open(game);
    return endedAt === undefined ? undefined : elapsedSeconds(game, endedAt);
}
function cellView(game, cell) {
    const held = open(game);
    const index = indexOf(held.difficulty, cell);
    if (held.exploded?.has(index)) return {
        kind: "exploded"
    };
    if (held.revealed.has(index)) {
        return {
            kind: "revealed",
            clue: clueAt(held.difficulty, held.mines ?? new Set(), cell)
        };
    }
    const marker = held.markers.get(index);
    if (held.status === "lost") {
        const hasMine = held.mines?.has(index) ?? false;
        if (marker === "flag") return {
            kind: hasMine ? "flag" : "wrongFlag"
        };
        if (hasMine) return {
            kind: "mine"
        };
    }
    return {
        kind: marker ?? "hidden"
    };
}
function placeMines(difficulty, safeIndex, random) {
    const candidates = [];
    for(let index = 0; index < difficulty.width * difficulty.height; index++){
        if (index !== safeIndex) candidates.push(index);
    }
    const mines = new Set();
    while(mines.size < difficulty.mines && candidates.length > 0){
        const pick = Math.min(Math.floor(random() * candidates.length), candidates.length - 1);
        const [index] = candidates.splice(pick, 1);
        if (index !== undefined) mines.add(index);
    }
    return mines;
}
function clueAt(difficulty, mines, cell) {
    return neighborsOf(difficulty, cell).filter((neighbor)=>mines.has(indexOf(difficulty, neighbor))).length;
}
function indexOf(difficulty, cell) {
    return cell.row * difficulty.width + cell.col;
}
function neighborsOf(difficulty, cell) {
    const neighbors = [];
    for(let row = cell.row - 1; row <= cell.row + 1; row++){
        for(let col = cell.col - 1; col <= cell.col + 1; col++){
            const inside = row >= 0 && row < difficulty.height && col >= 0 && col < difficulty.width;
            if (inside && (row !== cell.row || col !== cell.col)) neighbors.push({
                row,
                col
            });
        }
    }
    return neighbors;
}

return { BEGINNER, newGame, applyAction, statusOf, mineCounter, elapsedSeconds, cellView };
})();
