// Renderer Canvas. Simulasi dan input berada di game.js.
const canvas = document.querySelector("#game-canvas");
const ctx = canvas.getContext("2d", { alpha: false });
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const art = {};
const skyGradients = [];
const roofTop = 115;
const standsTop = 226;
const fieldTop = 456;
const turfTop = CONFIG.floor - 10;
const cloudLayout = [
  { x: 28, y: 90, width: 238, image: 0 },
  { x: 390, y: 133, width: 192, image: 1 },
  { x: 967, y: 66, width: 280, image: 2 },
  { x: 1480, y: 122, width: 238, image: 1 },
];
const cloudPeriod = 1890;
const stars = Array.from({ length: 64 }, (_, i) => ({
  x: (77 + i * 161.27) % CONFIG.width,
  y: 11 + (i * i * 7.13) % 266,
  radius: 0.55 + (i % 5) * 0.19,
}));

function loadImage(name, path) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      art[name] = image;
      resolve();
    };
    image.onerror = () => reject(new Error("Could not load " + path));
    image.src = "assets/" + path;
  });
}

function loadArt() {
  const images = [];
  for (const character of CHARACTERS) {
    images.push(loadImage(character.id, "characters/" + character.id + ".webp"));
  }
  images.push(loadImage("goat-spirit", "effects/goat-spirit.webp"));
  for (const obstacle of OBSTACLES) {
    const folder = OPPONENTS[obstacle.id] ? "obstacles/defenders/" : "obstacles/";
    images.push(loadImage(obstacle.id, folder + obstacle.id + ".webp"));
  }
  for (const id of Object.keys(FOOTBALLS)) {
    images.push(loadImage(id, "collectibles/" + id + ".webp"));
  }
  for (const phase of PHASES) {
    const gradient = ctx.createLinearGradient(0, 0, 0, 410);
    gradient.addColorStop(0, phase.sky[0]);
    gradient.addColorStop(0.52, phase.sky[1]);
    gradient.addColorStop(1, phase.sky[2]);
    skyGradients.push(gradient);
    for (const layer of ["roof", "stadium", "field", "turf", "cloud-0", "cloud-1", "cloud-2"]) {
      const name = layer + "-" + phase.id;
      images.push(loadImage(name, "backgrounds/" + name + ".webp"));
    }
  }
  return Promise.all(images);
}

function phaseAt(elapsed) {
  const interval = Math.floor(elapsed / CONFIG.phaseDuration);
  const phase = interval % PHASES.length;
  const previous = (phase + PHASES.length - 1) % PHASES.length;
  const fade = interval === 0 ? 1 : Math.min(1, (elapsed % CONFIG.phaseDuration) / CONFIG.phaseFade);
  // Transisi halus dengan laju nol di awal dan akhir.
  return { phase, previous, blend: fade * fade * (3 - 2 * fade) };
}

function wrap(value, width) {
  return ((value % width) + width) % width;
}

function drawSky(phase, opacity, distance, elapsed) {
  if (opacity <= 0) return;
  ctx.globalAlpha = opacity;
  ctx.fillStyle = skyGradients[phase];
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  if (phase === 2) {
    for (let i = 0; i < stars.length; i++) {
      const star = stars[i];
      ctx.globalAlpha = opacity * (0.55 + Math.sin(elapsed * 1.4 + i) * 0.25);
      ctx.fillStyle = "#dfecff";
      ctx.beginPath();
      ctx.arc(wrap(star.x - distance * 0.016, CONFIG.width), star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.globalAlpha = opacity;
  const x = (phase === 0 ? 1024 : 928) - Math.sin(distance * 0.0012) * 22;
  const y = phase === 1 ? 205 : 118;
  const radius = phase === 0 ? 26 : 32;
  const halo = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 3.6);
  halo.addColorStop(0, ["#fff2cf4b", "#ffdca564", "#a3d8ff62"][phase]);
  halo.addColorStop(1, "#ffffff00");
  ctx.fillStyle = halo;
  ctx.fillRect(x - radius * 4, y - radius * 4, radius * 8, radius * 8);

  const orb = ctx.createLinearGradient(x, y - radius, x, y + radius);
  orb.addColorStop(0, phase === 2 ? "#e2f2ff" : "#fff4dc");
  orb.addColorStop(1, ["#f4e6b7", "#ecb98e", "#91b8dc"][phase]);
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  if (phase === 2) {
    ctx.fillStyle = "#7fa9dc65";
    for (const [dx, dy, size] of [[11, -9, 8], [-12, 2, 5], [4, 13, 6], [-9, -13, 4]]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawClouds(phase, opacity, distance) {
  ctx.globalAlpha = opacity;
  for (const cloud of cloudLayout) {
    const image = art["cloud-" + cloud.image + "-" + PHASES[phase].id];
    const x = wrap(cloud.x - distance * 0.05 + cloud.width, cloudPeriod) - cloud.width;
    const height = cloud.width * image.height / image.width;
    if (x < CONFIG.width) ctx.drawImage(image, x, cloud.y, cloud.width, height);
  }
  ctx.globalAlpha = 1;
}

function drawTiled(image, distance, y, height) {
  const width = Math.round(height * image.width / image.height);
  const startIndex = Math.floor(distance / width);
  const firstX = -wrap(distance, width);
  for (let x = firstX, index = startIndex; x < CONFIG.width; x += width, index++) {
    const mirror = index % 2 === 1;
    ctx.save();
    ctx.translate(Math.round(x) + (mirror ? width : 0), y);
    if (mirror) ctx.scale(-1, 1);
    ctx.drawImage(image, 0, 0, width, height);
    ctx.restore();
  }
}

function drawLayer(name, clock, distance, y, height) {
  if (clock.blend < 1) {
    drawTiled(art[name + "-" + PHASES[clock.previous].id], distance, y, height);
  }
  if (clock.blend > 0) {
    ctx.globalAlpha = clock.blend;
    drawTiled(art[name + "-" + PHASES[clock.phase].id], distance, y, height);
    ctx.globalAlpha = 1;
  }
}

function drawBackground(run) {
  const clock = phaseAt(run.elapsed);
  if (clock.blend < 1) drawSky(clock.previous, 1, run.distance, run.elapsed);
  drawSky(clock.phase, clock.blend, run.distance, run.elapsed);

  if (clock.blend < 1) drawClouds(clock.previous, 1 - clock.blend, run.distance);
  if (clock.blend > 0) drawClouds(clock.phase, clock.blend, run.distance);
  // Tribun depan menutupi sambungan atap di belakangnya.
  drawLayer("roof", clock, run.distance * 0.20, roofTop, standsTop - roofTop + 8);
  drawLayer("stadium", clock, run.distance * 0.35, standsTop, fieldTop - standsTop + 1);
  drawLayer("field", clock, run.distance * 0.60, fieldTop, CONFIG.floor - fieldTop + 10);
  drawLayer("turf", clock, run.distance, turfTop, CONFIG.height - turfTop);
}

function shadow(x, y, width, height, opacity = 0.3) {
  ctx.fillStyle = "rgba(20, 19, 29, " + opacity + ")";
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawObstacle(obstacle) {
  const opponent = OPPONENTS[obstacle.id];
  if (opponent) {
    const pose = opponent.poses[obstacle.pose];
    const index = Math.floor(obstacle.poseTime * pose.fps);
    const frame = pose.frames[pose.loop ? index % pose.frames.length : Math.min(index, pose.frames.length - 1)];
    const { width, height, columns, anchorY } = OPPONENT_SPRITE;
    shadow(obstacle.x + width / 2, CONFIG.floor + 3, obstacle.pose === "slide" ? 52 : 34, 5);
    ctx.drawImage(
      art[obstacle.id], (frame % columns) * width, Math.floor(frame / columns) * height, width, height,
      obstacle.x, CONFIG.floor - anchorY, width, height,
    );
    return;
  }
  const { x, y, width, height, clearance, id } = obstacle;
  if (clearance) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#896938";
    ctx.beginPath();
    ctx.moveTo(x + 17, y - 42);
    ctx.lineTo(x + 17, y + 8);
    ctx.moveTo(x + width - 17, y - 42);
    ctx.lineTo(x + width - 17, y + 8);
    ctx.stroke();
    ctx.strokeStyle = "#eac573";
    ctx.lineWidth = 1;
    ctx.stroke();
    shadow(x + width / 2, CONFIG.floor + 5, width * 0.39, 6, 0.18);
  } else {
    shadow(x + width / 2, CONFIG.floor + 3, width * 0.51, 5);
  }
  ctx.drawImage(art[id], x, y, width, height);
}

function footballY(football, elapsed) {
  return football.y + Math.sin(elapsed * 6 + football.bob) * 3.6;
}

function drawFootball(football, elapsed) {
  const { size } = FOOTBALLS[football.id];
  const y = footballY(football, elapsed);
  const gold = football.id === "golden";
  ctx.save();
  ctx.shadowBlur = gold ? 21 : 8;
  ctx.shadowColor = gold ? "#ffcf49" : "#fff3bb93";
  ctx.drawImage(art[football.id], football.x - size / 2, y - size / 2, size, size);
  ctx.restore();
  if (gold) {
    drawSpark(football.x + size * 0.35, y - size * 0.36, 4 + Math.sin(elapsed * 6) * 2, "#fff4ba");
  }
}

function drawSpark(x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - radius);
  ctx.lineTo(x + radius * 0.22, y - radius * 0.21);
  ctx.lineTo(x + radius, y);
  ctx.lineTo(x + radius * 0.22, y + radius * 0.21);
  ctx.lineTo(x, y + radius);
  ctx.lineTo(x - radius * 0.22, y + radius * 0.21);
  ctx.lineTo(x - radius, y);
  ctx.lineTo(x - radius * 0.22, y - radius * 0.21);
  ctx.fill();
}

function drawNote(x, y, size, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, size / 5);
  ctx.beginPath();
  ctx.ellipse(x - size / 3, y + size / 2, size / 2, size / 3, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + size / 8, y + size / 2);
  ctx.lineTo(x + size / 8, y - size);
  ctx.quadraticCurveTo(x + size, y - size, x + size * 0.75, y - size * 0.25);
  ctx.stroke();
}

function drawParticles(particles) {
  for (const particle of particles) {
    ctx.globalAlpha = Math.min(1, particle.life / particle.total);
    if (particle.kind === "star") {
      drawSpark(particle.x, particle.y, particle.size, particle.color);
    } else if (particle.kind === "note") {
      drawNote(particle.x, particle.y, particle.size, particle.color);
    } else {
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawDribbleAura(run, character) {
  const { x, y, sliding } = run.player;
  const center = sliding ? 28 : 53;
  const fade = Math.min(1, run.skillTime / 0.28);
  const age = character.duration - run.skillTime;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = fade;

  const aura = ctx.createRadialGradient(0, -center, 15, 0, -center, 63);
  aura.addColorStop(0, "#70bcff00");
  aura.addColorStop(0.72, "#439ff229");
  aura.addColorStop(1, "#439ff200");
  ctx.fillStyle = aura;
  ctx.fillRect(-63, -center - 63, 126, 126);

  // Jejak mengikuti sisi belakang jubah dan sepatu, jauh dari jalur rintangan.
  const breeze = reducedMotion.matches ? 0 : Math.sin(run.elapsed * 14) * 5;
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = "#8bd9ffb8";
  ctx.beginPath();
  ctx.moveTo(-98, -center + 1 + breeze);
  ctx.quadraticCurveTo(-57, -center + 21, -17, -center - 11);
  ctx.stroke();
  ctx.strokeStyle = "#f6cc70c8";
  ctx.beginPath();
  ctx.moveTo(-74, -10 + breeze);
  ctx.quadraticCurveTo(-19, 1, 16, -13);
  ctx.stroke();
  drawSpark(-35 + breeze, -center - 13, 3.4, "#ffd785");
  drawSpark(22, -8, 2.3, "#fff0b6");

  if (age < DRIBBLE_INTRO) {
    const progress = age / DRIBBLE_INTRO;
    const ring = 36 + progress * 28;
    ctx.globalAlpha = (1 - progress) * 0.85;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#ffe094";
    ctx.beginPath();
    ctx.ellipse(0, -center, ring, ring * (sliding ? 0.61 : 1.04), -0.12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#9adbff";
    ctx.beginPath();
    ctx.ellipse(0, -center, ring + 6, ring * (sliding ? 0.67 : 1.16), -0.12, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + 0.35;
      drawSpark(Math.cos(angle) * ring, -center + Math.sin(angle) * ring * 0.8, 3 + i % 2, "#fff0b5");
    }
  }
  ctx.restore();
}

function drawDribbleDodge(run, progress, offset) {
  const { x, y, sliding } = run.player;
  const fade = 1 - progress;
  const ballX = 53 + offset;
  const ballY = -15 - Math.sin(progress * Math.PI) * 8;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = fade * 0.88;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#80d5ff";
  ctx.beginPath();
  ctx.moveTo(-117, -17);
  ctx.bezierCurveTo(-80, -54, -34, 6, ballX + 9, ballY - 7);
  ctx.stroke();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = "#ffda7b";
  ctx.beginPath();
  ctx.moveTo(-86, -15);
  ctx.bezierCurveTo(-47, 19, 2, -4, ballX + 9, ballY + 7);
  ctx.stroke();
  drawSpark(-67 + progress * 30, -25, 4, "#88d9ff");
  drawSpark(-32 + progress * 24, -8, 3, "#ffe7a2");

  // Siluet dan bola ini mengikuti pemain hanya selama efek dodge.
  const spirit = art["goat-spirit"];
  const height = sliding ? 53 : 73;
  const width = height * spirit.width / spirit.height;
  ctx.globalAlpha = fade * Math.min(0.85, 0.28 + progress * 4);
  ctx.drawImage(spirit, -87 - progress * 18, -height - (sliding ? 41 : 66), width, height);
  ctx.globalAlpha = fade * 0.97;
  ctx.drawImage(art.golden, ballX - 11, ballY - 11, 22, 22);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = "#92dfff";
  ctx.beginPath();
  ctx.arc(ballX, ballY, 11.2, 0, Math.PI * 2);
  ctx.stroke();
  drawSpark(ballX + 8, ballY - 7, 3, "#fff1b7");
  ctx.restore();
}

function drawSkill(run, character) {
  if (run.kickTime > 0) {
    const { x, y } = run.player;
    const progress = 1 - run.kickTime / character.kickDuration;
    ctx.save();
    ctx.globalAlpha = 0.82 * (1 - progress);
    ctx.strokeStyle = "#ffde85";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + 24 + progress * 17, y - 21, 24 + progress * 9, -1.12, 0.74);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#fff8e5";
    ctx.stroke();
    ctx.restore();
  }
  if (run.skillTime <= 0) return;
  if (character.ability === "dribble") {
    drawDribbleAura(run, character);
    return;
  }
  const { x, y } = run.player;
  const alpha = 0.6 + Math.sin(run.elapsed * 11) * 0.16;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = character.color;
  ctx.shadowColor = character.color;
  ctx.shadowBlur = 6;
  ctx.lineWidth = 2.5;

  if (character.ability === "guard") {
    const aura = ctx.createRadialGradient(x, y - 57, 24, x, y - 57, 64);
    aura.addColorStop(0, "#70adff00");
    aura.addColorStop(1, "#a5fbff5e");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(x, y - 56, 47, 63, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (run.guardTime > 0) {
      ctx.globalAlpha = Math.min(1, run.guardTime * 4.5);
      ctx.strokeStyle = "#ffdf88";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x, y - 56, 51, 65, 0, -0.88, 0.88);
      ctx.stroke();
    }
  } else if (character.ability === "sprint") {
    ctx.beginPath();
    ctx.ellipse(x - 5, y - 8, 42, 8, -0.04, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const fade = (run.elapsed * 180 + i * 47) % 115;
      ctx.globalAlpha = alpha * (1 - fade / 115);
      ctx.beginPath();
      ctx.moveTo(x - 21 - fade, y - 31 - i * 15);
      ctx.quadraticCurveTo(x - 43 - fade, y - 27 - i * 15, x - 67 - fade - i * 8, y - 20 - i * 15);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = "#e889f0";
    for (let i = 0; i < 4; i++) {
      const distance = (run.elapsed * 150 + i * 33) % 105;
      ctx.globalAlpha = 0.64 * (1 - distance / 105);
      ctx.beginPath();
      ctx.moveTo(x - 36 - distance, y - 23 - i * 19);
      ctx.lineTo(x - 76 - distance, y - 18 - i * 19);
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = character.color;
    ctx.beginPath();
    ctx.ellipse(x, y - 7, 50, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStrike(ball, character, elapsed) {
  const { x, y } = ball;
  const radius = character.projectileRadius;
  const trail = ctx.createLinearGradient(x - 105, y, x - 9, y);
  trail.addColorStop(0, "#ffd15f00");
  trail.addColorStop(1, "#ffdc83");
  ctx.save();
  ctx.strokeStyle = trail;
  ctx.lineWidth = 3;
  for (const offset of [-8, 0, 8]) {
    ctx.beginPath();
    ctx.moveTo(x - 98 + Math.abs(offset) * 2, y + offset);
    ctx.lineTo(x - 10, y + offset);
    ctx.stroke();
  }

  ctx.translate(x, y);
  ctx.rotate(elapsed * 13);
  ctx.shadowColor = "#ffdf77";
  ctx.shadowBlur = 17;
  ctx.drawImage(art.golden, -radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

function drawPlayer(run, character) {
  const player = run.player;
  const groundedStride = player.animation === "run" || player.animation === "landing";
  const dodging = run.dodgeTime > 0;
  const dodgeProgress = dodging ? 1 - run.dodgeTime / character.dodgeDuration : 0;
  // Pose skill hanya mengganti langkah di tanah, supaya jump, hurt dan slide tetap terbaca.
  let action = player.animation;
  if (groundedStride && run.kickTime > 0) action = "kick";
  if (groundedStride && dodging) action = "dodge";
  const animation = (character.animations ?? ANIMATIONS)[action];
  let pose;
  if (action === "kick") {
    const progress = 1 - run.kickTime / character.kickDuration;
    pose = Math.min(animation.count - 1, Math.floor(progress * animation.count));
  } else if (action === "dodge") {
    pose = Math.min(animation.count - 1, Math.floor(dodgeProgress * animation.count));
  } else if (action === "run") {
    pose = Math.floor(player.runPhase * animation.count / ANIMATIONS.run.count);
  } else if (action === "slide") {
    const lowPose = Math.floor(animation.count / 2);
    if (player.animationTime < 0.095) {
      pose = Math.floor(player.animationTime / 0.095 * lowPose);
    } else if (!player.slideHeld && !player.slideLocked && player.slideTime < 0.085) {
      pose = animation.count - 1 - Math.floor(player.slideTime / 0.085 * lowPose);
    } else {
      pose = lowPose;
    }
  } else {
    const frame = Math.floor(player.animationTime * animation.fps);
    pose = action === "idle" ? frame % animation.count : Math.min(frame, animation.count - 1);
  }
  const index = animation.first + pose;
  const sourceX = (index % SPRITE.columns) * SPRITE.width;
  const sourceY = Math.floor(index / SPRITE.columns) * SPRITE.height;
  const originX = player.x - SPRITE.anchorX;
  const originY = player.y - SPRITE.anchorY;
  const dodgeOffset = dodging && !reducedMotion.matches ?
    (groundedStride ? 14 : 6) * Math.sin(Math.PI * dodgeProgress) : 0;

  const elevation = CONFIG.floor - player.y;
  const shadowScale = 1 - Math.min(0.62, elevation / 390);
  shadow(player.x, CONFIG.floor + 5, 41 * shadowScale, 6 * shadowScale, 0.31 * shadowScale);
  if (player.invulnerable > 0 && player.hp > 0) {
    ctx.strokeStyle = "#a9dfff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y - 4, 35, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawSkill(run, character);
  if (dodging) {
    drawDribbleDodge(run, dodgeProgress, dodgeOffset);
    const remaining = 1 - dodgeProgress;
    ctx.save();
    ctx.filter = "grayscale(1) sepia(1) saturate(3.2) hue-rotate(163deg)";
    ctx.globalAlpha = 0.45 * remaining;
    ctx.drawImage(
      art[character.id], sourceX, sourceY, SPRITE.width, SPRITE.height,
      originX - 25 + dodgeOffset, originY, SPRITE.width, SPRITE.height,
    );
    ctx.globalAlpha = 0.25 * remaining;
    ctx.drawImage(
      art[character.id], sourceX, sourceY, SPRITE.width, SPRITE.height,
      originX - 45 + dodgeOffset, originY, SPRITE.width, SPRITE.height,
    );
    ctx.restore();
  }

  ctx.save();
  if (!reducedMotion.matches && player.hurtTime > CONFIG.hurtDuration - 0.07) {
    ctx.filter = "brightness(1.22)";
  }
  ctx.shadowBlur = 5;
  ctx.shadowColor = "#0a122974";
  ctx.drawImage(
    art[character.id], sourceX, sourceY, SPRITE.width, SPRITE.height,
    originX + dodgeOffset, originY, SPRITE.width, SPRITE.height,
  );
  ctx.restore();
}

function drawHitboxes(run) {
  ctx.save();
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 3]);
  for (const obstacle of run.obstacles) {
    const { x, y, width, height } = obstacleBox(obstacle);
    ctx.strokeStyle = obstacle.handled ? "#a5a5bb" : "#ff8794";
    ctx.strokeRect(x, y, width, height);
  }
  const { x, y, width, height } = playerBox();
  ctx.strokeStyle = ctx.fillStyle = "#67ffdd";
  ctx.strokeRect(x, y, width, height);
  ctx.fillRect(run.player.x - 2, run.player.y - 2, 4, 4);
  ctx.restore();
}

function drawScene(run, character) {
  drawBackground(run);
  for (const obstacle of run.obstacles) {
    if (obstacle.x < CONFIG.width) drawObstacle(obstacle);
  }
  for (const football of run.footballs) {
    if (football.x < CONFIG.width + 42) drawFootball(football, run.elapsed);
  }
  if (run.projectile) drawStrike(run.projectile, character, run.elapsed);
  drawParticles(run.particles);
  drawPlayer(run, character);

  ctx.font = '700 26px "Barlow Condensed", sans-serif';
  ctx.textAlign = "center";
  for (const item of run.points) {
    ctx.save();
    ctx.translate(item.x, item.y);
    if (item.pickup && !reducedMotion.matches) {
      const scale = 1 + 0.18 * Math.sin(Math.PI * Math.min(1, (0.7 - item.life) / 0.20));
      ctx.scale(scale, scale);
    }
    ctx.globalAlpha = Math.min(1, item.life * 2.5);
    ctx.strokeStyle = "#202439";
    ctx.lineWidth = 3;
    ctx.strokeText(item.label, 0, 0);
    ctx.fillStyle = item.color;
    ctx.fillText(item.label, 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  if (CONFIG.debugHitboxes) drawHitboxes(run);
}
