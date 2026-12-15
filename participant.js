const AVATARS = ["🐼", "🦊", "🐸", "🐧", "🦁", "🐨", "🦄", "🐙", "🐢", "🐝", "🐱", "🐶"];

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
  sharedResult: null,
  sharedResultError: "",
  error: "",
  loading: true
};

const STATIC_MODE = document.documentElement.dataset.quizMode === "static";
const staticSession = {
  questions: null,
  attempt: null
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

async function api(action, { method = "GET", body, query = {} } = {}) {
  if (STATIC_MODE) {
    return staticApi(action, { method, body, query });
  }

  const parameters = new URLSearchParams({ action });
  Object.entries(query).forEach(([key, value]) => parameters.set(key, String(value)));
  const response = await fetch(`api.php?${parameters}`, {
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

function staticQuestionIsScorable(question) {
  const choices = question.choices || [];
  const texts = choices.map((choice) => String(choice.text || "").trim());
  const correctCount = choices.filter((choice) => choice.correct).length;
  const hasFourDistinctFilledChoices = texts.length === 4
    && texts.every(Boolean)
    && new Set(texts.map((text) => text.toLocaleLowerCase())).size === 4;
  const validCorrectCount = question.answerMode === "single"
    ? correctCount === 1
    : correctCount >= 2;
  return hasFourDistinctFilledChoices && validCorrectCount;
}

async function loadStaticQuestions() {
  if (staticSession.questions) return staticSession.questions;

  const response = await fetch("quiz.json");
  if (!response.ok) {
    throw new Error("Impossible de charger le fichier du quiz.");
  }
  const data = await response.json();
  const questions = Array.isArray(data) ? data : data.questions;
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error("Le fichier du quiz ne contient aucune question.");
  }

  staticSession.questions = questions.map((question) => ({
    ...question,
    scorable: staticQuestionIsScorable(question)
  }));
  return staticSession.questions;
}

function staticPublicQuestions(questions) {
  return questions.map((question, index) => ({
    index,
    topic: question.topic,
    question: question.question,
    answerMode: question.answerMode,
    choices: question.choices.map((choice) => choice.text),
    scorable: question.scorable
  }));
}

function staticCorrectIndexes(question) {
  return question.choices
    .map((choice, index) => choice.correct && choice.text.trim() ? index : -1)
    .filter((index) => index >= 0);
}

function staticGradeAnswer(question, selected) {
  const correct = staticCorrectIndexes(question);
  if (question.answerMode === "single") {
    return selected.length === 1 && correct.length === 1 && selected[0] === correct[0];
  }
  const onlyCorrectSelected = selected.length > 0
    && selected.every((index) => correct.includes(index));
  return onlyCorrectSelected
    && (question.answerMode === "any" || selected.length === correct.length);
}

function staticPointsForAnswer(question, selected) {
  if (!question.scorable) return 0;
  const correct = staticCorrectIndexes(question);
  const correctSelected = selected.filter((index) => correct.includes(index)).length;
  const hasIncorrectSelection = selected.some((index) => !correct.includes(index));
  if (hasIncorrectSelection) return 0;
  if (question.answerMode === "any") return correctSelected > 0 ? 100 : 0;
  if (question.answerMode === "single") return staticGradeAnswer(question, selected) ? 100 : 0;
  return Math.round(100 * correctSelected / correct.length);
}

function staticFeedback(question, selected) {
  const isScorable = question.scorable;
  const isCorrect = isScorable ? staticGradeAnswer(question, selected) : null;
  return {
    isScorable,
    isCorrect,
    pointsAwarded: isScorable ? staticPointsForAnswer(question, selected) : null,
    pointsPossible: isScorable ? 100 : null,
    correctChoices: question.choices
      .filter((choice) => choice.correct && choice.text.trim())
      .map((choice) => choice.text),
    answer: question.answer,
    explanation: question.explanation
  };
}

async function staticApi(action, { body = {}, query = {} } = {}) {
  if (action === "quiz") {
    return { questions: staticPublicQuestions(await loadStaticQuestions()) };
  }
  if (action === "start") {
    const questions = await loadStaticQuestions();
    const attemptId = Math.floor(100000 + Math.random() * 900000);
    staticSession.attempt = {
      attemptId,
      startedAt: Date.now(),
      nickname: body.nickname,
      avatar: body.avatar,
      responses: new Map()
    };
    return { attemptId, attemptToken: "", questions: staticPublicQuestions(questions) };
  }
  if (action === "answer") {
    const attempt = staticSession.attempt;
    const questionIndex = body.questionIndex;
    if (!attempt || !Number.isInteger(questionIndex)
      || questionIndex < 0 || questionIndex >= staticSession.questions.length) {
      throw new Error("Cette tentative n’est pas valide.");
    }
    const question = staticSession.questions[questionIndex];
    const selectedIndexes = Array.isArray(body.selectedIndexes)
      ? [...new Set(body.selectedIndexes)]
      : [];
    if (selectedIndexes.some((index) => !Number.isInteger(index) || index < 0 || index >= 4)) {
      throw new Error("La sélection des réponses est invalide.");
    }
    attempt.responses.set(questionIndex, selectedIndexes);
    return staticFeedback(question, selectedIndexes);
  }
  if (action === "finish") {
    const attempt = staticSession.attempt;
    if (!attempt) throw new Error("Cette tentative n’est pas valide.");
    const questions = staticSession.questions;
    const scorableQuestions = questions.filter((question) => question.scorable);
    let correct = 0;
    let pointsEarned = 0;
    questions.forEach((question, index) => {
      if (!question.scorable) return;
      const selected = attempt.responses.get(index) || [];
      pointsEarned += staticPointsForAnswer(question, selected);
      if (staticGradeAnswer(question, selected)) correct += 1;
    });
    const pointsPossible = scorableQuestions.length * 100;
    return {
      attemptNumber: attempt.attemptId,
      nickname: attempt.nickname,
      avatar: attempt.avatar,
      score: {
        correct,
        total: scorableQuestions.length,
        totalQuestions: questions.length,
        pointsEarned,
        pointsPossible,
        percentage: pointsPossible > 0
          ? Math.round(100 * pointsEarned / pointsPossible)
          : null
      },
      durationSeconds: Math.max(0, Math.floor((Date.now() - attempt.startedAt) / 1000))
    };
  }
  if (action === "shared_result") {
    return decodeStaticResult(query.shared);
  }
  throw new Error("Cette action n’est pas disponible dans la version statique.");
}

function encodeStaticResult(result) {
  const bytes = new TextEncoder().encode(JSON.stringify(result));
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function decodeStaticResult(encoded) {
  if (typeof encoded !== "string" || encoded.length > 2000 || !/^[A-Za-z0-9_-]+$/.test(encoded)) {
    throw new Error("Le résultat partagé est invalide.");
  }
  try {
    const base64 = encoded.replaceAll("-", "+").replaceAll("_", "/");
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const result = JSON.parse(new TextDecoder().decode(bytes));
    const score = result.score;
    if (typeof result.nickname !== "string" || result.nickname.length > 30
      || !AVATARS.includes(result.avatar)
      || !score || !Number.isInteger(score.correct) || !Number.isInteger(score.total)
      || !Number.isInteger(score.totalQuestions) || !Number.isInteger(score.pointsEarned)
      || !Number.isInteger(score.pointsPossible) || !Number.isInteger(result.attemptNumber)
      || !Number.isInteger(result.durationSeconds)) {
      throw new Error("Le résultat partagé est invalide.");
    }
    return result;
  } catch {
    throw new Error("Le résultat partagé est invalide ou incomplet.");
  }
}

function setStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("is-error", isError);
}

function renderIdentity() {
  quizContent.innerHTML = `
    <article class="quiz-card identity-card">
      <p class="eyebrow">AVANT DE COMMENCER</p>
      <h2 class="question-title">Choisis ton pseudo et ton avatar</h2>
      <p class="muted">Choisis un pseudo ou un prénom et un avatar avant de commencer le quiz.</p>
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
            <span class="choice-marker" aria-hidden="true">${String.fromCharCode(65 + index)}</span>
            <span class="choice-copy">${escapeHtml(text)}</span>
          </label>`;
        }).join("")}
      </fieldset>`
    : "";
  const answerHint = question.scorable
    ? question.answerMode === "single"
      ? "Sélectionne la bonne réponse pour obtenir 100 points."
      : question.answerMode === "all"
        ? "Chaque bonne réponse cochée rapporte une part des 100 points; une mauvaise réponse donne 0."
        : "Une bonne réponse suffit pour obtenir 100 points; ne coche aucune mauvaise réponse."
    : availableChoices.length > 0
      ? "La correction automatique n’est pas encore configurée pour cette question."
      : "Réponds de mémoire, puis affiche la correction.";
  const feedback = revealed ? renderFeedback(answered.feedback) : "";

  quizContent.innerHTML = `
    <article class="quiz-card question-card">
      <div class="quiz-topline">
        <span class="quiz-topic">${escapeHtml(question.topic || "Guide numérique")}</span>
        <span class="question-step">Question ${state.questionIndex + 1} / ${state.questions.length}<span aria-hidden="true">·</span>Tentative #${String(state.attemptId).padStart(6, "0")}</span>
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
            ? `<button class="button button-primary" type="button" data-action="next">${state.questionIndex === state.questions.length - 1 ? "Voir mon score" : "Question suivante"} →</button>`
            : ""}
        </div>
      </div>
    </article>`;
}

function renderFeedback(feedback) {
  const isScorable = feedback.isScorable;
  const isPartial = isScorable && !feedback.isCorrect && feedback.pointsAwarded > 0;
  const heading = !isScorable
    ? "Voici la correction"
    : feedback.isCorrect ? "Bonne réponse !" : isPartial ? "Points partiels" : "À revoir";
  const resultClass = !isScorable
    ? ""
    : feedback.isCorrect ? "is-correct" : isPartial ? "is-partial" : "is-incorrect";
  const correctAnswers = (feedback.correctChoices || [])
    .map((choice) => `<li>${escapeHtml(choice)}</li>`)
    .join("");

  return `<section class="feedback ${resultClass}" aria-live="polite">
    <h3>${heading}</h3>
    ${isScorable ? `<p class="feedback-points">${feedback.pointsAwarded} / ${feedback.pointsPossible} points</p>` : ""}
    ${correctAnswers ? `<p class="feedback-label">${feedback.correctChoices.length > 1 ? "Bonnes réponses" : "Bonne réponse"}</p><ul class="correct-answers">${correctAnswers}</ul>` : ""}
    ${feedback.answer ? `<p class="feedback-label">Réponse attendue</p><p class="feedback-copy">${escapeHtml(feedback.answer)}</p>` : ""}
    ${feedback.explanation ? `<p class="feedback-label">Explication</p><p class="feedback-copy">${escapeHtml(feedback.explanation)}</p>` : ""}
  </section>`;
}

function renderCompletion() {
  const result = state.completion;
  quizContent.innerHTML = `
    <article class="completion-card">
      <div class="completion-mark" aria-hidden="true">🏁</div>
      <p class="eyebrow">QUIZ TERMINÉ</p>
      <h2>${escapeHtml(state.nickname)}, voici ton score</h2>
      <p class="attempt-number">Tentative unique n° ${String(result.attemptNumber).padStart(6, "0")}</p>
      <p>${scoreDescription(result)} Temps : ${formatDuration(result.durationSeconds)}.</p>
      <div class="score-actions">
        <button class="button button-primary" type="button" data-action="download-result">Télécharger mon score en JPEG</button>
        <button class="button button-secondary" type="button" data-action="share-result">Partager mon score par lien</button>
      </div>
      <button class="button button-quiet restart-button" type="button" data-action="restart">Recommencer le quiz</button>
    </article>`;
}

function scoreDescription(result) {
  const score = result.score;
  const pointsText = score.pointsPossible > 0
    ? `${score.pointsEarned}/${score.pointsPossible} points (${score.percentage} % du maximum)`
    : "aucune question ne pouvait être notée automatiquement";
  const correctText = `${score.correct}/${score.totalQuestions} questions entièrement réussies`;
  const ungradedCount = score.totalQuestions - score.total;
  const ungradedText = ungradedCount > 0
    ? ` ${ungradedCount} question${ungradedCount === 1 ? " n’était" : "s n’étaient"} pas configurée${ungradedCount === 1 ? "" : "s"} pour la correction automatique.`
    : "";
  return `Score : ${pointsText}. ${correctText}.${ungradedText}`;
}

function renderSharedResult() {
  const result = state.sharedResult;
  quizContent.innerHTML = `
    <article class="completion-card shared-result-card">
      <div class="completion-mark" aria-hidden="true">${escapeHtml(result.avatar)}</div>
      <p class="eyebrow">SCORE PARTAGÉ</p>
      <h2>${escapeHtml(result.nickname)}, voici le résultat partagé</h2>
      <p class="attempt-number">Tentative unique n° ${String(result.attemptNumber).padStart(6, "0")}</p>
      <p>${scoreDescription(result)} Temps : ${formatDuration(result.durationSeconds)}.</p>
      <div class="score-actions">
        <button class="button button-primary" type="button" data-action="download-result">Télécharger ce score en JPEG</button>
        <button class="button button-secondary" type="button" data-action="share-result">Partager ce lien</button>
      </div>
      <a class="button button-quiet restart-button" href="./">Faire le quiz</a>
    </article>`;
}

function renderSharedResultError() {
  quizContent.innerHTML = `
    <article class="empty-card">
      <h2>Résultat indisponible</h2>
      <p>${escapeHtml(state.sharedResultError)}</p>
      <a class="button button-primary" href="./">Aller au quiz</a>
    </article>`;
}

function createResultImage(result, nickname, avatar) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Impossible de créer l’image sur cet appareil.");
  }

  context.fillStyle = "#f1f5ff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#ffffff";
  context.fillRect(54, 54, 1092, 522);
  context.fillStyle = "#315fe8";
  context.fillRect(54, 54, 1092, 12);
  context.fillStyle = "#315fe8";
  context.font = "700 24px sans-serif";
  context.fillText("QUIZ • GUIDE NUMÉRIQUE", 100, 133);
  context.fillStyle = "#17243b";
  context.font = "700 42px sans-serif";
  context.fillText("Mon résultat", 100, 205);
  context.font = "72px sans-serif";
  context.fillText(avatar, 100, 317);
  context.fillStyle = "#17243b";
  context.font = "700 38px sans-serif";
  context.fillText(nickname, 205, 292, 850);
  context.fillStyle = "#315fe8";
  context.font = "700 54px sans-serif";
  context.fillText(`${result.score.pointsEarned} / ${result.score.pointsPossible} points`, 205, 375, 850);
  context.fillStyle = "#64728a";
  context.font = "26px sans-serif";
  context.fillText(
    `${result.score.correct} / ${result.score.totalQuestions} questions entièrement réussies`,
    205,
    425,
    850
  );
  context.fillText(`Tentative n° ${String(result.attemptNumber).padStart(6, "0")}`, 100, 515);
  context.fillText(new Date().toLocaleDateString("fr-FR"), 920, 515);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("La création de l’image JPEG a échoué."));
    }, "image/jpeg", 0.92);
  });
}

async function downloadResultImage() {
  const result = state.completion || state.sharedResult;
  const nickname = state.completion ? state.nickname : result.nickname;
  const avatar = state.completion ? state.avatar : result.avatar;
  try {
    const blob = await createResultImage(result, nickname, avatar);
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `score-qcm-${String(result.attemptNumber).padStart(6, "0")}.jpg`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    setStatus("Image JPEG téléchargée");
  } catch (error) {
    setStatus(error.message, true);
  }
}

function resultShareUrl() {
  if (state.sharedResult) return window.location.href;
  const url = new URL(window.location.href);
  url.search = "";
  if (STATIC_MODE) {
    url.searchParams.set("shared", encodeStaticResult({
      attemptNumber: state.completion.attemptNumber,
      nickname: state.nickname,
      avatar: state.avatar,
      score: state.completion.score,
      durationSeconds: state.completion.durationSeconds
    }));
    return url.toString();
  }
  url.searchParams.set("result", state.completion.attemptNumber);
  url.searchParams.set("token", state.attemptToken);
  return url.toString();
}

async function shareResult() {
  const url = resultShareUrl();
  const result = state.completion || state.sharedResult;
  const message = `${result.nickname} a obtenu ${result.score.pointsEarned}/${result.score.pointsPossible} points et ${result.score.correct}/${result.score.totalQuestions} questions entièrement réussies au quiz Guide numérique.`;
  try {
    if (navigator.share) {
      await navigator.share({ title: "Mon score au quiz", text: message, url });
      setStatus("Lien partagé");
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      setStatus("Lien du résultat copié");
    } else {
      window.prompt("Copie ce lien pour partager le résultat :", url);
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      setStatus(`Impossible de partager le lien : ${error.message}`, true);
    }
  }
}

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return minutes > 0 ? `${minutes} min ${remainingSeconds} s` : `${remainingSeconds} s`;
}

function render() {
  questionCount.textContent = state.sharedResult || state.sharedResultError
    ? "Résultat partagé"
    : `${state.questions.length} question${state.questions.length === 1 ? "" : "s"}`;
  if (state.error) {
    setStatus(state.error, true);
  } else if (state.sharedResultError) {
    setStatus("Résultat indisponible", true);
  } else {
    setStatus(state.loading ? "Chargement du quiz…" : "Quiz prêt");
  }

  if (state.sharedResultError) {
    renderSharedResultError();
  } else if (state.sharedResult) {
    renderSharedResult();
  } else if (!state.attemptId) {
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
  const parameters = new URLSearchParams(window.location.search);
  const sharedStaticResult = parameters.get("shared");
  const sharedAttemptId = parameters.get("result");
  const sharedToken = parameters.get("token");
  try {
    if (STATIC_MODE && sharedStaticResult) {
      state.sharedResult = await api("shared_result", {
        query: { shared: sharedStaticResult }
      });
      state.questions = [];
    } else if (sharedAttemptId || sharedToken) {
      if (!sharedAttemptId || !sharedToken) {
        throw new Error("Le lien de partage est incomplet.");
      }
      if (STATIC_MODE) {
        throw new Error("Ce lien appartient à la version avec serveur.");
      }
      state.sharedResult = await api("shared_result", {
        query: { attemptId: sharedAttemptId, attemptToken: sharedToken }
      });
      state.questions = [];
    } else {
      const data = await api("quiz");
      state.questions = data.questions;
      state.sharedResult = null;
    }
    state.error = "";
    state.sharedResultError = "";
  } catch (error) {
    if (sharedStaticResult || sharedAttemptId || sharedToken) {
      state.sharedResult = null;
      state.sharedResultError = `Ce lien est invalide ou expiré. ${error.message}`;
    } else {
      state.error = `Impossible de charger le quiz : ${error.message}`;
    }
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

  if (action === "download-result") {
    downloadResultImage();
  } else if (action === "share-result") {
    shareResult();
  } else if (action === "check") {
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
