const photos = [
  { file: "1.jpg", caption: "Щоб усе, за що брався, завжди виходило чудово." },
  { file: "2.jpg", caption: "Щоб світ не забував свого героя." },
  { file: "3.jpg", caption: "Щоб не забував тих, кого немає поруч." },
  { file: "4.jpg", caption: "Щоб навіть твої вороги завжди тебе шанували." },
  { file: "5.jpg", caption: "Щоб усе, що ти скажеш, звучало переконливо." },
  { file: "6.JPG", caption: "Щоб таємниці не зупиняли тебе на шляху." },
  { file: "7.jpg", caption: "Щоб поруч завжди були ті, про кого ти забув." },
  { file: "8.jpg", caption: "Щоб усі знали: ти пережив неможливе." },
  { file: "9.jpg", caption: "Щоб ти завжди залишався таким позитивним, як на цьому фото." },
  { file: "10.jpg", caption: "Щоб ти знайшов справжню любов." },
  { file: "11.JPG", caption: "Щоб завжди мав друга, який з тобою на одній хвилі." },
  { file: "12.jpg", caption: "Або навіть двох." },
  { file: "13.jpg", caption: "Щоб пам’ятав: у тебе є друг, який підтримає твої прагнення." }
];

const extraPhotos = [
  "N75_4912.JPG",
  "photo_5224692248480523888_y.jpg",
  "photo_5224692248480524599_x.jpg",
  "photo_5224692248480524604_x.jpg",
  "photo_5224692248480524605_y.jpg",
  "vJB_uKjC8aY.jpg"
];

const pages = [
  { type: "cover", html: `<h1>Ромич, з 24-річчям!</h1><div class="subtitle">сьогодні твій день 🎉</div>` },
  ...photos.map(({ file, caption }) => ({ type: "photo", photo: file, caption })),
  ...extraPhotos.map((photo) => ({ type: "photo", photo, caption: "" })),
  { type: "finale", html: `<h2>З Днем народження, Рома!</h2><p>Нехай 24-й рік буде сповнений класних людей, великих перемог і незабутніх пригод. А тепер — салют для тебе! ✨</p>` }
];
const pageSpread = document.querySelector("#pageSpread");
const stage = document.querySelector(".stage");
const prevBtn = document.querySelector("#prevBtn");
const nextBtn = document.querySelector("#nextBtn");
const pageNumber = document.querySelector("#pageNumber");
const pageTotal = document.querySelector("#pageTotal");
const birthdayAudio = document.querySelector("#birthdayAudio");
const soundBtn = document.querySelector("#soundBtn");
const startLayer = document.querySelector("#startLayer");
const startBtn = document.querySelector("#startBtn");
const fireworksCanvas = document.querySelector("#fireworks");
const fireworksContext = fireworksCanvas.getContext("2d");

let currentPage = 0;
let audioEnabled = false;
let fireworksRunning = false;
let particles = [];
let lastBurst = 0;
let animationFrame = 0;
let celebrationTimer = 0;
let closingTimer = 0;

function isSinglePageView() {
  return window.matchMedia("(max-width: 760px)").matches;
}

function getSpreadCount() {
  return Math.ceil(pages.length / 2);
}

function ensureCelebrationScreen() {
  let celebrationScreen = document.querySelector("#celebrationScreen");

  if (!celebrationScreen) {
    celebrationScreen = document.createElement("section");
    celebrationScreen.className = "celebration-screen";
    celebrationScreen.id = "celebrationScreen";
    celebrationScreen.setAttribute("aria-live", "polite");
    celebrationScreen.innerHTML = `
      <div class="celebration-message">
        <h2>Вітаю з 24-річчям!</h2>
        <p>Нехай життя буде яскравим, теплим і щасливим.</p>
      </div>
    `;
    document.body.append(celebrationScreen);
  }

  return celebrationScreen;
}

function resetFinalCelebration() {
  clearTimeout(celebrationTimer);
  clearTimeout(closingTimer);
  document.body.classList.remove("final-celebration");
  stage.classList.remove("book-closing", "is-gone");
  document.querySelector("#celebrationScreen")?.classList.remove("is-visible");
}

function beginFinalCelebration() {
  if (document.body.classList.contains("final-celebration")) {
    return;
  }

  const celebrationScreen = ensureCelebrationScreen();
  startFireworks();

  celebrationTimer = window.setTimeout(() => {
    stage.classList.add("book-closing");
    document.body.classList.add("final-celebration");
    celebrationScreen.classList.add("is-visible");
  }, 1800);

  closingTimer = window.setTimeout(() => {
    stage.classList.add("is-gone");
  }, 3600);
}

function createPage(page, side) {
  const element = document.createElement("article");
  element.className = `page ${side}`;

  if (!page) {
    element.innerHTML = "";
    return element;
  }

  if (page.type === "cover") {
    element.classList.add("cover");
  }

  if (page.type === "finale") {
    element.classList.add("finale");
  }

  if (page.type === "cover" || page.type === "finale") {
    element.innerHTML = page.html;
  }

  if (page.type === "text") {
    element.classList.add("text-page");
    element.innerHTML = `
      <h2>${page.title}</h2>
      ${page.paragraphs.map((paragraph) => `<p>${paragraph}</p>`).join("")}
    `;
  }

  if (page.type === "wishes") {
    element.classList.add("text-page");
    element.innerHTML = `
      <h2>${page.title}</h2>
      <ul class="wish-list">
        ${page.items.map((item) => `<li>${item}</li>`).join("")}
      </ul>
    `;
  }

  if (page.type === "photo") {
    element.classList.add("photo-page");
    element.innerHTML = `

      <figure class="photo-frame">
        <img src="assets/photos/${encodeURIComponent(page.photo)}" alt="Фото з альбому">
        ${page.caption ? `<figcaption class="photo-caption">${page.caption}</figcaption>` : ""}
      </figure>
    `;
  }

  return element;
}

function renderSpread(direction = "right") {
  const singlePageView = isSinglePageView();
  const spreadCount = getSpreadCount();
  const isFinalSinglePage = singlePageView && currentPage === pages.length - 1;
  const spreadStart = Math.floor(currentPage / 2) * 2;
  const isFinalSpread = !singlePageView && spreadStart >= (spreadCount - 1) * 2;

  if (!isFinalSinglePage && !isFinalSpread) {
    resetFinalCelebration();
  }

  if (singlePageView) {
    const page = createPage(pages[currentPage], "right");
    page.classList.add(direction === "left" ? "turning-left" : "turning-right");
    pageSpread.replaceChildren(page);
    pageNumber.textContent = currentPage + 1;
    pageTotal.textContent = pages.length;
    prevBtn.disabled = currentPage === 0;
    nextBtn.disabled = currentPage === pages.length - 1;

    if (isFinalSinglePage) {
      beginFinalCelebration();
    } else {
      stopFireworks();
    }

    return;
  }

  const leftPage = pages[spreadStart] || null;
  const rightPage = pages[spreadStart + 1] || null;
  const left = createPage(leftPage, "left");
  const right = createPage(rightPage, "right");

  left.classList.add(direction === "left" ? "turning-left" : "turning-right");
  right.classList.add(direction === "left" ? "turning-left" : "turning-right");

  pageSpread.replaceChildren(left, right);
  pageNumber.textContent = Math.floor(spreadStart / 2) + 1;
  pageTotal.textContent = spreadCount;
  prevBtn.disabled = spreadStart === 0;
  nextBtn.disabled = spreadStart >= (spreadCount - 1) * 2;

  if (isFinalSpread) {
    beginFinalCelebration();
  } else {
    stopFireworks();
  }
}

function nextPage() {
  if (isSinglePageView()) {
    if (currentPage < pages.length - 1) {
      currentPage += 1;
      renderSpread("right");
    }

    return;
  }

  const spreadCount = getSpreadCount();
  const spreadStart = Math.floor(currentPage / 2) * 2;

  if (spreadStart < (spreadCount - 1) * 2) {
    currentPage = Math.min(spreadStart + 2, pages.length - 1);
    renderSpread("right");
  }
}

function prevPage() {
  if (isSinglePageView()) {
    if (currentPage > 0) {
      currentPage -= 1;
      renderSpread("left");
    }

    return;
  }

  const spreadStart = Math.floor(currentPage / 2) * 2;

  if (spreadStart > 0) {
    currentPage = Math.max(spreadStart - 2, 0);
    renderSpread("left");
  }
}

async function playMusic() {
  try {
    birthdayAudio.volume = 0.78;
    await birthdayAudio.play();
    audioEnabled = true;
    soundBtn.textContent = "Пауза";
  } catch {
    audioEnabled = false;
    soundBtn.textContent = "Увімкнути музику";
  }
}

function toggleMusic() {
  if (birthdayAudio.paused) {
    playMusic();
  } else {
    birthdayAudio.pause();
    audioEnabled = false;
    soundBtn.textContent = "Увімкнути музику";
  }
}

function resizeFireworks() {
  const pixelRatio = window.devicePixelRatio || 1;
  fireworksCanvas.width = Math.floor(window.innerWidth * pixelRatio);
  fireworksCanvas.height = Math.floor(window.innerHeight * pixelRatio);
  fireworksContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function burst(x, y) {
  const colors = ["#ffd166", "#ef476f", "#06d6a0", "#7bdff2", "#f7f7ff", "#f77f00"];
  const count = 70;

  for (let index = 0; index < count; index += 1) {
    const angle = (Math.PI * 2 * index) / count;
    const speed = 2 + Math.random() * 5.4;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 70 + Math.random() * 30,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 1.8 + Math.random() * 2.8
    });
  }
}

function animateFireworks(time = 0) {
  fireworksContext.clearRect(0, 0, window.innerWidth, window.innerHeight);

  if (time - lastBurst > 620) {
    lastBurst = time;
    burst(
      window.innerWidth * (0.18 + Math.random() * 0.64),
      window.innerHeight * (0.16 + Math.random() * 0.38)
    );
  }

  particles = particles.filter((particle) => particle.life > 0);

  for (const particle of particles) {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.045;
    particle.life -= 1;

    fireworksContext.globalAlpha = Math.max(particle.life / 90, 0);
    fireworksContext.fillStyle = particle.color;
    fireworksContext.beginPath();
    fireworksContext.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    fireworksContext.fill();
  }

  fireworksContext.globalAlpha = 1;

  if (fireworksRunning) {
    animationFrame = requestAnimationFrame(animateFireworks);
  }
}

function startFireworks() {
  if (fireworksRunning) {
    return;
  }

  fireworksRunning = true;
  fireworksCanvas.classList.add("is-active");
  resizeFireworks();
  burst(window.innerWidth / 2, window.innerHeight * 0.28);
  animationFrame = requestAnimationFrame(animateFireworks);
}

function stopFireworks() {
  fireworksRunning = false;
  fireworksCanvas.classList.remove("is-active");
  cancelAnimationFrame(animationFrame);
  particles = [];
  fireworksContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
}

startBtn.addEventListener("click", () => {
  startLayer.classList.add("is-hidden");
  playMusic();
});

nextBtn.addEventListener("click", nextPage);
prevBtn.addEventListener("click", prevPage);
soundBtn.addEventListener("click", toggleMusic);
window.addEventListener("resize", () => {
  resizeFireworks();
  renderSpread();
});

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") {
    nextPage();
  }

  if (event.key === "ArrowLeft") {
    prevPage();
  }
});

pageSpread.addEventListener("click", (event) => {
  const bounds = pageSpread.getBoundingClientRect();
  const isRightSide = event.clientX > bounds.left + bounds.width / 2;
  isRightSide ? nextPage() : prevPage();
});

renderSpread();

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    birthdayAudio.pause();
  } else if (audioEnabled) {
    playMusic();
  }
});
