// WebGL이 없는 브라우저: 같은 게임 상태와 상호작용을 사용하고 이동만 목적지 선택으로 바꾼다.
function snackRenderer(options, getView) {
  const canvas = options.canvas || document.createElement('canvas');
  const attributes = {antialias: true, preserveDrawingBuffer: !!options.preserveDrawingBuffer};
  const context = canvas.getContext('webgl2', attributes) || canvas.getContext('webgl', attributes);
  if (context) return new THREE.WebGLRenderer({...options, canvas, context});

  const ctx = canvas.getContext('2d');
  canvas.style.cursor = 'pointer';
  const start = document.querySelector('#btn-start-game, #btn-start');
  start.textContent = '간편 2D로 시작하기';
  document.querySelector('.crosshair')?.remove();
  let buttons = [], lastView;
  // 2D 판다 광장: 목적지 바로 이동과 별도로 현재 좌표를 표시한다.
  function plaza(w, h, pos, canWalk) {
    const width=Math.min(420,w-28,h*.61), height=width*.56;
    const x=(w-width)/2, y=(h-height)/2-10;
    const px=n=>x+(n+13.5)/27*width, py=n=>y+(n+1.3)/16.8*height;
    ctx.fillStyle='#c4e6ae'; ctx.fillRect(x,y,width,height);
    ctx.strokeStyle='#fff2c9';ctx.lineWidth=width*.09;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(px(-9),py(4));ctx.lineTo(px(9),py(4));ctx.moveTo(px(0),py(0));ctx.lineTo(px(0),py(14));ctx.stroke();
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 13px sans-serif';
    for (const [label,a,b] of [['매점',-2.1,0],['픽업',2.2,0],['벤치',6.8,4.2],['♻️',-6,1.8],['🌳',-10,11],['🌳',10,12],['🌷',6,10]]) {
      ctx.fillStyle='#175246';ctx.fillText(label,px(a),py(b));
    }
    ctx.beginPath();ctx.arc(px(pos.x),py(pos.z),7,0,2*Math.PI);ctx.fillStyle='#ec416e';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='white';ctx.stroke();
    if(canWalk) buttons.push({x,y,w:width,h:height,go:(a,b)=>{pos.x=(a-x)/width*27-13.5;pos.z=(b-y)/height*16.8-1.3;}});
    return {x,y,width,height};
  }
  canvas.addEventListener('click', event => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    const y = (event.clientY - rect.top) * canvas.height / rect.height;
    buttons.find(b => x >= b.x && x < b.x+b.w && y >= b.y && y < b.y+b.h)?.go(x,y);
  });
  function render() {
    const {title, mode, choices, position, canWalk} = getView();
    const key = [title, mode, position?.x, position?.z, canWalk, ...choices.map(c => c.label)].join('|');
    if (key === lastView) return;
    lastView = key;
    const w = canvas.width, h = canvas.height;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    const colors = {day:['#83d6fd','#fff1b4'], sunset:['#bd81b3','#ffc088'], night:['#152147','#645997']}[mode];
    sky.addColorStop(0, colors[0]); sky.addColorStop(1, colors[1]);
    ctx.fillStyle = sky; ctx.fillRect(0,0,w,h);
    ctx.fillStyle = '#fff6ce'; ctx.beginPath(); ctx.arc(w*.78,h*.24,34,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = mode === 'night' ? '#215c59' : '#76bf97';
    ctx.beginPath(); ctx.ellipse(w/2,h,w*.8,h*.38,0,0,Math.PI*2); ctx.fill();
    const cols = Math.min(3, Math.max(1, choices.length));
    const rows = Math.ceil(choices.length/cols);
    const cw = Math.min(172,(w-32)/cols), ch = Math.min(53,h*.082);
    buttons = [];
    const map = position && plaza(w,h,position,canWalk);
    const top = map ? map.y + map.height + 4 : h*.5 - rows*ch/2 + 22;
    const header = map ? map.y : top;
    const box = (x,y,width,height,color) => {
      ctx.fillStyle=color; ctx.beginPath(); ctx.roundRect(x,y,width,height,12); ctx.fill();
    };
    ctx.textAlign='center'; ctx.textBaseline='middle';
    box(w/2-150,header-65,300,58,'#192c49');
    const hint=canWalk?'광장을 눌러 이동 · 빨간 점이 나예요':rows?'목적지를 눌러 이동하세요':'에버랜드';
    ctx.fillStyle='#ffe598'; ctx.font='bold 12px sans-serif'; ctx.fillText('간편 2D  ·  '+hint,w/2,header-48);
    ctx.fillStyle='white'; ctx.font='bold 18px sans-serif'; ctx.fillText(title,w/2,header-24,278);
    choices.forEach(({label,go},i)=>{
      const row = Math.floor(i/cols);
      const count = Math.min(cols, choices.length - row*cols);
      const x=(w-count*cw)/2+i%cols*cw+3, y=top+row*ch;
      box(x,y,cw-6,ch-5,'#fffaf0');
      ctx.fillStyle='#243959'; ctx.font='bold 15px sans-serif'; ctx.fillText(label,x+(cw-6)/2,y+(ch-5)/2,cw-16);
      buttons.push({x,y,w:cw-6,h:ch-5,go});
    });
  }
  return {domElement:canvas, shadowMap:{}, setPixelRatio(){}, render,
    setSize(w,h){canvas.width=w;canvas.height=h;lastView=null;}};
}
