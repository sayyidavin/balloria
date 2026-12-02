const STATE = {
  MENU: "MENU",
  CHARACTER_SELECT: "CHARACTER_SELECT",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  GAME_OVER: "GAME_OVER",
};

const element = (id) => document.getElementById(id);
const bestFormat = new Intl.NumberFormat("en-US");
const helpDialog = element("help-dialog");
const heartIcons = Array.from(element("hearts").children);
const playButtons = Array.from(document.querySelectorAll('[data-action="play"]'));
const touchButtons = Array.from(document.querySelectorAll("[data-control]"));
const volumeSlider = element("volume-slider");

let gameState = STATE.MENU;
let selected = CHARACTERS.find((character) => character.id === readSaved("character")) || CHARACTERS[2];
let highScore = validScore(Number(readSaved("high-score")));
const characterBests = readCharacterBests();
let muted = readSaved("mute") === "1";
let volume = Math.min(100, Math.max(0, Number(readSaved("volume") ?? volumeSlider.value) || 0));
let assetsReady = false;
let run = null;
const slideKeys = new Set(["ShiftLeft", "ShiftRight", "ArrowDown"]);
const heldSlideKeys = new Set();
const slidePointers = new Set();

// File lokal atau mode privat dapat membatasi akses penyimpanan.
function readSaved(key) {
  try {
    const current = localStorage.getItem("balloria:" + key);
    if (current !== null) return current;

    // Salin data lama saat pertama kali dibaca setelah pergantian nama.
    const previous = localStorage.getItem("goalbound:" + key);
    if (previous !== null) writeSaved(key, previous);
    return previous;
  } catch {
    return null;
  }
}

function writeSaved(key, value) {
  try {
    localStorage.setItem("balloria:" + key, value);
  } catch {
    // Game tetap dapat dimainkan ketika penyimpanan browser dibatasi.
  }
}

function validScore(value) {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

function readCharacterBests() {
  let saved;
  try {
    saved = JSON.parse(readSaved("character-bests"));
  } catch {
    // Rekor global dan pengaturan lain disimpan terpisah dari objek ini.
  }
  return Object.fromEntries(CHARACTERS.map(({ id }) => [id, validScore(saved?.[id])]));
}

function showBestScores() {
  element("home-best").textContent = bestFormat.format(highScore);
  const personal = bestFormat.format(characterBests[selected.id]);
  element("home-character-best").textContent = personal;
  element("detail-best").textContent = personal;
}

function makeRoster(container) {
  for (const character of CHARACTERS) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "roster-card";
    card.dataset.character = character.id;
    card.style.setProperty("--accent", character.accent);
    card.innerHTML =
      '<img src="assets/portraits/' + character.id + '.webp" alt="">' +
      '<span class="selected-mark" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span>' +
      '<span class="card-caption"><strong class="card-name">' + character.name + '</strong>' +
      '<span class="card-title">' + character.title + '</span></span>';
    container.append(card);
  }
}

// Simpan ilustrasi yang sudah dimuat agar transisi tetap halus saat pilihan berganti cepat.
async function showChampionArt(id, src, currentId) {
  const current = element(currentId);
  const figure = current.parentElement;
  if (current.getAttribute("src") === src) return;
  let image = figure.querySelector('[src="' + src + '"]');
  if (!image) {
    image = new Image();
    image.alt = "";
    image.src = src;
    figure.append(image);
  }
  try {
    await image.decode();
  } catch {
    return;
  }
  if (selected.id === id) {
    element(currentId).removeAttribute("id");
    image.id = currentId;
  }
}

function syncCharacter() {
  for (const card of document.querySelectorAll("[data-character]")) {
    card.setAttribute("aria-pressed", String(card.dataset.character === selected.id));
  }
  const portrait = "assets/portraits/" + selected.id + ".webp";
  const preview = "assets/champions/" + selected.id + ".webp";
  showChampionArt(selected.id, preview, "home-character");
  showChampionArt(selected.id, preview, "detail-art");
  showBestScores();
  element("home-screen").style.setProperty("--champion-color", selected.color);
  element("home-character-name").textContent = selected.name;
  element("home-character-title").textContent = selected.title;
  element("home-skill-name").textContent = selected.skill;
  element("home-skill").title = selected.description;
  const skillIcon = "#i-" + selected.icon;
  for (const id of ["home-skill-icon", "detail-skill-icon", "active-skill-icon", "touch-skill-icon"]) {
    element(id).setAttribute("href", skillIcon);
  }
  element("skill-indicator").title = selected.description;
  element("hud-portrait").src = portrait;
  const isMessi = selected.id === "messi";
  const name = isMessi ? selected.name + " — " + selected.title : selected.name;
  element("hud-portrait").alt = isMessi ? name : "";
  element("final-portrait").src = portrait;
  element("final-character").textContent = name;
  const detail = element("character-detail");
  detail.style.setProperty("--accent", selected.accent);
  detail.classList.toggle("has-bio", Boolean(selected.bio));
  element("detail-title").textContent = selected.title;
  element("detail-name").textContent = selected.name;
  const bio = element("detail-bio");
  bio.textContent = selected.bio ?? "";
  bio.hidden = !selected.bio;
  element("detail-skill").textContent = selected.skill;
  element("detail-description").textContent = selected.description;
  element("detail-play").textContent = "Play as " + selected.name;
}

function updateSoundUI() {
  const icon = muted ? "#i-muted" : "#i-sound";
  for (const id of ["sound-icon", "hud-sound-icon"]) element(id).setAttribute("href", icon);
  for (const id of ["sound-button", "hud-sound-button"]) {
    element(id).setAttribute("aria-pressed", String(!muted));
    element(id).title = muted ? "Turn sound on" : "Mute sound";
  }
  updatePreviewButton();
  volumeSlider.value = volume;
  volumeSlider.title = "Volume " + volume + "%";
}

function updatePreviewButton() {
  const paused = soundtrack.paused;
  element("preview-label").textContent = paused ? "Preview Music" : "Pause Preview";
  const playing = musicPlaying && !paused;
  const status = muted || volume === 0 ? "Muted" : playing ? "Playing" : "Paused";
  // Selama fade-out, lagu yang terdengar masih milik karakter sebelumnya.
  const audible = playing && CHARACTERS.find(({ id }) => soundtrack.getAttribute("src") === "assets/audio/characters/" + id + ".mp3");
  const artist = audible || selected;
  for (const indicator of document.querySelectorAll(".music-status")) {
    indicator.dataset.status = status;
    indicator.querySelector("[data-track-name]").textContent = artist.name + " — " + artist.title;
    indicator.querySelector(".track-state").textContent = status;
    if (indicator.matches("button")) {
      indicator.setAttribute("aria-label", (paused ? "Play" : "Pause") + " soundtrack · " + artist.name + " · " + status);
    }
  }
}

function toggleFullscreen() {
  const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  change.catch(() => {
    element("fullscreen-button").title = "Fullscreen unavailable";
  });
}

function setState(next) {
  gameState = next;
  const inArena = next === STATE.PLAYING || next === STATE.PAUSED || next === STATE.GAME_OVER;
  const onHome = next === STATE.MENU;
  const choosing = next === STATE.CHARACTER_SELECT;
  element("arena").dataset.view = onHome ? "menu" : choosing ? "selection" : "game";
  document.body.classList.toggle("playing", next === STATE.PLAYING);
  canvas.hidden = !inArena;
  element("home-screen").hidden = !onHome;
  element("character-screen").hidden = !choosing;
  element("game-screen").hidden = !inArena;
  element("touch-controls").hidden = !inArena;
  element("keyboard-guide").hidden = !inArena;
  element("pause-panel").hidden = next !== STATE.PAUSED;
  element("over-panel").hidden = next !== STATE.GAME_OVER;
  element("pause-button").disabled = next !== STATE.PLAYING;
  for (const button of touchButtons) button.disabled = next !== STATE.PLAYING || run.intro > 0;
  element("countdown").hidden = next !== STATE.PLAYING || !(run.intro > 0 || run.elapsed < 0.45);
  for (const [navId, active] of [["nav-home", onHome], ["nav-characters", choosing]]) {
    if (active) element(navId).setAttribute("aria-current", "page");
    else element(navId).removeAttribute("aria-current");
  }
}

function canControl() {
  return gameState === STATE.PLAYING && run.intro === 0 && run.player.hp > 0;
}

function clearHeldInput() {
  heldSlideKeys.clear();
  slidePointers.clear();
  if (run) {
    run.player.jumpBuffer = 0;
    run.player.slideBuffer = 0;
  }
}

function recordScore() {
  if (!run) return "";
  const points = Math.floor(run.score);
  const saved = readCharacterBests();
  for (const { id } of CHARACTERS) characterBests[id] = Math.max(characterBests[id], saved[id]);
  highScore = Math.max(highScore, validScore(Number(readSaved("high-score"))));
  const globalRecord = points > highScore;
  const characterRecord = points > characterBests[run.characterId];
  if (globalRecord) {
    highScore = points;
    writeSaved("high-score", points);
  }
  if (characterRecord) {
    characterBests[run.characterId] = points;
    writeSaved("character-bests", JSON.stringify(characterBests));
  }
  showBestScores();
  if (globalRecord) return "New high score!";
  return characterRecord ? "New character record!" : "";
}

function leaveRun() {
  recordScore();
  clearHeldInput();
  run = null;
  accumulator = 0;
}

function goHome() {
  leaveRun();
  if (gameState !== STATE.MENU && gameState !== STATE.CHARACTER_SELECT) stopSoundtrack();
  setState(STATE.MENU);
  element("home-title").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function openCharacters() {
  const fromRun = run !== null;
  leaveRun();
  setState(STATE.CHARACTER_SELECT);
  playSoundtrack(selected, fromRun);
  element("character-heading").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function chooseCharacter(id) {
  const changed = selected.id !== id;
  selected = CHARACTERS.find((character) => character.id === id);
  writeSaved("character", selected.id);
  syncCharacter();
  playSoundtrack(selected);
  updatePreviewButton();
  if (changed && gameState === STATE.CHARACTER_SELECT && !reducedMotion.matches) {
    const portrait = element("character-detail").querySelector(".detail-content");
    for (const animation of portrait.getAnimations()) animation.cancel();
    portrait.animate([{ opacity: 0.5, transform: "translateX(5px)" }, { opacity: 1, transform: "none" }], {
      duration: 240,
      easing: "ease-out",
    });
  }
}

function startGame() {
  if (!assetsReady || gameState === STATE.PLAYING) return;
  recordScore();
  clearHeldInput();
  enableAudio(muted);
  run = {
    elapsed: 0,
    intro: 3,
    characterId: selected.id,
    distance: 0,
    speed: CONFIG.baseSpeed,
    score: 0,
    collected: 0,
    energy: 0,
    skillTime: 0,
    rhythmBonus: 0,
    dodgeTime: 0,
    guardTime: 0,
    kickTime: 0,
    projectile: null,
    nextPattern: 0,
    nextObstacle: null,
    nextObstacleAt: 0,
    nextDust: 0,
    nextSpark: 0,
    nextHud: 0,
    defeatTime: 0,
    obstacles: [],
    footballs: [],
    particles: [],
    points: [],
    player: {
      x: CONFIG.playerX,
      y: CONFIG.floor,
      velocity: 0,
      hp: CONFIG.maxHealth,
      invulnerable: 0,
      hurtTime: 0,
      slideTime: 0,
      slideBuffer: 0,
      slideHeld: false,
      slideLocked: false,
      sliding: false,
      jumpBuffer: 0,
      landingTime: 0,
      animation: "idle",
      animationTime: 0,
      runPhase: 0,
    },
  };

  accumulator = 0;
  setState(STATE.PLAYING);
  showCountdown("3");
  playSoundtrack(selected);
  updateHud();
  drawScene(run, selected);
  element("arena").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function pauseGame() {
  if (gameState !== STATE.PLAYING) return;
  clearHeldInput();
  pauseSoundtrack();
  setState(STATE.PAUSED);
  element("pause-panel").querySelector('[data-action="resume"]').focus({ preventScroll: true });
}

function resumeGame() {
  if (gameState !== STATE.PAUSED) return;
  enableAudio(muted);
  accumulator = 0;
  setState(STATE.PLAYING);
  playSoundtrack(selected);
  element("arena").focus({ preventScroll: true });
}

function resetSkillEffects() {
  run.skillTime = 0;
  run.rhythmBonus = 0;
  run.dodgeTime = 0;
  run.guardTime = 0;
  run.kickTime = 0;
  run.projectile = null;
  run.speed = normalRunSpeed();
}

function finishGame() {
  resetSkillEffects();
  updateHud();
  const record = recordScore();
  element("new-best").hidden = !record;
  element("record-message").textContent = record;
  element("final-character-best").textContent = bestFormat.format(characterBests[run.characterId]);
  clearHeldInput();
  element("final-score").textContent = bestFormat.format(Math.floor(run.score));
  element("final-best").textContent = bestFormat.format(highScore);
  element("final-balls").textContent = bestFormat.format(run.collected);
  element("final-distance").textContent = bestFormat.format(Math.floor(run.distance / CONFIG.pixelsPerMeter)) + " m";
  setState(STATE.GAME_OVER);
  fadeSoundtrack();
  element("over-panel").querySelector('[data-action="play"]').focus({ preventScroll: true });
  sound("over");
}

function launchJump(velocity) {
  const player = run.player;
  player.velocity = -velocity;
  player.slideTime = 0;
  player.slideLocked = false;
  player.sliding = false;
  player.jumpBuffer = 0;
  player.landingTime = 0;
}

function isAirborne(player) {
  return player.y < CONFIG.floor || player.velocity < 0;
}

function jump() {
  if (!canControl()) return;
  const player = run.player;
  if (isAirborne(player) || player.slideLocked) {
    player.jumpBuffer = CONFIG.jumpBuffer;
    return;
  }
  launchJump(CONFIG.jumpVelocity);
  sound("jump");
}

function beginSlide(player) {
  player.slideTime = CONFIG.slideDuration;
  player.slideBuffer = 0;
  player.landingTime = 0;
  player.sliding = true;
}

function slide() {
  if (!canControl()) return;
  const player = run.player;
  if (isAirborne(player)) {
    player.slideBuffer = CONFIG.slideBuffer;
    return;
  }
  beginSlide(player);
}

function activeAbility(ability) {
  return run.skillTime > 0 && selected.ability === ability;
}

function skillIsActive() {
  return run.skillTime > 0 || run.projectile !== null;
}

function normalRunSpeed() {
  return Math.min(CONFIG.maxSpeed, CONFIG.baseSpeed + CONFIG.acceleration * run.elapsed);
}

function scoreMultiplier() {
  return activeAbility("rhythm") ? selected.scoreMultiplier : 1;
}

function speedWithSkill() {
  const speed = normalRunSpeed();
  if (activeAbility("sprint")) return speed * CONFIG.sprintMultiplier;
  if (!activeAbility("rhythm")) return speed;

  // Bonus tetap memakai kecepatan saat aktivasi. Hanya transisinya yang berubah.
  const elapsed = selected.duration - run.skillTime;
  const mix = Math.min(1, elapsed / selected.speedRamp, run.skillTime / selected.speedRamp);
  return speed + run.rhythmBonus * mix * mix * (3 - 2 * mix);
}

function activateSkill() {
  if (!canControl() || run.energy < CONFIG.maxEnergy || skillIsActive()) return;
  const player = run.player;
  // Satu aktivasi memakai seluruh energi. Efek dan timer berjalan di simulasi.
  run.energy = 0;
  run.skillTime = selected.duration ?? 0;
  run.nextSpark = run.elapsed;
  if (selected.ability === "rhythm") {
    run.rhythmBonus = normalRunSpeed() * selected.speedBonus;
  } else if (selected.ability === "strike") {
    run.projectile = { x: player.x + 32, y: player.y - 22 };
    run.kickTime = selected.kickDuration;
  }
  if (selected.ability !== "dribble") burst(player.x, player.y - 62, selected.color, 14, "star");
  sound("skill");
  updateHud();
}

function scheduleNextObstacle(previous) {
  const next = chooseObstacle(run.nextPattern, previous);
  const pace = CONFIG.spawn;
  const opening = run.nextPattern < OPENING_OBSTACLES.length;
  const jumpTime = 2 * CONFIG.jumpVelocity / CONFIG.gravity;
  const recovery = previous.clearance ? CONFIG.slideDuration : jumpTime + CONFIG.landingDuration;
  const reaction = opening ? pace.openingReaction : pace.reaction;
  const speed = normalRunSpeed();
  // Sisakan waktu untuk mendarat dan bereaksi, termasuk saat Royal Sprint diaktifkan.
  const wait = Math.max(recovery + reaction, (recovery + pace.sprintReaction) * CONFIG.sprintMultiplier);
  const opponent = OPPONENTS[next.id];
  const spawnX = CONFIG.width + pace.margin;
  let approach = 0;
  if (opponent) {
    const approachSpeed = opponent.poses.run.speed;
    const approachTime = (spawnX + next.width / 2 - CONFIG.playerX) / (speed + approachSpeed);
    approach = approachSpeed * Math.max(0, approachTime - opponent.warningAt) +
      (opponent.poses.slide?.speed ?? 0) * opponent.warningAt;
  }
  const extraRecovery = OPPONENTS[previous.id] ? pace.opponentRecovery : 0;
  const distance = previous.width + next.width / 2 +
    speed * (wait + extraRecovery + Math.random() * pace.variation) + approach;
  run.nextObstacle = next;
  run.nextObstacleAt = run.distance + previous.x + distance - spawnX;
}

function spawnFootball(x, y, id = "normal", opponent = null) {
  run.footballs.push({ x, y, id, bob: Math.random() * Math.PI * 2, collected: false, opponent });
}

function chooseObstacle(pattern, previous) {
  const opening = OBSTACLES.find((design) => design.id === OPENING_OBSTACLES[pattern]);
  if (opening) return opening;
  const followsOpponent = Boolean(OPPONENTS[previous?.id]);
  const pool = OBSTACLES.filter((design) => {
    if (OPPONENTS[design.id]) return !followsOpponent && !previous?.clearance;
    return !followsOpponent || !design.clearance;
  });
  return pool[Math.floor(Math.random() * pool.length)];
}

function spawnObstacle(x, design = chooseObstacle(run.nextPattern, run.obstacles.at(-1))) {
  const pattern = run.nextPattern++;
  const obstacle = {
    ...design,
    x,
    y: CONFIG.floor - design.height - design.clearance,
    handled: false,
  };
  const opponent = OPPONENTS[design.id] ? obstacle : null;
  if (opponent) {
    opponent.pose = "run";
    opponent.poseTime = 0;
    opponent.nextDustAt = 0;
    opponent.extraTravel = 0;
  }
  run.obstacles.push(obstacle);

  // Bola mengikuti jalur lompatan, atau membimbing pemain melewati bawah banner.
  const offsets = [-86, -29, 28, 86, 143];
  const heights = design.clearance ? [45, 28, 24, 25, 37] : [78, 128, 166, 125, 71];
  for (let i = 0; i < offsets.length; i++) {
    const golden = pattern % 4 === 3 && i === 2;
    const height = heights[i] + (golden && !design.clearance ? 35 : 0);
    const anchor = x + design.width / 2;
    spawnFootball(anchor + offsets[i], CONFIG.floor - height, golden ? "golden" : "normal", opponent);
  }
  return obstacle;
}

function playerBox(pose) {
  const player = run.player;
  const stance = pose ?? (player.sliding ? "slide" : isAirborne(player) ? "air" : "upright");
  const [left, top, width, height] = PLAYER_BOXES[stance];
  return { x: player.x + left, y: player.y + top, width, height };
}

// Batas sprite dan aksesori dekoratif tidak dihitung sebagai tabrakan.
function obstacleBox(obstacle) {
  const opponent = OPPONENTS[obstacle.id];
  if (opponent) {
    const [left, top, width, height] = opponent.poses[obstacle.pose].box;
    return { x: obstacle.x + obstacle.width / 2 + left, y: CONFIG.floor + top, width, height };
  }
  const [left, top, right, bottom] = obstacle.inset;
  return {
    x: obstacle.x + left,
    y: obstacle.y + top,
    width: obstacle.width - left - right,
    height: obstacle.height - top - bottom,
  };
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x &&
    a.y < b.y + b.height && a.y + a.height > b.y;
}

function hitObstacle(obstacle, body, hazard) {
  obstacle.handled = true;
  const player = run.player;
  if (activeAbility("dribble")) {
    run.skillTime = 0;
    run.dodgeTime = selected.dodgeDuration;
    run.points.push({ x: player.x + 58, y: player.y - 116, label: "GOAT DODGE!", color: "#ffe196", life: 0.9 });
    updateHud();
    return;
  }
  const blocking = activeAbility("guard");
  if (!blocking && (player.invulnerable > 0 || activeAbility("sprint"))) return;
  // Umpan balik muncul di bagian tubuh yang benar-benar bertemu rintangan.
  const x = (Math.max(body.x, hazard.x) + Math.min(body.x + body.width, hazard.x + hazard.width)) / 2;
  const y = (Math.max(body.y, hazard.y) + Math.min(body.y + body.height, hazard.y + hazard.height)) / 2;
  if (blocking) {
    run.guardTime = 0.28;
    burst(x, y, "#c2eeff", 5, "star");
    burst(x, y, "#ffdf88", 3, "star");
    return;
  }

  player.hp -= 1;
  player.invulnerable = CONFIG.immunity;
  player.hurtTime = CONFIG.hurtDuration;
  burst(x, y, "#ffb686", 9, "star");
  sound("hurt");
  if (player.hp === 0) {
    run.defeatTime = 0.36;
    resetSkillEffects();
  }
  updateHud();
}

function collectFootball(football) {
  football.collected = true;
  const reward = FOOTBALLS[football.id];
  const points = reward.points * scoreMultiplier();
  const golden = football.id === "golden";
  const color = golden ? "#ffcf67" : "#fff2cc";
  run.score += points;
  run.collected += 1;
  run.energy = Math.min(CONFIG.maxEnergy, run.energy + reward.energy);
  run.points.push({ x: football.x, y: footballY(football, run.elapsed) - 10, label: "+" + points, color, life: 0.7, pickup: true });
  burst(football.x, footballY(football, run.elapsed), color, golden ? 13 : 7, "star");
  sound(golden ? "gold" : "pickup");
  updateHud();
}

function ageInputBuffers(dt) {
  run.player.jumpBuffer = Math.max(0, run.player.jumpBuffer - dt);
  run.player.slideBuffer = Math.max(0, run.player.slideBuffer - dt);
}

function updatePlayer(dt, travel) {
  const player = run.player;
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.hurtTime = Math.max(0, player.hurtTime - dt);
  player.landingTime = Math.max(0, player.landingTime - dt);
  player.slideTime = Math.max(0, player.slideTime - dt);
  player.slideHeld = heldSlideKeys.size > 0 || slidePointers.size > 0;

  const wasAirborne = isAirborne(player);
  if (wasAirborne) {
    player.velocity += CONFIG.gravity * dt;
    player.y = Math.min(CONFIG.floor, player.y + player.velocity * dt);
    if (player.y === CONFIG.floor) {
      player.velocity = 0;
      player.landingTime = CONFIG.landingDuration;
    }
  }

  const grounded = !isAirborne(player);
  // Perhitungkan gerak banner pada tick ini agar slide yang sudah dimulai bisa selesai.
  player.slideLocked = grounded && player.sliding && run.obstacles.some((obstacle) => {
    if (!obstacle.clearance || obstacle.handled) return false;
    const banner = obstacleBox(obstacle);
    const slide = playerBox("slide");
    return banner.x - travel < slide.x + slide.width && banner.x + banner.width > slide.x;
  });
  if (grounded && !player.slideLocked && player.jumpBuffer > 0) jump();
  const canSlide = grounded && player.velocity >= 0;
  if (canSlide && (player.slideBuffer > 0 || (wasAirborne && player.slideHeld))) beginSlide(player);
  player.sliding = canSlide && (player.slideHeld || player.slideLocked || player.slideTime > 0);
  ageInputBuffers(dt);
}

function updateAnimation(dt) {
  const player = run.player;
  let next = "run";
  // Slide tetap rendah saat menyenggol rintangan. Flash dan partikel memberi umpan balik.
  if (player.hp === 0 || (player.hurtTime > 0 && !player.sliding)) next = "hurt";
  else if (isAirborne(player)) next = player.velocity < 0 ? "jump" : "fall";
  else if (player.sliding) next = "slide";
  else if (player.landingTime > 0) next = "landing";
  if (player.animation !== next) {
    // Mulai dari langkah dengan satu kaki menapak ketika kembali berlari.
    if (next === "run") player.runPhase = player.runPhase < 3 ? 1 : 4;
    player.animation = next;
    player.animationTime = 0;
  }
  player.animationTime += dt;
  if (next === "run") {
    // Akumulasi fase langkah, sehingga perubahan kecepatan tidak melompati pose.
    const cadence = ANIMATIONS.run.fps * Math.min(1.6, run.speed / CONFIG.baseSpeed);
    player.runPhase = (player.runPhase + dt * cadence) % ANIMATIONS.run.count;
  }
}

function addParticle(particle) {
  if (run.particles.length >= CONFIG.maxParticles) run.particles.shift();
  run.particles.push(particle);
}

function burst(x, y, color, count, kind) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const force = 38 + Math.random() * 145;
    const life = 0.23 + Math.random() * 0.36;
    addParticle({
      x, y, color, kind, life, total: life, size: 2 + Math.random() * 4,
      vx: Math.cos(angle) * force, vy: Math.sin(angle) * force - 38,
    });
  }
}

function updateParticles(dt) {
  for (const particle of run.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  run.particles = run.particles.filter((particle) => particle.life > 0);
  for (const item of run.points) {
    item.y -= 44 * dt;
    item.life -= dt;
  }
  run.points = run.points.filter((item) => item.life > 0);
}

function updateOpponent(obstacle, opponent, dt) {
  const distance = obstacle.x + obstacle.width / 2 - run.player.x;
  const changePose = (pose) => {
    obstacle.pose = pose;
    obstacle.poseTime = 0;
  };
  if (obstacle.pose === "run" && distance <= (run.speed + opponent.poses.run.speed) * opponent.warningAt) {
    changePose(opponent.nextPose);
  } else if (obstacle.pose === "prepare" && obstacle.poseTime >= opponent.poses.prepare.duration) {
    changePose("slide");
  } else if (obstacle.pose === "slide" && distance < -obstacle.width / 2 - 29) {
    changePose("recover");
  }
  obstacle.poseTime += dt;

  if (obstacle.pose === "slide" && run.elapsed >= obstacle.nextDustAt) {
    const life = 0.32;
    addParticle({
      x: obstacle.x + obstacle.width * 0.73, y: CONFIG.floor - 4, color: "#e8ce9f",
      kind: "dust", life, total: life, size: 2 + Math.random() * 4,
      vx: -run.speed * 0.40 + 28, vy: -19 - Math.random() * 20,
    });
    obstacle.nextDustAt = run.elapsed + 0.055;
  }
  obstacle.extraTravel = opponent.poses[obstacle.pose].speed * dt;
}

function updateStrike(dt) {
  const ball = run.projectile;
  if (!ball) return;
  const radius = selected.projectileRadius;
  const startX = ball.x;
  const travel = selected.projectileSpeed * dt;
  ball.x += travel;

  let target = null;
  let targetBox = null;
  for (const obstacle of run.obstacles) {
    if (obstacle.handled) continue;
    const box = obstacleBox(obstacle);
    if (box.x + box.width <= startX - radius || (targetBox && box.x >= targetBox.x)) continue;
    target = obstacle;
    targetBox = box;
  }

  if (target) {
    // Bola naik atau turun sendiri agar menyentuh hitbox rintangan berikutnya.
    const remaining = Math.max(travel, targetBox.x - radius - startX);
    ball.y += (targetBox.y + targetBox.height / 2 - ball.y) * travel / remaining;
    const path = { x: startX - radius, y: ball.y - radius, width: travel + 2 * radius, height: 2 * radius };
    if (overlaps(path, targetBox)) {
      target.handled = true;
      target.cleared = true;
      target.extraTravel = 0;
      run.projectile = null;
      const impactX = Math.max(targetBox.x, Math.min(ball.x, targetBox.x + targetBox.width));
      burst(impactX, ball.y, "#ffda76", 12, "star");
      burst(impactX, ball.y, "#fff6dd", 8, "dust");
      run.points.push({ x: impactX, y: ball.y - 35, label: "PERFECT STRIKE!", color: "#ffe196", life: 0.9 });
      updateHud();
      return;
    }
  }
  if (ball.x - radius > CONFIG.width) {
    run.projectile = null;
    updateHud();
  }
}

function updateWorld(travel, dt) {
  const player = run.player;
  const box = playerBox();
  // Jangkauan bola tetap ramah meskipun kotak untuk menerima damage lebih kecil.
  const pickup = { x: box.x - 6, y: box.y - 8, width: box.width + 12, height: box.height + 12 };
  for (const obstacle of run.obstacles) {
    const opponent = OPPONENTS[obstacle.id];
    if (opponent) updateOpponent(obstacle, opponent, dt);
    obstacle.x -= travel + (obstacle.extraTravel ?? 0);
  }
  for (const football of run.footballs) {
    football.x -= travel + (football.opponent?.extraTravel ?? 0);
    const reach = FOOTBALLS[football.id].size * 0.79;
    const itemBox = { x: football.x - reach / 2, y: footballY(football, run.elapsed) - reach / 2, width: reach, height: reach };
    if (overlaps(pickup, itemBox)) collectFootball(football);
  }

  updateStrike(dt);
  for (const obstacle of run.obstacles) {
    if (player.hp <= 0 || obstacle.handled) continue;
    const hazard = obstacleBox(obstacle);
    if (overlaps(box, hazard)) hitObstacle(obstacle, box, hazard);
  }
  run.footballs = run.footballs.filter((football) => football.x > -55 && !football.collected);
  run.obstacles = run.obstacles.filter((obstacle) => !obstacle.cleared && obstacle.x + obstacle.width > -60);
}

function updateEffects() {
  const player = run.player;
  if (player.landingTime === CONFIG.landingDuration) {
    burst(player.x - 9, player.y - 5, "#e9d4a4", 4, "dust");
  }
  if (player.y === CONFIG.floor && run.elapsed >= run.nextDust) {
    const life = 0.36 + Math.random() * 0.18;
    addParticle({
      x: player.x - 25, y: CONFIG.floor - 4, color: player.sliding ? "#c7cd82" : "#f4d9a2", kind: "dust",
      life, total: life, size: 3 + Math.random() * 4,
      vx: -run.speed * 0.66, vy: -30 - Math.random() * 22,
    });
    run.nextDust = run.elapsed + (player.sliding ? 0.038 : 0.092);
  }
  if (run.skillTime > 0 && selected.ability !== "dribble" && run.elapsed >= run.nextSpark) {
    const note = selected.ability === "rhythm";
    const life = 0.52;
    addParticle({
      x: player.x - 14 + Math.random() * 34, y: player.y - 27 - Math.random() * 78,
      kind: note ? "note" : "star", color: selected.color, life, total: life,
      size: note ? 8 : 5, vx: -72, vy: -45 - Math.random() * 28,
    });
    run.nextSpark = run.elapsed + 0.115;
  }
}

function updateHud() {
  const score = element("score");
  const scoreText = bestFormat.format(Math.floor(run.score));
  if (score.textContent !== scoreText) score.textContent = scoreText;
  score.classList.toggle("long-score", scoreText.length > 5);
  element("ball-count").textContent = bestFormat.format(run.collected);
  const protectedNow = run.player.invulnerable > 0 && run.player.hp > 0;
  element("hearts").setAttribute("aria-label", run.player.hp + " of 3 hearts" + (protectedNow ? ", briefly protected" : ""));
  element("hud-player").classList.toggle("protected", protectedNow);
  for (let i = 0; i < heartIcons.length; i++) {
    heartIcons[i].classList.toggle("empty", i >= run.player.hp);
  }

  const active = run.player.hp > 0 && skillIsActive();
  const ready = run.energy >= CONFIG.maxEnergy && !active && run.player.hp > 0;
  const energy = element("energy-bar");
  energy.value = run.energy;
  energy.parentElement.dataset.state = active ? "active" : ready ? "ready" : "charging";
  element("energy-number").textContent = run.energy + "%";
  touchButtons[2].classList.toggle("skill-ready", ready);

  const clock = phaseAt(run.elapsed);
  const phase = PHASES[clock.blend >= 0.5 ? clock.phase : clock.previous];
  element("phase-label").textContent = phase.name;
  element("phase-icon").setAttribute("href", "#i-" + phase.icon);

  const indicator = element("skill-indicator");
  let message = selected.skill;
  if (run.intro > 0) message = "Get ready";
  else if (active) {
    if (activeAbility("dribble") && selected.duration - run.skillTime >= DRIBBLE_INTRO) message = "DODGE READY";
    if (activeAbility("rhythm")) message = selected.scoreMultiplier + "×";
  } else if (ready) message = "E — Ready";
  indicator.dataset.state = energy.parentElement.dataset.state;
  element("active-skill-emblem").hidden = run.intro > 0;
  const skillText = element("active-skill-text");
  if (skillText.textContent !== message) skillText.textContent = message;
  const time = element("skill-time");
  const countdown = active && run.skillTime > 0 ? (Math.ceil(run.skillTime * 10) / 10).toFixed(1) + "s" : "";
  if (time.textContent !== countdown) time.textContent = countdown;
}

function showCountdown(label) {
  const countdown = element("countdown");
  countdown.textContent = label;
  countdown.hidden = false;
  countdown.classList.toggle("go", label === "GO!");
  if (!reducedMotion.matches) {
    countdown.animate([{ opacity: 0.65, scale: "1.12" }, { opacity: 1, scale: "1" }], { duration: 180 });
  }
  sound(label === "GO!" ? "go" : "tick");
}

function updateGame(dt) {
  if (run.intro > 0) {
    const beat = Math.ceil(run.intro);
    run.intro = run.intro <= dt + 1e-9 ? 0 : run.intro - dt;
    run.player.animationTime += dt;
    if (run.intro === 0) {
      for (let i = 0; i < 4; i++) spawnFootball(483 + i * 55, CONFIG.floor - 62);
      scheduleNextObstacle(spawnObstacle(1070));
      for (const button of touchButtons) button.disabled = false;
      showCountdown("GO!");
      updateHud();
    } else if (Math.ceil(run.intro) !== beat) {
      showCountdown(String(Math.ceil(run.intro)));
    }
    return;
  }
  if (run.player.hp === 0) {
    run.defeatTime -= dt;
    updateAnimation(dt);
    updateParticles(dt);
    if (run.defeatTime <= 0) finishGame();
    return;
  }

  run.elapsed += dt;
  if (run.elapsed >= 0.45 && run.elapsed - dt < 0.45) element("countdown").hidden = true;
  const previousSkillTime = run.skillTime;
  run.skillTime = run.skillTime <= dt + 1e-9 ? 0 : run.skillTime - dt;
  if (run.skillTime === 0) run.rhythmBonus = 0;
  run.dodgeTime = Math.max(0, run.dodgeTime - dt);
  run.guardTime = Math.max(0, run.guardTime - dt);
  run.kickTime = Math.max(0, run.kickTime - dt);
  run.speed = speedWithSkill();
  const travel = run.speed * dt;
  run.distance += travel;
  // Simpan skor pecahan sepanjang run dan bulatkan hanya untuk tampilan serta rekor.
  run.score += travel / CONFIG.pixelsPerMeter * scoreMultiplier();

  updatePlayer(dt, travel);
  updateWorld(travel, dt);
  if (run.distance >= run.nextObstacleAt) {
    const spawnX = CONFIG.width + CONFIG.spawn.margin;
    const x = spawnX - (run.distance - run.nextObstacleAt);
    scheduleNextObstacle(spawnObstacle(x, run.nextObstacle));
  }
  updateAnimation(dt);
  updateEffects();
  updateParticles(dt);

  if (run.elapsed >= run.nextHud || (previousSkillTime > 0 && run.skillTime === 0)) {
    updateHud();
    run.nextHud = run.elapsed + 0.09;
  }
}

// Hanya ada satu loop. Frame yang lambat tetap dipecah menjadi langkah fisika kecil.
let previousFrame = 0;
let accumulator = 0;

function frame(timestamp) {
  const dt = previousFrame ? Math.min((timestamp - previousFrame) / 1000, CONFIG.maxFrameTime) : 0;
  previousFrame = timestamp;

  if (gameState === STATE.PLAYING) {
    accumulator += dt;
    while (accumulator + 1e-9 >= CONFIG.step && gameState === STATE.PLAYING) {
      updateGame(CONFIG.step);
      accumulator = Math.max(0, accumulator - CONFIG.step);
    }
    drawScene(run, selected);
  }
  requestAnimationFrame(frame);
}

function showHelp() {
  if (gameState === STATE.PLAYING) pauseGame();
  if (!helpDialog.open) helpDialog.showModal();
}

const actions = {
  home: goHome,
  characters: openCharacters,
  help: showHelp,
  "close-help": () => helpDialog.close(),
  play: startGame,
  pause: pauseGame,
  resume: resumeGame,
  fullscreen: toggleFullscreen,
  preview: () => {
    if (soundtrack.paused) playSoundtrack(selected);
    else pauseSoundtrack();
  },
  mute: () => {
    muted = !muted;
    setAudioPreferences(muted, volume / 100);
    writeSaved("mute", muted ? "1" : "0");
    updateSoundUI();
  },
};

document.addEventListener("click", (event) => {
  const character = event.target.closest("[data-character]");
  if (character) {
    chooseCharacter(character.dataset.character);
    enableAudio(muted);
    sound("click");
    return;
  }
  const button = event.target.closest("[data-action]");
  if (button && !button.disabled) {
    actions[button.dataset.action]();
    enableAudio(muted);
    sound("click");
  }
});

volumeSlider.addEventListener("input", () => {
  volume = Number(volumeSlider.value);
  setAudioPreferences(muted, volume / 100);
  writeSaved("volume", volume);
  updateSoundUI();
});

for (const event of ["play", "playing", "waiting", "canplay", "pause", "emptied", "ended", "error"]) {
  soundtrack.addEventListener(event, () => {
    if (event === "playing") musicPlaying = true;
    else if (event !== "canplay" && event !== "play") musicPlaying = false;
    updatePreviewButton();
  });
}

document.addEventListener("fullscreenchange", () => {
  const active = Boolean(document.fullscreenElement);
  element("fullscreen-button").setAttribute("aria-pressed", String(active));
  element("fullscreen-button").title = active ? "Exit fullscreen" : "Fullscreen";
  element("fullscreen-icon").setAttribute("href", active ? "#i-collapse" : "#i-expand");
});

window.addEventListener("keydown", (event) => {
  if (helpDialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
  const key = event.code;
  if (key === "Escape") {
    if (gameState === STATE.PLAYING && !event.repeat) pauseGame();
    else if (gameState === STATE.PAUSED && !event.repeat) resumeGame();
    else if (gameState === STATE.CHARACTER_SELECT) goHome();
    return;
  }

  if (key === "Enter" && !event.repeat && !(event.target instanceof HTMLButtonElement)) {
    if (gameState === STATE.MENU || gameState === STATE.CHARACTER_SELECT || gameState === STATE.GAME_OVER) {
      event.preventDefault();
      startGame();
    }
    return;
  }

  if (!canControl()) return;
  const isSlideKey = slideKeys.has(key);
  if (!isSlideKey && !["Space", "ArrowUp", "KeyE"].includes(key)) return;
  if (key === "Space" && event.target instanceof HTMLButtonElement) return;
  event.preventDefault();
  if (event.repeat) return;
  if (key === "Space" || key === "ArrowUp") jump();
  if (isSlideKey) {
    const wasHeld = heldSlideKeys.size > 0 || slidePointers.size > 0;
    heldSlideKeys.add(key);
    if (!wasHeld) slide();
  }
  if (key === "KeyE") activateSkill();
});

window.addEventListener("keyup", (event) => {
  heldSlideKeys.delete(event.code);
});

const controls = { jump, slide, skill: activateSkill };
for (const button of touchButtons) {
  const control = button.dataset.control;
  button.addEventListener("pointerdown", (event) => {
    if (!canControl() || event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    if (control === "slide") {
      const wasHeld = slidePointers.size > 0 || heldSlideKeys.size > 0;
      slidePointers.add(event.pointerId);
      if (wasHeld) return;
    }
    controls[control]();
  });

  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(event, (pointer) => slidePointers.delete(pointer.pointerId));
  }
  button.addEventListener("click", (event) => {
    if (event.detail === 0) controls[control]();
  });
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  if (gameState === STATE.CHARACTER_SELECT || gameState === STATE.MENU) pauseSoundtrack();
  pauseGame();
});
window.addEventListener("blur", clearHeldInput);
window.addEventListener("pagehide", () => {
  recordScore();
  stopSoundtrack();
});

makeRoster(element("home-roster"));
makeRoster(element("character-roster"));
syncCharacter();
setAudioPreferences(muted, volume / 100);
updateSoundUI();
element("fullscreen-button").hidden = !document.fullscreenEnabled;
setState(STATE.MENU);

loadArt().then(() => {
  assetsReady = true;
  for (const button of playButtons) button.disabled = false;
}).catch((error) => {
  console.error(error);
  const message = element("load-message");
  message.textContent = "BALLORIA could not load its game art. Extract the full ZIP and reopen index.html.";
  message.hidden = false;
});
requestAnimationFrame(frame);
