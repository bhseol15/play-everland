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
  canvas.addEventListener('click', event => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    const y = (event.clientY - rect.top) * canvas.height / rect.height;
    buttons.find(b => x >= b.x && x < b.x+b.w && y >= b.y && y < b.y+b.h)?.go();
  });
  function render() {
    const {title, mode, choices} = getView();
    const key = [title, mode, ...choices.map(c => c.label)].join('|');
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
    const top = h*.5 - rows*ch/2 + 22;
    const box = (x,y,width,height,color) => {
      ctx.fillStyle=color; ctx.beginPath(); ctx.roundRect(x,y,width,height,12); ctx.fill();
    };
    ctx.textAlign='center'; ctx.textBaseline='middle';
    box(w/2-150,top-65,300,58,'#192c49');
    ctx.fillStyle='#ffe598'; ctx.font='bold 12px sans-serif'; ctx.fillText('간편 2D  ·  '+(rows?'목적지를 눌러 이동하세요':'에버랜드'),w/2,top-48);
    ctx.fillStyle='white'; ctx.font='bold 18px sans-serif'; ctx.fillText(title,w/2,top-24,278);
    buttons=choices.map(({label,go},i)=>{
      const row = Math.floor(i/cols);
      const count = Math.min(cols, choices.length - row*cols);
      const x=(w-count*cw)/2+i%cols*cw+3, y=top+row*ch;
      box(x,y,cw-6,ch-5,'#fffaf0');
      ctx.fillStyle='#243959'; ctx.font='bold 15px sans-serif'; ctx.fillText(label,x+(cw-6)/2,y+(ch-5)/2,cw-16);
      return {x,y,w:cw-6,h:ch-5,go};
    });
  }
  return {domElement:canvas, shadowMap:{}, setPixelRatio(){}, render,
    setSize(w,h){canvas.width=w;canvas.height=h;lastView=null;}};
}
