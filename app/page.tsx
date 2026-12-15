'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// Carta editável que aparece ao concluir a aventura.
const CONFIG = { mensagemFinal: `Oi, meu amor.

Tem uma frase do Pequeno Príncipe que fala que foi o tempo que ele dedicou à rosa que fez ela ser tão importante. Quando eu li, achei bonita, mas nem pensei muito nela.

Lembra que tudo começou na sinuca? A gente ia só pra jogar, zoar um ao outro e passar o tempo. Eu achava que era só amizade, e era. Mas toda vez que a gente jogava, eu sentia algo e era muito bom, um quentinho confortável.

Teve os dias que eu fui te ensinar a andar de moto. Cara, eu amava isso. Eu ia todo animado, e acho que no fundo eu só queria uma desculpa pra estar com você.

Aí teve aquele dia na sinuca em que eu queria muito, muito estar com você. Nesse dia eu já me peguei xonadinho por ti. E no jantar eu já tava gostando de você, mas achava que nunca ia passar de amizade, então fiquei quieto.

Só que aí você me beijou, naquele pôr do sol. E meu mundo virou. Pra melhor.

Eu fico pensando que existe um monte de gente no mundo, mas foi com você que eu passei essas tardes todas, rindo, errando tacada, aprendendo e me apaixonando. Foi isso que fez você ser tão importante pra mim.

Eu não trocaria nenhum desses dias, e quero muitos outros com você.

Eu te amo.` };
const chapters = [
  { title: 'A sinuca', subtitle: 'Toda partida aproximava a gente.', icon: '◉', story: 'Tudo começou com a gente indo jogar sinuca. A cada partida, a gente se aproximava um pouquinho mais — mas ainda era só amizade.', memory: 'A primeira partida', kind: 'pool' },
  { title: 'Aula de moto', subtitle: 'Instrutor dedicado. Aluna especial.', icon: '↗', story: 'Eu amava ir te ensinar a andar de moto. Ver você aprendendo e ganhando confiança era bom demais.', memory: 'Um passeio de moto', kind: 'ride' },
  { title: 'O dia em que me apaixonei', subtitle: 'Às vezes, o coração sabe primeiro.', icon: '✦', story: 'Teve um dia em que eu queria muito estar com você. No meio de uma tarde simples, percebi: tinha me apaixonado.', memory: 'O dia em que me apaixonei', kind: 'heart' },
  { title: 'O jantar', subtitle: 'Um segredo guardado entre velas.', icon: '♨', story: 'Naquele jantar, eu já estava gostando de você. Ainda pensava que talvez nunca passasse de amizade…', memory: 'O jantar especial', kind: 'memory' },
  { title: 'O pôr do sol', subtitle: 'E então, meu mundo virou.', icon: '☼', story: 'Quando você me beijou naquele dia, ao pôr do sol, meu mundo virou — e mudou para melhor.', memory: 'O nosso primeiro beijo', kind: 'sunset' },
];
const pairs = ['🎱', '🏍️', '❤️', '🌅', '🕯️', '⭐'];
type Ball = { x: number; y: number; vx: number; vy: number; r: number; color: string; stripe?: boolean; number?: number; pocketed?: boolean; cue?: boolean };

export default function Home() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const game = useRef<{ balls: Ball[]; aim: number; power: number; dragging: boolean; aimPoint: { x: number; y: number } | null; sunk: number }>({ balls: [], aim: -0.3, power: 0.65, dragging: false, aimPoint: null, sunk: 0 });
  const ride = useRef({ jumpUntil: 0, obstacle: 920, heart: 650, world: 0, hitUntil: 0 });
  const [chapter, setChapter] = useState(-1);
  const [unlocked, setUnlocked] = useState(0);
  const [memories, setMemories] = useState<string[]>([]);
  const [names, setNames] = useState({ him: 'Você', her: 'Meu amor' });
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(true);
  const [musicOn, setMusicOn] = useState(false);
  const [dialog, setDialog] = useState('');
  const [cueCount, setCueCount] = useState(0);
  const [poolPots, setPoolPots] = useState(0);
  const [rideCount, setRideCount] = useState(0);
  const [cards, setCards] = useState<string[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [secret, setSecret] = useState(false);
  const [progress, setProgress] = useState(0);
  const audio = useRef<AudioContext | null>(null);
  const musicTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const musicStep = useRef(0);

  useEffect(() => { try { const s = localStorage.getItem('nossa-historia-v2'); if (s) { const v = JSON.parse(s); setUnlocked(v.unlocked || 0); setMemories(v.memories || []); } } catch { /* armazenamento indisponível */ } }, []);
  useEffect(() => { try { localStorage.setItem('nossa-historia-v2', JSON.stringify({ unlocked, memories })); } catch { /* jogo continua mesmo sem armazenamento */ } }, [unlocked, memories]);

  const sound = useCallback((frequency = 570, duration = 0.11) => {
    if (muted && !musicOn) return;
    try { const ctx = audio.current || (audio.current = new AudioContext()); const osc = ctx.createOscillator(), gain = ctx.createGain(); osc.type = 'triangle'; osc.frequency.value = frequency; gain.gain.setValueAtTime(.08, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + duration); osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + duration); } catch { /* áudio opcional */ }
  }, [muted, musicOn]);

  const toggleMusic = useCallback(async () => {
    if (musicOn) { setMusicOn(false); setMuted(true); if (musicTimer.current) clearInterval(musicTimer.current); musicTimer.current = null; return; }
    setMuted(false); setMusicOn(true);
    try {
      const ctx = audio.current || (audio.current = new AudioContext());
      if (ctx.state === 'suspended') await ctx.resume();
      // Arpejo chiptune romântico, sintetizado localmente sem arquivos externos.
      const melody = [523,659,784,659,587,698,880,698,523,659,784,988,880,784,659,587];
      musicStep.current = 0;
      musicTimer.current = setInterval(() => {
        if (!audio.current) return;
        const i = musicStep.current++ % melody.length, now = audio.current.currentTime;
        const note = (frequency: number, length: number, wave: OscillatorType, volume: number, delay = 0) => {
          const o = audio.current!.createOscillator(), g = audio.current!.createGain(); o.type = wave; o.frequency.value = frequency; g.gain.setValueAtTime(.0001, now + delay); g.gain.linearRampToValueAtTime(volume, now + delay + .012); g.gain.exponentialRampToValueAtTime(.0001, now + delay + length); o.connect(g); g.connect(audio.current!.destination); o.start(now + delay); o.stop(now + delay + length + .02);
        };
        note(melody[i], .2, 'square', .022);
        if (i % 4 === 0) note(melody[i] / 2, .35, 'triangle', .035);
        if (i % 2 === 0) note(1200 + (i % 3) * 100, .035, 'square', .008, .08);
      }, 240);
    } catch { setMusicOn(false); }
  }, [musicOn]);

  const finish = useCallback(() => {
    const c = chapters[chapter];
    if (!c) return;
    setMemories(current => current.includes(c.memory) ? current : [...current, c.memory]);
    setUnlocked(current => Math.max(current, Math.min(chapters.length, chapter + 2)));
    setDialog(`Memória guardada: ${c.memory} ✨`); sound(820, .28);
  }, [chapter, sound]);

  const enterChapter = (i: number) => {
    setChapter(i); setProgress(0); setCueCount(0); setPoolPots(0); setRideCount(0); setDialog(chapters[i].story); setFlipped([]); setMatched([]);
    if (chapters[i].kind === 'memory') setCards([...pairs, ...pairs].sort(() => Math.random() - .5));
    if (chapters[i].kind === 'pool' || chapters[i].kind === 'heart') resetTable();
    if (chapters[i].kind === 'ride') ride.current = { jumpUntil: 0, obstacle: 920, heart: 650, world: 0, hitUntil: 0 };
    sound(640);
  };

  function resetTable() {
    const balls: Ball[] = [{ x: 250, y: 180, vx: 0, vy: 0, r: 10, color: '#fff7e9', cue: true }];
    const colors = ['#e95262', '#e9c747', '#5788dc', '#a26ac0', '#f28a44'];
    // Alvos em triângulo de rack: cinco bolas, uma delas com estampa de coração.
    const rack = [[535,180],[557,168],[557,192],[579,156],[579,180]];
    for (let i = 0; i < 5; i++) balls.push({ x: rack[i][0], y: rack[i][1], vx: 0, vy: 0, r: 10, color: i === 4 ? '#ed779d' : colors[i], number: i + 1, stripe: i === 4 || i % 2 === 1 });
    game.current = { ...game.current, balls, sunk: 0, aim: -0.2, power: .65, dragging: false, aimPoint: null };
  }

  const jumpRide = useCallback(() => {
    if (chapter !== 1 || Date.now() < ride.current.jumpUntil) return;
    ride.current.jumpUntil = Date.now() + 620;
    sound(760, .13);
  }, [chapter, sound]);

  const draw = useCallback(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    const w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    // Ambiente ilustrado em canvas, sem imagens de terceiros.
    const sunset = chapter === 4, pool = chapter === 0;
    const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, sunset ? '#e9a1a4' : '#b9e2eb'); sky.addColorStop(.7, sunset ? '#f5b986' : '#d5eee5'); sky.addColorStop(1, sunset ? '#819c8c' : '#8bb995'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = sunset ? '#ffe1a0' : '#fff4cf'; ctx.beginPath(); ctx.arc(sunset ? 610 : 680, sunset ? 122 + Math.sin(Date.now() / 1500) * 2 : 60, sunset ? 46 : 23, 0, 7); ctx.fill();
    // Nuvens e pequenas estrelas.
    ctx.fillStyle = '#ffffffaa'; for (let i = 0; i < 4; i++) { const x = ((i * 205 + Date.now() / 65) % (w + 100)) - 50, y = 48 + i % 2 * 30; ctx.fillRect(x, y, 55, 10); ctx.fillRect(x + 12, y - 8, 24, 10); }
    if (pool) {
      // Madeira, feltro, embutidos e seis caçapas: mesa arcade em perspectiva superior.
      const wood=ctx.createLinearGradient(0,34,0,327);wood.addColorStop(0,'#a36b4e');wood.addColorStop(.2,'#72503f');wood.addColorStop(.52,'#9a6549');wood.addColorStop(1,'#593e37');ctx.fillStyle=wood;ctx.fillRect(43,25,714,310);
      ctx.fillStyle='#d5ae78';ctx.fillRect(56,38,688,284);ctx.fillStyle='#bb8a5a';ctx.fillRect(61,43,678,274);
      const cloth=ctx.createLinearGradient(0,52,0,308);cloth.addColorStop(0,'#258263');cloth.addColorStop(.5,'#176c54');cloth.addColorStop(1,'#125943');ctx.fillStyle=cloth;ctx.fillRect(78,57,644,246);
      ctx.fillStyle='#378a67';ctx.fillRect(91,69,618,8);ctx.fillRect(91,283,618,8);ctx.fillRect(91,77,8,206);ctx.fillRect(701,77,8,206);
      ctx.fillStyle='#efd29a';for(const x of [180,290,510,620]){ctx.beginPath();ctx.moveTo(x,45);ctx.lineTo(x+4,49);ctx.lineTo(x,53);ctx.lineTo(x-4,49);ctx.fill();ctx.beginPath();ctx.moveTo(x,307);ctx.lineTo(x+4,311);ctx.lineTo(x,315);ctx.lineTo(x-4,311);ctx.fill()}
      for (const [x, y] of [[96,68],[400,64],[704,68],[96,292],[400,296],[704,292]]) { ctx.fillStyle = '#302936'; ctx.beginPath(); ctx.arc(x,y,15,0,7); ctx.fill();ctx.fillStyle='#231e2b';ctx.beginPath();ctx.arc(x,y,11,0,7);ctx.fill(); }
      const g = game.current;
      for (const b of g.balls) if (!b.pocketed) {
        ctx.save(); ctx.shadowColor = '#102c2599'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
        const shine=ctx.createRadialGradient(b.x-3,b.y-4,1,b.x,b.y,b.r+2);shine.addColorStop(0,'#ffffff');shine.addColorStop(.15,b.color);shine.addColorStop(.78,b.color);shine.addColorStop(1,'#292632');ctx.fillStyle=shine;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill();ctx.restore();
        if (b.stripe) { ctx.save();ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.clip();ctx.fillStyle='#fff9ec';ctx.fillRect(b.x-b.r,b.y-4,b.r*2,8);ctx.restore(); }
        ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(b.x-3,b.y-4,2.2,0,7);ctx.fill();
        if(b.number){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(b.x,b.y,4.1,0,7);ctx.fill();ctx.fillStyle='#574353';ctx.font='bold 6px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(b.number),b.x,b.y+.5)}
        if(b.number===5){ctx.fillStyle='#c9547b';ctx.font='bold 7px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('♥',b.x,b.y+.6)}
      }
      if (chapter === 0 && game.current.balls.length) {
        const cue = g.balls.find(b=>b.cue&&!b.pocketed);
        if(cue){const angle=g.aim, len=92+g.power*53;ctx.save();ctx.translate(cue.x,cue.y);ctx.rotate(angle);ctx.setLineDash([5,5]);ctx.strokeStyle='#fff1c9aa';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(155,0);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#795441';ctx.fillRect(-len-12,-4,len,8);ctx.fillStyle='#c99d72';ctx.fillRect(-len-12,-4,13,8);ctx.fillStyle='#e6d3ab';ctx.fillRect(-len-19,-3,9,6);ctx.restore();}
      }
    } else if (chapter === 1) {
      // Estrada lateral em pixel art com os dois personagens viajando juntos.
      const t=Date.now(),r=ride.current,ground=278,jumping=t<r.jumpUntil;
      r.world=(r.world+3.2)%64;r.obstacle-=4.1;r.heart-=4.1;
      if(r.obstacle<155){if(!jumping)r.hitUntil=t+480;r.obstacle=900+Math.random()*180}
      if(r.heart<177){setRideCount(n=>{if(n>=10)return n;const next=n+1;setProgress(next*10);sound(690+next*24,.16);if(next>=10)finish();return next});r.heart=850+Math.random()*160}
      ctx.fillStyle='#a9dcf2';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#ffdf8b';ctx.fillRect(636,48,48,48);ctx.fillStyle='#f4b27e';ctx.fillRect(644,56,32,32);
      for(let i=0;i<5;i++){const x=((i*205-r.world*.35)%(w+100))-45,y=68+i%2*26;ctx.fillStyle='#fff1d8';ctx.fillRect(x,y,62,13);ctx.fillRect(x+12,y-10,28,11);ctx.fillRect(x+32,y-5,22,6)}
      // Montanhas em degraus para dar sensação de parallax.
      for(let i=0;i<6;i++){const x=i*170-(r.world*.65%170);ctx.fillStyle=i%2?'#8dbac0':'#7aa8b0';ctx.beginPath();ctx.moveTo(x-55,242);ctx.lineTo(x+52,118+i%3*17);ctx.lineTo(x+156,242);ctx.fill();ctx.fillStyle='#d6e8d0';ctx.fillRect(x+37,142+i%3*17,20,7);ctx.fillRect(x+49,132+i%3*17,13,8)}
      ctx.fillStyle='#7fb779';ctx.fillRect(0,231,w,48);for(let i=0;i<12;i++){const x=((i*93-r.world*1.2)%(w+30))-15;ctx.fillStyle=i%2?'#477e5b':'#598e61';ctx.fillRect(x,208,9,30);ctx.fillRect(x-8,216,25,8);ctx.fillRect(x-4,204,18,8)}
      ctx.fillStyle='#80637d';ctx.fillRect(0,279,w,81);ctx.fillStyle='#dac393';ctx.fillRect(0,277,w,7);for(let i=0;i<8;i++){const x=((i*125-r.world*2.1)%(w+60))-30;ctx.fillStyle='#f6e7b7';ctx.fillRect(x,317,52,5)}
      // Moto com rodas e carroceria próprias; o balanço acompanha o salto.
      const bx=185,by=jumping?ground-76:ground-32;ctx.fillStyle='#493b58';ctx.beginPath();ctx.arc(bx-36,by+24,18,0,7);ctx.fill();ctx.beginPath();ctx.arc(bx+39,by+24,18,0,7);ctx.fill();ctx.fillStyle='#eee1ca';ctx.beginPath();ctx.arc(bx-36,by+24,8,0,7);ctx.fill();ctx.beginPath();ctx.arc(bx+39,by+24,8,0,7);ctx.fill();ctx.strokeStyle='#f08baa';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(bx-35,by+22);ctx.lineTo(bx-7,by-1);ctx.lineTo(bx+18,by+20);ctx.lineTo(bx+39,by+22);ctx.stroke();ctx.fillStyle='#ed82a5';ctx.fillRect(bx-13,by-5,37,12);ctx.fillStyle='#654c70';ctx.fillRect(bx-9,by-14,21,7);ctx.fillStyle='#ffdf8b';ctx.fillRect(bx+39,by+1,8,7);ctx.fillStyle='#aaa5c2';ctx.fillRect(bx-40,by-6,19,5);
      // Ele pilota na frente; ela vai abraçada atrás. Ambos acompanham o pulo.
      const rider=(x:number,y:number,girl:boolean)=>{ctx.fillStyle=girl?'#704653':'#493b58';ctx.fillRect(x-8,y-27,17,8);if(girl)ctx.fillRect(x+5,y-21,6,17);ctx.fillStyle='#f1c4a5';ctx.fillRect(x-6,y-20,13,14);ctx.fillStyle=girl?'#e883a5':'#6488b7';ctx.fillRect(x-8,y-7,17,17);ctx.fillStyle='#493b58';ctx.fillRect(x-6,y+9,6,12);ctx.fillRect(x+2,y+9,6,12)};
      rider(bx+3,by-11,false);rider(bx-15,by-22,true);
      // Obstáculo y corazón recorren la carretera en bucle.
      if(r.obstacle<820){const ox=r.obstacle;ctx.fillStyle='#f18a69';ctx.fillRect(ox,ground-27,24,26);ctx.fillStyle='#fff0d5';ctx.fillRect(ox+4,ground-17,16,6);ctx.fillStyle='#493b58';ctx.fillRect(ox-3,ground-2,30,5)}
      if(r.heart<820){ctx.font='24px serif';ctx.fillText('♥',r.heart,ground-58)}
      ctx.fillStyle=t<r.hitUntil?'#cf5178':'#fff5db';ctx.font='12px "Press Start 2P"';ctx.textAlign='center';ctx.fillText(t<r.hitUntil?'OPA! PULEI UM CONE':'PULE PARA DESVIAR E PEGAR CORAÇÕES',400,30);
    } else {
      // Morros e flores para a viagem, jantar e clímax do pôr do sol.
      ctx.fillStyle = sunset ? '#637f79' : '#80b891';
      for (let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(i*190-40,275);ctx.lineTo(i*190+95,130+i%2*38);ctx.lineTo(i*190+230,275);ctx.fill()}
      ctx.fillStyle = '#668c66'; ctx.fillRect(0,278,w,82);
      if (chapter===3){ctx.fillStyle='#684355';ctx.fillRect(215,215,370,90);ctx.fillStyle='#f7d39a';ctx.fillRect(240,213,320,10);for(const x of [260,400,540]){ctx.fillStyle='#fff0c1';ctx.fillRect(x,185,5,28);ctx.fillStyle='#ffbc62';ctx.fillRect(x-3,175,11,12)}}
      if (chapter===1){ctx.fillStyle='#746078';ctx.fillRect(0,272,w,38);ctx.fillStyle='#e5d2a5';ctx.fillRect(0,310,w,50);ctx.fillStyle='#e9aa51';ctx.fillRect(180+Math.sin(Date.now()/220)*2,247,65,27);ctx.fillStyle='#e8b99a';ctx.fillRect(198,231,27,17);ctx.fillStyle='#75516c';ctx.fillRect(190,266,12,13);ctx.fillRect(236,266,12,13);ctx.fillStyle='#fff';ctx.font='15px sans-serif';ctx.fillText('♥',325,245);}
      if(sunset){ctx.fillStyle='#7db6ac';for(let i=0;i<7;i++)ctx.fillRect(0,290+i*9,w,2)}
      // Casal: rapaz à esquerda, cabelo curto; moça à direita, cabelo longo e vestido.
      const cx1=sunset?Math.min(345,95+progress*2.45):chapter===3?345:chapter===1?250:345;
      const cx2=sunset?Math.max(455,705-progress*2.45):chapter===3?455:chapter===1?300:455;
      const person=(x:number,y:number,isGirl:boolean)=>{ctx.fillStyle='#0002';ctx.beginPath();ctx.ellipse(x,y+7,24,6,0,0,7);ctx.fill();ctx.fillStyle='#f1c5a9';ctx.fillRect(x-9,y-53,19,22);ctx.fillStyle=isGirl?'#553949':'#493742';ctx.fillRect(x-12,y-61,25,13);ctx.fillRect(isGirl?x+8:x-12,y-53,5,31);ctx.fillStyle=isGirl?'#f08eae':'#648bb8';if(isGirl){ctx.beginPath();ctx.moveTo(x-15,y-31);ctx.lineTo(x+15,y-31);ctx.lineTo(x+22,y+5);ctx.lineTo(x-22,y+5);ctx.fill()}else{ctx.fillRect(x-15,y-31,30,36)}ctx.fillStyle='#51434c';ctx.fillRect(x-11,y+3,8,18);ctx.fillRect(x+4,y+3,8,18);ctx.fillStyle='#453740';ctx.fillRect(x-4,y-43,2,3);ctx.fillRect(x+5,y-43,2,3);};
      person(cx1,276,false);person(cx2,276,true);
      if(sunset&&progress>=100){ctx.font='30px sans-serif';ctx.textAlign='center';ctx.fillText('💕',400,197)}
    }
      if (chapter===2){const pulse=.5+Math.sin(Date.now()/210)*.5;ctx.fillStyle=`rgba(255,225,153,${.08+pulse*.12})`;ctx.fillRect(230,55,340,205);ctx.fillStyle='#fff2b6';for(let i=0;i<14;i++){const x=(i*71+Math.floor(Date.now()/32))%800,y=70+(i*43)%230;ctx.fillRect(x,y,4,4);if(i%3===0)ctx.fillRect(x-3,y+4,10,2)}ctx.font='38px serif';ctx.textAlign='center';ctx.fillText('♥',400,168);ctx.fillStyle='#fff8dc';ctx.font='12px "Press Start 2P"';ctx.fillText('FOI AQUI QUE EU ME APAIXONEI',400,42)}
  }, [chapter, progress, finish, sound]);

  const runTable = useCallback(() => {}, []);

  useEffect(()=>{let id=0;const loop=()=>{draw();id=requestAnimationFrame(loop)};id=requestAnimationFrame(loop);return()=>cancelAnimationFrame(id)},[draw]);
  useEffect(()=>{if(chapter===0||chapter===2)runTable()},[cueCount,chapter,runTable]);
  useEffect(()=>{const onPocket=(event:MessageEvent)=>{if(event.origin!==window.location.origin||event.data?.type!=='nossa-historia-pocket'||chapter!==0)return;setPoolPots(n=>{const next=n+1;setProgress(Math.min(100,next*20));if(next>=5)finish();return next})};window.addEventListener('message',onPocket);return()=>window.removeEventListener('message',onPocket)},[chapter,finish]);
  const pointer = (_e: React.PointerEvent<HTMLCanvasElement>) => { if(chapter===1)jumpRide(); };
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if(chapter===1&&(e.code==='Space'||e.code==='ArrowUp')){e.preventDefault();jumpRide()}if(chapter===4&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))setProgress(v=>{const n=Math.min(100,v+10);if(n>=100&&v<100){setDialog('Você me beijou… e meu mundo virou para melhor. 💕');finish()}return n})};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[chapter,finish,jumpRide]);

  const start = () => { setStarted(true); setChapter(-1); sound(660); if (!musicOn) void toggleMusic(); };
  const pickCard = (i:number) => { if(flipped.length===2||flipped.includes(i)||matched.includes(i))return;const f=[...flipped,i];setFlipped(f);sound(600);if(f.length===2){if(cards[f[0]]===cards[f[1]]){const m=[...matched,...f];setMatched(m);setFlipped([]);if(m.length===12){setProgress(100);finish()}}else setTimeout(()=>setFlipped([]),750)}};

  const complete = chapter>=chapters.length;
  return <main className="site-shell">
    <header className="nav"><a className="wordmark" href="#top"><span className="brand-heart">♥</span> nossa história</a><div className="nav-actions"><span className="chapter-counter">{memories.length} / 5 memórias</span><button className="sound-toggle" onClick={()=>void toggleMusic()} aria-label="Alternar música">{musicOn?'♫':'♪̸'}</button><button className="menu-button" onClick={()=>{const el=document.getElementById('chapter-menu');el?.classList.toggle('open')}}>Capítulos <span>⌄</span></button></div>
      <div id="chapter-menu" className="chapter-menu">{chapters.map((c,i)=><button key={c.title} disabled={i>unlocked} onClick={()=>{if(i<=unlocked){enterChapter(i);document.getElementById('chapter-menu')?.classList.remove('open')}}}><span>{c.icon}</span> {c.title} {i>unlocked?'🔒':memories.includes(c.memory)?'✓':''}</button>)}</div>
    </header>
    <section className="hero" id="top"><div className="hero-copy"><div className="eyebrow"><span/> UM PRESENTE PARA {names.her.toUpperCase()}</div><h1>Uma história<br/>que virou <em>amor.</em></h1><p>De uma partida de sinuca ao pôr do sol mais bonito. Este é o nosso pequeno jogo — e a minha história favorita.</p><div className="hero-buttons"><button className="primary" onClick={start}>Começar nossa aventura <span>→</span></button><span className="hero-note">♡ feito com carinho, só pra você</span></div><div className="hero-names"><span className="avatar-mini boy">{names.him.slice(0,1)}</span><span className="avatar-mini girl">{names.her.slice(0,1)}</span><div><b>{names.him} & {names.her}</b><small>protagonistas dessa história</small></div></div></div>
      <div className="hero-art"><div className="sun-glow"/><div className="pixel-cloud cloud-one"/><div className="pixel-cloud cloud-two"/><div className="pixel-sun"/><div className="hill hill-back"/><div className="hill hill-front"/><div className="path"/><div className="hero-person hero-boy"><span className="hair"/><span className="face"/><span className="body"/><span className="legs"/></div><div className="hero-person hero-girl"><span className="hair"/><span className="face"/><span className="body"/><span className="skirt"/><span className="legs"/></div><span className="art-heart h1">♥</span><span className="art-heart h2">♥</span><span className="art-spark s1">✦</span><span className="art-spark s2">✧</span><div className="art-caption">nosso lugar favorito é junto</div></div>
    </section>
    <section className="story-strip"><span className="strip-heart">♡</span><p>Não foi amor à primeira vista. Foi melhor: <b>foi amor se encontrando aos poucos.</b></p><span className="strip-heart">♡</span></section>
    <section className="chapters-section"><div className="section-heading"><div><span className="eyebrow">CINCO CAPÍTULOS, UMA SÓ HISTÓRIA</span><h2>Pequenas lembranças.<br/><em>Um amor enorme.</em></h2></div><p>Cada fase tem um pedacinho da gente.<br/>Vamos reviver?</p></div><div className="chapter-grid">{chapters.map((c,i)=><button key={c.title} className={`chapter-card card-${i+1} ${i>unlocked?'locked':''}`} onClick={()=>i<=unlocked&&enterChapter(i)}><div className="chapter-illustration"><span>{c.icon}</span><i>{i+1}</i>{memories.includes(c.memory)&&<b>✓</b>}</div><div className="chapter-card-text"><small>CAPÍTULO 0{i+1}</small><h3>{c.title}</h3><p>{i<=unlocked?c.subtitle:'Uma lembrança esperando para ser vivida.'}</p></div><span className="card-arrow">{i>unlocked?'🔒':'↗'}</span></button>)}</div></section>
    <section className="quote-section"><div className="quote-mark">“</div><blockquote>Eu só queria passar mais um tempinho com você.<br/><em>Mal sabia que era o começo de tudo.</em></blockquote><div className="quote-byline"><span/> uma confissão do capítulo três</div></section>
    <footer><span>feita em pixels, escrita com o coração</span><span>para {names.her} ♡</span></footer>

    {started&&chapter<0&&<div className="modal-backdrop"><div className="modal start-modal"><button className="close-modal" onClick={()=>setStarted(false)}>×</button><span className="modal-kicker">ANTES DE COMEÇAR</span><h2>Quem são os<br/><em>protagonistas?</em></h2><p>Coloque os nomes de vocês. O resto da história já está aqui. ♡</p><label>ELE<input value={names.him} onChange={e=>setNames({...names,him:e.target.value})} maxLength={22}/></label><label>ELA<input value={names.her} onChange={e=>setNames({...names,her:e.target.value})} maxLength={22}/></label><button className="primary full" onClick={()=>enterChapter(Math.min(unlocked,4))}>Essa é a gente <span>→</span></button><small>Você pode mudar os nomes quando quiser.</small></div></div>}
    {chapter>=0&&!complete&&<div className="modal-backdrop game-backdrop"><div className={`game-modal ${chapter===0?'pool-modal':''}`}><button className="close-modal" onClick={()=>{setChapter(-1);setStarted(false)}}>×</button><div className="game-head"><span className="modal-kicker">CAPÍTULO 0{chapter+1} · {chapters[chapter].title.toUpperCase()}</span><span className="game-progress">{progress}% <i><b style={{width:`${progress}%`}}/></i></span></div><h2>{chapters[chapter].subtitle}</h2>{chapter===0?<div className="pool-embed"><iframe title="Sinuca 8-ball" src="/sinuca/?embedded=1" allow="autoplay"/><div className="pool-overlay">BOLAS ENCAÇAPADAS <b>{poolPots} / 5</b></div></div>:<div className={`canvas-frame ${chapter===1?'ride-frame':''}`}><canvas ref={canvas} width={800} height={360} onPointerDown={pointer}/></div>}<p className="game-story">{dialog||chapters[chapter].story}</p>
      {chapter===1&&<div className="ride-controls"><span>♡ {rideCount} / 10</span><div className="ride-track"><i style={{left:`${Math.min(88,rideCount*8)}%`}}>🏍️</i><span>♡　▲　♡　●　♡　▲　♡</span></div><button className="primary" onClick={jumpRide}>Pular! <span>↑</span></button><small>Toque na cena, Espaço ou ↑ para saltar cones e poças. Colete 10 corações na estrada.</small></div>}
      {chapter===2&&<div className="special-control"><span>Uma lembrança, um coração que entendeu tudo.</span><button className="primary" onClick={()=>{setProgress(100);setDialog('Foi nesse dia que eu me apaixonei. ✨');sound(920,.5);setTimeout(finish,1000)}}>Guardar esse momento <span>♡</span></button></div>}
      {chapter===3&&<><div className="memory-board">{cards.map((x,i)=><button key={i} className={`memory-card ${flipped.includes(i)||matched.includes(i)?'revealed':''} ${matched.includes(i)?'matched':''}`} onClick={()=>pickCard(i)}>{flipped.includes(i)||matched.includes(i)?x:'✦'}</button>)}</div><small className="center-hint">Encontre os 6 pares da nossa história · {matched.length/2} / 6</small></>}
      {chapter===4&&<div className="sunset-controls"><div className="love-meter"><span>VOCÊ</span><i><b style={{width:`${progress}%`}}/></i><span>ELA</span></div><button onClick={()=>setProgress(v=>{const n=Math.min(100,v+8);if(n>=100&&v<100){setDialog('Você me beijou… e meu mundo virou para melhor. 💕');finish()}sound(620);return n})}>Chegar mais pertinho　♡</button><small>Use ← → ou toque no botão para caminhar um para o outro.</small></div>}
      <div className="game-foot"><button className="text-button" onClick={()=>setChapter(-1)}>Ⅱ PAUSAR / MAPA</button><button className="text-button" onClick={()=>setDialog('')}>PULAR DIÁLOGO</button><span>♥ {memories.length}/5</span>{memories.includes(chapters[chapter].memory)&&<button className="text-button" onClick={()=>chapter<4?enterChapter(chapter+1):setChapter(chapters.length)}>{chapter<4?'PRÓXIMO ▶':'FINAL ♥'}</button>}</div></div></div>}
    {complete&&<div className="modal-backdrop"><div className="modal ending-modal"><button className="close-modal" onClick={()=>{setChapter(-1);setStarted(false)}}>×</button><div className="ending-pixel">{names.him.slice(0,1)} <span>♥</span> {names.her.slice(0,1)}</div><span className="modal-kicker">UMA CARTA PRA VOCÊ</span><h2>Eu te amo,<br/><em>{names.her}.</em></h2><p className="love-message">{CONFIG.mensagemFinal}</p><div className="album-wrap"><span className="modal-kicker">NOSSO ÁLBUM · {memories.length} MEMÓRIAS</span><div className="album-list">{chapters.map((c,i)=><span className={memories.includes(c.memory)?'earned':''} key={c.memory}>{c.icon} {memories.includes(c.memory)?c.memory:'???'}</span>)}</div></div><button className="primary full" onClick={()=>{setChapter(-1);setStarted(false)}}>Voltar para as nossas memórias <span>♡</span></button></div></div>}
    {!secret&&<button className="secret-heart" aria-label="Segredinho" onClick={()=>{setSecret(true);sound(960);}}>♡</button>}{secret&&<div className="secret-toast" onClick={()=>setSecret(false)}>Segredinho: eu sempre torcia para a partida demorar mais. ♡</div>}
  </main>;
}
