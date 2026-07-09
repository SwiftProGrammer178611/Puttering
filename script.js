const canvas = document.getElementById('game');
const gameContext = canvas.getContext('2d');
const game_width = canvas.width;
const game_height = canvas.height;
const ball_radius = 8;
const holeRadius = 14;
const rotSpeed = 3
const powerOsscSpeed = 3.6;
const stoppingThresh = 6;
const maxSpeed = 520;
const fricGrass = 620;
const fricSand = 1500;
const fricIce = 250;
const bounciness = 0.72
const speedToBeInHole = 260;
const noTunneling = 4;
const menuOpenHold = 5;
const menuSelectHold = 3;
const tapMax = 0.5;

const playingArea = { x0: 40, y0:76, x1: 860, y1: 540 };

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi,v)); }

const lvls = [
    {
        name: "Warm-Up🔥",
        par:2,
        start: {x: 110, y:300},
        hole: {x:780, y:308 },
        walls: [{x: 430, y: 150, w:36, h:170 },],
        sand: [],
        ice:[],
    },
    {
        name: "Cosmos🌌",
        par: 3,
        start: {x:110, y:130},
        hole: {x:780, y:480},
        walls: [{x: 460, y: 76, w: 32, h: 290},],
        sand: [{x: 560, y: 380, w: 140, h:110 },],
        ice:[],
    },
    {
        name: "The Needle💉",
        par: 3,
        start: {x:110, y: 308},
        hole: {x:780, y:308},
        walls: [{x:420, y:76, w:30,h:190},{x:420, y:350, w:30, h:190}],
        sand:[{x:610, y:240, w:130, h:130},],
        ice: [{x:250,y:150,w:130,h:90}]
    },
    {
        name: "Bounce House🎈",
        par: 3,
        start: {x:110, y:160},
        hole: {x: 800, y:460},
        walls: [{x:420,y:76,w:28,h:260}, {x:680, y:410, w:20, h: 80}],
        sand: [{x:200, y:380, w:120,h:110}],
        ice: [{x:520, y:160, w:120, h:100}],
    },
    {
        name: "SandyMaze🏖️ ",
        par: 4,
        start: {x:110, y:308},
        hole: {x:800, y:308},
        walls: [
            {x:290, y:76, w:28, h:260}, 
            {x:520, y:200, w:28,h:264}, 
            {x:720, y:76, w:28, h:260}],
        sand: [
            {x:150, y:380, w:110, h:100}, 
            {x:400, y:100,w:110,h:100},
            {x:600, y: 380, w : 110, h:100}
        ],
        ice: []
    },
    {
        name: "The Gauntlet💀",
        par: 6,
        start: {x:90, y:490},
        hole: {x:820, y:110},
        walls: [
            {x:220, y:76, w:28,h:300},
            {x:380, y:240, w:28, h:300},
            {x:540, y:76, w:28, h:300},
            {x:700, y:240, w:28, h:300},
            {x:760, y:150, w:90, h:22}
        ],
        sand:[
            {x:610, y:240, w:130, h:130},
        ],
        ice: [{x:100,y:150, w:100,h:110},
            {x:480,y:400,w:110,h:90}
        ],
    }
];

let ball = {x:0,y:0,vx:0,vy:0};
let gameState = 'title';
let lvlIndex = 0;
let lvl = null;
let currentWalls = [];
let angAim = 0;
let tHeld = false;
let chargeTime = 0;
let power = 0;
let keyStrokes = 0;
let strokeHist = []; // to count in how mnay strokes taken to complete a hole
let sunkTimer = 0;
let lvlCompTime = 0;
let showHint = 0;
let selectLvl = 0;
let menuEnabled = false;
let menuHold = 0;

function loadLevel(i) {
    lvl = lvls[i];
    currentWalls = wallsBorder(playingArea).concat(lvl.walls);
    ball.x = lvl.start.x;
    ball.y = lvl.start.y;
    ball.vx = 0;

    ball.vy = 0;
    angAim = -Math.PI / 6 // determined:
    keyStrokes = 0;
    gameState = 'aim'

}

function startGame() {
    lvlIndex = 0;
    strokeHist = [];
    showHint = performance.now() + 5000;
    loadLevel(lvlIndex);
}

function restartGame() {
    startGame();
}

function wallsBorder(area, thickness = 16){
    return [
        //top
        { x: area.x0 - thickness, y: area.y0 - thickness, w: (area.x1 - area.x0) + thickness * 2, h: thickness},
        //bottom
        { x: area.x0 - thickness, y: area.y1, w: (area.x1 - area.x0) + thickness * 2, h: thickness},
        //left
        { x: area.x0 - thickness, y: area.y0 - thickness, w: thickness, h: (area.y1 - area.y0) + thickness * 2},
        //right
        { x: area.x1, y: area.y0-thickness, w:thickness, h: (area.y1-area.y0) + thickness*2},
    ]

}

function advance(){
    lvlIndex++;
    if (lvlIndex >= lvls.length){
        gameState = 'gameComplete';
    }
    else {
        loadLevel(lvlIndex)
    }
}

function openLvlMenu() {
    gameState = 'levelSelect';
    selectLvl = lvlIndex;
    menuEnabled = false;
    menuHold = 0;
}

function enterSelectLvl() {
    lvlIndex = selectLvl;
    strokeHist = [];
    loadLevel(lvlIndex);
    tHeld = false;
    menuEnabled = false;
    menuHold = 0;
}

//Only control is the Letter T!
window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyT') return;
    e.preventDefault();

    if(gameState === 'title') {
        startGame(); 
        return;
    }
    if (gameState === 'gameComplete'){
        restartGame(); 
        return;
    }

    if (gameState === 'aim' && !tHeld) {
        tHeld = true;
        gameState = 'charge';
        chargeTime = 0;
    }

    if (gameState === 'lvlComplete') {
        //eager player skip if they want....
        advance();
    }

    if (gameState === 'levelSelect' && menuEnabled && !tHeld) {
        tHeld = true;
        menuHold = 0;
    }
});

window.addEventListener('keyup', (e) => {
    if(e.code !== 'KeyT') return;
    e.preventDefault();

    if (gameState === 'charge' && tHeld) {
        tHeld = false;
        shoot();
    }
    else if (gameState === 'levelSelect') {
        if (!menuEnabled) {
            menuEnabled = true;
            tHeld = false;
            menuHold = 0;
        } else{
            tHeld = false;
            if (menuHold < tapMax) {
                selectLvl = (selectLvl + 1) % lvls.length;
            }
            menuHold = 0;
        }
    } else {
        tHeld = false;
    }
})

function shoot() {
    ball.vx = Math.cos(angAim) * power * maxSpeed;
    ball.vy = Math.sin(angAim) * power * maxSpeed;
    keyStrokes++;
    gameState = 'roll';
}

//
function collideWall(rect){
    const closestX = clamp(ball.x, rect.x, rect.x+rect.w);
    const closestY = clamp(ball.y, rect.y, rect.y+rect.h);

    const changeX = ball.x - closestX;
    const changeY = ball.y - closestY;
    const distSquared = changeX*changeX+changeY*changeY;

    if(distSquared < ball_radius * ball_radius) {
        const dist = Math.sqrt(distSquared) || 0.0001;
        const nx = changeX/dist;
        const ny = changeY/dist;
        const overlap = ball_radius - dist; 

        ball.x += nx * overlap;
        ball.y += ny*overlap;

        const dot = ball.vx * nx+ball.vy*ny;
        ball.vx -= (1 + bounciness) * dot * nx;
        ball.vy -= (1+ bounciness) * dot * ny;
    }
}

function ifInSand(){
    for( const s of lvl.sand) {
        if (ball.x > s.x && ball.x < s.x+s.w && ball.y > s.y && ball.y < s.y+s.h) return true;
    }
    return false;
}
function ifInIce(){
    for( const s of lvl.ice) {
        if (ball.x > s.x && ball.x < s.x+s.w && ball.y > s.y && ball.y < s.y+s.h) return true;
    }
    return false;
}

function checkSink(){
    const changeX = ball.x - lvl.hole.x;
    const changeY = ball.y - lvl.hole.y;
    const dist = Math.hypot(changeX, changeY);
    const speed = Math.hypot(ball.vx, ball.vy);
    if(dist<holeRadius && speed<speedToBeInHole ){
        ball.vx = 0;
        ball.vy = 0;
        ball.x = lvl.hole.x;
        ball.y = lvl.hole.y;
        strokeHist.push(keyStrokes);
        gameState = 'sunk';
        sunkTimer = 0;
        return true;
    }
    return false;
}

let lastTime = performance.now();

function updateGame(dt){
    if(gameState === 'aim'){
        angAim+=rotSpeed * dt;
    }

    if(gameState === 'charge'){
        chargeTime += dt;
        power = (Math.sin(chargeTime*powerOsscSpeed)+1)/2;
        if(chargeTime >= menuOpenHold){
            openLvlMenu();
        }
    }

    if (gameState === 'levelSelect' && menuEnabled && tHeld) {
        menuHold += dt;
        if(menuHold >= menuSelectHold){
            enterSelectLvl();
        }
    }

    if (gameState === 'roll'){
        const subdt = dt / noTunneling;
        for(let s=0; s<noTunneling; s++){
            //moving
            ball.x += ball.vx * subdt;
            ball.y += ball.vy * subdt;

            //friction: GRASS, SAND, OR ICE
            const deceleration = ifInSand() ? fricSand: ifInIce() ? fricIce: fricGrass;
            const speed = Math.hypot(ball.vx, ball.vy);
            if(speed>0){
                const newSpeed = Math.max(0,speed-deceleration * subdt);
                const scale = newSpeed / speed;
                ball.vx *= scale;
                ball.vy *= scale;
            }

            for(const wall of currentWalls) collideWall(wall);

            if(checkSink()) break;
        }

        if (gameState === 'roll') {
            const speed = Math.hypot(ball.vx, ball.vy);
            if(speed<stoppingThresh) {
                ball.vx = 0;
                ball.vy = 0;
                gameState = 'aim';
            }
        }
    }

    if (gameState === 'sunk'){
        sunkTimer += dt;
        if(sunkTimer > 0.9){
            gameState = 'lvlComplete';
            lvlCompTime = 0;
        }
    }

    if(gameState === 'lvlComplete') {
        lvlCompTime += dt;
        if (lvlCompTime > 2.2) advance();
    }
}

//
function drawGame() {
    gameContext.fillStyle = '#12321c';
    gameContext.fillRect(0,0,game_width,game_height);

    gameContext.fillStyle = '#2e7d46';
    gameContext.fillRect(playingArea.x0, playingArea.y0, playingArea.x1 - playingArea.x0, playingArea.y1-playingArea.y0);

    gameContext.fillStyle = '#d8c27a';
    for (const s of lvl.sand) gameContext.fillRect(s.x,s.y,s.w,s.h);

    gameContext.fillStyle='#4ec6f5';
    for (const i of lvl.ice) gameContext.fillRect(i.x,i.y,i.w,i.h);

    gameContext.fillStyle = '#6b4a30';
    for (const w of lvl.walls) {
        gameContext.fillRect(w.x,w.y,w.w,w.h);
        gameContext.strokeStyle = '#4a3320';
        gameContext.lineWidth = 2;
        gameContext.strokeRect(w.x,w.y,w.w,w.h);
    }

    gameContext.strokeStyle = '#1b1f14';
    gameContext.lineWidth = 6;
    gameContext.strokeRect(playingArea.x0, playingArea.y0, playingArea.x1-playingArea.x0, playingArea.y1-playingArea.y0);

    //hole and flag
    gameContext.fillStyle = '#0a0a0a';
    gameContext.beginPath();
    gameContext.arc(lvl.hole.x, lvl.hole.y, holeRadius, 0, Math.PI * 2);
    gameContext.fill();

    gameContext.strokeStyle = '#ddd';
    gameContext.lineWidth = 2;
    gameContext.beginPath();
    gameContext.moveTo(lvl.hole.x, lvl.hole.y);
    gameContext.lineTo(lvl.hole.x, lvl.hole.y-46);
    gameContext.stroke();

    gameContext.fillStyle = '#e33';
    gameContext.beginPath();
    gameContext.moveTo(lvl.hole.x, lvl.hole.y - 46);
    gameContext.lineTo(lvl.hole.x+22, lvl.hole.y - 38);
    gameContext.lineTo(lvl.hole.x, lvl.hole.y - 46);
    gameContext.stroke();

    gameContext.fillStyle = '#e33';
    gameContext.beginPath();
    gameContext.moveTo(lvl.hole.x, lvl.hole.y-46);
    gameContext.lineTo(lvl.hole.x+22, lvl.hole.y-38);
    gameContext.lineTo(lvl.hole.x, lvl.hole.y-30);
    gameContext.fill();
}

function drawBall(){
    if(gameState === 'sunk') return; //ball gone in the hole
    gameContext.beginPath();
    gameContext.fillStyle = '#f5f5f5';
    gameContext.arc(ball.x,ball.y,ball_radius, 0, Math.PI * 2);
    gameContext.fill();
    gameContext.strokeStyle = '#999';
    gameContext.lineWidth = 1;
    gameContext.stroke();
}

function drawAimingAndPower() {
    if(gameState !== 'aim' && gameState !== 'charge') return;

    const length = 44+power*70;
    const tipX = ball.x + Math.cos(angAim) * length;
    const tipY = ball.y + Math.sin(angAim) * length;

    gameContext.strokeStyle = gameState === 'charge' ? '#ffb347' : '#ffe066';
    gameContext.lineWidth = 3;
    gameContext.beginPath();
    gameContext.moveTo(ball.x,ball.y);
    gameContext.lineTo(tipX, tipY);
    gameContext.stroke();

    const headAngle = 0.4;
    gameContext.beginPath();
    gameContext.moveTo(tipX, tipY);
    gameContext.lineTo(tipX - 12 * Math.cos(angAim - headAngle), tipY - 12*Math.sin(angAim-headAngle));
    gameContext.lineTo(tipX -12*Math.cos(angAim + headAngle), tipY - 12*Math.sin(angAim+headAngle));
    gameContext.closePath();
    gameContext.fillStyle = gameContext.strokeStyle;
    gameContext.fill();

    if (gameState === 'charge') {
        const barX = game_width/2 -140, barY = game_height-26, barW=280, barH = 16;
        gameContext.fillStyle = '#0006';
        gameContext.fillRect(barX-3,barY-3,barW+6,barH + 6);
        gameContext.fillStyle = '#222';
        gameContext.fillRect(barX, barY, barW, barH);

        const fillW = barW*power;
        const grad = gameContext.createLinearGradient(barX,0,barX+barW,0);
        grad.addColorStop(0,'#5bd35b');
        grad.addColorStop(0.6, '#f2d43a');
        grad.addColorStop(1,'#e3453f');
        gameContext.fillStyle = grad;
        gameContext.fillRect(barX,barY,fillW,barH);
        gameContext.strokeStyle = '#eee';
        gameContext.lineWidth = 2;
        gameContext.strokeRect(barX,barY,barW,barH);
    }
}

function drawHUD() {
    gameContext.textBaseline = 'alphabetic';
    gameContext.fillStyle = '#eee';
    gameContext.font = 'bold 16px Trebuchet MS, sans-serif';
    gameContext.fillText(`Hole ${lvlIndex + 1} / ${lvls.length} - ${lvl.name}`, playingArea.x0, 34);
    gameContext.fillText(`Par ${lvl.par}`, playingArea.x1 -220,34);
    gameContext.fillText(`Strokes: ${keyStrokes}`, playingArea.x1 - 120, 34);
    const totalAmount = strokeHist.reduce((a,b) => a+b,0);
    gameContext.font = '13px Trebuchet MS, sans-serif';
    gameContext.fillStyle = '#9db3a4';
    gameContext.fillText(`Total strokes so far: ${totalAmount}`, playingArea.x0, 55);

    if(performance.now() < showHint){
        gameContext.fillStyle = '#ffe066';
        gameContext.font = '13px Trebuchet MS, sans-serif';
        gameContext.fillText('Hold T to freeze your aim and CHARGE power. Release T to putt!', playingArea.x0 + 260, 55);
    }

    gameContext.fillStyle = '#6b7d73';
    gameContext.font = '11px Trebuchet MS, sans-serif';
    gameContext.textAlign = 'right';
    gameContext.fillText('Hold T for 5 second to access the LEVEL MENU', playingArea.x1, playingArea.y1 + 34);
    gameContext.textAlign = 'left';
    
}

function drawOverlay(mainLines, lines, subLines = []) {
    gameContext.fillStyle = 'rgba(10,14,12,0.78)';
    gameContext.fillRect(0,0,game_width,game_height);

    

    gameContext.textAlign = 'center';
    gameContext.fillStyle = '#b7f7c1';
    gameContext.font = 'bold 34px Segoe UI MS, sans-serif';
    mainLines.forEach((line,i) => gameContext.fillText(line, game_width/2, game_height/2 - 110+i*42));
    
    lines.forEach((line,i) => gameContext.fillText(line, game_width/2, game_height/2 - 30+i*42));

    gameContext.font = '16px Segoe UI MS, sans-serif';
    gameContext.fillStyle = '#dfe';

    subLines.forEach((line,i) => gameContext.fillText(line, game_width / 2, game_height / 2 + 50 +i*42));
    gameContext.textAlign = 'left';

    
}

function drawLvlSelect() {
    gameContext.fillStyle = '#12181a';
    gameContext.fillRect(0,0,game_width,game_height);

    gameContext.textAlign = 'center';
    gameContext.fillStyle = '#b7f7c1';

    gameContext.textAlign = 'center';
    gameContext.fillStyle = '#b7f7c1';
    gameContext.font = 'bold 28px Trebuchet MS, sans-serif';
    gameContext.fillText('Choose a Level!', game_width/2, 90);

    gameContext.font = '15px Trebuchet MS, sans-serif';
    gameContext.fillStyle = '#dfe';
    gameContext.fillText('Tap T to cycle and HOLD T for 3 seconds to play', game_width/2,122);

    const startY = 180
    const rowH = 46;

    lvls.forEach((l, i) => {
        const y = startY + i*rowH;
        const isSelected = i === selectLvl;

        gameContext.fillStyle = isSelected ? '#ffe066' : '#9db3a4';
        gameContext.font = isSelected ? 'bold 22px Trebuchet MS, sans-serif' : '18px Trebuchet MS, sans-serif';
        gameContext. fillText(`${isSelected ? '>' : ' '} Hole ${i+1} - ${l.name} (Par ${l.par})`, game_width/2,y)
        
    });

    if(menuHold && tHeld){
        const barX = game_width/2-140
        const barY = game_height - 60
        const barW = 280
        const barH = 16;

        gameContext.textAlign = 'left';
        gameContext.fillStyle = '#222';
        gameContext.fillRect(barX, barY, barW, barH);
        const frac = Math.min(menuHold / menuSelectHold, 1);
        gameContext.fillStyle = '#5bd35b';
        gameContext.fillRect(barX, barY, barW*frac, barH);
        gameContext.strokeStyle = '#eee';
        gameContext.lineWidth = 2;
        gameContext.strokeRect(barX, barY, barW, barH);
    }

    gameContext.textAlign = 'left';

}

function render() {
    if (gameState === 'title'){
        gameContext.fillStyle='#12181a';
        gameContext.fillRect(0,0,game_width,game_height);
        drawOverlay(['Welcome my Friends, toooo:'],['Puttering!'], ['A one-key mini golf game.', 'Hold T to aim & charge. Then, release T to putt.', '', 'Press T to start']);
        return;
    }

    if(gameState === 'levelSelect') {
        drawLvlSelect();
        return;
    }

    drawGame()
    drawAimingAndPower()
    drawHUD();
    drawBall()

    if(gameState === 'sunk'){
        gameContext.textAlign = 'center';
        gameContext.fillStyle = '#fff';
        gameContext.fillText('Nice putt!', game_width / 2, game_height / 2);
        gameContext.font = 'bold 26px Trebuchet MS, sans-serif';
        gameContext.textAlign = 'left';
    }

    if(gameState === 'lvlComplete'){
        const result = strokeHist[strokeHist.length - 1];
        const rel = result - lvl.par;
        const rating = rel <= -1 ? 'Under par!' : rel === 0 ? 'Right on par.' : 'Over par - next hole!';

        drawOverlay([`Hole ${lvlIndex + 1} complete`], [`Strokes: ${result} (Par ${lvl.par})`, rating, '', 'Press T to continue now']);
    }

    if(gameState === 'gameComplete'){
        const total = strokeHist.reduce((a,b) => a+b,0);
        const totalPar = lvls.reduce((a,l) => a+l.par,0);
        drawOverlay(['Course COOOMPLETED!'], [`Total Strokes: ${total} (Course par: ${totalPar})`, 'Press T to play again']);
    }
}

function loop(now) {
    const dt = Math.min((now-lastTime) / 1000, 0.033);
    lastTime = now;
    if(gameState !== 'title') updateGame(dt);
    render();
    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

