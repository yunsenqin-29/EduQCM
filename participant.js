const AVATARS = ["🐼", "🦊", "🐸", "🐧", "🦁", "🐨", "🦄", "🐙", "🐢", "🐝", "🐱", "🐶"];
const ADMIN_NAMES = ["ChristopherH", "KarlH"];

const state = {
  questions: [],
  questionIndex: 0,
  attemptId: null,
  attemptToken: null,
  nickname: "",
  avatar: AVATARS[0],
  selectedChoices: new Set(),
  answers: new Map(),
  completion: null,
  error: "",
  loading: true
};

const quizContent = document.querySelector("#quiz-content");
const questionCount = document.querySelector("#question-count");
const status = document.querySelector("#save-status");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

async function api(action, { method = "GET", body } = {}) {
  const response = await fetch(`api.php?action=${encodeURIComponent(action)}`, {
    method,
    credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Le serveur a renvoyé une réponse illisible.");
  }
  if (!response.ok) {
    throw new Error(payload.error || "La requête a échoué.");
  }
  return payload;
}

function setStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("is-error", isError);
}

function renderIdentity() {
  const adminShortcut = ADMIN_NAMES.includes(state.nickname)
    ? `<a class="button button-quiet" id="admin-shortcut" href="admin.html?nickname=${encodeURIComponent(state.nickname)}">Accéder à l’administration</a>`
    : `<a class="button button-quiet" id="admin-shortcut" href="admin.html" hidden>Accéder à l’administration</a>`;

  quizContent.innerHTML = `
    <article class="quiz-card identity-card">
      <p class="eyebrow">AVANT DE COMMENCER</p>
      <h2 class="question-title">Choisis ton pseudo et ton avatar</h2>
      <p class="muted">Ton pseudo, ton avatar et ton résultat apparaîtront dans le classement. Tu peux utiliser un prénom ou un pseudo.</p>
      ${state.error ? `<p class="form-error" role="alert">${escapeHtml(state.error)}</p>` : ""}
      <form id="participant-form">
        <label class="field-label">Pseudo ou prénom
          <input class="text-field" type="text" name="nickname" value="${escapeHtml(state.nickname)}" maxlength="30" autocomplete="nickname" required>
        </label>
        <fieldset class="avatar-picker">
          <legend class="choices-editor-title">Choisis un avatar</legend>
          <div class="avatar-grid">
            ${AVATARS.map((avatar) => `
              <label class="avatar-choice">
                <input type="radio" name="avatar" value="${avatar}" ${avatar === state.avatar ? "checked" : ""}>
                <span aria-label="Avatar ${avatar}">${avatar}</span>
              </label>`).join("")}
          </div>
        </fieldset>
        <div class="quiz-actions-main">
          <button class="button button-primary" type="submit" ${state.loading ? "disabled" : ""}>Commencer le quiz</button>
          ${adminShortcut}
        </div>
      </form>
      ${state.loading ? `<p class="practice-hint">Chargement du quiz…</p>` : ""}
    </article>`;
}

function renderQuestion() {
  if (state.questionIndex >= state.questions.length) {
    renderCompletion();
    return;
  }

  const question = state.questions[state.questionIndex];
  const answered = state.answers.get(state.questionIndex);
  const revealed = Boolean(answered);
  const availableChoices = question.choices
    .map((text, index) => ({ text, index }))
    .filter((choice) => choice.text.trim() !== "");
  const choiceType = question.answerMode === "single" ? "radio" : "checkbox";
  const progress = Math.round(((state.questionIndex + 1) / state.questions.length) * 100);
  const choicesMarkup = availableChoices.length
    ? `<fieldset class="choice-list" ${revealed || !question.scorable ? "disabled" : ""} aria-label="Choix de réponse">
        ${availableChoices.map(({ text, index }) => {
          const selected = revealed
            ? answered.selected.includes(index)
            : state.selectedChoices.has(index);
          const isCorrect = revealed && answered.feedback.correctChoices.includes(text);
          const isIncorrect = revealed && selected && !isCorrect;
          return `<label class="choice-item ${isCorrect ? "is-correct" : ""} ${isIncorrect ? "is-incorrect" : ""}">
            <input type="${choiceType}" name="question-${state.questionIndex}" data-choice="${index}" ${selected ? "checked" : ""}>
            <span>${escapeHtml(text)}</span>
          </label>`;
        }).join("")}
      </fieldset>`
    : "";
  const answerHint = question.scorable
    ? question.answerMode === "single"
      ? "Sélectionne la bonne réponse."
      : question.answerMode === "all"
        ? "Coche toutes les bonnes réponses."
        : "Coche au moins une bonne réponse et aucune mauvaise réponse."
    : availableChoices.length > 0
      ? "La correction automatique n’est pas encore configurée pour cette question."
      : "Réponds de mémoire, puis affiche la correction.";
  const feedback = revealed ? renderFeedback(answered.feedback) : "";

  quizContent.innerHTML = `
    <article class="quiz-card">
      <div class="quiz-topline">
        <span>Question ${state.questionIndex + 1} sur ${state.questions.length}</span>
        <span class="quiz-topic">Tentative #${String(state.attemptId).padStart(6, "0")}</span>
      </div>
      <div class="progress-track" role="progressbar" aria-label="Progression du quiz" aria-valuenow="${state.questionIndex + 1}" aria-valuemin="1" aria-valuemax="${state.questions.length}">
        <div class="progress-fill" style="width: ${progress}%"></div>
      </div>
      <h2 class="question-title">${escapeHtml(question.question)}</h2>
      ${choicesMarkup}
      <p class="practice-hint">${answerHint}</p>
      ${feedback}
      <div class="quiz-actions">
        <button class="button button-secondary" type="button" data-action="previous" ${state.questionIndex === 0 ? "disabled" : ""}>← Précédente</button>
        <div class="quiz-actions-main">
          ${!revealed && question.scorable
            ? `<button class="button button-primary" type="button" data-action="check" ${state.selectedChoices.size === 0 ? "disabled" : ""}>Valider ma réponse</button>`
            : ""}
          ${!revealed
            ? `<button class="button ${question.scorable ? "button-secondary" : "button-primary"}" type="button" data-action="reveal">Afficher la correction</button>`
            : ""}
          ${revealed
            ? `<button class="button button-primary" type="button" data-action="next">${state.questionIndex === state.questions.length - 1 ? "Voir le classement" : "Question suivante"} →</button>`
            : ""}
        </div>
      </div>
    </article>`;
}

function renderFeedback(feedback) {
  const isScorable = feedback.isScorable;
  const heading = isScorable
    ? feedback.isCorrect ? "Bonne réponse !" : "À revoir"
    : "Voici la correction";
  const resultClass = isScorable
    ? feedback.isCorrect ? "is-correct" : "is-incorrect"
    : "";
  const correctAnswers = (feedback.correctChoices || [])
    .map((choice) => `<li>${escapeHtml(choice)}</li>`)
    .join("");

  return `<section class="feedback ${resultClass}" aria-live="polite">
    <h3>${heading}</h3>
    ${correctAnswers ? `<p class="feedback-label">${feedback.correctChoices.length > 1 ? "Bonnes réponses" : "Bonne réponse"}</p><ul class="correct-answers">${correctAnswers}</ul>` : ""}
    ${feedback.answer ? `<p class="feedback-label">Réponse attendue</p><p class="feedback-copy">${escapeHtml(feedback.answer)}</p>` : ""}
    ${feedback.explanation ? `<p class="feedback-label">Explication</p><p class="feedback-copy">${escapeHtml(feedback.explanation)}</p>` : ""}
  </section>`;
}

function renderCompletion() {
  const result = state.completion;
  const scoreCopy = result.score.total > 0
    ? `${result.score.correct} bonne${result.score.correct === 1 ? "" : "s"} réponse${result.score.correct === 1 ? "" : "s"} sur ${result.score.total} question${result.score.total === 1 ? "" : "s"} corrigée${result.score.total === 1 ? "" : "s"} (${result.score.percentage} %).`
    : "Aucune question n’était configurée pour une correction automatique.";
  const leaderboardRows = result.leaderboard.map((entry) => leaderboardRow(entry, result.attemptNumber)).join("");
  const playerAlreadyListed = result.leaderboard.some((entry) => entry.attemptNumber === result.attemptNumber);

  quizContent.innerHTML = `
    <article class="completion-card">
      <div class="completion-mark" aria-hidden="true">🏁</div>
      <p class="eyebrow">QUIZ TERMINÉ</p>
      <h2>${escapeHtml(state.nickname)}, voici ton résultat</h2>
      <p class="attempt-number">Tentative unique n° ${String(result.attemptNumber).padStart(6, "0")}</p>
      <p>${scoreCopy} Temps : ${formatDuration(result.durationSeconds)}. Classement : <strong>${result.rank}e</strong>.</p>
      <section class="leaderboard" aria-labelledby="leaderboard-title">
        <h3 id="leaderboard-title">Classement des tentatives</h3>
        ${leaderboardRows
          ? `<ol class="leaderboard-list">${leaderboardRows}</ol>`
          : `<p class="muted">Pas encore de résultats enregistrés.</p>`}
        ${!playerAlreadyListed && result.playerEntry
          ? `<p class="leaderboard-own">Ta tentative est classée ${result.rank}e.</p>`
          : ""}
      </section>
      <button class="button button-primary" type="button" data-action="restart">Recommencer le quiz</button>
    </article>`;
}

function leaderboardRow(entry, currentAttempt) {
  const score = entry.total > 0
    ? `${entry.correct}/${entry.total} · ${entry.percentage} %`
    : "Non noté";
  const currentClass = entry.attemptNumber === currentAttempt ? " is-current" : "";
  return `<li class="leaderboard-row${currentClass}">
    <span class="leaderboard-rank">${entry.rank}</span>
    <span class="leaderboard-avatar" aria-hidden="true">${escapeHtml(entry.avatar)}</span>
    <span class="leaderboard-name">${escapeHtml(entry.nickname)} <small>n° ${String(entry.attemptNumber).padStart(6, "0")}</small></span>
    <span class="leaderboard-score">${score}</span>
  </li>`;
}

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return minutes > 0 ? `${minutes} min ${remainingSeconds} s` : `${remainingSeconds} s`;
}

function render() {
  questionCount.textContent = `${state.questions.length} question${state.questions.length === 1 ? "" : "s"}`;
  if (state.error) {
    setStatus(state.error, true);
  } else {
    setStatus(state.loading ? "Chargement du quiz…" : "Quiz prêt");
  }

  if (!state.attemptId) {
    renderIdentity();
  } else if (state.completion) {
    renderCompletion();
  } else {
    renderQuestion();
  }
}

async function loadQuiz() {
  state.loading = true;
  render();
  try {
    const data = await api("quiz");
    state.questions = data.questions;
    state.error = "";
  } catch (error) {
    state.error = `Impossible de charger le quiz : ${error.message}`;
  } finally {
    state.loading = false;
    render();
  }
}

async function startAttempt(form) {
  const formData = new FormData(form);
  const nickname = String(formData.get("nickname") || "").trim();
  const avatar = String(formData.get("avatar") || "");
  form.querySelector('button[type="submit"]').disabled = true;
  try {
    state.error = "";
    setStatus("Création de ta tentative…");
    const result = await api("start", {
      method: "POST",
      body: { nickname, avatar }
    });
    state.attemptId = result.attemptId;
    state.attemptToken = result.attemptToken;
    state.questions = result.questions;
    state.nickname = nickname;
    state.avatar = avatar;
    state.questionIndex = 0;
    state.selectedChoices = new Set();
    state.answers.clear();
    state.completion = null;
    state.error = "";
    render();
  } catch (error) {
    state.nickname = nickname;
    state.error = error.message;
    render();
  }
}

async function answerCurrentQuestion(revealOnly = false) {
  const selectedIndexes = revealOnly ? [] : [...state.selectedChoices];
  quizContent.querySelectorAll("button, input").forEach((control) => {
    control.disabled = true;
  });

  try {
    setStatus("Correction de la réponse…");
    const feedback = await api("answer", {
      method: "POST",
      body: {
        attemptId: state.attemptId,
        attemptToken: state.attemptToken,
        questionIndex: state.questionIndex,
        selectedIndexes
      }
    });
    state.answers.set(state.questionIndex, { selected: selectedIndexes, feedback });
    state.selectedChoices = new Set();
    state.error = "";
    render();
  } catch (error) {
    state.error = error.message;
    render();
  }
}

async function advanceQuestion() {
  if (state.questionIndex < state.questions.length - 1) {
    state.questionIndex += 1;
    state.selectedChoices = new Set(state.answers.get(state.questionIndex)?.selected || []);
    render();
    return;
  }

  quizContent.querySelectorAll("button, input").forEach((control) => {
    control.disabled = true;
  });
  try {
    setStatus("Enregistrement du résultat…");
    state.completion = await api("finish", {
      method: "POST",
      body: { attemptId: state.attemptId, attemptToken: state.attemptToken }
    });
    state.error = "";
    render();
  } catch (error) {
    state.error = error.message;
    render();
  }
}

quizContent.addEventListener("input", (event) => {
  if (event.target.name !== "nickname") return;
  state.nickname = event.target.value;
  const link = quizContent.querySelector("#admin-shortcut");
  if (link) {
    const isAdminName = ADMIN_NAMES.includes(state.nickname.trim());
    link.hidden = !isAdminName;
    if (isAdminName) {
      link.href = `admin.html?nickname=${encodeURIComponent(state.nickname.trim())}`;
    }
  }
});

quizContent.addEventListener("submit", (event) => {
  if (event.target.id !== "participant-form") return;
  event.preventDefault();
  startAttempt(event.target);
});

quizContent.addEventListener("change", (event) => {
  const choiceIndex = Number(event.target.dataset.choice);
  if (!event.target.matches("[data-choice]") || !Number.isInteger(choiceIndex)) return;
  const question = state.questions[state.questionIndex];
  if (question.answerMode === "single") {
    state.selectedChoices.clear();
  }
  if (event.target.checked) {
    state.selectedChoices.add(choiceIndex);
  } else {
    state.selectedChoices.delete(choiceIndex);
  }
  const checkButton = quizContent.querySelector('[data-action="check"]');
  if (checkButton) checkButton.disabled = state.selectedChoices.size === 0;
});

quizContent.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (!action) return;

  if (action === "check") {
    answerCurrentQuestion(false);
  } else if (action === "reveal") {
    answerCurrentQuestion(true);
  } else if (action === "previous" && state.questionIndex > 0) {
    state.questionIndex -= 1;
    state.selectedChoices = new Set(state.answers.get(state.questionIndex)?.selected || []);
    render();
  } else if (action === "next") {
    advanceQuestion();
  } else if (action === "restart") {
    state.attemptId = null;
    state.attemptToken = null;
    state.questionIndex = 0;
    state.answers.clear();
    state.selectedChoices = new Set();
    state.completion = null;
    state.error = "";
    loadQuiz();
  }
});

loadQuiz();
