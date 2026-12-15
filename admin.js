const CHOICE_COUNT = 4;
const ADMIN_NAMES = ["ChristopherH", "KarlH"];

const app = {
  questions: [],
  nickname: "",
  dirty: false,
  error: ""
};

const loginPanel = document.querySelector("#admin-login");
const editorPanel = document.querySelector("#admin-editor");
const loginForm = document.querySelector("#admin-login-form");
const loginMessage = document.querySelector("#admin-login-message");
const questionList = document.querySelector("#editor-list");
const status = document.querySelector("#save-status");
const importFile = document.querySelector("#import-file");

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

function normalizeQuestions(questions) {
  if (!Array.isArray(questions) || questions.length < 1 || questions.length > 100) {
    throw new Error("Le fichier doit contenir entre 1 et 100 questions.");
  }
  return questions.map((question, questionIndex) => {
    if (!question || typeof question !== "object" || !Array.isArray(question.choices)
      || question.choices.length !== CHOICE_COUNT) {
      throw new Error(`La question ${questionIndex + 1} doit avoir quatre choix.`);
    }
    const answerMode = question.answerMode || "single";
    if (!["single", "all", "any"].includes(answerMode)) {
      throw new Error(`La règle de réponse de la question ${questionIndex + 1} est invalide.`);
    }
    const choices = question.choices.map((choice) => ({
      text: String(choice?.text ?? ""),
      correct: Boolean(choice?.correct)
    }));
    if (answerMode === "single" && choices.filter((choice) => choice.correct).length > 1) {
      throw new Error(`La question ${questionIndex + 1} ne peut avoir qu'une bonne réponse.`);
    }
    return {
      topic: String(question.topic ?? ""),
      question: String(question.question ?? ""),
      answer: String(question.answer ?? ""),
      explanation: String(question.explanation ?? ""),
      answerMode,
      choices
    };
  });
}

function setStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("is-error", isError);
}

function markDirty() {
  app.dirty = true;
  setStatus("Modifications non enregistrées");
}

function renderEditor() {
  questionList.innerHTML = app.questions.map((question, questionIndex) => `
    <article class="editor-card" data-question-index="${questionIndex}">
      <div class="editor-card-heading">
        <h3>Question ${questionIndex + 1}</h3>
        <button class="button button-danger-quiet" type="button" data-action="remove-question" aria-label="Supprimer la question ${questionIndex + 1}">Supprimer</button>
      </div>
      <div class="field-grid">
        <label class="field-label">Thème
          <input class="text-field" type="text" data-field="topic" value="${escapeHtml(question.topic)}" placeholder="Ex. Messagerie">
        </label>
        <label class="field-label">Question
          <textarea class="text-field" data-field="question" rows="2">${escapeHtml(question.question)}</textarea>
        </label>
        <label class="field-label">Réponse attendue
          <textarea class="text-field" data-field="answer" rows="3">${escapeHtml(question.answer)}</textarea>
        </label>
        <label class="field-label">Explication après la réponse
          <textarea class="text-field" data-field="explanation" rows="3">${escapeHtml(question.explanation)}</textarea>
        </label>
        <fieldset class="answer-mode-editor">
          <legend class="choices-editor-title">Règle de réponse</legend>
          <label><input type="radio" name="answer-mode-${questionIndex}" data-answer-mode="single" ${question.answerMode === "single" ? "checked" : ""}> Une seule bonne réponse</label>
          <label><input type="radio" name="answer-mode-${questionIndex}" data-answer-mode="all" ${question.answerMode === "all" ? "checked" : ""}> Plusieurs bonnes réponses : toutes doivent être cochées</label>
          <label><input type="radio" name="answer-mode-${questionIndex}" data-answer-mode="any" ${question.answerMode === "any" ? "checked" : ""}> Plusieurs bonnes réponses : une bonne réponse suffit, sans en cocher de mauvaise</label>
        </fieldset>
        <div class="choices-editor">
          <p class="choices-editor-title">Quatre réponses possibles</p>
          ${question.choices.map((choice, choiceIndex) => `
            <div class="choice-edit-row">
              <input class="text-field" type="text" data-choice-field="${choiceIndex}" value="${escapeHtml(choice.text)}" placeholder="Texte du choix ${choiceIndex + 1}" aria-label="Texte du choix ${choiceIndex + 1}">
              <label class="correct-toggle"><input type="${question.answerMode === "single" ? "radio" : "checkbox"}" name="correct-choice-${questionIndex}" data-correct-choice="${choiceIndex}" aria-label="Choisir la réponse ${choiceIndex + 1} comme bonne réponse" ${choice.correct ? "checked" : ""}> Bonne réponse</label>
            </div>`).join("")}
          <p class="editor-hint">Les propositions laissées vides ne s’afficheront pas aux participants. ${question.answerMode === "single"
            ? "Sélectionne la bonne proposition."
            : question.answerMode === "all"
              ? "Coche toutes les propositions correctes."
              : "Coche une ou plusieurs propositions correctes, sans sélectionner de mauvaise réponse."}</p>
        </div>
      </div>
    </article>`).join("");
  document.querySelector("#question-count").textContent = `${app.questions.length} question${app.questions.length === 1 ? "" : "s"}`;
  setStatus(app.dirty ? "Modifications non enregistrées" : `Connecté comme ${app.nickname}`);
}

function showLoginError(message) {
  loginMessage.textContent = message;
  loginMessage.hidden = false;
}

async function login(form) {
  const formData = new FormData(form);
  const nickname = String(formData.get("nickname") || "");
  const password = String(formData.get("password") || "");
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  loginMessage.hidden = true;
  try {
    const result = await api("admin_login", {
      method: "POST",
      body: { nickname, password }
    });
    form.elements.password.value = "";
    const data = await api("admin_quiz");
    app.nickname = result.nickname;
    app.questions = normalizeQuestions(data.questions);
    app.dirty = false;
    loginPanel.hidden = true;
    editorPanel.hidden = false;
    renderEditor();
  } catch (error) {
    form.elements.password.value = "";
    showLoginError(error.message);
  } finally {
    submitButton.disabled = false;
  }
}

async function saveQuiz() {
  editorPanel.querySelectorAll("button, input, textarea, select").forEach((control) => {
    control.disabled = true;
  });
  try {
    setStatus("Enregistrement du quiz…");
    const result = await api("save_quiz", {
      method: "POST",
      body: { questions: app.questions }
    });
    app.questions = normalizeQuestions(result.questions);
    app.dirty = false;
    app.error = "";
    renderEditor();
    setStatus("Quiz enregistré pour tous les participants");
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    editorPanel.querySelectorAll("button, input, textarea, select").forEach((control) => {
      control.disabled = false;
    });
  }
}

async function logout() {
  if (app.dirty && !window.confirm("Les modifications non enregistrées seront perdues. Se déconnecter ?")) return;
  try {
    await api("admin_logout", { method: "POST", body: {} });
  } catch (error) {
    showLoginError(error.message);
    return;
  }
  app.questions = [];
  app.nickname = "";
  app.dirty = false;
  editorPanel.hidden = true;
  loginPanel.hidden = false;
  setStatus("Déconnecté");
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  login(event.currentTarget);
});

questionList.addEventListener("input", (event) => {
  const card = event.target.closest("[data-question-index]");
  if (!card) return;
  const questionIndex = Number(card.dataset.questionIndex);
  const field = event.target.dataset.field;
  if (field) {
    app.questions[questionIndex][field] = event.target.value;
    markDirty();
    return;
  }
  if (event.target.hasAttribute("data-choice-field")) {
    const choiceIndex = Number(event.target.dataset.choiceField);
    app.questions[questionIndex].choices[choiceIndex].text = event.target.value;
    markDirty();
  }
});

questionList.addEventListener("change", (event) => {
  const card = event.target.closest("[data-question-index]");
  if (!card) return;
  const questionIndex = Number(card.dataset.questionIndex);
  const question = app.questions[questionIndex];
  if (event.target.hasAttribute("data-answer-mode")) {
    question.answerMode = event.target.dataset.answerMode;
    if (question.answerMode === "single") {
      const firstCorrect = question.choices.findIndex((choice) => choice.correct);
      question.choices.forEach((choice, index) => {
        choice.correct = index === firstCorrect;
      });
    }
    markDirty();
    renderEditor();
    return;
  }

  if (!event.target.hasAttribute("data-correct-choice")) return;
  const choiceIndex = Number(event.target.dataset.correctChoice);
  if (question.answerMode === "single") {
    question.choices.forEach((choice, index) => {
      choice.correct = index === choiceIndex;
    });
  } else {
    question.choices[choiceIndex].correct = event.target.checked;
  }
  markDirty();
});

questionList.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action !== "remove-question") return;
  const card = event.target.closest("[data-question-index]");
  const index = Number(card.dataset.questionIndex);
  if (!window.confirm(`Supprimer la question ${index + 1} ?`)) return;
  app.questions.splice(index, 1);
  markDirty();
  renderEditor();
});

document.querySelector("#add-question-button").addEventListener("click", () => {
  app.questions.push({
    topic: "Nouvelle question",
    question: "",
    answer: "",
    explanation: "",
    answerMode: "single",
    choices: Array.from({ length: CHOICE_COUNT }, () => ({ text: "", correct: false }))
  });
  markDirty();
  renderEditor();
  questionList.lastElementChild?.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.querySelector("#save-quiz-button").addEventListener("click", saveQuiz);
document.querySelector("#logout-button").addEventListener("click", logout);

document.querySelector("#export-button").addEventListener("click", () => {
  const file = new Blob([JSON.stringify(app.questions, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "qcm-guide-numerique.json";
  link.click();
  URL.revokeObjectURL(url);
});

document.querySelector("#import-button").addEventListener("click", () => importFile.click());

importFile.addEventListener("change", async () => {
  const file = importFile.files?.[0];
  if (!file) return;
  try {
    app.questions = normalizeQuestions(JSON.parse(await file.text()));
    markDirty();
    renderEditor();
  } catch (error) {
    setStatus(`Import impossible : ${error.message}`, true);
  } finally {
    importFile.value = "";
  }
});

const requestedNickname = new URLSearchParams(window.location.search).get("nickname");
if (ADMIN_NAMES.includes(requestedNickname)) {
  loginForm.elements.nickname.value = requestedNickname;
}
setStatus("Connexion administrateur requise");
