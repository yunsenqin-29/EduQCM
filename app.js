const STORAGE_KEY = "guide-numerique-qcm-v1";
const CHOICE_COUNT = 4;

const starterQuestions = [
  {
    topic: "Kiosque Numérique",
    question: "Où et quand peut-on se rendre au Kiosque Numérique fixe sans rendez-vous ?",
    answer: "Bureau 6015, du lundi au vendredi, de 9 h à 17 h.",
    explanation: "Le Kiosque Numérique fixe accueille les personnes sans rendez-vous au bureau 6015, en semaine, pendant les horaires indiqués.",
    choices: []
  },
  {
    topic: "Demande d'assistance",
    question: "Quels sont les 3 moyens pour créer une demande ou signaler un incident ?",
    answer: "Portail web : https://777.developpement-durable.gouv.fr\nEmail : 13333@developpement-durable.gouv.fr\nTéléphone : 13333 ou 01.40.81.33.33",
    explanation: "Une demande ou un incident peut être signalé par le portail web, par courriel ou par téléphone : trois moyens sont disponibles.",
    choices: []
  },
  {
    topic: "Capture d'écran",
    question: "Quel raccourci clavier permet de capturer une partie de l’écran sous Windows 11 ?",
    answer: "Maj + Windows + S ou ImprÉcran.",
    explanation: "Sous Windows 11, Maj + Windows + S permet de sélectionner une partie de l’écran à capturer. ImprÉcran est l’autre raccourci indiqué.",
    choices: []
  },
  {
    topic: "Wi-Fi des cabinets",
    question: "Quel est le nom du réseau Wi-Fi dédié aux cabinets ?",
    answer: "wifi-cabinet",
    explanation: "Le réseau réservé aux cabinets porte le nom wifi-cabinet.",
    choices: []
  },
  {
    topic: "Messagerie",
    question: "Comment accéder à sa messagerie depuis un appareil personnel ?",
    answer: "Via le Webmail (double authentification requise).",
    explanation: "Depuis un appareil personnel, la messagerie est accessible par le Webmail. La double authentification est requise.",
    choices: []
  },
  {
    topic: "Sauvegarde des données",
    question: "Où faut-il sauvegarder ses fichiers pour qu’ils soient automatiquement sauvegardés ?",
    answer: "Sur le disque H: (5 Go maximum).",
    explanation: "Les fichiers enregistrés sur le disque H: sont sauvegardés automatiquement. L’espace disponible est limité à 5 Go.",
    choices: []
  },
  {
    topic: "Archivage au départ",
    question: "Quelles archives sont remises à un agent lors de son départ ?",
    answer: "Archive de la boîte mail\nArchive des contacts\nArchive des documents (disque H:\\ et dossier « Documents » du C:).",
    explanation: "Lors d’un départ, les archives remises comprennent la boîte mail, les contacts et les documents enregistrés sur le disque H: et dans le dossier « Documents » du C:.",
    choices: []
  },
  {
    topic: "Code RIO",
    question: "À quoi sert le code RIO fourni lors de la restitution d’un smartphone ?",
    answer: "À transférer son numéro de téléphone vers un nouveau forfait, personnel ou professionnel.",
    explanation: "Le code RIO permet de conserver et de transférer son numéro de téléphone vers un nouveau forfait, qu’il soit personnel ou professionnel.",
    choices: []
  },
  {
    topic: "Visioconférence",
    question: "Qui contacter pour organiser une visioconférence avec un ministre ?",
    answer: "La conciergerie visio : visioconference.psnsm@developpement-durable.gouv.fr (prévenir 24 h à l’avance).",
    explanation: "La conciergerie visio est le contact à solliciter. Il faut la prévenir au moins 24 h à l’avance.",
    choices: []
  },
  {
    topic: "Droits d'accès à l'agenda",
    question: "Qui a accès aux éléments privés de l’agenda du ministre ?",
    answer: "Uniquement le Secrétariat Particulier (SP), OS, les chauffeurs et le chef de cabinet.",
    explanation: "Les éléments privés de l’agenda sont réservés aux rôles indiqués : SP, OS, chauffeurs et chef de cabinet.",
    choices: []
  },
  {
    topic: "Impression",
    question: "Qui peut avoir une imprimante personnelle dans un cabinet ?",
    answer: "Les ministres, chefs de cabinet, directeurs de cabinet et leurs secrétaires (1 imprimante par secrétariat).",
    explanation: "Une imprimante personnelle est prévue pour les ministres, les chefs de cabinet, les directeurs de cabinet et leurs secrétaires, à raison d’une par secrétariat.",
    choices: []
  },
  {
    topic: "Déplacement hors Europe",
    question: "Que faire pour avoir Internet hors Europe avec son smartphone professionnel ?",
    answer: "Demander une eSIM data au soutien numérique au moins 1 semaine avant le départ.",
    explanation: "Pour disposer d’Internet avec son smartphone professionnel, il faut demander une eSIM data au soutien numérique au moins une semaine avant le départ.",
    choices: []
  },
  {
    topic: "Perte de matériel",
    question: "Que faire en cas de perte ou de vol d’un smartphone professionnel ?",
    answer: "Prévenir immédiatement la chefferie de cabinet et le soutien numérique (pour effacement à distance).",
    explanation: "En cas de perte ou de vol, il faut prévenir immédiatement la chefferie de cabinet et le soutien numérique afin qu’un effacement à distance puisse être effectué.",
    choices: []
  },
  {
    topic: "Restitution des équipements",
    question: "Quel est le délai pour restituer son matériel après un départ ?",
    answer: "Le jour du départ au plus tard (sinon procédure de relance et facturation).",
    explanation: "Le matériel doit être rendu au plus tard le jour du départ. Un retard entraîne une procédure de relance et peut mener à une facturation.",
    choices: []
  },
  {
    topic: "Nom de domaine email",
    question: "Quel est le nom de domaine par défaut pour les emails des cabinets ?",
    answer: "@developpement-durable.gouv.fr",
    explanation: "Les emails des cabinets utilisent par défaut le domaine @developpement-durable.gouv.fr.",
    choices: []
  },
  {
    topic: "BYOD",
    question: "Qu’est-ce que le BYOD ?",
    answer: "L’utilisation de son propre matériel pour un usage professionnel.",
    explanation: "BYOD désigne l’utilisation de son propre matériel pour effectuer des activités professionnelles.",
    choices: []
  }
];

let initialStorageMessage = "QCM de départ chargé. Les modifications seront enregistrées dans ce navigateur.";

const app = {
  questions: loadQuestions(),
  activeView: "practice",
  quizIndex: 0,
  quizAttempts: new Map(),
  selectedChoices: new Set(),
  storageMessage: initialStorageMessage
};

const elements = {
  status: document.querySelector("#save-status"),
  questionCount: document.querySelector("#question-count"),
  practiceView: document.querySelector("#practice-view"),
  editorView: document.querySelector("#editor-view"),
  quizContent: document.querySelector("#quiz-content"),
  editorList: document.querySelector("#editor-list"),
  importFile: document.querySelector("#import-file")
};

function cloneStarterQuestions() {
  return normalizeQuestions(JSON.parse(JSON.stringify(starterQuestions)));
}

function normalizeQuestions(value) {
  if (!Array.isArray(value)) {
    throw new Error("Le fichier doit contenir une liste de questions.");
  }

  return value.map((question, index) => {
    if (!question || typeof question !== "object") {
      throw new Error(`La question ${index + 1} n'est pas valide.`);
    }

    const choices = Array.isArray(question.choices) ? question.choices : [];
    if (choices.length > CHOICE_COUNT) {
      throw new Error(`La question ${index + 1} contient plus de ${CHOICE_COUNT} choix.`);
    }

    const normalizedChoices = choices.map((choice) => ({
      text: String(choice?.text ?? ""),
      correct: Boolean(choice?.correct)
    }));
    while (normalizedChoices.length < CHOICE_COUNT) {
      normalizedChoices.push({ text: "", correct: false });
    }

    const correctChoiceCount = normalizedChoices.filter((choice) => choice.correct).length;
    const answerMode = question.answerMode
      ?? (correctChoiceCount > 1 ? "all" : "single");
    if (!["single", "all", "any"].includes(answerMode)) {
      throw new Error(`La règle de réponse de la question ${index + 1} n'est pas valide.`);
    }
    if (answerMode === "single" && correctChoiceCount > 1) {
      throw new Error(`La question ${index + 1} ne peut avoir qu'une seule bonne réponse.`);
    }

    return {
      topic: String(question.topic ?? ""),
      question: String(question.question ?? ""),
      answer: String(question.answer ?? ""),
      explanation: String(question.explanation ?? ""),
      answerMode,
      choices: normalizedChoices
    };
  });
}

function loadQuestions() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === null) {
      return cloneStarterQuestions();
    }
    return normalizeQuestions(JSON.parse(saved));
  } catch (error) {
    initialStorageMessage = "Impossible de lire les questions enregistrées. Les questions de départ sont chargées.";
    return cloneStarterQuestions();
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function saveQuestions() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(app.questions));
    app.storageMessage = "Modifications enregistrées dans ce navigateur.";
  } catch (error) {
    app.storageMessage = "Enregistrement impossible. Exporte une copie pour ne pas perdre tes modifications.";
  }
  renderStatus();
}

function renderStatus() {
  elements.status.textContent = app.storageMessage || "Enregistré sur cet appareil";
  elements.status.classList.toggle("is-error", app.storageMessage.toLowerCase().includes("impossible"));
  elements.questionCount.textContent = `${app.questions.length} question${app.questions.length === 1 ? "" : "s"}`;
}

function setView(view) {
  app.activeView = view;
  document.querySelectorAll(".tab-button").forEach((button) => {
    const isActive = button.dataset.view === view;
    button.classList.toggle("is-active", isActive);
    if (isActive) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  });
  elements.practiceView.hidden = view !== "practice";
  elements.editorView.hidden = view !== "editor";
  render();
}

function render() {
  renderStatus();
  if (app.activeView === "practice") {
    renderQuiz();
  } else {
    renderEditor();
  }
}

function renderQuiz() {
  const total = app.questions.length;
  if (total === 0) {
    elements.quizContent.innerHTML = `
      <div class="empty-card">
        <div class="completion-mark" aria-hidden="true">＋</div>
        <h2>Ton QCM est vide</h2>
        <p>Ajoute une première question dans l’éditeur pour commencer le quiz.</p>
        <button class="button button-primary" type="button" data-action="open-editor">Ajouter une question</button>
      </div>`;
    return;
  }

  if (app.quizIndex >= total) {
    renderCompletion();
    return;
  }

  const question = app.questions[app.quizIndex];
  const availableChoices = question.choices
    .map((choice, index) => ({ choice, index }))
    .filter(({ choice }) => choice.text.trim() !== "");
  const correctChoices = availableChoices.filter(({ choice }) => choice.correct);
  const distinctChoices = new Set(availableChoices.map(({ choice }) => choice.text.trim().toLowerCase()));
  const hasFourDifferentChoices = availableChoices.length === CHOICE_COUNT
    && distinctChoices.size === CHOICE_COUNT;
  const hasValidCorrectCount = question.answerMode === "single"
    ? correctChoices.length === 1
    : correctChoices.length >= 2;
  const isChoiceQuestion = hasFourDifferentChoices
    && hasValidCorrectCount;
  const attempt = app.quizAttempts.get(app.quizIndex);
  const revealed = Boolean(attempt?.revealed);
  const progress = Math.round(((app.quizIndex + 1) / total) * 100);
  const choicesMarkup = availableChoices.length
    ? `<fieldset class="choice-list" ${revealed ? "disabled" : ""} aria-label="Choix de réponse">
        ${availableChoices.map(({ choice, index }) => {
          const checked = attempt
            ? attempt.selected.includes(index)
            : app.selectedChoices.has(index);
          let resultClass = "";
          if (revealed && choice.correct) resultClass = "is-correct";
          else if (revealed && checked && !choice.correct) resultClass = "is-incorrect";
          return `<label class="choice-item ${resultClass}">
            <input type="${question.answerMode === "single" ? "radio" : "checkbox"}" name="quiz-choice-${app.quizIndex}" data-choice="${index}" ${checked ? "checked" : ""}>
            <span>${escapeHtml(choice.text)}</span>
          </label>`;
        }).join("")}
      </fieldset>`
    : "";
  const answerHint = isChoiceQuestion
    ? question.answerMode === "single"
      ? "Sélectionne la bonne réponse."
      : question.answerMode === "all"
        ? "Coche toutes les bonnes réponses."
        : "Coche au moins une bonne réponse et aucune mauvaise réponse."
    : hasFourDifferentChoices
      ? question.answerMode === "single"
        ? "Sélectionne la bonne réponse dans l’éditeur pour activer la correction."
        : "Marque au moins deux bonnes réponses dans l’éditeur pour activer la correction."
      : availableChoices.length > 0
        ? `Pour activer la correction automatique, renseigne quatre réponses différentes et ${question.answerMode === "single" ? "sélectionne la bonne réponse." : "marque au moins deux bonnes réponses."}`
      : "Réponds de mémoire, puis affiche la correction.";
  const feedback = revealed ? renderFeedback(question, attempt, isChoiceQuestion) : "";

  elements.quizContent.innerHTML = `
    <article class="quiz-card">
      <div class="quiz-topline">
        <span>Question ${app.quizIndex + 1} sur ${total}</span>
        <span class="quiz-topic">${escapeHtml(question.topic || "Question personnalisée")}</span>
      </div>
      <div class="progress-track" role="progressbar" aria-label="Progression du QCM" aria-valuenow="${app.quizIndex + 1}" aria-valuemin="1" aria-valuemax="${total}">
        <div class="progress-fill" style="width: ${progress}%"></div>
      </div>
      <h2 class="question-title">${escapeHtml(question.question || "Question sans intitulé")}</h2>
      ${choicesMarkup}
      <p class="practice-hint">${answerHint}</p>
      ${feedback}
      <div class="quiz-actions">
        <button class="button button-secondary" type="button" data-action="previous" ${app.quizIndex === 0 ? "disabled" : ""}>← Précédente</button>
        <div class="quiz-actions-main">
          ${!revealed && isChoiceQuestion
            ? `<button class="button button-primary" type="button" data-action="check" ${app.selectedChoices.size === 0 ? "disabled" : ""}>Vérifier ma réponse</button>`
            : ""}
          ${!revealed
            ? `<button class="button ${isChoiceQuestion ? "button-secondary" : "button-primary"}" type="button" data-action="reveal">Afficher la correction</button>`
            : ""}
          ${revealed
            ? `<button class="button button-primary" type="button" data-action="next">${app.quizIndex === total - 1 ? "Voir le bilan" : "Question suivante"} →</button>`
            : ""}
        </div>
      </div>
    </article>`;
}

function renderFeedback(question, attempt, isChoiceQuestion) {
  let heading = "Voici la correction";
  let resultClass = "";
  if (attempt?.verified && isChoiceQuestion) {
    heading = attempt.correct ? "Bonne réponse !" : "À revoir";
    resultClass = attempt.correct ? "is-correct" : "is-incorrect";
  }

  const correctAnswers = question.choices
    .filter((choice) => choice.correct && choice.text.trim() !== "")
    .map((choice) => `<li>${escapeHtml(choice.text)}</li>`)
    .join("");
  const correctAnswerCount = question.choices.filter((choice) => choice.correct && choice.text.trim() !== "").length;

  return `<section class="feedback ${resultClass}" aria-live="polite">
    <h3>${heading}</h3>
    ${correctAnswers ? `<p class="feedback-label">${correctAnswerCount > 1 ? "Bonnes réponses" : "Bonne réponse"}</p><ul class="correct-answers">${correctAnswers}</ul>` : ""}
    ${question.answer ? `<p class="feedback-label">Réponse</p><p class="feedback-copy">${escapeHtml(question.answer)}</p>` : ""}
    ${question.explanation ? `<p class="feedback-label">Explication</p><p class="feedback-copy">${escapeHtml(question.explanation)}</p>` : ""}
  </section>`;
}

function renderCompletion() {
  const graded = [...app.quizAttempts.values()].filter((attempt) => attempt.verified);
  const correct = graded.filter((attempt) => attempt.correct).length;
  const scoreCopy = graded.length
    ? `Tu as obtenu ${correct} bonne${correct === 1 ? "" : "s"} réponse${correct === 1 ? "" : "s"} sur ${graded.length} question${graded.length === 1 ? "" : "s"} corrigée${graded.length === 1 ? "" : "s"}.`
    : "Tu as répondu aux questions du quiz. Ajoute les choix de réponse dans l’éditeur pour obtenir un score automatique.";

  elements.quizContent.innerHTML = `
    <div class="completion-card">
      <div class="completion-mark" aria-hidden="true">✓</div>
      <p class="eyebrow">QUIZ TERMINÉ</p>
      <h2>Quiz terminé</h2>
      <p>${scoreCopy} Tu peux recommencer ou modifier les questions selon tes besoins.</p>
      <div class="quiz-actions-main" style="justify-content: center">
        <button class="button button-primary" type="button" data-action="restart">Recommencer</button>
        <button class="button button-secondary" type="button" data-action="open-editor">Modifier le QCM</button>
      </div>
    </div>`;
}

function renderEditor() {
  if (app.questions.length === 0) {
    elements.editorList.innerHTML = `<div class="empty-card"><h2>Aucune question pour le moment</h2><p>Ajoute une question pour commencer à construire ton QCM.</p></div>`;
    return;
  }

  elements.editorList.innerHTML = app.questions.map((question, questionIndex) => `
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
          <textarea class="text-field" data-field="question" rows="2" placeholder="Écris ta question">${escapeHtml(question.question)}</textarea>
        </label>
        <label class="field-label">Réponse attendue
          <textarea class="text-field" data-field="answer" rows="3" placeholder="Écris la réponse">${escapeHtml(question.answer)}</textarea>
        </label>
        <label class="field-label">Explication après la réponse
          <textarea class="text-field" data-field="explanation" rows="3" placeholder="Explique pourquoi cette réponse est correcte">${escapeHtml(question.explanation)}</textarea>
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
}

function showNextQuestion() {
  app.quizIndex += 1;
  app.selectedChoices = new Set();
  renderQuiz();
}

document.querySelectorAll(".tab-button").forEach((button) => {
  button.addEventListener("click", () => setView(button.dataset.view));
});

elements.quizContent.addEventListener("change", (event) => {
  const choiceIndex = Number(event.target.dataset.choice);
  if (event.target.matches("[data-choice]") && Number.isInteger(choiceIndex)) {
    if (app.questions[app.quizIndex].answerMode === "single") {
      app.selectedChoices.clear();
    }
    if (event.target.checked) {
      app.selectedChoices.add(choiceIndex);
    } else {
      app.selectedChoices.delete(choiceIndex);
    }
    const checkButton = elements.quizContent.querySelector('[data-action="check"]');
    if (checkButton) {
      checkButton.disabled = app.selectedChoices.size === 0;
    }
  }
});

elements.quizContent.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (!action) return;

  if (action === "open-editor") {
    setView("editor");
  } else if (action === "previous" && app.quizIndex > 0) {
    app.quizIndex -= 1;
    app.selectedChoices = new Set();
    renderQuiz();
  } else if (action === "next") {
    showNextQuestion();
  } else if (action === "restart") {
    app.quizIndex = 0;
    app.quizAttempts.clear();
    app.selectedChoices = new Set();
    renderQuiz();
  } else if (action === "reveal") {
    app.quizAttempts.set(app.quizIndex, {
      selected: [...app.selectedChoices],
      revealed: true,
      verified: false,
      correct: false
    });
    renderQuiz();
  } else if (action === "check") {
    const question = app.questions[app.quizIndex];
    const expected = question.choices
      .map((choice, index) => choice.correct && choice.text.trim() !== "" ? index : -1)
      .filter((index) => index >= 0);
    const selected = [...app.selectedChoices].sort((a, b) => a - b);
    const selectedOnlyCorrect = selected.length > 0
      && selected.every((index) => expected.includes(index));
    const correct = question.answerMode === "single"
      ? expected.length === 1 && selected.length === 1 && selected[0] === expected[0]
      : selectedOnlyCorrect
        && (question.answerMode === "any" || selected.length === expected.length);
    app.quizAttempts.set(app.quizIndex, {
      selected,
      revealed: true,
      verified: true,
      correct
    });
    renderQuiz();
  }
});

elements.editorList.addEventListener("input", (event) => {
  const card = event.target.closest("[data-question-index]");
  if (!card) return;
  const questionIndex = Number(card.dataset.questionIndex);
  const field = event.target.dataset.field;
  if (field && app.questions[questionIndex]) {
    app.questions[questionIndex][field] = event.target.value;
    app.quizAttempts.delete(questionIndex);
    if (app.quizIndex === questionIndex) app.selectedChoices.clear();
    saveQuestions();
    return;
  }

  const choiceIndex = Number(event.target.dataset.choiceField);
  if (event.target.hasAttribute("data-choice-field")
    && Number.isInteger(choiceIndex)
    && app.questions[questionIndex]?.choices[choiceIndex]) {
    app.questions[questionIndex].choices[choiceIndex].text = event.target.value;
    app.quizAttempts.delete(questionIndex);
    if (app.quizIndex === questionIndex) app.selectedChoices.clear();
    saveQuestions();
  }
});

elements.editorList.addEventListener("change", (event) => {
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
    app.quizAttempts.delete(questionIndex);
    if (app.quizIndex === questionIndex) {
      app.selectedChoices.clear();
    }
    saveQuestions();
    renderEditor();
    return;
  }

  if (event.target.hasAttribute("data-correct-choice")) {
    const choiceIndex = Number(event.target.dataset.correctChoice);
    const choice = question.choices[choiceIndex];
    if (!choice || !event.target.checked) return;
    if (question.answerMode === "single") {
      question.choices.forEach((option, index) => {
        option.correct = index === choiceIndex;
      });
    } else {
      choice.correct = true;
    }
    app.quizAttempts.delete(questionIndex);
    if (app.quizIndex === questionIndex) {
      app.selectedChoices.clear();
    }
    saveQuestions();
  }
});

elements.editorList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const card = button.closest("[data-question-index]");
  if (!card) return;
  const questionIndex = Number(card.dataset.questionIndex);
  const action = button.dataset.action;

  if (action === "remove-question") {
    if (!window.confirm(`Supprimer la question ${questionIndex + 1} ?`)) return;
    app.questions.splice(questionIndex, 1);
  } else {
    return;
  }

  saveQuestions();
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
  saveQuestions();
  renderEditor();
  elements.editorList.lastElementChild?.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.querySelector("#export-button").addEventListener("click", () => {
  const file = new Blob([JSON.stringify(app.questions, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "qcm-guide-numerique.json";
  link.click();
  URL.revokeObjectURL(url);
  app.storageMessage = "Copie JSON téléchargée.";
  renderStatus();
});

document.querySelector("#import-button").addEventListener("click", () => elements.importFile.click());

elements.importFile.addEventListener("change", async () => {
  const file = elements.importFile.files?.[0];
  if (!file) return;

  try {
    const content = await file.text();
    const imported = JSON.parse(content);
    app.questions = normalizeQuestions(imported);
    app.quizIndex = 0;
    app.quizAttempts.clear();
    app.selectedChoices = new Set();
    saveQuestions();
    render();
    app.storageMessage = "Copie importée et enregistrée.";
    renderStatus();
  } catch (error) {
    app.storageMessage = `Import impossible : ${error.message}`;
    renderStatus();
  } finally {
    elements.importFile.value = "";
  }
});

document.querySelector("#reset-button").addEventListener("click", () => {
  if (!window.confirm("Remplacer tes questions actuelles par le QCM de départ ? Pense à exporter une copie si tu veux les garder.")) return;
  app.questions = cloneStarterQuestions();
  app.quizIndex = 0;
  app.quizAttempts.clear();
  app.selectedChoices = new Set();
  saveQuestions();
  render();
});

render();
