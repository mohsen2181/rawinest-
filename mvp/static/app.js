const UI_TEXT = {
  en: { pick: "Pick a Story", create: "✨ Create Story", hint: "Tap a word below to hear & translate it:", quiz: "Quick Quiz", read: "🔊 Read Aloud", back: "Back", next: "Next" },
  fr: { pick: "Choisis une histoire", create: "✨ Créer", hint: "Touche un mot pour l'écouter et le traduire :", quiz: "Mini Quiz", read: "🔊 Lire", back: "Retour", next: "Suivant" },
  de: { pick: "Wähle eine Geschichte", create: "✨ Erstellen", hint: "Tippe auf ein Wort zum Hören & Übersetzen:", quiz: "Kurzes Quiz", read: "🔊 Vorlesen", back: "Zurück", next: "Weiter" },
  es: { pick: "Elige un cuento", create: "✨ Crear", hint: "Toca una palabra para escucharla y traducirla:", quiz: "Mini Quiz", read: "🔊 Leer", back: "Atrás", next: "Siguiente" },
};

const state = {
  stories: [],
  tier: "explorer",
  lang: "en",
  activeStory: null,
  sceneIndex: 0,
  showTashkeel: true,
  speed: 1.0,
  progress: JSON.parse(localStorage.getItem("rawinest_progress") || '{"stars":0,"completed":[],"words":[]}'),
};

const $ = (id) => document.getElementById(id);

function saveProgress() {
  localStorage.setItem("rawinest_progress", JSON.stringify(state.progress));
  $("starsCount").textContent = state.progress.stars;
  $("wordsCount").textContent = state.progress.words.length;
  $("pCompleted").textContent = state.progress.completed.length;
  $("pWords").textContent = state.progress.words.length;
}

function speakArabic(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "ar-SA";
  utter.rate = state.speed;
  window.speechSynthesis.speak(utter);
}

function applyLocale() {
  const t = UI_TEXT[state.lang] || UI_TEXT.en;
  $("libraryHeading").textContent = t.pick;
  $("openCreateBtn").textContent = t.create;
  $("tapHint").textContent = t.hint;
  $("quizTitle").textContent = t.quiz;
  $("readAloudBtn").textContent = t.read;
  $("prevSceneBtn").textContent = t.back;
  $("nextSceneBtn").textContent = t.next;
  renderLibrary();
  if (state.activeStory) renderScene();
}

function renderLibrary() {
  const grid = $("storyGrid");
  grid.innerHTML = "";
  const filtered = state.stories.filter((s) => s.age_tier === state.tier);
  const list = filtered.length ? filtered : state.stories;

  list.forEach((story) => {
    const card = document.createElement("div");
    card.className = "story-card";
    const arTitle = state.showTashkeel ? story.title_ar_tashkeel : story.title_ar_plain;
    const trTitle = story.title_translations?.[state.lang] || story.title_translations?.en || "";
    const done = state.progress.completed.includes(story.story_id) ? " • ✅" : "";
    card.innerHTML = `
      <div class="emoji">${story.emoji || "📖"}</div>
      <div>
        <div class="ar-title" dir="rtl">${arTitle}</div>
        <div class="tr-title">${trTitle}</div>
        <span class="badge">${story.age_tier} • ${story.topic}${done}</span>
      </div>
    `;
    card.addEventListener("click", () => openStory(story));
    grid.appendChild(card);
  });
}

function openStory(story) {
  state.activeStory = story;
  state.sceneIndex = 0;
  state.showTashkeel = story.age_tier !== "navigator";
  $("tashkeelToggle").checked = state.showTashkeel;
  $("homeView").classList.add("hidden");
  $("readerView").classList.remove("hidden");
  renderScene();
}

function renderScene() {
  const story = state.activeStory;
  const scene = story.scenes[state.sceneIndex];
  const isLast = state.sceneIndex === story.scenes.length - 1;

  $("sceneEmoji").textContent = scene.emoji || story.emoji || "📖";
  $("storyTitleAr").textContent = state.showTashkeel ? story.title_ar_tashkeel : story.title_ar_plain;
  $("storyTitleTr").textContent = story.title_translations?.[state.lang] || story.title_translations?.en || "";
  $("sceneText").textContent = state.showTashkeel ? scene.text_ar_tashkeel : scene.text_ar_plain;
  $("sceneCounter").textContent = `${state.sceneIndex + 1} / ${story.scenes.length}`;
  $("prevSceneBtn").disabled = state.sceneIndex === 0;
  $("nextSceneBtn").disabled = isLast;

  const glossaryRow = $("glossaryRow");
  glossaryRow.innerHTML = "";
  (scene.glossary || []).forEach((w) => {
    const chip = document.createElement("button");
    chip.className = "word-chip";
    chip.textContent = w.word_ar;
    chip.addEventListener("click", () => openWordPopup(w));
    glossaryRow.appendChild(chip);
  });

  const quizBox = $("quizBox");
  if (isLast && story.questions && story.questions.length) {
    quizBox.classList.remove("hidden");
    const q = story.questions[0];
    $("quizQAr").textContent = q.question_ar;
    $("quizQTr").textContent = q.question_translations?.[state.lang] || q.question_translations?.en || "";
    $("quizFeedback").textContent = "";
    const opts = $("quizOptions");
    opts.innerHTML = "";
    q.options_ar.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.className = "quiz-opt";
      btn.textContent = optText;
      btn.addEventListener("click", () => {
        if (idx === q.correct_index) {
          btn.classList.add("correct");
          $("quizFeedback").textContent = "🎉 Bravo! +1 Star!";
          if (!state.progress.completed.includes(story.story_id)) {
            state.progress.completed.push(story.story_id);
            state.progress.stars += 1;
            saveProgress();
          }
        } else {
          btn.classList.add("wrong");
          $("quizFeedback").textContent = "Try again!";
        }
      });
      opts.appendChild(btn);
    });
  } else {
    quizBox.classList.add("hidden");
  }
}

function openWordPopup(word) {
  $("modalWordAr").textContent = word.word_ar;
  const grid = $("modalTranslations");
  grid.innerHTML = "";
  ["en", "fr", "de", "es"].forEach((code) => {
    const pill = document.createElement("div");
    pill.className = "tr-pill";
    pill.innerHTML = `<strong>${code.toUpperCase()}</strong>: ${word.translations?.[code] || "-"}`;
    grid.appendChild(pill);
  });
  $("speakWordBtn").onclick = () => speakArabic(word.word_ar);
  $("wordModal").classList.remove("hidden");

  if (!state.progress.words.includes(word.word_ar)) {
    state.progress.words.push(word.word_ar);
    saveProgress();
  }
  speakArabic(word.word_ar);
}

async function init() {
  saveProgress();
  const res = await fetch("/api/stories");
  state.stories = await res.json();
  renderLibrary();

  document.querySelectorAll(".tier-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tier-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.tier = btn.dataset.tier;
      document.body.className = `tier-${state.tier}`;
      state.showTashkeel = state.tier !== "navigator";
      renderLibrary();
    });
  });

  $("langSelect").addEventListener("change", (e) => {
    state.lang = e.target.value;
    applyLocale();
  });

  $("backHomeBtn").addEventListener("click", () => {
    window.speechSynthesis?.cancel();
    $("readerView").classList.add("hidden");
    $("homeView").classList.remove("hidden");
    state.activeStory = null;
    renderLibrary();
  });

  $("tashkeelToggle").addEventListener("change", (e) => {
    state.showTashkeel = e.target.checked;
    renderScene();
  });

  $("prevSceneBtn").addEventListener("click", () => {
    if (state.sceneIndex > 0) {
      state.sceneIndex--;
      renderScene();
    }
  });

  $("nextSceneBtn").addEventListener("click", () => {
    if (state.sceneIndex < state.activeStory.scenes.length - 1) {
      state.sceneIndex++;
      renderScene();
    }
  });

  $("readAloudBtn").addEventListener("click", () => {
    const scene = state.activeStory.scenes[state.sceneIndex];
    speakArabic(scene.text_ar_plain);
  });

  $("speedBtn").addEventListener("click", () => {
    state.speed = state.speed === 1.0 ? 0.75 : 1.0;
    $("speedBtn").textContent = `${state.speed.toFixed(2)}×`;
  });

  $("closeWordModal").addEventListener("click", () => $("wordModal").classList.add("hidden"));
  $("openCreateBtn").addEventListener("click", () => $("createModal").classList.remove("hidden"));
  $("closeCreateModal").addEventListener("click", () => $("createModal").classList.add("hidden"));

  $("generateStoryBtn").addEventListener("click", async () => {
    const btn = $("generateStoryBtn");
    btn.textContent = "Creating...";
    btn.disabled = true;
    try {
      const resp = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          child_name: $("heroNameInput").value,
          age_tier: state.tier,
          topic: $("topicSelect").value,
        }),
      });
      const story = await resp.json();
      state.stories.unshift(story);
      $("createModal").classList.add("hidden");
      openStory(story);
    } finally {
      btn.textContent = "Generate Story";
      btn.disabled = false;
    }
  });

  $("parentBtn").addEventListener("click", () => {
    $("parentGate").classList.remove("hidden");
    $("parentPanel").classList.add("hidden");
    $("parentPinInput").value = "";
    $("parentModal").classList.remove("hidden");
  });
  $("closeParentModal").addEventListener("click", () => $("parentModal").classList.add("hidden"));
  $("unlockParentBtn").addEventListener("click", () => {
    if ($("parentPinInput").value === "1234") {
      $("parentGate").classList.add("hidden");
      $("parentPanel").classList.remove("hidden");
    }
  });
  $("resetProgressBtn").addEventListener("click", () => {
    state.progress = { stars: 0, completed: [], words: [] };
    saveProgress();
    renderLibrary();
  });
}

init();
