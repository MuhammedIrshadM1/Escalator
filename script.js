const get = (id) => document.getElementById(id);
const speed = 0.9; // pixels per frame

// ---------- shared: build one escalator ----------
function makeEscalator(svg) {
  const loop = svg.querySelector(".loop");
  const group = svg.querySelector(".steps");
  const length = loop.getTotalLength();
  const count = Math.round(length / 51); // one step every 51 pixels

  // each step: flat top, straight front, slanted bottom
  for (let i = 0; i < count; i++) {
    group.insertAdjacentHTML("beforeend", '<polygon class="step" points="-24,-16 23,-16 -24,3" />');
  }
  const steps = group.querySelectorAll(".step");
  steps[0].classList.add("red");

  // travel = how many pixels the chain has moved
  function move(travel) {
    for (let i = 0; i < count; i++) {
      const distance = (travel + i * length / count) % length;
      const a = loop.getPointAtLength(distance);
      const b = loop.getPointAtLength((distance + 1) % length);
      let angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;

      // only turn at the two ends. Everywhere else the top stays level
      const turning = a.x > 530 || a.x < 70;
      if (!turning) angle = Math.abs(angle) < 90 ? 0 : 180;

      steps[i].setAttribute("transform", `translate(${a.x} ${a.y}) rotate(${angle})`);
    }
  }
  move.length4loop = length;
  return move;
}

// ---------- section 1: slider + play ----------
const slider = get("progress");
const playButton = get("play");
const move1 = makeEscalator(get("board1"));
let playing = false;

function showSlider() {
  move1(slider.value / 100 * move1.length4loop);
}
slider.addEventListener("input", showSlider);
playButton.addEventListener("click", () => {
  playing = !playing;
  playButton.textContent = playing ? "Pause" : "Play";
});
showSlider();

// ---------- section 2: floor button ----------
const board2 = get("board2");
const move2 = makeEscalator(board2);
const floorButton = get("floorButton");
let travel2 = 0;

floorButton.addEventListener("click", () => {
  const xray = board2.classList.toggle("xray");
  floorButton.textContent = xray ? "Show the floor" : "Hide the floor";
});

// ---------- section 3: two wheels, two tracks ----------
const slider3 = get("progress3");
const bend = get("bend");
const trackBack = get("trackBack");
const trackFront = get("trackFront");

// the step is solid, so the front wheel is always 60 pixels from the back wheel
function findFront(back) {
  let best = back;
  let bestError = Infinity;
  for (let s = 0; s <= trackFront.getTotalLength(); s++) {
    const p = trackFront.getPointAtLength(s);
    const error = Math.abs(Math.hypot(p.x - back.x, p.y - back.y) - 60);
    if (p.x > back.x && error < bestError) {
      best = p;
      bestError = error;
    }
  }
  return best;
}

function moveStep3() {
  const back = trackBack.getPointAtLength(slider3.value / 100 * trackBack.getTotalLength());
  const front = findFront(back);

  const bar = get("stepBar");
  bar.setAttribute("x1", back.x);
  bar.setAttribute("y1", back.y);
  bar.setAttribute("x2", front.x);
  bar.setAttribute("y2", front.y);
  get("wheelBack").setAttribute("cx", back.x);
  get("wheelBack").setAttribute("cy", back.y);
  get("wheelFront").setAttribute("cx", front.x);
  get("wheelFront").setAttribute("cy", front.y);

  const tilt = Math.atan2(front.y - back.y, front.x - back.x) * 180 / Math.PI;
  get("tilt").textContent = Math.abs(Math.round(tilt));
  get("goal").textContent = Math.abs(tilt) >= 15 ? "Success! You tilted the step at least 15°." : "";
}

slider3.addEventListener("input", moveStep3);
bend.addEventListener("input", () => {
  trackFront.setAttribute("d", `M 100 260 L ${bend.value} 110 L 560 110`);
  moveStep3();
});
moveStep3();

// ---------- section 4: parts diagram ----------
const board4 = get("board4");
const move4 = makeEscalator(board4);
const motorButton = get("motorButton");
let travel4 = 0;
let motorOn = true;

motorButton.addEventListener("click", () => {
  motorOn = !motorOn;
  motorButton.textContent = motorOn ? "Turn the motor off" : "Turn the motor on";
});

const info = {
  motor: { title: "Motor", text: "The motor turns the gear, which moves the chain." },
  gear:  { title: "Gear",  text: "The gear's teeth grip the chain and pull it around when the gear turns." },
  chain: { title: "Chain", text: "The steps are attached to the chain, so they move along with it." },
  steps: { title: "Steps", text: "At the top and bottom, the steps follow curved tracks to change direction and travel underneath the floor." }
};

board4.querySelectorAll(".part").forEach((part) => {
  part.addEventListener("click", () => {
    get("infoTitle").textContent = info[part.dataset.part].title;
    get("infoText").textContent = info[part.dataset.part].text;
  });
});

function drawParts() {
  move4(travel4);
  // the gear edge moves exactly as far as the chain (radius 25)
  const angle = travel4 / 25 * 180 / Math.PI;
  get("gearTop").setAttribute("transform", `translate(530 175) rotate(${angle})`);
  get("gearBottom").setAttribute("transform", `translate(70 295) rotate(${angle})`);
  board4.querySelector(".belt").setAttribute("stroke-dashoffset", travel4);
}

// ---------- section 5: comb teeth ----------
const treads = get("treads");
const comb = get("comb");
const coin = get("coin");
const combButton = get("combButton");
const coinResult = get("coinResult");
const caughtText = "When the comb is on, the coin stops at the landing while the step moves underneath the floor.";
const lostText = "When the comb is off, the coin can fall into the gap.";
let shift = 0;
let combOn = true;
let coinX = null; // null means there is no coin

// 4 steps, each with 11 ridges
for (let s = 0; s < 4; s++) {
  let ridges = "";
  for (let i = 0; i < 11; i++) {
    ridges += `<rect class="ridge" x="3" y="${66 + i * 20}" width="144" height="10" />`;
  }
  treads.insertAdjacentHTML("beforeend",
    `<g><rect class="tread" x="0" y="60" width="150" height="220" />${ridges}</g>`);
}

// 10 teeth that sit in the grooves
for (let i = 0; i < 10; i++) {
  const y = 77 + i * 20;
  comb.insertAdjacentHTML("beforeend",
    `<polygon points="405,${y + 4} 420,${y} 441,${y} 441,${y + 8} 420,${y + 8}" />`);
}

function hideCoin() {
  coinX = null;
  coin.setAttribute("visibility", "hidden");
}

combButton.addEventListener("click", () => {
  combOn = !combOn;
  comb.setAttribute("visibility", combOn ? "visible" : "hidden");
  combButton.textContent = combOn ? "Remove the comb" : "Put the comb back";
  hideCoin();
  coinResult.textContent = "";
});

get("coinButton").addEventListener("click", () => {
  coinX = 20;
  coin.setAttribute("cx", coinX);
  coin.setAttribute("visibility", "visible");
  coinResult.textContent = "";
});

function drawComb() {
  shift = (shift + 1) % 150;
  for (let s = 0; s < 4; s++) {
    treads.children[s].setAttribute("transform", `translate(${(s - 1) * 150 + shift} 0)`);
  }
  if (coinX === null) return;

  const stop = combOn ? 393 : 455; // comb tip, or the gap
  coinX = Math.min(coinX + 1, stop);
  coin.setAttribute("cx", coinX);
  if (coinX === stop) {
    coinResult.textContent = combOn ? caughtText : lostText;
    if (!combOn) hideCoin();
  }
}

// ---------- section 6: handrail game ----------
let stepDistance = 0;
let handDistance = 0;

function drawRail() {
  stepDistance += 1;
  handDistance += Number(get("railSpeed").value);
  if (stepDistance > 400) {
    stepDistance = 0;
    handDistance = 0;
  }
  // Keep the hand on the drawn rail.
  handDistance = Math.min(handDistance, 400);
  get("railStep").setAttribute("transform",
    `translate(${100 + stepDistance} ${280 - 0.4 * stepDistance})`);
  get("hand").setAttribute("cx", 100 + handDistance);
  get("hand").setAttribute("cy", 210 - 0.4 * handDistance);
}

// ---------- one animation loop for everything ----------
function animate() {
  if (playing) {
    slider.value = (Number(slider.value) + 0.08) % 100;
    showSlider();
  }
  travel2 += speed;
  move2(travel2);
  if (motorOn) travel4 += speed;
  drawParts();
  drawComb();
  drawRail();
  requestAnimationFrame(animate);
}
animate();

// ---------- section 7: quiz ----------
document.querySelectorAll(".question").forEach((question) => {
  question.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      question.querySelector(".result").textContent =
        button.dataset.correct === "yes" ? "Correct!" : "Try again!";
    });
  });
});
