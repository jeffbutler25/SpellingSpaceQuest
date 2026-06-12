// Spelling Space Quest - Game Logic & Engine

// Safe localStorage wrapper to prevent SecurityError exceptions in private windows or restricted settings
const safeStorage = {
  getItem(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  },
  setItem(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  },
  removeItem(key) {
    try { localStorage.removeItem(key); } catch (e) {}
  }
};

// State Variables
let stars = parseInt(safeStorage.getItem('ssq_stars')) || 0;
let streak = parseInt(safeStorage.getItem('ssq_streak')) || 0;
let grade = parseInt(safeStorage.getItem('ssq_grade')) || 1; // Grade Level (1 to 8)
let category = 'animals';

// Mutable Word Database
let wordDatabase = [];
try {
  const storedDb = safeStorage.getItem('ssq_word_db');
  if (storedDb) {
    wordDatabase = JSON.parse(storedDb);
  } else {
    // Clone DEFAULT_WORDS database from words.js
    wordDatabase = typeof DEFAULT_WORDS !== 'undefined' ? JSON.parse(JSON.stringify(DEFAULT_WORDS)) : [];
    safeStorage.setItem('ssq_word_db', JSON.stringify(wordDatabase));
  }
} catch (e) {
  wordDatabase = typeof DEFAULT_WORDS !== 'undefined' ? JSON.parse(JSON.stringify(DEFAULT_WORDS)) : [];
}

function saveWordDatabase() {
  safeStorage.setItem('ssq_word_db', JSON.stringify(wordDatabase));
}

let currentWordObj = null;
let currentWord = '';
let guessedLetters = new Set();
let remainingAttempts = 6;

let settings = {
  voiceSpeed: parseFloat(safeStorage.getItem('ssq_settings_speed')) || 0.9,
  autoPlaySpeech: safeStorage.getItem('ssq_settings_autospeech') !== 'false',
  soundEffects: safeStorage.getItem('ssq_settings_sound') !== 'false'
};

// Audio Synthesizer using Web Audio API
const AudioContextClass = window.AudioContext || window.webkitAudioContext;
const audioCtx = AudioContextClass ? new AudioContextClass() : null;

function playSound(type) {
  if (!settings.soundEffects || !audioCtx) return;
  
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  
  osc.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  
  const now = audioCtx.currentTime;

  switch (type) {
    case 'click':
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      gainNode.gain.setValueAtTime(0.1, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
      break;

    case 'correct':
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.15);
      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.2);
      break;

    case 'incorrect':
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.3);
      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
      break;

    case 'win':
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => {
        const subOsc = audioCtx.createOscillator();
        const subGain = audioCtx.createGain();
        subOsc.connect(subGain);
        subGain.connect(audioCtx.destination);
        
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(freq, now + idx * 0.08);
        subGain.gain.setValueAtTime(0, now + idx * 0.08);
        subGain.gain.linearRampToValueAtTime(0.1, now + idx * 0.08 + 0.02);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.4);
        
        subOsc.start(now + idx * 0.08);
        subOsc.stop(now + idx * 0.08 + 0.4);
      });
      break;

    case 'lose':
      const loseNotes = [392.00, 349.23, 311.13, 261.63];
      loseNotes.forEach((freq, idx) => {
        const subOsc = audioCtx.createOscillator();
        const subGain = audioCtx.createGain();
        subOsc.connect(subGain);
        subGain.connect(audioCtx.destination);
        
        subOsc.type = 'triangle';
        subOsc.frequency.setValueAtTime(freq, now + idx * 0.15);
        subGain.gain.setValueAtTime(0.1, now + idx * 0.15);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.15 + 0.25);
        
        subOsc.start(now + idx * 0.15);
        subOsc.stop(now + idx * 0.15 + 0.25);
      });
      break;
  }
}

// Text-to-Speech Engine
function speakText(text) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = settings.voiceSpeed;
    utterance.pitch = 1.1;
    
    const voices = window.speechSynthesis.getVoices();
    const engVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Google')) || 
                     voices.find(v => v.lang.startsWith('en'));
    if (engVoice) {
      utterance.voice = engVoice;
    }
    
    window.speechSynthesis.speak(utterance);
  }
}

// Confetti Particle System
const canvas = document.getElementById('confettiCanvas');
const ctx = canvas.getContext('2d');
let confettiActive = false;
let confettiParticles = [];
const confettiColors = ['#ff007f', '#00f2fe', '#a357ff', '#00e676', '#ffea00', '#ff7b00'];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class ConfettiParticle {
  constructor() {
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * -canvas.height;
    this.size = Math.random() * 8 + 6;
    this.color = confettiColors[Math.floor(Math.random() * confettiColors.length)];
    this.speed = Math.random() * 4 + 4;
    this.angle = Math.random() * 360;
    this.spin = Math.random() * 4 - 2;
  }
  update() {
    this.y += this.speed;
    this.x += Math.sin(this.y / 30) * 2;
    this.angle += this.spin;
  }
  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate((this.angle * Math.PI) / 180);
    ctx.fillStyle = this.color;
    ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
    ctx.restore();
  }
}

function startConfetti() {
  confettiActive = true;
  canvas.style.display = 'block';
  confettiParticles = Array.from({ length: 150 }, () => new ConfettiParticle());
  animateConfetti();
}

function stopConfetti() {
  confettiActive = false;
  canvas.style.display = 'none';
}

function animateConfetti() {
  if (!confettiActive) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  let alive = false;
  confettiParticles.forEach(p => {
    p.update();
    p.draw();
    if (p.y < canvas.height) alive = true;
  });

  if (alive) {
    requestAnimationFrame(animateConfetti);
  } else {
    stopConfetti();
  }
}

// Game Controls
function selectGrade(newGrade) {
  playSound('click');
  grade = parseInt(newGrade);
  safeStorage.setItem('ssq_grade', grade);
  document.querySelectorAll('#gradeScroll .category-pill').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.grade) === grade);
  });
  initGame();
}

function selectCategory(cat) {
  playSound('click');
  category = cat;
  document.querySelectorAll('#categoryScroll .category-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.category === cat);
  });
  initGame();
}

// Get active words matching filters
function getActiveWordList() {
  return wordDatabase.filter(w => w.category === category && w.grade === grade);
}

// Initialize / Restart Game
function initGame() {
  guessedLetters.clear();
  remainingAttempts = 6;
  
  document.getElementById('endGameOverlay').classList.remove('open');
  document.getElementById('shieldBubble').setAttribute('opacity', '0');
  
  const rocketGroup = document.getElementById('rocketGroup');
  rocketGroup.classList.remove('rocket-shake', 'rocket-launch-anim');
  rocketGroup.style.transform = '';
  
  document.getElementById('rocketFlames').setAttribute('opacity', '0');
  document.getElementById('rocketFlames2').setAttribute('opacity', '0');
  
  stopConfetti();
  
  // Highlight active controls
  document.querySelectorAll('#gradeScroll .category-pill').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.grade) === grade);
  });
  
  // Toggle visibility of the Custom pill if custom words exist
  const customCount = wordDatabase.filter(w => w.category === 'custom').length;
  const customPill = document.getElementById('customCategoryPill');
  if (customCount > 0) {
    customPill.classList.remove('hide');
  } else {
    customPill.classList.add('hide');
    if (category === 'custom') {
      category = 'animals';
      document.querySelectorAll('.category-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.category === 'animals');
      });
    }
  }

  const list = getActiveWordList();
  
  if (list.length === 0) {
    if (category === 'custom') {
      document.getElementById('wordDisplay').innerHTML = '<div class="empty-table-text" style="font-size: 1.1rem; color: var(--text-secondary);">No custom words in Grade ' + grade + '! Add some or move them here in the Parent Dashboard.</div>';
      document.getElementById('hintText').textContent = 'Please add/move custom words to Grade ' + grade + ' in Settings.';
      document.getElementById('virtualKeyboard').innerHTML = '';
      return;
    } else {
      document.getElementById('wordDisplay').innerHTML = '<div class="empty-table-text" style="font-size: 1.1rem; color: var(--text-secondary);">No words in this grade yet. You can move default words here in the Admin tab!</div>';
      document.getElementById('hintText').textContent = 'Move words into this grade level using the Dashboard.';
      document.getElementById('virtualKeyboard').innerHTML = '';
      return;
    }
  }
  
  let pick = list[Math.floor(Math.random() * list.length)];
  currentWordObj = pick;
  currentWord = pick.word.toLowerCase().trim();
  
  renderWordBlanks();
  renderKeyboard();
  updateSVG();
  
  document.getElementById('hintPanel').classList.remove('revealed');
  document.getElementById('hintText').textContent = 'Click "Get Hint" to read a clue.';
  
  document.getElementById('starCount').textContent = stars;
  document.getElementById('streakCount').textContent = streak;

  if (settings.autoPlaySpeech) {
    setTimeout(() => {
      speakText(`Spell the word: ${currentWord}`);
    }, 450);
  }
}

function renderWordBlanks() {
  const display = document.getElementById('wordDisplay');
  display.innerHTML = '';
  
  for (let i = 0; i < currentWord.length; i++) {
    const char = currentWord[i];
    const blank = document.createElement('span');
    blank.classList.add('letter-blank');
    
    if (guessedLetters.has(char) || !/^[a-z]$/i.test(char)) {
      blank.textContent = char;
      blank.classList.add('revealed');
    } else {
      blank.textContent = '';
    }
    
    display.appendChild(blank);
  }
}

function renderKeyboard() {
  const keyboard = document.getElementById('virtualKeyboard');
  keyboard.innerHTML = '';
  
  const layout = [
    'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p',
    'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l',
    'z', 'x', 'c', 'v', 'b', 'n', 'm'
  ];
  
  layout.forEach(letter => {
    const key = document.createElement('button');
    key.classList.add('keyboard-key');
    key.textContent = letter.toUpperCase();
    key.dataset.letter = letter;
    
    if (guessedLetters.has(letter)) {
      if (currentWord.includes(letter)) {
        key.classList.add('correct');
      } else {
        key.classList.add('incorrect');
      }
      key.disabled = true;
    }
    
    key.addEventListener('click', () => handleGuess(letter));
    keyboard.appendChild(key);
  });
}

function handleGuess(letter) {
  if (guessedLetters.has(letter) || remainingAttempts <= 0 || !currentWord) return;
  
  guessedLetters.add(letter);
  
  const key = document.querySelector(`.keyboard-key[data-letter="${letter}"]`);
  if (key) {
    key.disabled = true;
  }
  
  if (currentWord.includes(letter)) {
    if (key) key.classList.add('correct');
    playSound('correct');
    speakText(letter);
    renderWordBlanks();
    
    const won = [...currentWord].every(char => !/^[a-z]$/i.test(char) || guessedLetters.has(char));
    if (won) {
      handleWin();
    }
  } else {
    if (key) key.classList.add('incorrect');
    playSound('incorrect');
    
    remainingAttempts--;
    updateSVG();
    
    const shield = document.getElementById('shieldBubble');
    shield.setAttribute('opacity', '0.8');
    setTimeout(() => {
      if (remainingAttempts > 0) {
        shield.setAttribute('opacity', '0');
      }
    }, 250);
    
    document.body.classList.add('shake-screen');
    setTimeout(() => document.body.classList.remove('shake-screen'), 400);
    
    if (remainingAttempts <= 0) {
      handleLose();
    }
  }
}

function updateSVG() {
  const fuelCells = document.getElementById('fuelCells');
  fuelCells.innerHTML = '';
  for (let i = 1; i <= 6; i++) {
    const cell = document.createElement('div');
    cell.classList.add('fuel-cell');
    if (i <= remainingAttempts) {
      cell.classList.add('filled');
    } else {
      cell.classList.add('spent');
    }
    fuelCells.appendChild(cell);
  }
  
  const lost = 6 - remainingAttempts;
  document.getElementById('meteor1').setAttribute('opacity', lost >= 1 ? (lost >= 3 ? '0.9' : '0.4') : '0');
  document.getElementById('meteor2').setAttribute('opacity', lost >= 3 ? (lost >= 5 ? '0.9' : '0.4') : '0');
  document.getElementById('meteor3').setAttribute('opacity', lost >= 5 ? '0.9' : '0');
  
  const shield = document.getElementById('shieldBubble');
  if (remainingAttempts === 1) {
    shield.setAttribute('stroke', '#ff007f');
    shield.setAttribute('opacity', '0.4');
  } else if (remainingAttempts === 0) {
    shield.setAttribute('opacity', '0');
  } else {
    shield.setAttribute('stroke', '#00f2fe');
  }
}

function handleWin() {
  streak++;
  const starGain = 5 + Math.min(streak, 5);
  stars += starGain;
  
  safeStorage.setItem('ssq_stars', stars);
  safeStorage.setItem('ssq_streak', streak);
  
  playSound('win');
  startConfetti();
  
  const rocketGroup = document.getElementById('rocketGroup');
  document.getElementById('rocketFlames').setAttribute('opacity', '1');
  document.getElementById('rocketFlames2').setAttribute('opacity', '1');
  
  rocketGroup.classList.add('rocket-shake');
  speakText(`Outstanding! You spelled ${currentWord} correctly!`);
  
  setTimeout(() => {
    rocketGroup.classList.remove('rocket-shake');
    rocketGroup.classList.add('rocket-launch-anim');
  }, 1000);
  
  setTimeout(() => {
    showEndGameModal(true, starGain);
  }, 2200);
}

function handleLose() {
  streak = 0;
  safeStorage.setItem('ssq_streak', streak);
  playSound('lose');
  speakText(`Good try, Cadet. The word was ${currentWord}. Let's try spelling it together!`);
  showEndGameModal(false, 0);
}

function showEndGameModal(isWin, starsEarned) {
  const overlay = document.getElementById('endGameOverlay');
  const modal = document.getElementById('endGameModal');
  const emoji = document.getElementById('endGameEmoji');
  const title = document.getElementById('endGameTitle');
  const wordVal = document.getElementById('endGameWordVal');
  const def = document.getElementById('endGameWordDefinition');
  const starMessage = document.getElementById('starEarnMessage');
  
  modal.className = 'end-game-modal card ' + (isWin ? 'win' : 'lose');
  emoji.textContent = isWin ? '🚀' : '🛸';
  title.textContent = isWin ? 'SUCCESSFUL TAKEOFF!' : 'LAUNCH DELAYED';
  wordVal.textContent = currentWord.toUpperCase();
  def.textContent = currentWordObj.hint || 'Spelling word.';
  
  if (isWin) {
    starMessage.style.display = 'block';
    starMessage.innerHTML = `You earned <span class="stars-earned-num">⭐ +${starsEarned} Stars</span>!`;
  } else {
    starMessage.style.display = 'none';
  }
  
  overlay.classList.add('open');
}

window.addEventListener('keyup', (e) => {
  const settingsModal = document.getElementById('settingsModal');
  const endGameOverlay = document.getElementById('endGameOverlay');
  
  if (settingsModal.classList.contains('open') || endGameOverlay.classList.contains('open')) {
    return;
  }
  
  // Ignore key input if active element is an input fields
  if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'SELECT') {
    return;
  }
  
  const letter = e.key.toLowerCase();
  if (/^[a-z]$/.test(letter)) {
    handleGuess(letter);
  }
});

// Settings Modal & Word manager
function toggleSettingsModal(open) {
  playSound('click');
  const modal = document.getElementById('settingsModal');
  if (open) {
    modal.classList.add('open');
    
    // Set first tab active
    document.querySelectorAll('.tab-link').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    document.querySelector('.tab-link[data-tab="tab-settings"]').classList.add('active');
    document.getElementById('tab-settings').classList.add('active');
    
    renderCustomWordsTable();
  } else {
    modal.classList.remove('open');
  }
}

// Render Custom Word table (Tab 2)
function renderCustomWordsTable() {
  const tbody = document.getElementById('customWordsTableBody');
  tbody.innerHTML = '';
  
  const customList = wordDatabase.filter(w => w.category === 'custom');
  
  if (customList.length === 0) {
    tbody.innerHTML = `<tr><td colspan="3" class="empty-table-text">No custom words added yet. Add some above!</td></tr>`;
    document.getElementById('customCategoryPill').classList.add('hide');
    return;
  }
  
  document.getElementById('customCategoryPill').classList.remove('hide');
  
  customList.forEach((wordObj) => {
    const globalIdx = wordDatabase.findIndex(w => w === wordObj);
    const tr = document.createElement('tr');
    
    const tdWord = document.createElement('td');
    tdWord.textContent = wordObj.word.toUpperCase();
    tdWord.style.fontWeight = '600';
    
    const tdHint = document.createElement('td');
    tdHint.textContent = wordObj.hint;
    
    const tdAction = document.createElement('td');
    const delBtn = document.createElement('button');
    delBtn.classList.add('delete-word-btn');
    delBtn.innerHTML = '🗑️';
    delBtn.title = 'Delete word';
    delBtn.addEventListener('click', () => deleteCustomWord(globalIdx));
    tdAction.appendChild(delBtn);
    
    tr.appendChild(tdWord);
    tr.appendChild(tdHint);
    tr.appendChild(tdAction);
    tbody.appendChild(tr);
  });
}

function addCustomWord() {
  const wordInput = document.getElementById('customWordInput');
  const hintInput = document.getElementById('customHintInput');
  
  const rawWord = wordInput.value.trim().toLowerCase();
  const hint = hintInput.value.trim();
  
  if (!/^[a-z]+$/i.test(rawWord)) {
    alert('Please enter letters only for the spelling word.');
    return;
  }
  
  if (rawWord && hint) {
    wordDatabase.push({
      word: rawWord,
      category: 'custom',
      grade: grade, // custom words added under current active grade
      hint: hint
    });
    saveWordDatabase();
    
    wordInput.value = '';
    hintInput.value = '';
    
    renderCustomWordsTable();
    playSound('correct');
  }
}

function deleteCustomWord(globalIdx) {
  playSound('incorrect');
  wordDatabase.splice(globalIdx, 1);
  saveWordDatabase();
  renderCustomWordsTable();
  initGame();
}

function clearAllCustomWords() {
  if (confirm('Are you sure you want to delete all custom spelling words?')) {
    playSound('incorrect');
    wordDatabase = wordDatabase.filter(w => w.category !== 'custom');
    saveWordDatabase();
    renderCustomWordsTable();
    initGame();
  }
}

// Reset entire database to default configuration
function resetDatabase() {
  if (confirm('Are you sure you want to reset the word database? This will restore all default words to their original grade levels and remove custom words.')) {
    playSound('incorrect');
    wordDatabase = typeof DEFAULT_WORDS !== 'undefined' ? JSON.parse(JSON.stringify(DEFAULT_WORDS)) : [];
    saveWordDatabase();
    
    // Hide Custom Category pill
    document.getElementById('customCategoryPill').classList.add('hide');
    if (category === 'custom') {
      category = 'animals';
      document.querySelectorAll('.category-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.category === 'animals');
      });
    }
    
    // Re-render open views
    const activeTab = document.querySelector('.tab-link.active').dataset.tab;
    if (activeTab === 'tab-admin') {
      renderAdminTable();
    } else if (activeTab === 'tab-custom') {
      renderCustomWordsTable();
    }
    
    initGame();
  }
}

// Render Administrator Word Bank Table (Tab 3)
function renderAdminTable() {
  const tbody = document.getElementById('adminWordsTableBody');
  tbody.innerHTML = '';
  
  const catFilter = document.getElementById('adminCategoryFilter').value;
  const gradeFilter = document.getElementById('adminGradeFilter').value;
  const searchTxt = document.getElementById('adminSearchInput').value.trim().toLowerCase();
  
  const filtered = wordDatabase.filter(item => {
    if (catFilter !== 'all' && item.category !== catFilter) return false;
    if (gradeFilter !== 'all' && item.grade.toString() !== gradeFilter) return false;
    if (searchTxt && !item.word.toLowerCase().includes(searchTxt) && !item.hint.toLowerCase().includes(searchTxt)) return false;
    return true;
  });
  
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-table-text">No words match the selected filters.</td></tr>`;
    return;
  }
  
  filtered.forEach(wordObj => {
    const globalIdx = wordDatabase.findIndex(w => w === wordObj);
    const tr = document.createElement('tr');
    
    const tdWord = document.createElement('td');
    tdWord.textContent = wordObj.word.toUpperCase();
    tdWord.style.fontWeight = '600';
    
    const tdCategory = document.createElement('td');
    tdCategory.textContent = getCategoryEmoji(wordObj.category) + ' ' + capitalizeFirst(wordObj.category);
    
    const tdClue = document.createElement('td');
    tdClue.textContent = wordObj.hint;
    
    const tdGrade = document.createElement('td');
    const select = document.createElement('select');
    select.classList.add('admin-grade-select');
    for (let g = 1; g <= 8; g++) {
      const opt = document.createElement('option');
      opt.value = g;
      opt.textContent = `Grade ${g}`;
      if (wordObj.grade === g) {
        opt.selected = true;
      }
      select.appendChild(opt);
    }
    select.addEventListener('change', (e) => {
      wordObj.grade = parseInt(e.target.value);
      saveWordDatabase();
      playSound('click');
      if (category === wordObj.category && grade !== wordObj.grade) {
        initGame();
      }
    });
    tdGrade.appendChild(select);
    
    const tdAction = document.createElement('td');
    const delBtn = document.createElement('button');
    delBtn.classList.add('delete-word-btn');
    delBtn.innerHTML = '🗑️';
    delBtn.title = 'Delete word';
    delBtn.addEventListener('click', () => {
      playSound('incorrect');
      wordDatabase.splice(globalIdx, 1);
      saveWordDatabase();
      renderAdminTable();
      initGame();
    });
    tdAction.appendChild(delBtn);
    
    tr.appendChild(tdWord);
    tr.appendChild(tdCategory);
    tr.appendChild(tdClue);
    tr.appendChild(tdGrade);
    tr.appendChild(tdAction);
    tbody.appendChild(tr);
  });
}

function getCategoryEmoji(cat) {
  switch (cat) {
    case 'animals': return '🦁';
    case 'colors': return '🎨';
    case 'fruits': return '🍎';
    case 'school': return '✏️';
    case 'space': return '🌌';
    default: return '⭐';
  }
}

function capitalizeFirst(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function saveSettings() {
  playSound('click');
  
  const speed = parseFloat(document.getElementById('voiceSpeedRange').value);
  const autoSpeech = document.getElementById('autoPlaySpeechCheckbox').checked;
  const sound = document.getElementById('soundEffectsCheckbox').checked;
  
  settings.voiceSpeed = speed;
  settings.autoPlaySpeech = autoSpeech;
  settings.soundEffects = sound;
  
  safeStorage.setItem('ssq_settings_speed', speed);
  safeStorage.setItem('ssq_settings_autospeech', autoSpeech);
  safeStorage.setItem('ssq_settings_sound', sound);
  
  toggleSettingsModal(false);
  initGame();
}

// Bind Page DOM Listeners
function setupApp() {
  // Grade Level Selector Pills
  document.querySelectorAll('#gradeScroll .category-pill').forEach(btn => {
    btn.addEventListener('click', (e) => selectGrade(e.target.dataset.grade));
  });
  
  // Category Pill Selection
  document.querySelectorAll('.category-row .category-pill').forEach(btn => {
    btn.addEventListener('click', (e) => selectCategory(e.target.dataset.category));
  });
  
  // Main Play Panel Buttons
  document.getElementById('pronounceWordBtn').addEventListener('click', () => {
    playSound('click');
    speakText(currentWord);
  });
  
  document.getElementById('getHintBtn').addEventListener('click', () => {
    playSound('click');
    const panel = document.getElementById('hintPanel');
    const text = document.getElementById('hintText');
    
    panel.classList.add('revealed');
    text.textContent = currentWordObj.hint || 'No clues available.';
    speakText(`The clue is: ${text.textContent}`);
  });
  
  // Modal Dashboard Toggles
  document.getElementById('openSettingsBtn').addEventListener('click', () => toggleSettingsModal(true));
  document.getElementById('closeSettingsBtn').addEventListener('click', () => toggleSettingsModal(false));
  document.getElementById('saveSettingsBtn').addEventListener('click', saveSettings);
  document.getElementById('clearAllCustomBtn').addEventListener('click', clearAllCustomWords);
  document.getElementById('resetDbBtn').addEventListener('click', resetDatabase);
  
  // Dashboard Modal Tab links selection
  document.querySelectorAll('.tab-link').forEach(tabBtn => {
    tabBtn.addEventListener('click', (e) => {
      playSound('click');
      const targetTab = e.target.dataset.tab;
      
      document.querySelectorAll('.tab-link').forEach(btn => btn.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      
      e.target.classList.add('active');
      document.getElementById(targetTab).classList.add('active');
      
      if (targetTab === 'tab-admin') {
        renderAdminTable();
      } else if (targetTab === 'tab-custom') {
        renderCustomWordsTable();
      }
    });
  });

  // Admin filter event listeners
  document.getElementById('adminCategoryFilter').addEventListener('change', () => renderAdminTable());
  document.getElementById('adminGradeFilter').addEventListener('change', () => renderAdminTable());
  document.getElementById('adminSearchInput').addEventListener('input', () => renderAdminTable());

  // Settings Form Submit Handler
  document.getElementById('customWordForm').addEventListener('submit', (e) => {
    e.preventDefault();
    addCustomWord();
  });
  
  // Slider values sync indicator
  const speedRange = document.getElementById('voiceSpeedRange');
  const speedVal = document.getElementById('voiceSpeedVal');
  speedRange.value = settings.voiceSpeed;
  speedVal.textContent = settings.voiceSpeed;
  speedRange.addEventListener('input', (e) => {
    speedVal.textContent = parseFloat(e.target.value).toFixed(1);
  });
  
  // Sync checkboxes
  document.getElementById('autoPlaySpeechCheckbox').checked = settings.autoPlaySpeech;
  document.getElementById('soundEffectsCheckbox').checked = settings.soundEffects;

  // Victory Next Word Button
  document.getElementById('nextWordBtn').addEventListener('click', () => {
    playSound('click');
    initGame();
  });

  // Launch initial game loop
  initGame();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupApp);
} else {
  setupApp();
}
