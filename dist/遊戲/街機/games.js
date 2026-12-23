"use strict";
(() => {
  const {register,rect,pixels,line,clamp,held,taps,status,end}=Arcade;
  const left=()=>held.has("ArrowLeft"), right=()=>held.has("ArrowRight");
  const jumped=()=>taps.has("Space")||taps.has("ArrowUp");
  const actor=["....11111...", "...1222221..", "..122222221.", "...144441...", "...144141...", "....4444....", "...333333...", "..13333331..", ".1443333441.", "...133331...", "....1551....", "...155551...", "...11..11...", "..111..111.."];
  function person(x,feet,palette,flip=false){pixels(actor,palette,x-12,feet-28,2,flip);}
  function label(text,x,y,color="#fff2d5"){
    const ctx=Arcade.ctx;ctx.fillStyle=color;ctx.font="bold 9px monospace";ctx.fillText(text,Math.round(x),Math.round(y));
  }
  function sky(top,light,t){
    rect(top,0,0,320,192);rect(light,0,52,320,64);
    for(let i=0;i<7;i++){
      const x=((i*57-t*3+600)%390)-28,y=11+i*17%37;
      rect("#eceacf",x,y,26,3);rect("#eceacf",x+6,y-3,13,4);
    }
  }
  const stone=["...1111...","..1223311.",".122333331","1223334431","1333344431",".33444441.","..111111.."];
  const ore={1:"#96512f",2:"#fff0aa",3:"#eebb45",4:"#cc883b"};
  const rock={1:"#493d40",2:"#b5aab2",3:"#8f838f",4:"#665c6c"};
  const miner={1:"#423341",2:"#edbb49",3:"#728c8b",4:"#efbc8c",5:"#4e5767"};
  register("gold",{
    name:"礦脈作業站",keys:"空白／↓ 放鉤",input:["Space","ArrowDown"],buttons:[["Space","放鉤"]],
    goal:"65 秒內帶回 480 金幣。瞄準金礦再放鉤，岩石又重又便宜。",
    create(trial){
      let fish=false;
      let money=0,seconds=65,elapsed=0,mode="swing",angle=0,length=15,catchItem=null;
      const top={x:160,y:36};
      const items=[[55,85,3],[106,112,2],[202,96,2],[264,131,3],[138,162,3],[216,166,2],
        [29,152,2],[82,141,2],[184,119,2],[246,83,2]].map(([x,y,size],i)=>({x,y,size,gold:i<6,taken:false}));
      function tip(){return {x:top.x+Math.sin(angle)*length,y:top.y+Math.cos(angle)*length};}
      function update(dt){
        seconds-=dt;elapsed+=dt;
        if(seconds<=0){end(false,"已帶回 "+money+" 金幣，目標是 480。");return;}
        if(mode==="swing"){
          angle=Math.sin(elapsed*1.58)*1.1;
          if(taps.has("Space")||taps.has("ArrowDown")) mode="out";
        } else if(mode==="out"){
          length+=dt*153;
          const hook=tip();
          const hit=items.find(g=>!g.taken && Math.hypot(g.x-hook.x,g.y-hook.y)<g.size*4+3);
          if(hit){hit.taken=true;catchItem=hit;mode="back";}
          if(hook.x<5||hook.x>315||hook.y>186) mode="back";
        } else {
          length-=dt*(catchItem ? (catchItem.gold?78:47):158);
          if(length<=15){
            if(!trial)window.Album?.mark();
            length=15;if(catchItem) money+=catchItem.gold?catchItem.size*45:12;
            catchItem=null;mode="swing";
            if(money>=480){status("金幣 "+money);end(true,"成功收工！留下 "+money+" 金幣。");return;}
          }
        }
        status("金幣 "+money+" / 480　"+Math.ceil(seconds)+" 秒");
      }
      function gem(g,x,y){
        if(fish&&g.gold){
          pixels(["...1111..1","..12222111",".12322221.","..12222111","...1111..1"],{1:"#164773",2:"#ffb749",3:"#102644"},x-g.size*5,y-g.size*3,g.size);
        }else pixels(stone,g.gold?ore:rock,x-g.size*5,y-g.size*3,g.size);
      }
      function draw(){
        sky("#d4a379","#e7bd8a",elapsed);
        for(let i=0;i<26;i++){
          const x=i*13,y=23+Math.round(8*Math.sin(i*.7)+4*Math.cos(i*.3));
          rect("#b2846c",x,y,13,40-y);
        }
        rect("#c98854",0,38,320,154);rect("#91553e",0,43,320,149);
        for(let i=0;i<40;i++){
          const y=66+Math.round(5*Math.cos(i*.32)+3*Math.sin(i*.7));
          rect("#73463d",i*8,y,8,192-y);
          rect("#633f3c",i*8,y+50+Math.round(10*Math.sin(i*.45)),8,85);
        }
        for(let i=0;i<110;i++) rect(i%3===0?"#9c6850":"#7f5142",(67*i)%319,48+(37*i)%143,2+i%3,1);
        if(fish){
          rect("#2f87be",0,44,320,148);rect("#22599b",0,102,320,90);
          for(let k=0;k<44;k++)rect("#69cce7",(k*39+elapsed*9)%320,45+k*23%141,8,1);
        }
        for(const g of items) if(!g.taken) gem(g,g.x,g.y);
        const hook=tip();line("#2e3441",top.x+1,top.y,hook.x+1,hook.y,2);line("#dbc19e",top.x,top.y,hook.x,hook.y);
        if(catchItem) gem(catchItem,hook.x,hook.y+6);
        pixels(["1.....1","11...11",".11.11.","..111.."],{1:"#cbd0c0"},hook.x-6,hook.y,2);
        person(140,38,miner);rect("#503e38",148,30,27,6);rect("#e2c099",155,29,8,3);
        if(!Arcade.playing)status("金幣 "+money+" / 480");
      }
      return {draw,update,switchCatch(){fish=!fish;draw();return fish}};
    }
  });

  const skater={1:"#24364d",2:"#eb9a56",3:"#539ea6",4:"#f1bc91",5:"#496383"};
  register("tower",{
    name:"霜塔信使",keys:"← → 移動　空白／↑ 跳",input:["ArrowLeft","ArrowRight","ArrowUp","Space"],
    buttons:[["ArrowLeft","←"],["ArrowRight","→"],["Space","跳躍"]],
    goal:"助跑跳向上一層，抵達第 18 層的信號燈。掉出畫面便結束。",
    create(trial){
      let level=0,combo=0,idle=0;
      const floors=[{x:86,y:169,w:148}];
      for(let i=1;i<=18;i++){
        const last=floors[i-1];
        const center=clamp(last.x+last.w/2+Math.sin(i*1.83)*59,46,274);
        floors.push({x:center-30,y:last.y-31-(i%3)*3,w:60});
      }
      let x=160,y=169,vx=0,vy=0,grounded=true,top=0,best=0;
      function update(dt){
        const direction=Number(right())-Number(left());
        vx+=((direction*132)-vx)*Math.min(dt*(direction?11:18),1);
        x=clamp(x+vx*dt,8,312);
        if(grounded&&jumped()){vy=trial?-270:-230;grounded=false;idle=0;}
        if(trial && (idle+=dt)>3)combo=0;
        const prev=y;vy+=426*dt;y+=vy*dt;grounded=false;
        if(vy>=0){
          for(let i=0;i<floors.length;i++){
            const f=floors[i];
            if(prev<=f.y+.01&&y>=f.y&&x>f.x-4&&x<f.x+f.w+4){
              if(i!==level||vy>40) {
                if(trial)combo=i-level>=2?combo+1:0;
                else if(i>best)window.Album?.mark(i);
                level=i;
              }
              y=f.y;vy=0;grounded=true;best=Math.max(best,i);break;
            }
          }
        }
        top=Math.min(top,y-82);
        status("樓層 "+best+" / 18");
        if(trial)Album.feedback('跨層連擊　× '+combo);
        if(best===18)end(true,"信號已送達，第 18 層亮起來了。");
        else if(y-top>225)end(false,"最高抵達第 "+best+" 層。");
      }
      function draw(){
        rect("#292e52",0,0,320,192);
        const offset=((Math.floor(top*.45)%15)+15)%15;
        for(let r=-1;r<15;r++) for(let c=-1;c<9;c++){
          const px=c*42+(r%2)*21,py=r*15-offset;
          rect(r%3===0?"#49476c":"#3d4062",px+1,py+1,40,13);
          rect("#5b5877",px+3,py+1,35,1);
        }
        for(let i=-3;i<8;i++){
          const wx=i%2===0?47:217,wy=42+i*103-top*.23;
          if(wy<-56||wy>190)continue;
          rect("#80869e",wx,wy,30,48);rect("#8b94aa",wx+5,wy-5,20,7);
          rect("#254461",wx+3,wy+3,24,41);rect("#96c8c5",wx+7,wy+9,2,2);
          rect("#697893",wx+14,wy+2,2,43);rect("#a9b5bf",wx-2,wy+46,34,3);
        }
        floors.forEach((f,i)=>{
          const sy=f.y-top;if(sy<-8||sy>192)return;
          rect("#254356",f.x+2,sy+3,f.w-4,6);rect("#64a8b2",f.x,sy+1,f.w,5);rect("#c8ece2",f.x,sy,f.w,2);
          for(let j=5;j<f.w-2;j+=13)rect("#83c9c9",f.x+j,sy+4,2,4+j%4);
          if(i===18){rect("#d9a46b",f.x+44,sy-15,2,15);rect("#ffe6a5",f.x+43,sy-19,5,5);}
          else if(i%5===0)label(String(i).padStart(2,"0"),f.x+2,sy-3,"#d3d4d0");
        });
        person(x,y-top,skater,vx<0);
        if(!Arcade.playing)status("樓層 "+best+" / 18");
      }
      return {draw,update};
    }
  });

  const robot=["....1111....","..11222211..",".1222222221.","122333333221","123443344321","122333333221",".1222222221.","..11555511..","..15555551..","..15511551..",".1111..1111."];
  function bot(x,y,color,flipped=false){
    pixels(robot,{1:"#2a3c4d",2:color,3:"#536b73",4:"#f9e6a7",5:"#71898a"},x-12,y-22,2,flipped);
  }
  register("volley",{
    name:"潮線排球",keys:"← → 移動　空白／↑ 跳",input:["ArrowLeft","ArrowRight","ArrowUp","Space"],
    buttons:[["ArrowLeft","←"],["ArrowRight","→"],["Space","起跳"]],
    goal:"你控制左邊的海灘機器人。移到球下、跳起回擊，讓球落在對手場內；先得 3 分獲勝。",
    create(trial){
      let handsOff=0,waiting=!!trial;
      const home={x:65,y:165,v:0},cpu={x:255,y:165,v:0};
      let a=0,b=0,ball={x:63,y:107,vx:75,vy:-125},delay=.75,clock=0,lastHit="";
      function serve(side){
        home.x=65;home.y=165;home.v=0;cpu.x=255;cpu.y=165;cpu.v=0;
        ball={x:side==="left"?63:255,y:110,vx:side==="left"?82:-82,vy:-140};delay=.75;lastHit="";
      }
      function jump(p){if(p.y>=164.9)p.v=-172;}
      function landPlayer(p,dt){p.v+=382*dt;p.y=Math.min(165,p.y+p.v*dt);if(p.y===165)p.v=0;}
      function bounce(p,side){
        if(lastHit===side || ball.vy<-48 || Math.abs(ball.x-p.x)>18 || Math.abs(ball.y-(p.y-15))>20)return;
        const dir=side==="left"?1:-1,jumping=p.y<151;
        ball.y=p.y-33;ball.vy=jumping?-191:-176;ball.vx=dir*(jumping?123:104)+(ball.x-p.x)*1.3;
        lastHit=side;
      }
      function update(dt){
        clock+=dt;
        handsOff=held.size||taps.size?0:handsOff+dt;
        if(trial)Album.feedback(handsOff>=3?'雙機對打中　按方向鍵接手':'放開按鍵　'+Math.ceil(3-handsOff)+' 秒後接手');
        if(waiting&&handsOff>0&&handsOff<3)return;
        waiting=false;
        if(trial&&handsOff>=3){
          home.x=clamp(home.x+clamp((ball.x<161?ball.x:70)-home.x,-92*dt,92*dt),12,147);
          if(ball.x<159&&ball.y>92&&ball.vy>0&&Math.abs(ball.x-home.x)<22)jump(home);
        }else{
          home.x=clamp(home.x+(Number(right())-Number(left()))*144*dt,12,147);
          if(jumped())jump(home);
        }
        landPlayer(home,dt);
        const aim=ball.x>158?ball.x+Math.sin(clock*1.9)*10:244;
        cpu.x=clamp(cpu.x+clamp(aim-cpu.x,-72*dt,72*dt),173,308);
        if(ball.x>165&&ball.y>82&&ball.vy>0&&Math.abs(ball.x-cpu.x)<22)jump(cpu);landPlayer(cpu,dt);
        if(delay>0){delay-=dt;return;}
        const oldX=ball.x,oldY=ball.y;ball.vy+=215*dt;ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
        if(ball.y<5){ball.y=5;ball.vy=Math.abs(ball.vy);}
        if(ball.x<5||ball.x>315){ball.vx=-ball.vx;ball.x=clamp(ball.x,5,315);lastHit="";}
        if(Math.abs(ball.x-160)<7&&ball.y>119&&oldY<=119){ball.y=119;ball.vy=-Math.abs(ball.vy)*.85;lastHit="";}
        else if((oldX<160)!==(ball.x<160)&&ball.y>119){ball.x=oldX<160?154:166;ball.vx=-ball.vx*.8;lastHit="";}
        bounce(home,"left");bounce(cpu,"right");
        if(ball.y>163){
          const humanPoint=ball.x>=160;if(humanPoint)a++;else b++;
          if(!trial)window.Album?.mark(a+b);
          if(a===3||b===3){status("你 "+a+" : "+b+" 電腦");end(a===3,"終場比分 "+a+" 比 "+b+"。");}
          else serve(humanPoint?"left":"right");
        }
        status("你 "+a+" : "+b+" 電腦");
      }
      function draw(){
        sky("#65b6c8","#b9ded8",clock);rect("#4a9b9f",0,87,320,35);rect("#9ad4c7",0,103,320,15);
        for(let i=0;i<18;i++)rect(i%2?"#bbddd1":"#66b7b6",(i*43+clock*6)%320,94+(i*13)%22,10+i%16,1);
        rect("#eef1d7",0,117,320,5);rect("#d9bc87",0,122,320,70);
        for(let i=0;i<72;i++)rect("#c5a777",i*73%319,127+i*19%65,2,1);
        line("#ede0ad",15,169,301,169,2);
        rect("#596972",159,122,3,44);rect("#f5e8bd",157,121,7,3);
        bot(home.x,home.y,"#ebb45b");bot(cpu.x,cpu.y,"#cf7f75",true);
        pixels(["..111..",".12221.","1222221","1333331","1444441",".14441.","..111.."],
          {1:"#3a4954",2:"#ffedad",3:"#cc775a",4:"#f4c073"},ball.x-7,ball.y-7,2);
        if(!Arcade.playing)status("你 "+a+" : "+b+" 電腦");
      }
      return {draw,update};
    }
  });

  register("dad",{
    name:"霓虹連招道場",keys:"← → 移動　A 輕擊／S 重擊",input:["ArrowLeft","ArrowRight","KeyA","KeyS"],
    buttons:[["ArrowLeft","←"],["ArrowRight","→"],["KeyA","輕擊"],["KeyS","重擊"]],
    goal:"攔截迎面而來的訓練靶。靠近時藍靶用 A、橙靶用 S；連中增加分數，取得 600 分就過關。",
    create(){
      let x=93,hp=3,score=0,streak=0,pulse=0,missFlash=0,clock=0,cool=0,pose="",count=0,next=.7;
      const targets=[];
      function update(dt){
        clock+=dt;cool=Math.max(0,cool-dt);pulse=Math.max(0,pulse-dt);missFlash=Math.max(0,missFlash-dt);
        x=clamp(x+(Number(right())-Number(left()))*113*dt,28,238);next-=dt;
        if(next<=0){
          targets.push({x:324,heavy:Math.floor(count*1.618)%2===1,hit:false});
          count++;next=1.9-Math.min(.52,score/1600);
        }
        targets.forEach(target=>{target.x-=(71+Math.min(35,score*.035))*dt;});
        const hit=taps.has("KeyS")?"heavy":taps.has("KeyA")?"light":"";
        if(hit && cool===0){
          pose=hit;pulse=.2;cool=hit==="heavy"?.34:.21;
          const target=targets.find(z=>!z.hit && z.x>=x-7 && z.x<=x+(hit==="heavy"?45:39));
          if(target && target.heavy===(hit==="heavy")){
            target.hit=true;streak++;score+=75+Math.min(5,streak)*12;
            if(streak>=2)window.Album?.mark();
          } else streak=0;
        }
        for(let i=targets.length-1;i>=0;i--){
          if(targets[i].hit){targets.splice(i,1);continue;}
          if(targets[i].x<x-9){targets.splice(i,1);hp--;streak=0;missFlash=.32;}
        }
        status(score+" / 600　耐久 "+hp);
        if(score>=600)end(true,"連招測驗完成，共 "+score+" 分。");
        else if(hp<=0)end(false,"訓練結束，共 "+score+" 分。");
      }
      function draw(){
        rect(missFlash>0?"#6b414c":"#352b49",0,0,320,192);
        for(let i=0;i<23;i++){
          const y=18+(i*73)%45;
          rect(i%2?"#54405a":"#4d3b53",i*15,y,14,100-y);
          for(let j=0;j<5;j++) rect(j%2?"#bd876c":"#9d6972",i*15+3,y+5+j*8,3,2);
        }
        rect("#292e40",0,88,320,26);
        for(let x=0;x<320;x+=16){rect("#6f757c",x,79,2,43);line("#525961",x,83,x+16,99);}
        rect("#c3a08b",0,123,320,69);rect("#e6c19b",0,125,320,3);rect("#897782",0,163,320,4);
        for(let i=0;i<7;i++)line("#8d7b82",i*57,168,i*57-7,192);
        rect("#756874",x-14,156,34,4);bot(x,155,"#a896cc");
        if(pulse>0){
          const range=pose==="heavy"?36:29;
          rect(pose==="heavy"?"#f2ad67":"#78d1d8",x+5,139,range,pose==="heavy"?6:3);
          rect("#fff0c4",x+range+4,137,3,8);
        }
        for(const z of targets){
          const color=z.heavy?"#e4a059":"#63c2ce";const y=138+Math.sin(clock*5+z.x)*2;
          rect("#756874",z.x-8,156,17,3);
          pixels(["..11111..",".1222221.","122333221","123222321","122333221",".1222221.","..11111.."],{1:"#354456",2:color,3:"#f4efcf"},z.x-9,y-8,2);
          label(z.heavy?"S":"A",z.x-3,y-11,color);
        }
        if(streak>1)label("COMBO x"+streak,10,17,"#f4c478");
        if(!Arcade.playing)status(score+" / 600　耐久 "+hp);
      }
      return {draw,update};
    }
  });
})();
