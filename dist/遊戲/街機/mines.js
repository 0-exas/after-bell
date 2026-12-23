"use strict";
(() => {
  const {register,canvas,taps,status,end}=Arcade;
  const engine=window.MinesEngine;
  const field=document.getElementById("minefield");
  register("mines",{
    name:"踩地雷",edition:"網頁重製 · 1CTO 規則引擎",
    keys:"點一下開格／右鍵插旗；F 切換插旗",input:["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","KeyF","Space","Enter"],
    buttons:[["KeyF","切換插旗"]],
    goal:"9×9 格中藏著 10 枚地雷。數字是周圍八格的雷數。打開全部安全格就獲勝；可按「切換插旗」後點格標記。",
    create(trial){
      canvas.hidden=true;field.hidden=false;field.replaceChildren();
      let board=engine.newGame(engine.BEGINNER,{random:Math.random});
      let current=40,flagMode=false,dirty=true,elapsed=0;
      const cells=[];
      const coords=index=>({col:index%9,row:Math.floor(index/9)});
      let preview=-1;
      if(trial){
        const base=trial.snapshot();
        board=base.mines&&base.status!=="won" ?
          {...base,status:"playing",exploded:undefined,endedAt:undefined,startedAt:0} :
          engine.applyAction(board,{type:"reveal",cell:coords(40),now:0});
      }
      function inspect(i){
        if(trial&&Arcade.playing) Album.pixel(board.mines.has(i),i,board.revealed.size);
      }
      function act(index,flag){
        if(!Arcade.playing)return;
        const cell=coords(index);
        const view=engine.cellView(board,cell);
        const type=flag?"cycleMarker":view.kind==="revealed"?"chord":"reveal";
        const count=board.revealed.size;
        board=engine.applyAction(board,{type,cell,now:Math.round(elapsed*1000),questionsEnabled:false});
        if(!trial && count<board.revealed.size)window.Album?.mark();
        preview=-1;
        dirty=true;draw();inspect(index);
        const result=engine.statusOf(board);
        if(result==="lost") end(false,"踩到了一枚地雷。再開一局，試試不同的起點。");
        else if(result==="won") end(true,"所有安全格都打開了！用時 "+engine.elapsedSeconds(board,Math.round(elapsed*1000))+" 秒。");
      }
      function focusCell(next){
        cells[current].tabIndex=-1;current=next;cells[current].tabIndex=0;
        cells[current].focus({preventScroll:true});
      }
      for(let i=0;i<81;i++){
        const btn=document.createElement("button");
        btn.type="button";btn.tabIndex=i===current?0:-1;cells.push(btn);
        btn.onpointerenter=e=>{if(e.pointerType!=='touch')inspect(i)};
        btn.onfocus=()=>inspect(i);
        btn.onclick=e=>{
          if(!Arcade.playing)return;
          focusCell(i);
          if(trial&&e.pointerType==="touch"&&preview!==i){preview=i;inspect(i);return;}
          act(i,flagMode);
        };
        btn.oncontextmenu=event=>{event.preventDefault();if(Arcade.playing){focusCell(i);act(i,true);}};
        field.append(btn);
      }
      function draw(){
        if(dirty){
          cells.forEach((btn,index)=>{
            const view=engine.cellView(board,coords(index));
            const revealed=view.kind==="revealed",flag=view.kind==="flag";
            btn.className=revealed?"revealed":flag?"covered flagged":view.kind==="exploded"?"exploded":"covered";
            btn.textContent=revealed?(view.clue||""):flag?"⚑":view.kind==="mine"||view.kind==="exploded"?"✹":view.kind==="wrongFlag"?"×":"";
            btn.style.color=revealed?["","#234e9c","#156347","#a7412d","#4a397b","#743e58","#275c61","#393940","#454545"][view.clue]:"";
            const state=revealed?(view.clue?view.clue+" 顆相鄰雷":"安全空格"):flag?"已插旗":view.kind==="hidden"?"未開":"地雷標記";
            btn.setAttribute("aria-label",String(Math.floor(index/9)+1)+" 列 "+(index%9+1)+" 欄，"+state);
          });
          const toggle=document.querySelector("#pad button");
          if(toggle){toggle.textContent=flagMode?"插旗中 · 切換開格":"開格中 · 切換插旗";toggle.setAttribute("aria-pressed",String(flagMode));}
          dirty=false;
        }
        status("剩餘雷 "+engine.mineCounter(board)+"　"+engine.elapsedSeconds(board,Math.round(elapsed*1000))+" 秒");
      }
      function update(dt){
        elapsed+=dt;
        if(taps.has("KeyF")){flagMode=!flagMode;dirty=true;}
        const {row,col}=coords(current);
        if(taps.has("ArrowLeft")&&col>0)focusCell(current-1);
        if(taps.has("ArrowRight")&&col<8)focusCell(current+1);
        if(taps.has("ArrowUp")&&row>0)focusCell(current-9);
        if(taps.has("ArrowDown")&&row<8)focusCell(current+9);
        if(taps.has("Space")||taps.has("Enter"))act(current,flagMode);
      }
      return {draw,update,focus:()=>focusCell(current),snapshot:()=>board,
        restore(){field.replaceChildren(...cells);dirty=true;}};
    }
  });
})();
