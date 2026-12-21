"use strict";

const CATEGORIES = [
  { id: "operation", name: "सवारी सञ्चालन", bank: 130, exam: 6, icon: "↔" },
  { id: "law", name: "सवारी ऐन तथा नियम", bank: 90, exam: 5, icon: "§" },
  { id: "mechanical", name: "प्राविधिक तथा यान्त्रिक ज्ञान", bank: 80, exam: 3, icon: "⚙" },
  { id: "environment", name: "वातावरणीय प्रदूषण", bank: 30, exam: 2, icon: "♧" },
  { id: "accident", name: "दुर्घटना सचेतना", bank: 60, exam: 3, icon: "⚠" },
  { id: "signs", name: "ट्राफिक संकेत", bank: 110, exam: 6, icon: "◈" }
];
const EXAM_COUNT = 25;
const MARKS_PER_QUESTION = 4;
const PASS_MARKS = 60;
const EXAM_SECONDS = 30 * 60;
const STORAGE_KEY = "dotm-ak-mock-history";
const LABELS = { A: "क", B: "ख", C: "ग", D: "घ" };
const DIGITS = "०१२३४५६७८९";
const RETRY_LABEL = "गलत भएका मात्र फेरि अभ्यास गर्नुहोस्";
const main = document.querySelector("#main");
const dialog = document.querySelector("#confirmation");
const categoryById = new Map(CATEGORIES.map(category => [category.id, category]));
const confirmed = QUESTIONS.filter(question => question.needsReview === false &&
  question.options.some(option => option.key === question.correct));

let view = "home";
let session;
let result;
let timerId;
let dialogAction;
let storageAvailable = true;
let history = readHistory();

function ne(value) {
  return String(value).replace(/[0-9]/g, digit => DIGITS[Number(digit)]);
}

function formatTime(seconds) {
  return ne(`${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function readHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const saved = JSON.parse(raw);
    return Array.isArray(saved.attempts) ?
      saved.attempts.filter(attempt => Number.isFinite(attempt?.score)) : [];
  } catch {
    storageAvailable = false;
    return [];
  }
}

function bestScore() {
  return history.reduce((best, attempt) => Math.max(best, attempt.score), 0);
}

function saveAttempt(attempt) {
  if (storageAvailable) history = readHistory();
  history.push(attempt);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ attempts: history, best: bestScore() }));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
}

function button(label, action, className = "secondary", attributes = "") {
  return `<button type="button" class="button ${className}" data-action="${action}" ${attributes}>${label}</button>`;
}

function heading(title) {
  return `<h1 class="page-title" tabindex="-1">${title}</h1>`;
}

function notice(message) {
  return `<p class="notice">${message}</p>`;
}

function emptyMockNotice() {
  return notice(`नमुना परीक्षा सुरु गर्न ${ne(EXAM_COUNT)} वटा पुष्टि भएका प्रश्न चाहिन्छ।
    अहिले ${ne(confirmed.length)} वटा उपलब्ध छन्।`);
}

function storageNotice() {
  return storageAvailable ? "" : notice("ब्राउजरले नतिजा भण्डारण गर्न दिएन। यो पृष्ठ खुला रहँदासम्म प्रगति देखिन्छ।");
}

function categoryCards() {
  return `<div class="category-grid">${CATEGORIES.map(category => {
    const count = QUESTIONS.filter(question => question.category === category.id).length;
    const available = confirmed.some(question => question.category === category.id);
    return `<article class="category-card">
      <span class="category-icon" aria-hidden="true">${category.icon}</span>
      <h3>${category.name}</h3>
      <p class="muted">प्रश्न सङ्ग्रह <strong>${ne(count)}/${ne(category.bank)}</strong></p>
      <p class="muted">परीक्षामा ${ne(category.exam)} प्रश्न · ${ne(category.exam * MARKS_PER_QUESTION)} अङ्क</p>
      ${button("अभ्यास गर्नुहोस्", "category", "secondary", `data-category="${category.id}"
        aria-label="${category.name} अभ्यास गर्नुहोस्" ${available ? "" : "disabled"}`)}
    </article>`;
  }).join("")}</div>`;
}

function renderHome() {
  return `<div class="dashboard">
    <section class="hero" aria-labelledby="home-title">
      <div class="road" aria-hidden="true"></div>
      <p class="kicker">वर्ग क / ट · लिखित परीक्षा</p>
      <h1 id="home-title" tabindex="-1">मोटरसाइकल लाइसेन्स लिखित परीक्षा अभ्यास</h1>
      <dl class="facts">
        <div><dt>प्रश्न</dt><dd>२५</dd></div>
        <div><dt>मिनेट</dt><dd>३०</dd></div>
        <div><dt>उत्तीर्णाङ्क</dt><dd>६०</dd></div>
      </dl>
      <p class="hero-note">प्रत्येक प्रश्न ४ अङ्कको छ। पूर्णाङ्क १०० हो। उत्तीर्ण हुन कम्तीमा १५ सही उत्तर चाहिन्छ।</p>
      <div class="actions">
        ${button("नमुना परीक्षा सुरु गर्नुहोस्", "start-mock", "primary", confirmed.length < EXAM_COUNT ? "disabled" : "")}
        ${button("अभ्यास गर्नुहोस्", "practice")}
      </div>
    </section>
    <section class="panel progress-panel" aria-labelledby="progress-title">
      <h2 id="progress-title">मेरो प्रगति</h2>
      <div class="stat"><span class="muted">उत्कृष्ट नमुना अङ्क</span><strong>${history.length ? `${ne(bestScore())}/१००` : "—"}</strong></div>
      <div class="stat"><span class="muted">नमुना परीक्षाका प्रयास</span><strong>${ne(history.length)}</strong></div>
      ${storageNotice()}
    </section>
    <section class="wide stack" aria-labelledby="category-title">
      ${confirmed.length < EXAM_COUNT ? emptyMockNotice() : ""}
      <div class="section-head">
        <h2 id="category-title">विषयअनुसार अभ्यास</h2>
        ${button("प्रश्न सङ्ग्रह हेर्नुहोस्", "bank")}
      </div>
      ${categoryCards()}
      <p class="muted">लिखित परीक्षाका प्रश्न यातायात व्यवस्था विभागको वर्ग क / ट का ५०० प्रश्नको सङ्ग्रहबाट सोधिन्छन्।</p>
    </section>
  </div>`;
}

function renderMockIntro() {
  return `<section class="panel stack">
    ${heading("नमुना परीक्षा")}
    <p>२५ प्रश्न · ३० मिनेट · पूर्णाङ्क १०० · उत्तीर्णाङ्क ६०</p>
    <p class="muted">उत्तर परिवर्तन गर्न र पछि हेर्न प्रश्नमा चिह्न लगाउन सक्नुहुन्छ। समय सकिएपछि परीक्षा आफैँ बुझाइन्छ।</p>
    ${confirmed.length < EXAM_COUNT ? emptyMockNotice() : ""}
    <div class="actions">${button("सुरु गर्नुहोस्", "start-mock", "primary", confirmed.length < EXAM_COUNT ? "disabled" : "")}</div>
  </section>`;
}

function renderPracticeIntro() {
  return `<section class="stack">
    ${heading("अभ्यास गर्नुहोस्")}
    <div class="panel stack">
      <p>सबै विषय वा आफूले अभ्यास गर्न चाहेको विषय छान्नुहोस्।</p>
      ${confirmed.length ? "" : notice("अभ्यासका लागि पुष्टि भएका प्रश्न थपिएका छैनन्।")}
      <div class="actions">${button("सबै", "category", "primary", `data-category="all" ${confirmed.length ? "" : "disabled"}`)}</div>
    </div>
    ${categoryCards()}
  </section>`;
}

function render(viewName, focusHeading = true) {
  view = viewName;
  const screens = {
    home: renderHome, mock: renderMockIntro, practice: renderPracticeIntro,
    exam: renderExam, drill: renderDrill, result: renderResult, bank: renderBank
  };
  main.innerHTML = screens[view]();
  const section = { exam: "mock", result: "mock", drill: "practice" }[view] ?? view;
  document.querySelectorAll(".sidebar a").forEach(link => {
    if (link.dataset.action === section) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (view === "exam") tick();
  if (view === "bank") updateBank();
  if (focusHeading) (main.querySelector("h1") ?? main).focus();
}

function createSession(questions, category) {
  return { questions, category, index: 0, answers: new Map(), flags: new Set() };
}

function startMock() {
  if (confirmed.length < EXAM_COUNT) return;
  const pool = shuffle(confirmed);
  const selection = CATEGORIES.flatMap(category =>
    pool.filter(question => question.category === category.id).slice(0, category.exam));
  const mixed = selection.length < EXAM_COUNT;
  const selected = new Set(selection);
  const extras = pool.filter(question => !selected.has(question)).slice(0, EXAM_COUNT - selection.length);
  session = createSession(shuffle([...selection, ...extras]));
  session.mixed = mixed;
  session.started = Date.now();
  session.deadline = session.started + EXAM_SECONDS * 1000;
  render("exam");
  timerId = window.setInterval(tick, 250);
}

function startPractice(category, source = confirmed) {
  const pool = category === "all" || category === "retry"
    ? source : source.filter(question => question.category === category);
  if (!pool.length) return;
  session = createSession(shuffle(pool), category);
  render("drill");
}

function tick() {
  if (view !== "exam") return;
  const remaining = Math.min(EXAM_SECONDS, Math.max(0, Math.ceil((session.deadline - Date.now()) / 1000)));
  if (!remaining) {
    submitMock(true);
    return;
  }
  const timer = document.querySelector("#timer");
  const output = timer.querySelector("strong");
  const label = formatTime(remaining);
  if (output.textContent !== label) output.textContent = label;
  timer.classList.toggle("warning", remaining <= 300);
  document.querySelector("#time-warning").hidden = remaining > 300;
}

function imageMarkup(question) {
  if (!question.image) return "";
  return `<figure class="sign">
    <img src="${escapeHtml(question.image)}" alt="प्रश्नमा देखाइएको ट्राफिक संकेत">
    <figcaption hidden>संकेतको तस्विर उपलब्ध छैन</figcaption>
  </figure>`;
}

function optionsMarkup(question, mode, answer) {
  const interactive = mode === "mock" || (mode === "practice" && !answer);
  return `<ul class="options">${question.options.map(option => {
    const selected = answer === option.key;
    const label = `<span class="option-label">(${LABELS[option.key]})</span><span>${escapeHtml(option.text)}</span>`;
    if (interactive) {
      return `<li><button type="button" class="option" data-action="answer" data-key="${option.key}" aria-pressed="${selected}">${label}</button></li>`;
    }
    let state = "";
    if (mode === "practice" && option.key === question.correct) state = "correct";
    else if (mode === "practice" && selected) state = "incorrect";
    return `<li class="option ${state}">${label}</li>`;
  }).join("")}</ul>`;
}

function answerText(question, key) {
  const option = question.options.find(item => item.key === key);
  return option ? `(${LABELS[key]}) ${escapeHtml(option.text)}` : "उत्तर दिइएको छैन";
}

function answerDetails(question, verified = true) {
  if (!verified || question.correct === null) return "<p>सही उत्तर पुष्टि हुन बाँकी छ।</p>";
  return `<p><strong>सही उत्तर</strong> · ${answerText(question, question.correct)}</p>
    ${question.explanation ? `<p>${escapeHtml(question.explanation)}</p>` : ""}`;
}

function getQuestion() {
  return session.questions[session.index];
}

function questionTitle(question) {
  return `<h2 id="question-title" tabindex="-1">${escapeHtml(question.question)}</h2>`;
}

function navigationButtons(isMock) {
  const last = session.index === session.questions.length - 1;
  return `<div class="actions">
    ${button("अघिल्लो", "previous", "secondary", session.index === 0 ? "disabled" : "")}
    ${button("अर्को", "next", "primary", last ? "disabled" : "")}
    ${isMock ? button("बुझाउनुहोस्", "submit") : ""}
  </div>`;
}

function renderExam() {
  const question = getQuestion();
  const flagged = session.flags.has(question.id);
  return `<div class="stack">
    <div class="split exam-top">
      ${heading("नमुना परीक्षा")}
      <p id="timer" class="timer" role="timer">बाँकी समय <strong>${formatTime(EXAM_SECONDS)}</strong></p>
    </div>
    <div role="status"><p id="time-warning" class="notice" hidden>बाँकी समय ५ मिनेट वा सोभन्दा कम छ।</p></div>
    ${session.mixed ? notice("पूर्ण प्रश्न सङ्ग्रह उपलब्ध छैन। कुनै विषयमा कम भएका प्रश्नको सट्टा अरू विषयका प्रश्न राखिएका छन्।") : ""}
    <div class="exam-grid">
      <section class="panel stack" aria-labelledby="question-title">
        <p class="kicker">प्रश्न ${ne(session.index + 1)}/${ne(EXAM_COUNT)} · ${categoryById.get(question.category).name}</p>
        ${questionTitle(question)}
        ${imageMarkup(question)}
        ${optionsMarkup(question, "mock", session.answers.get(question.id))}
        ${button(flagged ? "पछि हेर्ने चिह्न हटाउनुहोस्" : "पछि हेर्न चिह्न लगाउनुहोस्", "flag", "secondary flag", `aria-pressed="${flagged}"`)}
        ${navigationButtons(true)}
      </section>
      <section class="panel stack" aria-label="प्रश्न सूची">
        <h2>प्रश्न सूची</h2>
        <p class="muted">उत्तर दिएका ${ne(session.answers.size)}/${ne(EXAM_COUNT)} · चिह्न लगाएका ${ne(session.flags.size)}</p>
        <div class="palette">${session.questions.map((item, index) => {
          const answered = session.answers.has(item.id);
          const hasFlag = session.flags.has(item.id);
          const description = `प्रश्न ${ne(index + 1)}, ${answered ? "उत्तर दिइएको" : "उत्तर बाँकी"}${hasFlag ? ", चिह्न लगाइएको" : ""}`;
          return button(ne(index + 1), "jump", `${answered ? "answered" : "unanswered"} ${hasFlag ? "flagged" : ""}`,
            `data-index="${index}" aria-label="${description}" ${index === session.index ? 'aria-current="step"' : ""}`);
        }).join("")}</div>
      </section>
    </div>
  </div>`;
}

function renderDrill() {
  const question = getQuestion();
  const answer = session.answers.get(question.id);
  const count = session.questions.length;
  const correct = session.questions.filter(item => session.answers.get(item.id) === item.correct).length;
  return `<div class="stack">
    ${heading("अभ्यास गर्नुहोस्")}
    <section class="panel stack" aria-labelledby="question-title">
      <div class="split">
        <span class="kicker">प्रश्न ${ne(session.index + 1)}/${ne(count)}</span>
        <span>सही उत्तर ${ne(correct)}/${ne(session.answers.size)}</span>
      </div>
      <progress value="${session.answers.size}" max="${count}" aria-label="अभ्यासको प्रगति"></progress>
      <p class="muted">${categoryById.get(question.category).name}</p>
      ${questionTitle(question)}
      ${imageMarkup(question)}
      ${optionsMarkup(question, "practice", answer)}
      ${answer ? `<div id="feedback" tabindex="-1" class="feedback ${answer === question.correct ? "good" : "bad"}">
        <p><strong>${answer === question.correct ? "सही" : "गलत"}</strong> · मेरो उत्तर ${answerText(question, answer)}</p>
        ${answerDetails(question)}
      </div>` : ""}
      ${session.answers.size === count ? '<p role="status" class="pass">अभ्यास पूरा भयो।</p>' : ""}
      ${navigationButtons(false)}
      <div class="actions">${button("फेरि सुरु गर्नुहोस्", "restart")}${button("विषय छान्नुहोस्", "practice")}</div>
    </section>
  </div>`;
}

function submitMock(expired) {
  if (view !== "exam") return;
  clearInterval(timerId);
  if (dialog.open) {
    dialogAction = undefined;
    dialog.close("cancel");
  }
  const rows = session.questions.map(question => ({ question, answer: session.answers.get(question.id) }));
  const correct = rows.filter(row => row.answer === row.question.correct).length;
  const elapsed = expired ? EXAM_SECONDS : Math.max(0, Math.min(EXAM_SECONDS,
    Math.floor((Date.now() - session.started) / 1000)));
  result = { rows, correct, elapsed, expired, score: correct * MARKS_PER_QUESTION };
  saveAttempt({ score: result.score, correct, elapsed, date: new Date().toISOString() });
  render("result");
}

function isWrong(row) {
  return Boolean(row.answer) && row.answer !== row.question.correct;
}

function renderResult() {
  const passed = result.score >= PASS_MARKS;
  return `<div class="stack">
    ${heading("नतिजा")}
    ${result.expired ? notice("समय सकिएकाले परीक्षा स्वतः बुझाइयो।") : ""}
    ${storageNotice()}
    <section class="panel stack" aria-label="प्राप्ताङ्क">
      <div class="split">
        <p class="score">${ne(result.score)}/१००</p>
        <h2 class="${passed ? "pass" : "fail"}">${passed ? "उत्तीर्ण" : "अनुत्तीर्ण"}</h2>
      </div>
      <p>सही उत्तर ${ne(result.correct)}/२५ · लागेको समय ${formatTime(result.elapsed)}</p>
      <div class="actions">
        ${button(RETRY_LABEL, "retry", "primary", result.rows.some(isWrong) ? "" : "disabled")}
        ${button("नयाँ नमुना परीक्षा", "start-mock")}
        ${button("गृहपृष्ठ", "home")}
      </div>
    </section>
    <section class="panel stack" aria-labelledby="breakdown-title">
      <h2 id="breakdown-title">विषयगत नतिजा</h2>
      <div class="breakdowns">${CATEGORIES.map(category => {
        const rows = result.rows.filter(row => row.question.category === category.id);
        const right = rows.filter(row => row.answer === row.question.correct).length;
        return `<div>
          <p class="split"><span>${category.name}</span><strong>${ne(right)}/${ne(rows.length)}</strong></p>
          <progress value="${right}" max="${rows.length || 1}" aria-label="${category.name}"></progress>
        </div>`;
      }).join("")}</div>
    </section>
    <section class="stack" aria-labelledby="review-title">
      <div class="section-head">
        <h2 id="review-title">उत्तर समीक्षा</h2>
        <div class="actions">
          ${button("सबै", "filter-review", "secondary filter", 'data-filter="all" aria-pressed="true"')}
          ${button("गलत भएका मात्र", "filter-review", "secondary filter", 'data-filter="wrong" aria-pressed="false"')}
        </div>
      </div>
      <div id="review-list" class="stack">${reviewRows(false)}</div>
    </section>
  </div>`;
}

function reviewRows(wrongOnly) {
  const markup = result.rows.map((row, index) => {
    if (wrongOnly && !isWrong(row)) return "";
    const { question, answer } = row;
    const feedback = answer === question.correct ? "सही" : answer ? "गलत" : "उत्तर बाँकी";
    return `<article class="panel review-card stack">
      <span class="tag">${categoryById.get(question.category).name} · ${feedback}</span>
      <h3>${ne(index + 1)}. ${escapeHtml(question.question)}</h3>
      ${imageMarkup(question)}
      ${optionsMarkup(question, "review", answer)}
      <p><strong>मेरो उत्तर</strong> · ${answerText(question, answer)}</p>
      ${answerDetails(question)}
    </article>`;
  }).join("");
  return markup || '<p class="panel">गलत उत्तर दिएका प्रश्न छैनन्।</p>';
}

function renderBank() {
  return `<div class="stack">
    ${heading("प्रश्न सङ्ग्रह")}
    <div class="panel form-grid">
      <label>विषय
        <select id="bank-category">
          <option value="all">सबै</option>
          ${CATEGORIES.map(category => `<option value="${category.id}">${category.name}</option>`).join("")}
        </select>
      </label>
      <label>प्रश्न खोज्नुहोस्
        <input type="search" id="bank-search" placeholder="प्रश्नको शब्द लेख्नुहोस्">
      </label>
    </div>
    <p id="bank-count" class="muted" role="status"></p>
    <div id="bank-list" class="stack"></div>
  </div>`;
}

function updateBank() {
  const category = document.querySelector("#bank-category").value;
  const term = document.querySelector("#bank-search").value.trim().normalize();
  const matches = QUESTIONS.filter(question =>
    (category === "all" || question.category === category) && question.question.normalize().includes(term));
  document.querySelector("#bank-count").textContent = `${ne(matches.length)} प्रश्न`;
  document.querySelector("#bank-list").innerHTML = matches.map(question => `<article class="panel bank-card stack">
    <span class="tag">${categoryById.get(question.category).name}${question.needsReview || !question.correct ? " · जाँच बाँकी" : ""}</span>
    <h2>${escapeHtml(question.question)}</h2>
    ${imageMarkup(question)}
    ${optionsMarkup(question, "bank")}
    <details>
      <summary>सही उत्तर हेर्नुहोस्</summary>
      <div class="feedback">${answerDetails(question, !question.needsReview)}</div>
    </details>
  </article>`).join("") || `<p class="panel">${QUESTIONS.length ? "खोजसँग मिल्ने प्रश्न भेटिएन।" : "प्रश्न सङ्ग्रहमा प्रश्न थपिएका छैनन्।"}</p>`;
}

function confirmAction(title, message, label, callback) {
  document.querySelector("#dialog-title").textContent = title;
  document.querySelector("#dialog-message").textContent = message;
  document.querySelector("#dialog-confirm").textContent = label;
  dialogAction = callback;
  dialog.showModal();
}

function navigate(destination) {
  if (view === "exam") {
    confirmAction("परीक्षा छोड्ने?", "अहिलेसम्म दिएका उत्तर रद्द हुनेछन्।", "परीक्षा छोड्नुहोस्", () => {
      clearInterval(timerId);
      render(destination);
    });
    return;
  }
  render(destination);
}

function refreshQuestion(selector) {
  render(view, false);
  main.querySelector(selector)?.focus();
}

function handleAction(control) {
  const { action } = control.dataset;
  if (view === "exam" && Date.now() >= session.deadline) {
    submitMock(true);
    return;
  }
  switch (action) {
    case "home":
    case "mock":
    case "practice":
    case "bank":
      navigate(action);
      break;
    case "start-mock":
      startMock();
      break;
    case "category":
      startPractice(control.dataset.category);
      break;
    case "answer": {
      const { key } = control.dataset;
      session.answers.set(getQuestion().id, key);
      refreshQuestion(view === "drill" ? "#feedback" : `[data-key="${key}"]`);
      break;
    }
    case "flag":
      if (!session.flags.delete(getQuestion().id)) session.flags.add(getQuestion().id);
      refreshQuestion(".flag");
      break;
    case "previous":
      session.index--;
      refreshQuestion("#question-title");
      break;
    case "next":
      session.index++;
      refreshQuestion("#question-title");
      break;
    case "jump":
      session.index = Number(control.dataset.index);
      refreshQuestion("#question-title");
      break;
    case "submit": {
      const unanswered = EXAM_COUNT - session.answers.size;
      confirmAction("परीक्षा बुझाउने?", `उत्तर दिन बाँकी प्रश्न ${ne(unanswered)} वटा छन्।`, "बुझाउनुहोस्",
        () => submitMock(Date.now() >= session.deadline));
      break;
    }
    case "restart":
      confirmAction("अभ्यास फेरि सुरु गर्ने?", "अहिलेसम्मको अभ्यास प्रगति मेटिनेछ।", "फेरि सुरु गर्नुहोस्",
        () => startPractice(session.category, session.questions));
      break;
    case "filter-review":
      main.querySelectorAll(".filter").forEach(item => item.setAttribute("aria-pressed", String(item === control)));
      document.querySelector("#review-list").innerHTML = reviewRows(control.dataset.filter === "wrong");
      break;
    case "retry":
      startPractice("retry", result.rows.filter(isWrong).map(row => row.question));
      break;
  }
}

document.addEventListener("click", event => {
  const control = event.target.closest("[data-action]");
  if (!control || control.disabled) return;
  if (control instanceof HTMLAnchorElement) event.preventDefault();
  handleAction(control);
});
dialog.querySelector("form").addEventListener("submit", event => {
  event.preventDefault();
  const callback = dialogAction;
  dialogAction = undefined;
  dialog.close();
  if (event.submitter?.value === "confirm") callback?.();
});
dialog.addEventListener("cancel", () => {
  dialogAction = undefined;
});
document.addEventListener("input", event => {
  if (event.target.id === "bank-search") updateBank();
});
document.addEventListener("change", event => {
  if (event.target.id === "bank-category") updateBank();
});
document.addEventListener("error", event => {
  const image = event.target;
  if (image.matches?.(".sign img")) {
    image.hidden = true;
    image.nextElementSibling.hidden = false;
  }
}, true);
document.addEventListener("visibilitychange", tick);

render("home", false);
