const board = document.querySelector('#puzzle-board');
const pieces = [...document.querySelectorAll('.puzzle-piece')];
const markers = [...document.querySelectorAll('.hint-marker')];
const progress = document.querySelector('#puzzle-progress');
const message = document.querySelector('#puzzle-message');
const completionNote = document.querySelector('#completion-note');
const celebration = document.querySelector('#completion-celebration');
const resetButton = document.querySelector('#reset-button');
const dialog = document.querySelector('#story-dialog');
const dialogTitle = document.querySelector('#story-title');
const storyCopy = document.querySelector('#story-copy');
const storyFigure = document.querySelector('#story-figure');
const dialogClose = document.querySelector('#dialog-close');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const targets = {
  'huabiao-left': { x: 0.3074, y: 0.9064, width: 5.4, story: 'huabiao', name: '华表一' },
  'huabiao-right': { x: 0.6561, y: 0.8961, width: 5.2, story: 'huabiao', name: '华表二' },
  'qilin-left': { x: 0.3915, y: 0.2273, width: 7.4, story: 'qilin', name: '石麒麟一' },
  'qilin-right': { x: 0.6076, y: 0.225, width: 7.4, story: 'qilin', name: '石麒麟二' },
  danchi: { x: 0.4958, y: 0.2739, width: 6.4, story: 'danchi', name: '丹墀' }
};

const stories = {
  huabiao: {
    title: '华表',
    paragraphs: [
      '华表是古代用于表达君王纳谏的木柱，柱身可供路人题写意见以供君王参考，故又称为“诽谤木”，后发展为指示道路的表木。由于柱头多有横木指示方向，形状似花，于是成为华表。明、清二代的陵墓、宫殿、城门之前均多见石制华表。',
      '北大校园内的这对华表原为圆明园安佑宫的遗物。安佑宫前原有四根华表。1925年，燕京大学将其中三根拉运至校内，剩下一根则被搬到天安门前。此举在当时的社会上引发反响，以至一段时间内燕京大学无法在名义上获得华表的保管权。1931年，国立北平图书馆（今国家图书馆古籍馆）向北平市政府申请放置一对安佑宫的华表。此时，燕京大学决定赞助一根华表，与此前遗留的第四根华表配齐，并借此机会获取了剩余一对华表的保管权。自此，华表便安然立于北京大学西门内的道路两侧。据考证，这两根华表原本即为安佑宫排放南面的两根成对的华表。'
    ]
  },
  danchi: {
    title: '丹墀',
    paragraphs: [
      '丹墀又称“丹陛石”，原本指的是宫殿前的赤色台阶，臣下对君主称“陛下”的叫法就源于此。',
      '北大办公楼前的丹墀与华表一样，原本均为圆明园安佑宫的遗物。安佑宫前的台阶原有两块丹墀，除北京大学的这一块以外，另一块于1937年从圆明园废墟中挖出，安置至颐和园东宫门前。北京大学的这一块丹墀所雕刻的图案为二龙戏珠，形态逼真。仔细观察，画面中除了龙以外，还有三只小蜥蜴。这或许是由于古代蜥蜴被赋予的辟邪镇宅作用。'
    ]
  },
  qilin: {
    title: '石麒麟',
    paragraphs: [
      '办公楼前的一对石麒麟，原为圆明园遗物。它们最初立于圆明园大宫门前，后移至安佑宫前。麒麟刻工细腻，巧夺天工，线条纹样流畅清晰。但其实，每尊石麒麟与其基座是由两块石头刻成后拼接而成的，由于接缝断面向里收缩，接缝很难被发现，足见制造者的灵巧与用心。麒麟在中国传统文化当中是“圣兽”，两尊石麒麟像两位勇敢刚强的守护神一般，雄伟刚健的身姿与秀美和善之风度点缀着周围的环境。'
    ]
  }
};

let dragState = null;
let hintTimer = 0;
let celebrationTimer = 0;
let suppressClickUntil = 0;

function setMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle('is-error', isError);
}

function markerFor(id) {
  return document.querySelector(`[data-marker="${id}"]`);
}

function clearHints() {
  window.clearTimeout(hintTimer);
  markers.forEach((marker) => marker.classList.remove('is-visible', 'is-near'));
}

function showHint(id) {
  clearHints();
  const marker = markerFor(id);
  marker.classList.add('is-visible');
  setMessage('光标标出了这件贴纸的位置。');
  board.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
  hintTimer = window.setTimeout(() => marker.classList.remove('is-visible'), 4500);
}

function showCompletion() {
  window.clearTimeout(celebrationTimer);
  celebration.hidden = false;
  celebration.classList.remove('is-visible');
  void celebration.offsetWidth;
  celebration.classList.add('is-visible');
  celebrationTimer = window.setTimeout(() => {
    celebration.hidden = true;
    celebration.classList.remove('is-visible');
  }, 3600);
}

function hideCompletion() {
  window.clearTimeout(celebrationTimer);
  celebration.hidden = true;
  celebration.classList.remove('is-visible');
}

function updateProgress() {
  const count = pieces.filter((piece) => piece.classList.contains('is-placed')).length;
  progress.textContent = `已归位 ${count} / ${pieces.length}`;
  completionNote.hidden = count !== pieces.length;
  if (count === pieces.length) {
    setMessage('全部归位，点击图中贴纸阅读故事。');
    showCompletion();
  }
}

function resetPieceStyles(piece) {
  piece.classList.remove('is-dragging');
  piece.style.removeProperty('left');
  piece.style.removeProperty('top');
  piece.style.removeProperty('width');
  piece.style.removeProperty('height');
}

function returnPiece(piece, home, animate = true) {
  const first = piece.getBoundingClientRect();
  resetPieceStyles(piece);
  home.appendChild(piece);

  if (animate && !reducedMotion.matches) {
    const last = piece.getBoundingClientRect();
    const deltaX = first.left + first.width / 2 - (last.left + last.width / 2);
    const deltaY = first.top + first.height / 2 - (last.top + last.height / 2);
    piece.animate([
      {
        transform: `translate(${deltaX}px, ${deltaY}px) scale(${first.width / last.width}, ${first.height / last.height})`,
        opacity: 0.72
      },
      { transform: 'translate(0, 0) scale(1, 1)', opacity: 1 }
    ], {
      duration: 380,
      easing: 'cubic-bezier(0.22, 0.8, 0.3, 1.15)'
    });
  }
}

function placePiece(piece) {
  const id = piece.dataset.piece;
  const target = targets[id];
  const home = document.querySelector(`[data-card="${id}"] .sticker-home`);
  clearHints();
  resetPieceStyles(piece);
  board.appendChild(piece);
  piece.classList.add('is-placed');
  piece.style.left = `${target.x * 100}%`;
  piece.style.top = `${target.y * 100}%`;
  piece.style.setProperty('--placed-width', `${target.width}%`);
  piece.setAttribute('aria-label', `${target.name}已归位，点击阅读${stories[target.story].title}的故事`);

  if (home) {
    const card = home.closest('.sticker-card');
    card.classList.add('is-placed');
    const hintButton = card.querySelector('.hint-button');
    hintButton.disabled = true;
    hintButton.textContent = '已归位';
  }

  suppressClickUntil = performance.now() + 250;
  setMessage(`${target.name}已归位。`);
  updateProgress();
}

function startDrag(event) {
  const piece = event.currentTarget;
  if (piece.classList.contains('is-placed') || dragState || event.button !== 0) return;
  event.preventDefault();
  clearHints();
  if (dialog.open) dialog.close();

  dragState = {
    piece,
    home: piece.parentElement,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    moved: false
  };

  document.body.appendChild(piece);
  piece.classList.add('is-dragging');
  piece.style.left = `${event.clientX}px`;
  piece.style.top = `${event.clientY}px`;
  document.body.classList.add('is-dragging-piece');
}

function moveDrag(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) return;
  event.preventDefault();
  const { piece, startX, startY } = dragState;
  if (Math.hypot(event.clientX - startX, event.clientY - startY) > 5) dragState.moved = true;
  piece.style.left = `${event.clientX}px`;
  piece.style.top = `${event.clientY}px`;

  const id = piece.dataset.piece;
  const target = targets[id];
  const bounds = board.getBoundingClientRect();
  const targetX = bounds.left + target.x * bounds.width;
  const targetY = bounds.top + target.y * bounds.height;
  const threshold = Math.max(42, bounds.width * 0.085);
  markerFor(id).classList.toggle('is-near', Math.hypot(event.clientX - targetX, event.clientY - targetY) <= threshold);

  if (event.clientY < 72) window.scrollBy(0, -12);
  if (event.clientY > window.innerHeight - 72) window.scrollBy(0, 12);
}

function finishDrag(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) return;
  const { piece, home, moved } = dragState;
  const id = piece.dataset.piece;
  const target = targets[id];
  const bounds = board.getBoundingClientRect();
  const targetX = bounds.left + target.x * bounds.width;
  const targetY = bounds.top + target.y * bounds.height;
  const threshold = Math.max(42, bounds.width * 0.085);
  const accepted = moved && Math.hypot(event.clientX - targetX, event.clientY - targetY) <= threshold;
  dragState = null;
  document.body.classList.remove('is-dragging-piece');
  markerFor(id).classList.remove('is-near');

  if (accepted) {
    placePiece(piece);
  } else {
    returnPiece(piece, home, moved);
    suppressClickUntil = performance.now() + 250;
    if (moved) setMessage('位置不对，贴纸已回到原处。再试一次吧。', true);
  }
}

function cancelDrag() {
  if (!dragState) return;
  const { piece, home } = dragState;
  dragState = null;
  document.body.classList.remove('is-dragging-piece');
  clearHints();
  returnPiece(piece, home, false);
  suppressClickUntil = performance.now() + 250;
}

function openStory(piece) {
  const story = stories[targets[piece.dataset.piece].story];
  dialogTitle.textContent = story.title;
  storyCopy.replaceChildren(...story.paragraphs.map((text) => {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    return paragraph;
  }));
  storyFigure.hidden = story.title !== '华表';
  if (!dialog.open) dialog.showModal();
}

function resetPuzzle() {
  cancelDrag();
  clearHints();
  hideCompletion();
  if (dialog.open) dialog.close();
  pieces.forEach((piece) => {
    const card = document.querySelector(`[data-card="${piece.dataset.piece}"]`);
    const home = card.querySelector('.sticker-home');
    piece.classList.remove('is-placed', 'is-dragging');
    piece.style.removeProperty('left');
    piece.style.removeProperty('top');
    piece.style.removeProperty('--placed-width');
    home.appendChild(piece);
    piece.setAttribute('aria-label', `拖动${targets[piece.dataset.piece].name}到图中对应位置，按回车可自动放置`);
    card.classList.remove('is-placed');
    const hintButton = card.querySelector('.hint-button');
    hintButton.disabled = false;
    hintButton.textContent = '位置小贴士';
  });
  completionNote.hidden = true;
  setMessage('选择一件贴纸，开始拼图。');
  updateProgress();
}

pieces.forEach((piece) => {
  piece.addEventListener('pointerdown', startDrag);
  piece.addEventListener('contextmenu', (event) => event.preventDefault());
  piece.addEventListener('click', () => {
    if (performance.now() < suppressClickUntil) return;
    if (piece.classList.contains('is-placed')) {
      openStory(piece);
    } else {
      setMessage('按住贴纸并拖动，或使用下方的位置提示。');
    }
  });
  piece.addEventListener('keydown', (event) => {
    if ((event.key === ' ' || event.key === 'Enter') && !piece.classList.contains('is-placed')) {
      event.preventDefault();
      placePiece(piece);
    }
  });
});

document.querySelectorAll('.hint-button').forEach((button) => {
  button.addEventListener('click', () => showHint(button.dataset.hint));
});

document.addEventListener('pointermove', moveDrag, { passive: false });
document.addEventListener('pointerup', finishDrag);
document.addEventListener('pointercancel', cancelDrag);

dialogClose.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
  if (outside) dialog.close();
});

resetButton.addEventListener('click', resetPuzzle);

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') cancelDrag();
});

window.addEventListener('blur', cancelDrag);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancelDrag();
});

updateProgress();
