(() => {
'use strict';
// These illustrative loops are original artwork for the archive's six entries.
const games = [
  {
    year: 1996, tag: "反應",
    key: "shaft", remake: "After Bell 立體版　依原作規則重做", edition: "收錄版本 ｜ iPel 網頁重製", title: "小朋友下樓梯", english: "NS-SHAFT", author: "草薙昭彦／NAGI-P SOFT",
    origin: "日本 NAGI-P SOFT 的電腦小品，早期便有 Windows 和 Mac 版本。主角得趕在天花板的尖刺追上前往下走。",
    appeal: "只用左右兩鍵，一失足卻可能連掉好幾層。最深到過哪一層，很適合拿來和隔壁同學比。",
    controls: "左右移動，沿平台向下。", source: "https://www.nagi-p.com/v1/"
  },
  {
    year: 2003, tag: "時機",
    key: "gold", remake: "After Bell 立體版　玩法致敬", edition: "玩法致敬 ｜ 礦脈作業站", title: "黃金礦工", english: "GOLD MINER", author: "GameRival",
    origin: "GameRival 在 2003 年推出的採礦遊戲。地面上的礦工搖著絞盤，把地底的金塊一顆顆拉回來。",
    appeal: "只差一點就會把金塊旁的大石頭抓上來。一次出手要賭準頭，也要算準還剩多少時間。",
    controls: "等待鉤爪對準，按下方向鍵放鉤。", source: "https://gamefaqs.gamespot.com/flash/514637-gold-miner/data"
  },
  {
    year: 2001, tag: "跳躍",
    key: "tower", remake: "After Bell 立體版　玩法致敬", edition: "玩法致敬 ｜ 霜塔信使", title: "冰塔跳躍", english: "ICY TOWER", author: "Johan Peitz、Anders Svensson",
    origin: "Free Lunch Design 在 2001 年推出初代 Icy Tower。這座向上延伸的高塔，從家用電腦一路傳到各地。",
    appeal: "助跑越快，跳得越高。連續越過幾層的瞬間，普通的跳台變成追求紀錄的節奏遊戲。",
    controls: "左右助跑，抓準時機跳躍。", source: "https://icytower.com/presskit/"
  },
  {
    year: 1990, tag: "推理",
    key: "mines", remake: "After Bell 立體版　1cto 規則引擎", edition: "收錄版本 ｜ 踩地雷・1cto 規則引擎", title: "踩地雷", english: "MINESWEEPER", author: "Curt Johnson、Robert Donner",
    origin: "兩位微軟工程師的數字解謎遊戲，後來隨 Windows 走進家用電腦。每個數字都提示八鄰格中的地雷數量。",
    appeal: "熟悉的方格就在桌面附近。一小片安全區展開時，原本只能猜測的棋盤突然有了線索。",
    controls: "左鍵掀開格子，右鍵插旗。", source: "https://www.microsoftalumnivoices.com/robert-donner"
  },
  {
    year: 1997, tag: "球類",
    key: "volley", remake: "After Bell 立體版　玩法致敬", edition: "玩法致敬 ｜ 潮線排球", title: "皮卡丘打排球", english: "PIKACHU VOLLEYBALL", author: "SACHI SOFT／SAWAYAKAN",
    origin: "1997 年的 Windows 排球小品，把球場縮成一個畫面。可以與電腦對打，也可以找個人共用鍵盤。",
    appeal: "隔網跳起來扣球，下一秒就得準備救球。兩個人擠在同一台電腦前，比分很快就有了意義。",
    controls: "左右移位、跳躍，再抓時機擊球。", source: "https://github.com/gorisanson/pikachu-volleyball"
  },
  {
    year: 2005, tag: "動作",
    key: "dad", remake: "After Bell 立體版　玩法致敬", edition: "玩法致敬 ｜ 霓虹連招道場", title: "狂扁小朋友", english: "DAD ’N ME", author: "Tom Fulp、Dan Paladin",
    origin: "2005 年 7 月發表於 Newgrounds 的 Flash 橫向動作遊戲。Tom Fulp 寫程式，Dan Paladin 負責美術。",
    appeal: "粗線條的紫色人物一眼就認得。作品發表後登上 Newgrounds 首頁，隨後取得每週玩家票選獎。",
    controls: "方向鍵移動，A、S 鍵使出不同力道的拳擊。", source: "https://www.newgrounds.com/portal/view/254456"
  }
];

function block(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
}

function sprite(ctx, pattern, palette, x, y, size = 1) {
  pattern.forEach((row, rowIndex) => {
    for (let column = 0; column < row.length; column++) {
      const color = palette[row[column]];
      if (color) block(ctx, color, x + column * size, y + rowIndex * size, size, size);
    }
  });
}

function strip(ctx, color, heights, bottom, width = 8) {
  heights.forEach((y, i) => block(ctx, color, i * width, y, width, bottom - y));
}

const walker = [
  "...1111..", "..122221.", "..144441.", "...4414..", "...444...",
  "..13331..", ".4133341.", ".4.333.4.", "...151...", "..15551..", "..11.11.."
];
const skyColors = ["#a4ddd3", "#bdeae2", "#d2e6ec"];
function clouds(ctx, y, shift, shade) {
  for (let i = 0; i < 4; i++) {
    const x = ((i * 69 - shift) % 260 + 260) % 260 - 32;
    block(ctx, shade, x, y + (i % 2) * 7, 17, 3);
    block(ctx, shade, x + 4, y - 2 + (i % 2) * 7, 8, 3);
  }
}

function shaft(ctx, t) {
  block(ctx, "#0d172a", 0, 0, 192, 120);
  for (let row = -1; row < 10; row++) {
    const y = row * 17 - (t * 8 % 17);
    block(ctx, "#192c3b", 0, y, 192, 1);
    for (let col = 0; col < 6; col++) block(ctx, "#16293a", col * 43 + (row % 2) * 13, y, 1, 16);
  }
  for (const x of [6, 176]) {
    block(ctx, "#293b4b", x, 0, 8, 120);
    block(ctx, "#49636a", x, 0, 2, 120);
    for (let y = 0; y < 125; y += 16) {
      block(ctx, "#86a59b", x + 2, y - (t * 8 % 16), 2, 2);
    }
  }
  const cyan = "#abefe5";
  const platforms = [[22, 22, 48], [97, 48, 60], [45, 76, 54], [122, 105, 43]];
  for (const [x, y, w] of platforms) {
    block(ctx, "#233d50", x + 2, y + 6, w - 4, 4);
    block(ctx, "#497b82", x, y + 2, w, 4);
    block(ctx, cyan, x, y, w, 2);
    for (let k = 3; k < w - 4; k += 7) block(ctx, "#355863", x + k, y + 3, 3, 2);
  }
  for (let x = 14; x < 178; x += 8) {
    block(ctx, "#c3d2ca", x, 0, 6, 2);
    block(ctx, "#84999b", x + 1, 2, 4, 2);
    block(ctx, "#7896a3", x + 2, 4, 2, 2);
  }
  for (const x of [21, 162]) {
    block(ctx, "#664835", x - 1, 59, 7, 7);
    block(ctx, "#f09b57", x, 61, 5, 3);
    block(ctx, "#ffe1a7", x + 1, 60, 3, 2);
  }
  const p = (t % 3) / 3;
  const px = p < .48 ? 96 + p * 88 : 138 - (p - .48) * 83;
  sprite(ctx, walker, {1:"#27283e",2:"#f8cc6e",3:"#f16e52",4:"#ffe0ad",5:"#5ca7dd"}, px, 26 + (Math.sin(t * 9) > .1 ? 0 : 1), 2);
}

const nugget = [
  "..1111..", ".122331.", "12333331", "13334431", ".334441.", "..1111.."
];
function miner(ctx, t) {
  block(ctx, "#e7bb70", 0, 0, 192, 120);
  strip(ctx, "#c48b58", [20,17,13,17,20,23,21,19,22,26,22,18,12,8,12,18,22,23,19,16,14,16,19,24], 35);
  block(ctx, "#874535", 0, 32, 192, 88);
  block(ctx, "#e1a85a", 0, 30, 192, 3);
  strip(ctx, "#693a36", [51,52,54,52,51,52,54,56,58,57,59,60,61,59,58,55,53,54,52,50,51,52,54,55], 120);
  strip(ctx, "#57333a", [99,98,97,95,94,95,95,97,98,99,100,101,100,98,97,96,97,98,97,96,96,95,94,95], 120);
  for (let i = 0; i < 65; i++) {
    const x = (i * 67 + 17) % 191, y = 38 + ((i * 29) % 81);
    block(ctx, i % 2 ? "#9b6042" : "#75443c", x, y, 2 + i % 3, 1);
  }
  const gold = {1:"#965529",2:"#fff0ad",3:"#edbd4e",4:"#cc8a35"};
  for (const [x,y,s] of [[17,62,2],[42,94,3],[126,79,3],[165,56,2],[96,108,1]]) sprite(ctx, nugget, gold, x, y, s);
  for (const [x,y] of [[63,66],[151,101],[12,105]]) sprite(ctx, nugget, {1:"#413e41",2:"#c8b2a2",3:"#9c8b87",4:"#766969"},x,y,2);
  const hookX = 90 + Math.sin(t * 1.8) * 32, hookY = 58 + 16 * (1 + Math.cos(t * 2.4));
  const steps = Math.ceil(hookY - 23);
  for (let n=0;n<steps;n++) block(ctx,"#d7b585",90 + (hookX - 90)*n/steps,23+n,1,1);
  sprite(ctx, ["1.....1","11...11",".11.11.","..111.."], {1:"#d9d9c6"},hookX-4,hookY-1,1);
  sprite(ctx, walker, {1:"#46352c",2:"#e8af49",3:"#557c83",4:"#ffcb8e",5:"#484456"},75,8,2);
  block(ctx,"#553a30",92,22,14,4);
  block(ctx,"#7d5a41",95,24,3,6);
}

function tower(ctx,t) {
  block(ctx,"#383454",0,0,192,120);
  for (let row=0;row<11;row++) {
    for (let col=-1;col<8;col++) {
      const x=col*29+(row%2)*14, y=row*12;
      block(ctx, row%3===0 ? "#575275" : "#4a4769",x+1,y+1,27,10);
      block(ctx,"#626382",x+2,y+1,24,1);
    }
  }
  for (const x of [22,120]) {
    block(ctx,"#8c8ca9",x+4,19,25,39);
    block(ctx,"#a4a6b5",x+9,14,15,5);
    block(ctx,"#21345a",x+7,22,19,34);
    block(ctx,"#274268",x+10,18,13,6);
    block(ctx,"#bfebdb",x+13,25,2,2);
    block(ctx,"#869dba",x+21,32,1,2);
    block(ctx,"#9196ae",x+15,18,2,37);
    block(ctx,"#aaa9b8",x+1,56,30,3);
  }
  for (const [x,y,w] of [[7,108,76],[101,87,69],[33,62,63],[124,40,58],[42,16,55]]) {
    block(ctx,"#2e455d",x+2,y+4,w-4,5);
    block(ctx,"#60b8c3",x,y+1,w,4);
    block(ctx,"#cff4e8",x,y,w,2);
    for (let k=6;k<w-4;k+=14) block(ctx,"#88e3e2",x+k,y+5,2,k%3+2);
  }
  const p=(t%2.7)/2.7;
  const x=64+Math.sin(p*Math.PI*2)*38, y=84-Math.abs(Math.sin(p*Math.PI*2))*36;
  sprite(ctx,walker,{1:"#273c4a",2:"#71ea63",3:"#e78d50",4:"#f7d1a6",5:"#365c7a"},x,y,2);
}

const digits = ["111101101101111","010110010010111","111001111100111","111001111001111","101101111001001","111100111001111","111100111101111","111001001001001","111101111101111","111101111001111"];
function number(ctx, digit, color, x, y, scale=1) {
  const glyph=digits[digit];
  for(let p=0;p<15;p++) if(glyph[p]==="1") block(ctx,color,x+(p%3)*scale,y+Math.floor(p/3)*scale,scale,scale);
}
function mines(ctx,t) {
  block(ctx,"#316d70",0,0,192,120);
  block(ctx,"#234f57",18,7,160,107);
  block(ctx,"#e5e5da",15,4,160,107);
  block(ctx,"#7c8285",17,6,158,105);
  block(ctx,"#bfc3be",17,6,156,103);
  block(ctx,"#263e6e",19,8,152,10);
  block(ctx,"#ece9d9",160,10,8,6);
  block(ctx,"#363e45",162,12,4,1);
  block(ctx,"#333342",25,21,32,13);
  block(ctx,"#333342",136,21,31,13);
  for(let i=0;i<3;i++) {
    number(ctx,[0,0,8][i],"#ff5740",28+9*i,23,2);
    number(ctx,[0,1,Math.floor(t)%10][i],"#ff5740",138+9*i,23,2);
  }
  sprite(ctx,[".11111.","1222221","1212121","1222221","1211121",".11111."],{1:"#6a5e33",2:"#ffe668"},88,22,2);
  const matrix=["##112######","##1001##F##","F#100123###","##2100012##","###210001##"];
  const reveal=Math.floor(t*1.4)%4;
  matrix.forEach((row,ry)=>Array.from(row).forEach((tile,cx)=>{
    const x=24+cx*13,y=39+ry*13;
    if((ry===3 && cx===8 && reveal>1)||(ry===4 && cx===8 && reveal>2)) tile="1";
    block(ctx,"#7b8285",x,y,13,13);
    if(tile==="#"||tile==="F") {
      block(ctx,"#f2f1e6",x,y,12,12);
      block(ctx,"#acb1af",x+2,y+2,10,10);
      if(tile==="F") sprite(ctx,["..11.",".111.","1111.","...2.","...2.",".2222"],{1:"#e65037",2:"#36434b"},x+3,y+3,1);
    } else {
      block(ctx,"#c5c8c1",x+1,y+1,12,12);
      if(tile!=="0") number(ctx,Number(tile),["","#304acf","#32835b","#bc4637"][Number(tile)],x+4,y+2,2);
    }
  }));
}

const volleyPlayer=["11........11","121......121",".121....121.","..12222221..","..22222222..",".2212222122.",".2322222232.","..22222222..","...222222...","..11....11.."];
function ball(ctx,x,y) {
  sprite(ctx,["..111..",".12221.","1222221","1333331","1444441",".14441.","..111.."],{1:"#383955",2:"#f6dfbd",3:"#373e64",4:"#e36354"},x,y,2);
}
function volley(ctx,t) {
  block(ctx,"#63bccc",0,0,192,120);
  block(ctx,"#83d1d5",0,37,192,25);
  clouds(ctx,13,t*4,skyColors[2]);
  clouds(ctx,31,t*2,skyColors[1]);
  strip(ctx,"#479c9d",[61,60,60,59,56,53,51,50,54,57,58,59,61,61,60,58,57,54,56,59,60,61,62,61],74);
  block(ctx,"#4aabb7",0,65,192,17);
  block(ctx,"#d2ece1",0,79,192,3);
  block(ctx,"#e7c88e",0,82,192,38);
  for (let n=0;n<35;n++) block(ctx,"#d7b37d",(n*47)%190,86+(n*11)%32,2,1);
  for (let i=0;i<10;i++) block(ctx,"#8bd6cc",(i*31+t*6)%198,68+(i*7)%10,11,1);
  block(ctx,"#465665",95,60,3,37);
  block(ctx,"#fbf0d2",94,59,5,2);
  const palette={1:"#5a4839",2:"#f6cc4e",3:"#ed7550"};
  const phase=(t%3.6)/3.6*Math.PI*2;
  sprite(ctx,volleyPlayer,palette,34+Math.cos(phase)*6,75-Math.max(0,Math.cos(phase)*13),2);
  sprite(ctx,volleyPlayer,palette,133-Math.cos(phase)*5,75-Math.max(0,-Math.cos(phase)*13),2);
  ball(ctx,87+Math.cos(phase)*45,26+Math.abs(Math.cos(phase))*25);
}

const bruiser=["....1111....","...122221...","..12333321..","..13313331..","..13331331..","...133331...","..12222221..",".1224422221.","122244422221",".22144441221","..11444411..","..111..111.."];
function dad(ctx,t) {
  block(ctx,"#e3ad89",0,0,192,120);
  block(ctx,"#f2c5a2",0,14,192,26);
  const roofs=[38,35,32,28,31,38,37,33,28,22,27,37,39,37,32,26,25,33,37,38,35,31,35,38];
  strip(ctx,"#a08089",roofs,66);
  for(let i=0;i<22;i++) block(ctx,"#c19489",4+i*9,42+(i%3)*3,2,6);
  block(ctx,"#667868",0,59,192,20);
  for(let i=0;i<13;i++){
    block(ctx,"#485e54",i*16,53+(i%3)*2,3,25);
    block(ctx,"#91a077",i*16+1,56,1,20);
  }
  block(ctx,"#374e51",0,66,192,2);
  block(ctx,"#b8a18a",0,80,192,40);
  block(ctx,"#e3b99a",0,80,192,3);
  block(ctx,"#8b7b79",0,97,192,2);
  for(let i=0;i<6;i++) block(ctx,"#968a7c",i*39+8,99,2,21);
  const pulse=Math.sin(t*6);
  block(ctx,"#8b7274",65,101,35,3);
  block(ctx,"#8b7274",123,96,20,3);
  sprite(ctx,bruiser,{1:"#372c44",2:"#9a65ae",3:"#d9c9ba",4:"#655375"},62+pulse*2,66+Math.max(0,pulse)*2,3);
  sprite(ctx,walker,{1:"#3f3444",2:"#894c3f",3:"#4a817e",4:"#efc5a0",5:"#64586a"},124+Math.cos(t*3)*3,72,2);
  block(ctx,"#403349",8,8,59,7);
  block(ctx,"#ef745d",10,10,47,3);
  block(ctx,"#ffbb78",11,10,43,1);
}

const scenes=[shaft,miner,tower,mines,volley,dad];
function drawGame(canvas,index,timeSeconds=0) {
  if(canvas.width!==192) canvas.width=192;
  if(canvas.height!==120) canvas.height=120;
  const ctx=canvas.getContext("2d");
  ctx.imageSmoothingEnabled=false;
  (scenes[index] ?? shaft)(ctx,Number.isFinite(timeSeconds)?timeSeconds:0);
}

if (typeof window === 'undefined') module.exports = games;
else Object.assign(window.GameArchive ??= {}, { games, drawGame });
})();
