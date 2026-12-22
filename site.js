const menuButton = document.querySelector('.nav-toggle');
const navigation = document.querySelector('#site-navigation');
const mobile = window.matchMedia('(max-width: 1200px)');

const loader = document.querySelector('[data-home-loader]');
const pageRoot = document.documentElement;
if (loader && pageRoot.classList.contains('home-loading')) {
  const heroImage = document.querySelector('.hero-media img');
  const minimum = new Promise(resolve => setTimeout(resolve, 620));
  const deadline = new Promise(resolve => setTimeout(resolve, 1750));
  const imageReady = heroImage.decode().catch(() => {});
  Promise.race([Promise.all([imageReady, minimum]), deadline])
    .then(() => pageRoot.classList.remove('home-loading'));
}

function setMenu(open) {
  navigation.hidden = mobile.matches && !open;
  menuButton.setAttribute('aria-expanded', String(!navigation.hidden));
}

setMenu(false);
mobile.addEventListener('change', () => setMenu(false));
menuButton.addEventListener('click', () => setMenu(navigation.hidden));
navigation.addEventListener('click', (event) => {
  if (mobile.matches && event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && mobile.matches && !navigation.hidden) {
    setMenu(false);
    menuButton.focus();
  }
});

const homeSearch = document.querySelector('[data-home-search]');
if (homeSearch) {
  const launch = homeSearch.querySelector('.search-launch');
  const dialog = homeSearch.querySelector('dialog');
  const query = dialog.querySelector('input');
  const status = dialog.querySelector('[role="status"]');
  const normalize = value => value.normalize('NFC').trim().toLocaleLowerCase('th');
  const results = [...dialog.querySelectorAll('[data-keywords]')].map(item => ({
    item,
    terms: normalize(`${item.textContent} ${item.dataset.keywords}`)
  }));

  function filterResults() {
    const words = normalize(query.value).split(/\s+/);
    let count = 0;
    for (const { item, terms } of results) {
      const matches = words.every(word => terms.includes(word));
      item.hidden = !matches;
      if (matches) count++;
    }
    status.textContent = count ? `พบ ${count} หัวข้อ` : 'ไม่พบหัวข้อ ลองใช้คำอื่น เช่น กิน นอน หรือเกม';
  }

  launch.addEventListener('click', () => dialog.showModal());
  dialog.querySelector('.search-close').addEventListener('click', () => dialog.close());
  query.addEventListener('input', filterResults);
  query.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      dialog.close();
    }
    if (event.key === 'Enter' && !event.isComposing) {
      dialog.querySelector('.search-results li:not([hidden]) a')?.click();
    }
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('.search-results a')) dialog.close();
  });
  document.addEventListener('keydown', (event) => {
    const isTyping = event.target.closest('input, textarea, select, [contenteditable]');
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !dialog.open && !isTyping) {
      event.preventDefault();
      launch.focus();
      dialog.showModal();
    }
  });
  filterResults();
  homeSearch.hidden = false;
}

const featuredVideo = document.querySelector('[data-featured-video]');
if (featuredVideo && /^https?:$/.test(location.protocol)) {
  const player = featuredVideo.querySelector('template').content.cloneNode(true);
  featuredVideo.replaceChildren(player);
}

const welcome = document.querySelector('[data-welcome]');
if (welcome) {
  const message = welcome.querySelector('.welcome-message').textContent;
  const toggle = welcome.querySelector('.welcome-toggle');
  welcome.querySelectorAll('.welcome-group').forEach(group => {
    for (let copy = 0; copy < 3; copy++) {
      const item = document.createElement('span');
      item.textContent = message;
      group.append(item);
    }
  });
  toggle.addEventListener('click', () => {
    const paused = welcome.toggleAttribute('data-paused');
    toggle.setAttribute('aria-label', paused ? 'เล่นข้อความวิ่งต่อ' : 'หยุดข้อความวิ่ง');
  });
  welcome.querySelector('.welcome-window').hidden = false;
  toggle.hidden = false;
  welcome.setAttribute('data-ready', '');
}

function localDateStamp(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

const dailyHealth = document.querySelector('[data-daily-health]');
if (dailyHealth) {
  const key = 'healthy-self-daily-health';
  const habits = [...dailyHealth.querySelectorAll('input')];
  const output = dailyHealth.querySelector('output');
  const celebration = dailyHealth.querySelector('.daily-celebrate');
  let day = localDateStamp();

  function showDailyProgress() {
    const count = habits.filter(habit => habit.checked).length;
    const complete = count === habits.length;
    dailyHealth.style.setProperty('--daily-progress', `${100 * count / habits.length}%`);
    dailyHealth.toggleAttribute('data-complete', complete);
    output.textContent = `${count} จาก ${habits.length} ข้อ`;
    celebration.textContent = complete ? 'ทำครบทั้ง 5 ข้อแล้ว!' : '';
  }

  function loadDailyProgress() {
    day = localDateStamp();
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(key));
    } catch {
      saved = null;
    }
    const done = saved?.day === day && Array.isArray(saved.done) ? saved.done : [];
    habits.forEach(habit => { habit.checked = done.includes(habit.value); });
    showDailyProgress();
  }

  dailyHealth.addEventListener('change', (event) => {
    const selected = event.target.checked;
    if (day !== localDateStamp()) {
      loadDailyProgress();
      event.target.checked = selected;
    }
    try {
      const done = habits.filter(habit => habit.checked).map(habit => habit.value);
      localStorage.setItem(key, JSON.stringify({ day, done }));
    } catch {
      // Progress can still be used during this visit.
    }
    showDailyProgress();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && day !== localDateStamp()) loadDailyProgress();
  });
  window.addEventListener('storage', (event) => {
    if (event.key === key) loadDailyProgress();
  });
  loadDailyProgress();
  dailyHealth.hidden = false;
}

const counter = document.querySelector('[data-visits]');
if (counter) {
  const emptyHistory = document.querySelector('[data-history-empty]');
  try {
    const key = 'healthy-self-visit-stats';
    const saved = localStorage.getItem(key);
    let previous;
    try {
      previous = JSON.parse(saved);
    } catch {
      previous = null;
    }
    const validCount = value => Number.isSafeInteger(value) && value >= 0;
    const legacy = Number(localStorage.getItem('healthy-self-home-visits'));
    const previousTotal = validCount(previous?.total) ? previous.total : legacy;
    const total = validCount(previousTotal) ? previousTotal + 1 : 1;
    const now = new Date();
    const week = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + index);
      const stamp = localDateStamp(date);
      const oldCount = previous?.days?.[stamp];
      return { date, stamp, count: (validCount(oldCount) ? oldCount : 0) + (index === 6 ? 1 : 0) };
    });
    const days = Object.fromEntries(week.map(({ stamp, count }) => [stamp, count]));
    localStorage.setItem(key, JSON.stringify({ total, days }));

    const formatNumber = new Intl.NumberFormat('th-TH');
    const formatDay = new Intl.DateTimeFormat('th-TH', { weekday: 'short' });
    const formatDate = new Intl.DateTimeFormat('th-TH', { dateStyle: 'full' });
    const chart = document.querySelector('[data-visit-chart]');
    const peak = Math.max(...week.map(day => day.count));
    chart.replaceChildren(...week.map(({ date, stamp, count }) => {
      const item = document.createElement('li');
      const value = document.createElement('span');
      value.className = 'stats-value';
      value.textContent = formatNumber.format(count);
      value.setAttribute('aria-label', `${value.textContent} ครั้ง`);
      const track = document.createElement('span');
      track.className = 'stats-track';
      track.setAttribute('aria-hidden', 'true');
      const bar = document.createElement('span');
      bar.className = 'stats-bar';
      bar.style.setProperty('--height', `${count / peak * 100}%`);
      track.append(bar);
      const label = document.createElement('time');
      label.dateTime = stamp;
      label.textContent = formatDay.format(date);
      label.setAttribute('aria-label', formatDate.format(date));
      item.append(label, value, track);
      item.title = `${formatDate.format(date)} · ${value.textContent} ครั้ง`;
      return item;
    }));
    counter.textContent = formatNumber.format(total);
    document.querySelector('[data-visits-today]').textContent = formatNumber.format(week.at(-1).count);
    emptyHistory.hidden = true;
    chart.hidden = false;
  } catch {
    document.querySelector('[data-visit-note]').textContent = 'เบราว์เซอร์นี้ไม่อนุญาตให้บันทึกสถิติ';
    emptyHistory.textContent = 'ยังไม่มีข้อมูลสำหรับแสดงกราฟ';
  }
}

const mission = document.querySelector('[data-mission]');
if (mission) {
  const rounds = [
    {
      topic: 'โภชนาการ', page: 'nutrition',
      question: 'มื้อกลางวันมีข้าวกับไข่ต้ม ถ้าอยากให้มื้อนี้หลากหลายขึ้น จะเติมอะไรดี?',
      options: ['แกงจืดผักกับฝรั่ง', 'ข้าวเพิ่มอย่างเดียว', 'น้ำอัดลมกับขนมหวาน'],
      answer: 0,
      reason: 'ผักและผลไม้เพิ่มความหลากหลายให้มื้อที่มีข้าวและไข่อยู่แล้ว'
    },
    {
      topic: 'การออกกำลังกาย', page: 'movement',
      question: 'วันนี้มีเวลาพักสั้น ๆ หลายช่วง จะหาเวลาขยับร่างกายอย่างไร?',
      options: ['เก็บไว้ทำทีเดียววันหยุด', 'รอให้มีเวลาว่างยาว ๆ ก่อน', 'เดินเร็วช่วงพัก แล้วเต้นหลังเลิกเรียน'],
      answer: 2,
      reason: 'แบ่งกิจกรรมเป็นช่วงสั้น ๆ ระหว่างวันได้ เช่น เดินช่วงพักแล้วเต้นหลังเลิกเรียน'
    },
    {
      topic: 'การนอน', page: 'sleep',
      question: 'ถ้าตั้งใจเข้านอนเวลา 21.00 น. ควรเตรียมตัวแบบไหน?',
      options: ['ดูคลิปจนถึงเวลาเข้านอน', 'ปิดหน้าจอเวลา 20.30 น. แล้วเตรียมตัวเข้านอน', 'ปิดหน้าจอหลังเลยเวลาเข้านอน'],
      answer: 1,
      reason: 'ลองปิดอุปกรณ์อิเล็กทรอนิกส์อย่างน้อย 30 นาทีก่อนเข้านอน แล้วทำกิจกรรมเงียบ ๆ'
    },
    {
      topic: 'สุขภาพใจ', page: 'mind',
      question: 'เพื่อนกังวลก่อนนำเสนอหน้าชั้น เราจะเริ่มช่วยอย่างไร?',
      options: ['บอกให้เพื่อนรีบลืมความกังวล', 'รีบเล่าเรื่องนี้ให้เพื่อนทั้งห้องฟัง', 'ฟังว่าเพื่อนกังวลเรื่องอะไร แล้วถามว่าอยากให้ช่วยอย่างไร'],
      answer: 2,
      reason: 'การฟังและถามว่าอยากให้ช่วยอย่างไร เปิดโอกาสให้เพื่อนบอกสิ่งที่ต้องการ'
    },
    {
      topic: 'สุขอนามัย', page: 'hygiene',
      question: 'หลังเล่นที่สนามแล้วกำลังจะกินข้าว ควรทำอะไร?',
      options: ['ล้างมือด้วยสบู่และน้ำ โดยถูให้ทั่วอย่างน้อย 20 วินาที', 'ล้างเฉพาะปลายนิ้วด้วยน้ำเร็ว ๆ', 'เช็ดมือกับเสื้อแล้วไปกินข้าว'],
      answer: 0,
      reason: 'ล้างมือก่อนกินอาหารและถูสบู่ให้ทั่วทั้งฝ่ามือ หลังมือ ซอกนิ้ว และใต้เล็บ'
    }
  ];
  const play = mission.querySelector('.mission-play');
  const result = mission.querySelector('.mission-result');
  const start = mission.querySelector('[data-mission-start]');
  const next = mission.querySelector('[data-mission-next]');
  const meter = mission.querySelector('progress');
  const step = mission.querySelector('[data-mission-step]');
  const question = mission.querySelector('.mission-question');
  const form = mission.querySelector('form');
  const options = form.querySelector('fieldset');
  const check = form.querySelector('[type="submit"]');
  const feedback = mission.querySelector('.mission-feedback');
  const explanation = feedback.querySelector('p');
  const lesson = feedback.querySelector('[data-mission-lesson]');
  let round = 0;
  let score = 0;

  function showRound() {
    const current = rounds[round];
    step.textContent = `ด่าน ${round + 1} จาก ${rounds.length} · ${current.topic}`;
    meter.max = rounds.length;
    meter.value = round;
    question.textContent = current.question;
    options.replaceChildren(...current.options.map((copy, index) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'mission-answer';
      input.value = String(index);
      input.required = true;
      label.append(input, copy);
      return label;
    }));
    options.disabled = false;
    feedback.hidden = true;
    check.hidden = false;
    question.focus();
  }

  function startMission() {
    round = 0;
    score = 0;
    start.hidden = true;
    result.hidden = true;
    play.hidden = false;
    showRound();
  }

  start.addEventListener('click', startMission);
  mission.querySelector('[data-mission-replay]').addEventListener('click', startMission);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const choice = options.querySelector('input:checked');
    if (!choice || options.disabled) return;

    const current = rounds[round];
    const correct = Number(choice.value) === current.answer;
    if (correct) score++;
    options.disabled = true;
    check.hidden = true;
    meter.value = round + 1;
    feedback.hidden = false;
    explanation.textContent = `${correct ? 'ตอบถูก! ' : 'คำตอบคือ ' + current.options[current.answer] + ' — '}${current.reason}`;
    lesson.href = current.page + '.html';
    next.textContent = round + 1 === rounds.length ? 'ดูคะแนน' : 'ไปด่านถัดไป';
    next.focus();
  });
  next.addEventListener('click', () => {
    round++;
    if (round < rounds.length) {
      showRound();
    } else {
      play.hidden = true;
      result.hidden = false;
      result.querySelector('[data-mission-score]').textContent = `${score} / ${rounds.length} คะแนน`;
      result.querySelector('h3').focus();
    }
  });
  mission.hidden = false;
}

const wheel = document.querySelector('[data-health-wheel]');
if (wheel) {
  const tasks = [
    ['เลือกน้ำเปล่า', 'วันนี้ลองดื่มน้ำเปล่ากับมื้ออาหารแทนน้ำหวานหนึ่งมื้อ', 'nutrition.html'],
    ['ลุกแล้วขยับ', 'เมื่อพักจากการนั่งทำการบ้าน ลองลุกเดินหรือเต้นตามเพลงที่ชอบ', 'movement.html'],
    ['พักหน้าจอ', 'คืนนี้ลองเก็บโทรศัพท์หรือแท็บเล็ตก่อนเวลาเข้านอน แล้วอ่านหนังสือที่ชอบสักพัก', 'sleep.html'],
    ['เช็กความรู้สึก', 'เขียนคำหนึ่งคำที่บอกความรู้สึกตอนนี้ แล้วลองนึกว่าอะไรทำให้รู้สึกแบบนั้น', 'mind.html'],
    ['มือสะอาดก่อนมื้ออาหาร', 'ก่อนมื้อถัดไป ล้างมือด้วยสบู่และน้ำ ถูให้ทั่วทั้งหลังมือ ซอกนิ้ว และปลายนิ้ว', 'hygiene.html'],
    ['เติมสีให้จาน', 'มื้อถัดไปลองเพิ่มผักที่ชอบ หรือเลือกผลไม้ทั้งผลเป็นของว่าง', 'nutrition.html']
  ];
  const disc = wheel.querySelector('.wheel-disc');
  const button = wheel.querySelector('.wheel-button');
  const result = wheel.querySelector('.wheel-result');
  const resultTitle = wheel.querySelector('.wheel-result-title');
  const resultDetail = wheel.querySelector('.wheel-result-detail');
  const lessonLink = wheel.querySelector('.wheel-lesson');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let remaining = [];
  let angle = 0;
  let spinning = false;

  button.addEventListener('click', async () => {
    if (spinning) return;
    spinning = true;
    button.setAttribute('aria-disabled', 'true');
    if (!remaining.length) remaining = tasks.map((_, index) => index);

    const [choice] = remaining.splice(Math.floor(Math.random() * remaining.length), 1);
    const target = 360 - (choice + .5) * (360 / tasks.length);
    const travel = 1440 + (target - angle + 360) % 360;
    disc.style.transform = `rotate(${target}deg)`;
    if (!reducedMotion.matches) {
      await disc.animate(
        [{ transform: `rotate(${angle}deg)` }, { transform: `rotate(${angle + travel}deg)` }],
        { duration: 1950, easing: 'cubic-bezier(.16,.75,.22,1)' }
      ).finished.catch(() => {});
    }
    angle = target;

    const [title, detail, link] = tasks[choice];
    result.hidden = false;
    resultTitle.textContent = `ภารกิจ ${choice + 1} · ${title}`;
    resultDetail.textContent = detail;
    lessonLink.href = link;
    button.removeAttribute('aria-disabled');
    spinning = false;
  });
  wheel.hidden = false;
}

const checklist = document.querySelector('[data-checklist]');
if (checklist) {
  const fields = [...checklist.querySelectorAll('input')];
  const progress = checklist.querySelector('output');
  const key = 'healthy-self-checklist-' + checklist.dataset.checklist;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) fields.forEach((field, index) => { field.checked = saved[index] === true; });
  } catch {
    // The checklist can still be used when browser storage is unavailable.
  }

  function showProgress() {
    const done = fields.filter(field => field.checked).length;
    progress.textContent = `ทำแล้ว ${done} จาก ${fields.length} ข้อ`;
  }

  checklist.addEventListener('change', () => {
    showProgress();
    try {
      localStorage.setItem(key, JSON.stringify(fields.map(field => field.checked)));
    } catch {
      // Keep the current choices visible for this visit.
    }
  });
  showProgress();
}
