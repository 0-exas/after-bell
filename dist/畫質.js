// 手機與平板的輕量設定。電腦維持完整畫質。
// density：立體畫面的解析度上限（倍）。數字越小越順，也越軟。1.5 是手機值，2 和電腦相同。文字與按鈕不受影響。
window.Quality=(()=>{
 const light=matchMedia('(pointer: coarse)').matches;
 return {light,density:light?1.5:2};
})();
