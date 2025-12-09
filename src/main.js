// GRAND THEATER HOTEL - RIO DELUXE EDITION v3 (STABLE) - Vite

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let WIDTH, HEIGHT, SCALE;

const CONFIG = {
  queueCols: 15,
  queueSpacingX: 200,
  queueSpacingY: 100,
  baseZoom: 0.8,
  minZoom: 0.4,
  maxZoom: 1.5,
  colors: { sky: '#475569', ground: '#64748b', carpet: '#dc2626', nameTag: '#facc15' }
};

const RIO_DESTINATIONS = [
  { name: 'Copacabana', km: 4.5 }, { name: 'Ipanema', km: 2.0 }, { name: 'Barra da Tijuca', km: 15.0 },
  { name: 'Centro', km: 14.0 }, { name: 'Lapa', km: 13.0 }, { name: 'Santa Teresa', km: 12.0 },
  { name: 'Maracanã', km: 13.5 }, { name: 'Tijuca', km: 14.0 }, { name: 'Botafogo', km: 7.0 },
  { name: 'Flamengo', km: 9.0 }, { name: 'Urca', km: 10.0 }, { name: 'Jardim Botânico', km: 3.0 },
  { name: 'Gávea', km: 2.0 }, { name: 'São Conrado', km: 5.5 }, { name: 'Galeão', km: 24.0 },
  { name: 'Recreio', km: 25.0 }, { name: 'Madureira', km: 28.0 }, { name: 'Méier', km: 17.0 },
  { name: 'Leme', km: 5.5 }, { name: 'Catete', km: 10.0 }, { name: 'Glória', km: 11.0 },
  { name: 'Laranjeiras', km: 9.0 }, { name: 'Cristo Redentor', km: 11.0 }
];

const state = {
  money: 0,
  inventory: ['uniforme_padrao', 'sapatos_padrao'],
  equipped: {
    suitColor: '#b91c1c',
    hairColor: '#333333',
    accessory: null,
    shoesColor: '#111111',
    watch: false
  },
  queue: [],
  entities: [],
  activeTaxi: null,
  player: null,
  isAnimationBusy: false,
  cameraX: 0,
  cameraZoom: CONFIG.baseZoom,
  isDragging: false,
  lastMouseX: 0,
  currentClient: null
};

// -----------------------------------------------------
// CLASSES
// -----------------------------------------------------

class Entity {
  constructor(x, y) { this.x = x; this.y = y; this.z = 0; }
  update(dt) {}
  draw(ctx) {}
}

class Person extends Entity {
  constructor(name, x, isMale, isPlayer = false) {
    super(x, 0);
    this.name = name;
    this.isMale = isMale;
    this.isPlayer = isPlayer;
    this.height = isPlayer ? 110 : 100 + Math.random() * 10;
    this.y = 0;
    this.skinColor = ['#ffdbac', '#f1c27d', '#e0ac69', '#8d5524', '#c68642'][Math.floor(Math.random() * 5)];
    this.hairColor = isPlayer
      ? state.equipped.hairColor
      : ['#090806', '#2c222b', '#71635a', '#b7a69e', '#d6c4c2', '#cabfb1'][Math.floor(Math.random() * 6)];
    this.clothesColor = isPlayer ? state.equipped.suitColor : `hsl(${Math.random() * 360}, 50%, 40%)`;
    this.pantsColor = isPlayer ? '#111' : `hsl(${Math.random() * 360}, 15%, 20%)`;
    this.targetX = x;
    this.targetY = 0;
    this.walking = false;
    this.walkCycle = 0;
    this.facing = isPlayer ? 1 : (Math.random() > 0.5 ? 1 : -1);
    this.whistling = false;
    this.inTaxi = false;
    this.speechText = null;
    this.speechTimer = 0;
  }

  say(text) {
    this.speechText = text;
    this.speechTimer = 180;
  }

  update(dt) {
    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 2) {
      this.x += dx * 5 * dt;
      this.y += dy * 5 * dt;
      this.walking = true;
      this.walkCycle += dt * 10;
      if (!this.isPlayer) this.facing = dx > 0 ? 1 : -1;
    } else {
      this.x = this.targetX;
      this.y = this.targetY;
      this.walking = false;
      if (Math.abs(this.walkCycle) > 0.1) this.walkCycle = 0;
    }

    if (this.speechTimer > 0) this.speechTimer--;

    if (this.isPlayer) {
      this.clothesColor = state.equipped.suitColor;
      this.hairColor = state.equipped.hairColor;
    }
  }

  getLines(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let currentLine = words[0];
    for (let i = 1; i < words.length; i++) {
      const word = words[i];
      const width = ctx.measureText(currentLine + ' ' + word).width;
      if (width < maxWidth) currentLine += ' ' + word;
      else { lines.push(currentLine); currentLine = word; }
    }
    lines.push(currentLine);
    return lines;
  }

  draw(ctx) {
    if (this.inTaxi) return;

    const bounce = this.walking ? Math.abs(Math.sin(this.walkCycle)) * 4 : 0;
    ctx.save();
    ctx.translate(Math.floor(this.x), Math.floor(this.y - bounce));

    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, bounce, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const dir = this.facing === 0 ? 1 : this.facing;
    const bodyWidth = 36;
    const legWidth = 15;

    // Pernas e sapatos
    ctx.fillStyle = this.pantsColor;
    ctx.fillRect(-11, -40, legWidth, 35);
    ctx.fillRect(1, -40, legWidth, 35);

    ctx.fillStyle = this.isPlayer ? state.equipped.shoesColor : '#000';
    ctx.fillRect(-11, -5, legWidth, 5);
    ctx.fillRect(1, -5, legWidth, 5);

    // Tronco
    ctx.fillStyle = this.clothesColor;
    if (!this.isMale && !this.isPlayer) {
      ctx.beginPath();
      ctx.moveTo(-18, -75);
      ctx.lineTo(18, -75);
      ctx.lineTo(26 * dir, -30);
      ctx.lineTo(-26 * dir, -30);
      ctx.fill();
    } else {
      ctx.fillRect(-18, -75, bodyWidth, 45);
    }

    // Braços + Relógio
    const drawArm = (isWhistling) => {
      if (isWhistling) {
        ctx.save();
        ctx.translate(12 * dir, -65);
        ctx.rotate(-Math.PI / 3 * dir);
        ctx.fillStyle = this.clothesColor;
        ctx.fillRect(0, -5, 26, 10);
        if (this.isPlayer && state.equipped.watch) {
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(15, -6, 4, 12);
        }
        ctx.restore();
        ctx.fillStyle = '#FFFF00';
        ctx.font = '24px Arial';
        ctx.fillText('♪', 30 * dir, -85);
      } else {
        const swing = this.walking ? Math.cos(this.walkCycle) * 6 : 0;
        ctx.fillStyle = this.clothesColor;
        ctx.fillRect(-10 + swing, -75, 12, 34);
        if (this.isPlayer && state.equipped.watch) {
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(-11 + swing, -55, 14, 4);
        }
      }
    };
    drawArm(this.whistling);

    // Cabeça
    ctx.fillStyle = this.skinColor;
    ctx.beginPath();
    ctx.arc(0, -82, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#222';
    ctx.fillRect(-6, -85, 3, 3);
    ctx.fillRect(4, -85, 3, 3);
    ctx.fillStyle = '#a16262';
    ctx.fillRect(-3, -77, 7, 2);

    // Cabelo
    ctx.fillStyle = this.hairColor;
    if (this.isMale) {
      ctx.beginPath();
      ctx.arc(0, -84, 16, Math.PI, 0);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, -84, 16, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(-16, -84, 32, 28);
    }

    // Acessórios
    if (this.isPlayer && state.equipped.accessory) {
      if (state.equipped.accessory === 'oculos_sol') {
        ctx.fillStyle = '#000';
        ctx.fillRect(-12, -87, 24, 6);
      } else if (state.equipped.accessory === 'chapeu_cartola') {
        ctx.fillStyle = '#111';
        ctx.fillRect(-20, -96, 40, 4);
        ctx.fillRect(-14, -116, 28, 20);
      }
    }

    // Balão de fala
    if (this.speechTimer > 0 && this.speechText) {
      ctx.font = 'bold 16px sans-serif';
      const lines = this.getLines(ctx, this.speechText, 180);
      const boxH = lines.length * 20 + 20;
      const by = -140 - boxH;
      ctx.fillStyle = 'white';
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-100, by, 200, boxH, 10);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, by + boxH);
      ctx.lineTo(-5, by + boxH + 10);
      ctx.lineTo(5, by + boxH);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'black';
      ctx.textAlign = 'center';
      lines.forEach((l, i) => ctx.fillText(l, 0, by + 20 + i * 20));
    }

    // Balão nome cliente
    if (!this.isPlayer) {
      ctx.font = 'bold 13px Arial';
      const lines = this.getLines(ctx, this.name, 120);
      const bh = lines.length * 16 + 15;
      const by = -110 - bh;
      ctx.fillStyle = 'white';
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-70, by, 140, bh, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, by + bh);
      ctx.lineTo(-4, by + bh + 4);
      ctx.lineTo(4, by + bh);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#000';
      ctx.textAlign = 'center';
      lines.forEach((l, i) => ctx.fillText(l, 0, by + 16 + i * 16));
    }

    ctx.restore();
  }
}

class Taxi extends Entity {
  constructor() {
    super(-1000, 0);
    this.targetX = -1000;
    this.doorOpen = false;
  }
  update(dt) {
    const dx = this.targetX - this.x;
    if (Math.abs(dx) > 5) this.x += Math.sign(dx) * 600 * dt;
    else this.x = this.targetX;
  }
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 130, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.roundRect(-120, -40, 240, 45, 10);
    ctx.fill();

    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(-80, -40);
    ctx.lineTo(-60, -80);
    ctx.lineTo(60, -80);
    ctx.lineTo(80, -40);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-75, -40);
    ctx.lineTo(-58, -75);
    ctx.lineTo(-5, -75);
    ctx.lineTo(-5, -40);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(5, -40);
    ctx.lineTo(5, -75);
    ctx.lineTo(58, -75);
    ctx.lineTo(75, -40);
    ctx.fill();

    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(-120, -20, 240, 5);

    const drawWheel = (wx) => {
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(wx, 5, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(wx, 5, 10, 0, Math.PI * 2);
      ctx.fill();
    };
    drawWheel(-80);
    drawWheel(80);

    if (this.doorOpen) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-10, -70, 60, 65);
    } else {
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, -40, 60, 35);
    }

    ctx.fillStyle = '#fff';
    ctx.fillRect(-30, -90, 60, 15);
    ctx.fillStyle = '#000';
    ctx.font = 'bold 10px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('RIO TÁXI', 0, -79);

    ctx.restore();
  }
}

// -----------------------------------------------------
// CORE
// -----------------------------------------------------

function init() {
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  resize();

  canvas.addEventListener('mousedown', (e) => {
    state.isDragging = true;
    state.lastMouseX = e.clientX;
    canvas.style.cursor = 'grabbing';
  });
  window.addEventListener('mouseup', () => {
    state.isDragging = false;
    canvas.style.cursor = 'default';
  });
  canvas.addEventListener('mousemove', (e) => {
    if (state.isDragging) {
      state.cameraX += e.clientX - state.lastMouseX;
      state.lastMouseX = e.clientX;
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') zoomIn();
    if (e.key === 'ArrowDown') zoomOut();
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    state.cameraX -= e.deltaY * 5;
  }, { passive: false });

  const saved = localStorage.getItem('hotelDeluxeRioSave');
  if (saved) {
    try {
      const d = JSON.parse(saved);
      state.money = d.money ?? 0;
      state.inventory = d.inventory ?? state.inventory;
      state.equipped = d.equipped ?? state.equipped;
      updateUI();
    } catch (e) {
      console.error('Erro ao carregar save:', e);
    }
  }

  state.player = new Person('VOCÊ', window.innerWidth / 2 + 100, true, true);
  state.activeTaxi = new Taxi();
  state.entities.push(state.player, state.activeTaxi);

  canvas.addEventListener('click', onClick);

  requestAnimationFrame(loop);
}

function zoomIn() {
  state.cameraZoom = Math.min(CONFIG.maxZoom, state.cameraZoom + 0.1);
}
function zoomOut() {
  state.cameraZoom = Math.max(CONFIG.minZoom, state.cameraZoom - 0.1);
}

function resize() {
  WIDTH = window.innerWidth;
  HEIGHT = window.innerHeight;
  SCALE = window.devicePixelRatio || 1;

  canvas.width = WIDTH * SCALE;
  canvas.height = HEIGHT * SCALE;
  canvas.style.width = WIDTH + 'px';
  canvas.style.height = HEIGHT + 'px';

  // Reset transform antes de escalar p/ evitar acumular
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(SCALE, SCALE);

  updateQueuePositions();
}

function updateQueuePositions() {
  const startX = WIDTH / 2 - 250;
  const startY = HEIGHT * 0.75;
  state.queue.forEach((p, index) => {
    const row = Math.floor(index / CONFIG.queueCols);
    const col = index % CONFIG.queueCols;
    p.targetX = startX - col * CONFIG.queueSpacingX;
    p.targetY = startY - row * CONFIG.queueSpacingY;
    if (p.x < -1000) {
      p.x = p.targetX - 500;
      p.y = p.targetY;
    }
  });
  if (state.player) state.player.targetY = startY + 20;
  if (state.activeTaxi) state.activeTaxi.y = startY + 40;
}

function handleFiles(files) {
  if (!files || files.length === 0) return;
  try {
    let count = 0;
    Array.from(files).forEach((file) => {
      const name = file.name.replace(/\.pdf$/i, '');
      const lower = name.toLowerCase();
      let isMale = true;
      if (lower.match(/\b(sra|mulher|female|mrs|miss|madame|dona)\b/)) isMale = false;
      else if (lower.match(/\b(ana|maria|julia|fernanda|patricia|camila|vanessa|bruna|carla|beatriz|amanda|jessica|leticia|mariana|gabriela|larissa|luana|isabela|natália)\b/)) isMale = false;
      else if (lower.endsWith('a') && !lower.match(/\b(luca|joshua|nicolas)\b/)) {
        if (Math.random() > 0.3) isMale = false;
      }
      if (lower.match(/\b(sr|homem|male|mr|senhor)\b/)) isMale = true;

      const p = new Person(name, -2000, isMale);
      state.queue.push(p);
      state.entities.push(p);
      count++;
    });
    updateQueuePositions();
    alert(`${count} Clientes foram adicionados à fila!`);
  } catch (err) {
    alert('Erro ao adicionar arquivos: ' + err.message);
  }
}

async function callTaxi(client) {
  if (state.isAnimationBusy) return;
  state.isAnimationBusy = true;
  state.currentClient = client;

  const taxi = state.activeTaxi;
  const player = state.player;
  const centerStage = WIDTH / 2 + 100;

  player.whistling = true;
  setTimeout(() => { player.whistling = false; }, 800);

  taxi.targetX = centerStage;
  await wait(2000);

  player.targetX = centerStage - 60;
  await wait(1000);
  taxi.doorOpen = true;

  client.targetX = centerStage;
  client.targetY = taxi.y - 10;
  await waitUntil(() => Math.abs(client.x - client.targetX) < 10 && Math.abs(client.y - client.targetY) < 10);

  const dest = RIO_DESTINATIONS[Math.floor(Math.random() * RIO_DESTINATIONS.length)];
  client.say(`Para ${dest.name}, por favor!`);
  await wait(2000);

  client.inTaxi = true;
  client.speechText = null;
  taxi.doorOpen = false;

  const baseFare = 6.0;
  const pricePerKm = 3.5 + Math.random() * 1.5;
  const totalFare = baseFare + dest.km * pricePerKm;
  const myCut = totalFare * 0.2;
  state.money += myCut;
  updateUI();
  saveGame();

  showFloatText(`Destino: ${dest.name}`, taxi.x, taxi.y - 180, '#fff');
  showFloatText(`Corrida: R$${totalFare.toFixed(2)}`, taxi.x, taxi.y - 150, '#facc15');
  setTimeout(() => {
    showFloatText(`Sua Comissão: R$${myCut.toFixed(2)}`, taxi.x, taxi.y - 120, '#4ade80');
  }, 600);

  taxi.targetX = WIDTH * 3;
  await wait(2000);
  taxi.x = -2000;
  taxi.targetX = -2000;

  const qIdx = state.queue.indexOf(state.currentClient);
  if (qIdx > -1) state.queue.splice(qIdx, 1);
  state.entities = state.entities.filter((c) => c !== state.currentClient);
  state.currentClient = null;

  updateQueuePositions();
  state.player.targetX = WIDTH / 2 + 100;
  state.isAnimationBusy = false;
}

function loop() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.translate(WIDTH / 2, HEIGHT / 2);
  ctx.scale(state.cameraZoom, state.cameraZoom);
  ctx.translate(-WIDTH / 2 + state.cameraX, -HEIGHT / 2);

  drawBackground();
  state.entities.sort((a, b) => a.y - b.y);
  state.entities.forEach((e) => {
    e.update(1 / 60);
    e.draw(ctx);
  });

  ctx.restore();
  requestAnimationFrame(loop);
}

function drawBackground() {
  const horizon = HEIGHT * 0.6;
  const roadTop = HEIGHT * 0.75;
  const virtualW = WIDTH * 10;

  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizon);
  skyGrad.addColorStop(0, '#1e293b');
  skyGrad.addColorStop(1, CONFIG.colors.sky);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-virtualW, -virtualW, virtualW * 2, virtualW * 2);

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-virtualW, horizon - 200, virtualW * 2, roadTop - horizon + 200);

  ctx.fillStyle = '#000';
  ctx.globalAlpha = 0.1;
  for (let i = 0; i < WIDTH; i += 40) {
    ctx.beginPath();
    ctx.arc(i - (state.cameraX % 40), horizon + 50, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1.0;

  const tx = WIDTH / 2;
  const ty = roadTop - 20;
  ctx.fillStyle = '#fff1f2';
  ctx.fillRect(tx - 150, ty - 320, 300, 320);
  ctx.fillStyle = '#fecdd3';
  ctx.fillRect(tx - 140, ty - 320, 40, 320);
  ctx.fillRect(tx + 100, ty - 320, 40, 320);
  ctx.fillStyle = CONFIG.colors.carpet;
  ctx.beginPath();
  ctx.moveTo(tx - 60, ty);
  ctx.lineTo(tx + 60, ty);
  ctx.lineTo(tx + 100, roadTop + 100);
  ctx.lineTo(tx - 100, roadTop + 100);
  ctx.fill();

  ctx.shadowBlur = 15;
  ctx.shadowColor = '#fcd34d';
  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(tx - 180, ty - 260, 360, 60);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px serif';
  ctx.textAlign = 'center';
  ctx.fillText('GRAND THEATER LEBLON', tx, ty - 220);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#334155';
  ctx.fillRect(-virtualW, roadTop, virtualW * 2, 600);

  ctx.strokeStyle = '#facc15';
  ctx.setLineDash([50, 50]);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-virtualW, roadTop + 140);
  ctx.lineTo(virtualW, roadTop + 140);
  ctx.stroke();
  ctx.setLineDash([]);
}

function onClick(e) {
  if (state.isAnimationBusy || state.isDragging) return;
  const scale = state.cameraZoom;
  const worldX = (e.clientX - WIDTH / 2) / scale + WIDTH / 2 - state.cameraX;
  const worldY = (e.clientY - HEIGHT / 2) / scale + HEIGHT / 2;
  for (const p of state.queue) {
    if (Math.abs(worldX - p.x) < 50 && worldY > p.y - 130 && worldY < p.y + 20) {
      callTaxi(p);
      break;
    }
  }
}

// -----------------------------------------------------
// SHOP / SAVE
// -----------------------------------------------------

const shopItems = [
  { id: 'rolex', name: 'Rolex Dourado', price: 8000, type: 'watch', val: true,
    svg: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#e2e8f0" stroke="#0f172a" stroke-width="4"/><path d="M50 50 L50 25 M50 50 L70 50" stroke="#facc15" stroke-width="3"/><rect x="45" y="10" width="10" height="10" fill="#facc15"/></svg>` },
  { id: 'suit_blue', name: 'Smoking Azul', price: 2000, type: 'suit', val: '#1e3a8a',
    svg: `<svg viewBox="0 0 100 100"><path d="M20 90 L20 30 L50 10 L80 30 L80 90 Z" fill="#1e3a8a"/><path d="M50 10 L50 90" stroke="#fff" stroke-width="1"/></svg>` },
  { id: 'suit_red', name: 'Smoking Vermelho', price: 0, type: 'suit', val: '#b91c1c',
    svg: `<svg viewBox="0 0 100 100"><path d="M20 90 L20 30 L50 10 L80 30 L80 90 Z" fill="#b91c1c"/><path d="M50 10 L50 90" stroke="#fff" stroke-width="1"/></svg>` },
  { id: 'tenis_nike', name: 'Tênis Esportivo', price: 500, type: 'shoes', val: '#fff',
    svg: `<svg viewBox="0 0 100 100"><path d="M10 60 Q30 40 50 60 L90 60 Q90 80 50 90 L10 90 Z" fill="#fff" stroke="#000"/><path d="M30 65 L70 75" stroke="#000" stroke-width="3"/></svg>` },
  { id: 'sapato_social', name: 'Sapato Social', price: 0, type: 'shoes', val: '#111',
    svg: `<svg viewBox="0 0 100 100"><path d="M10 60 Q40 50 60 60 L90 60 L90 90 L10 90 Z" fill="#111"/></svg>` },
  { id: 'rayban', name: 'Óculos Escuros', price: 600, type: 'acc', val: 'oculos_sol',
    svg: `<svg viewBox="0 0 100 100"><rect x="10" y="30" width="35" height="25" fill="black"/><rect x="55" y="30" width="35" height="25" fill="black"/><rect x="45" y="40" width="10" height="2" fill="black"/></svg>` },
  { id: 'cartola', name: 'Cartola', price: 2500, type: 'acc', val: 'chapeu_cartola',
    svg: `<svg viewBox="0 0 100 100"><rect x="10" y="60" width="80" height="10" fill="#111"/><rect x="25" y="10" width="50" height="50" fill="#222"/></svg>` }
];

function openShop() {
  const container = document.getElementById('shop-items-container');
  container.innerHTML = '';
  shopItems.forEach((item) => {
    const owned = state.inventory.includes(item.id) || item.price === 0;
    const isEquipped = checkEquipped(item);

    const el = document.createElement('div');
    el.className = `shop-item ${owned ? 'owned' : ''} ${isEquipped ? 'equipped' : ''}`;

    let actionText = '';
    if (isEquipped) actionText = '<div class="equipped-label">EM USO</div>';
    else if (owned) actionText = '<button class="equip-btn">EQUIPAR</button>';
    else actionText = `<div class="text-sm font-bold text-blue-600">R$ ${item.price}</div>`;

    el.innerHTML = `<div class="icon-container">${item.svg}</div><div class="font-bold text-gray-800 text-sm">${item.name}</div>${actionText}`;
    el.onclick = () => handleItemClick(item);
    container.appendChild(el);
  });
  document.getElementById('shop-modal').style.display = 'flex';
}

function checkEquipped(item) {
  if (item.type === 'suit') return state.equipped.suitColor === item.val;
  if (item.type === 'acc') return state.equipped.accessory === item.val;
  if (item.type === 'shoes') return state.equipped.shoesColor === item.val;
  if (item.type === 'watch') return state.equipped.watch === item.val;
  return false;
}

function handleItemClick(item) {
  const owned = state.inventory.includes(item.id) || item.price === 0;
  if (owned) {
    if (item.type === 'suit') state.equipped.suitColor = item.val;
    if (item.type === 'acc') state.equipped.accessory = item.val;
    if (item.type === 'shoes') state.equipped.shoesColor = item.val;
    if (item.type === 'watch') state.equipped.watch = item.val;
    saveGame();
    openShop();
    return;
  }
  if (state.money >= item.price) {
    state.money -= item.price;
    state.inventory.push(item.id);
    updateUI();
    saveGame();
    openShop();
  } else {
    alert('Dinheiro insuficiente!');
  }
}

function closeShop() {
  document.getElementById('shop-modal').style.display = 'none';
}

function updateUI() {
  const el = document.getElementById('money-display');
  if (el) el.innerText = state.money.toFixed(2).replace('.', ',');
}

function saveGame() {
  localStorage.setItem('hotelDeluxeRioSave', JSON.stringify(state));
}

function saveGameJSON() {
  const s = JSON.stringify(state);
  const blob = new Blob([s], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'hotel_rio_save.json';
  a.click();
}

function loadGameJSON(files) {
  if (!files || files.length === 0) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const d = JSON.parse(e.target.result);
    state.money = d.money ?? 0;
    state.inventory = d.inventory ?? state.inventory;
    state.equipped = d.equipped ?? state.equipped;
    state.queue = [];
    state.entities = state.entities.filter((ent) => ent.isPlayer || ent instanceof Taxi);
    updateUI();
    alert('Progresso restaurado!');
    updateQueuePositions();
  };
  reader.readAsText(files[0]);
}

// -----------------------------------------------------
// UTILS
// -----------------------------------------------------

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function waitUntil(fn) {
  return new Promise((r) => {
    const i = setInterval(() => {
      if (fn()) {
        clearInterval(i);
        r();
      }
    }, 50);
  });
}

function showFloatText(txt, x, y, col) {
  const el = document.createElement('div');
  el.className = 'floating-text';
  el.innerText = txt;
  el.style.left = `${WIDTH / 2 + (x - WIDTH / 2) * state.cameraZoom + state.cameraX}px`;
  el.style.top = `${HEIGHT / 2 + (y - HEIGHT / 2) * state.cameraZoom}px`;
  el.style.color = col;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// -----------------------------------------------------
// EXPOSE FUNCS TO WINDOW (fix Vite + onclick / onchange)
// -----------------------------------------------------

window.zoomIn = zoomIn;
window.zoomOut = zoomOut;
window.openShop = openShop;
window.closeShop = closeShop;
window.handleFiles = handleFiles;
window.saveGameJSON = saveGameJSON;
window.loadGameJSON = loadGameJSON;

// Start
window.addEventListener('load', init);
