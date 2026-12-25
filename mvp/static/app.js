const UI_TEXT = {
  en: {
    pick: "Pick a Story",
    create: "✨ Create Story",
    hint: "Tap a word below to hear, translate & save it:",
    choiceTitle: "What happens next?",
    quiz: "Quick Quiz",
    read: "🔊 Read Aloud",
    back: "Back",
    next: "Next",
    flipHint: "Tap card to reveal meaning",
    knowIt: "✅ I know it!",
    emptyTitle: "No words saved yet",
    emptySub: "Open any story and tap a highlighted Arabic word to collect flashcards!",
  },
  fr: {
    pick: "Choisis une histoire",
    create: "✨ Créer",
    hint: "Touche un mot pour l'écouter, le traduire et l'enregistrer :",
    choiceTitle: "Que se passe-t-il ensuite ?",
    quiz: "Mini Quiz",
    read: "🔊 Lire",
    back: "Retour",
    next: "Suivant",
    flipHint: "Touche la carte pour voir le sens",
    knowIt: "✅ Je sais !",
    emptyTitle: "Aucun mot enregistré",
    emptySub: "Ouvre une histoire et touche un mot pour créer des cartes !",
  },
  de: {
    pick: "Wähle eine Geschichte",
    create: "✨ Erstellen",
    hint: "Tippe auf ein Wort zum Hören, Übersetzen & Speichern:",
    choiceTitle: "Was passiert als Nächstes?",
    quiz: "Kurzes Quiz",
    read: "🔊 Vorlesen",
    back: "Zurück",
    next: "Weiter",
    flipHint: "Tippe auf die Karte für die Bedeutung",
    knowIt: "✅ Ich weiß es!",
    emptyTitle: "Noch keine Wörter gespeichert",
    emptySub: "Öffne eine Geschichte und tippe auf ein Wort für Lernkarten!",
  },
  es: {
    pick: "Elige un cuento",
    create: "✨ Crear",
    hint: "Toca una palabra para escucharla, traducirla y guardarla:",
    choiceTitle: "¿Qué pasa después?",
    quiz: "Mini Quiz",
    read: "🔊 Leer",
    back: "Atrás",
    next: "Siguiente",
    flipHint: "Toca la tarjeta para ver el significado",
    knowIt: "✅ ¡Lo sé!",
    emptyTitle: "Aún no hay palabras guardadas",
    emptySub: "¡Abre un cuento y toca una palabra para crear tarjetas!",
  },
};

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem("rawinest_progress") || "{}");
    return {
      stars: raw.stars || 0,
      completed: Array.isArray(raw.completed) ? raw.completed : [],
      words: Array.isArray(raw.words) ? raw.words : [], // [{word_ar, translations, mastered}]
    };
  } catch {
    return { stars: 0, completed: [], words: [] };
  }
}

const state = {
  stories: [],
  tier: "explorer",
  lang: "en",
  activeStory: null,
  sceneIndex: 0,
  showTashkeel: true,
  speed: 1.0,
  flashIndex: 0,
  flashFlipped: false,
  progress: loadProgress(),
};

const $ = (id) => document.getElementById(id);

function stripTashkeel(str) {
  return (str || "").replace(/[\u064B-\u065F\u0670]/g, "");
}

function getBadges() {
  const badges = [];
  if (state.progress.completed.length >= 1) badges.push("🏅 First Story");
  if (state.progress.completed.length >= 3) badges.push("🏆 Bookworm");
  if (state.progress.words.length >= 3) badges.push("📚 Word Collector");
  if (state.progress.words.filter((w) => w.mastered).length >= 3) badges.push("🎓 Fast Learner");
  if (state.progress.stars >= 2) badges.push("⭐ Star Reader");
  return badges;
}

function updateParentDashboard() {
  const totalWords = state.progress.words.length;
  const mastered = state.progress.words.filter((w) => w.mastered).length;
  const pct = totalWords ? Math.round((mastered / totalWords) * 100) : 0;

  if ($("pMasteryPct")) $("pMasteryPct").textContent = `${pct}%`;
  if ($("pMasteryFill")) $("pMasteryFill").style.width = `${pct}%`;

  const tierLabels = {
    sprout: "🌱 Sprout (2–5)",
    explorer: "🧭 Explorer (6–9)",
    navigator: "🚀 Navigator (10–14)",
  };
  if ($("pTierLabel")) $("pTierLabel").textContent = tierLabels[state.tier] || state.tier;

  const badgesEl = $("pBadges");
  if (badgesEl) {
    const badges = getBadges();
    badgesEl.innerHTML = badges.length
      ? badges.map((b) => `<span class="badge-chip">${b}</span>`).join("")
      : `<span class="hint">Complete a story or save 3 words to unlock badges!</span>`;
  }

  const recEl = $("pRecommend");
  if (recEl) {
    const unread = state.stories.find(
      (s) => !state.progress.completed.includes(s.story_id)
    );
    if (unread) {
      const tr = unread.title_translations?.[state.lang] || unread.title_translations?.en || unread.title_ar_plain;
      const newCount = (unread.scenes || []).reduce((acc, sc) => acc + (sc.glossary || []).length, 0);
      recEl.textContent = `${unread.emoji || "📖"} ${tr} (${newCount} words to learn)`;
    } else {
      recEl.textContent = "🎉 All current stories completed! Create a new AI story.";
    }
  }
}

function saveProgress() {
  localStorage.setItem("rawinest_progress", JSON.stringify(state.progress));
  const totalWords = state.progress.words.length;
  const mastered = state.progress.words.filter((w) => w.mastered).length;
  $("starsCount").textContent = state.progress.stars;
  $("wordsCount").textContent = totalWords;
  $("tabWordsCount").textContent = totalWords;
  $("masteredCount").textContent = mastered;
  $("pCompleted").textContent = state.progress.completed.length;
  $("pWords").textContent = totalWords;
  $("pMastered").textContent = mastered;
  updateParentDashboard();
}

let activeAudio = null;

async function speakArabic(text) {
  if (!text) return;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  try {
    const voice = $("voiceSelect") ? $("voiceSelect").value : "Hala";
    const resp = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice }),
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data.audio_url) {
        const audio = new Audio(data.audio_url);
        audio.playbackRate = state.speed;
        activeAudio = audio;
        await audio.play();
        return;
      }
    }
  } catch {
    // Offline/local fallback to browser TTS
  }

  if (!("speechSynthesis" in window)) return;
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
  $("choiceTitle").textContent = t.choiceTitle;
  $("quizTitle").textContent = t.quiz;
  $("readAloudBtn").textContent = t.read;
  $("prevSceneBtn").textContent = t.back;
  $("nextSceneBtn").textContent = t.next;
  $("flipHint").textContent = t.flipHint;
  $("flashMasterBtn").textContent = t.knowIt;
  $("emptyWordsTitle").textContent = t.emptyTitle;
  $("emptyWordsSub").textContent = t.emptySub;
  renderLibrary();
  renderFlashcards();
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
    const aiBadge = story.source === "bedrock" ? `<span class="badge ai-badge">✨ AI</span>` : "";
    const visual = story.cover_url
      ? `<img class="cover-thumb" src="${story.cover_url}" alt="${trTitle}" />`
      : `<div class="emoji">${story.emoji || "📖"}</div>`;
    card.innerHTML = `
      ${visual}
      <div>
        <div class="ar-title" dir="rtl">${arTitle}</div>
        <div class="tr-title">${trTitle}</div>
        <span class="badge">${story.age_tier} • ${story.topic}${done}</span>${aiBadge}
      </div>
    `;
    card.addEventListener("click", () => openStory(story));
    grid.appendChild(card);
  });
}

function renderFlashcards() {
  const words = state.progress.words;
  if (!words.length) {
    $("wordsEmpty").classList.remove("hidden");
    $("flashcardArea").classList.add("hidden");
    return;
  }
  $("wordsEmpty").classList.add("hidden");
  $("flashcardArea").classList.remove("hidden");

  if (state.flashIndex >= words.length) state.flashIndex = 0;
  const w = words[state.flashIndex];
  $("flashCounter").textContent = `${state.flashIndex + 1} / ${words.length}`;
  $("flashWordAr").textContent = w.word_ar;
  $("flashMainTr").textContent = w.translations?.[state.lang] || w.translations?.en || "-";
  $("flashAllTr").innerHTML = ["en", "fr", "de", "es"]
    .map((c) => `<div class="tr-pill"><strong>${c.toUpperCase()}</strong>: ${w.translations?.[c] || "-"}</div>`)
    .join("");

  $("flashFront").classList.toggle("hidden", state.flashFlipped);
  $("flashBack").classList.toggle("hidden", !state.flashFlipped);
  $("flashcard").classList.toggle("mastered", Boolean(w.mastered));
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

  const imgUrl = scene.illustration_url || story.cover_url;
  if (imgUrl) {
    $("sceneImg").src = imgUrl;
    $("sceneImg").classList.remove("hidden");
    $("sceneEmoji").classList.add("hidden");
  } else {
    $("sceneImg").classList.add("hidden");
    $("sceneEmoji").classList.remove("hidden");
    $("sceneEmoji").textContent = scene.emoji || story.emoji || "📖";
  }
  $("storyTitleAr").textContent = state.showTashkeel ? story.title_ar_tashkeel : story.title_ar_plain;
  $("storyTitleTr").textContent = story.title_translations?.[state.lang] || story.title_translations?.en || "";
  const pct = Math.round(((state.sceneIndex + 1) / story.scenes.length) * 100);
  if ($("readerProgressFill")) $("readerProgressFill").style.width = `${pct}%`;

  const rawText = state.showTashkeel ? scene.text_ar_tashkeel : scene.text_ar_plain;
  const sceneTextEl = $("sceneText");
  sceneTextEl.innerHTML = "";
  const glossary = scene.glossary || [];
  const savedSet = new Set(state.progress.words.map((x) => stripTashkeel(x.word_ar)));

  // Split preserving whitespace so every Arabic word in context can be tapped
  rawText.split(/(\s+)/).forEach((token) => {
    if (!token || /^\s+$/.test(token)) {
      sceneTextEl.appendChild(document.createTextNode(token));
      return;
    }
    const cleanTok = stripTashkeel(token).replace(/[.,،!؟:;()"«»]/g, "");
    const match = glossary.find((g) => {
      const cleanGloss = stripTashkeel(g.word_ar).replace(/[.,،!؟:;()"«»]/g, "");
      return cleanGloss && (cleanTok === cleanGloss || cleanTok.includes(cleanGloss));
    });
    if (match) {
      const span = document.createElement("span");
      span.className = "inline-word" + (savedSet.has(stripTashkeel(match.word_ar)) ? " saved" : "");
      span.textContent = token;
      span.title = "Tap to hear & translate";
      span.addEventListener("click", () => {
        span.classList.add("saved");
        openWordPopup(match);
      });
      sceneTextEl.appendChild(span);
    } else {
      sceneTextEl.appendChild(document.createTextNode(token));
    }
  });
  $("sceneCounter").textContent = `${state.sceneIndex + 1} / ${story.scenes.length}`;
  $("prevSceneBtn").disabled = state.sceneIndex === 0;
  $("nextSceneBtn").disabled = isLast;

  // Glossary chips
  const glossaryRow = $("glossaryRow");
  glossaryRow.innerHTML = "";
  (scene.glossary || []).forEach((w) => {
    const chip = document.createElement("button");
    chip.className = "word-chip";
    chip.textContent = w.word_ar;
    chip.addEventListener("click", () => openWordPopup(w));
    glossaryRow.appendChild(chip);
  });

  // Interactive Story Choices
  const choiceBox = $("choiceBox");
  const outcomeBox = $("choiceOutcome");
  outcomeBox.classList.add("hidden");
  if (scene.choices && scene.choices.length) {
    choiceBox.classList.remove("hidden");
    const opts = $("choiceOptions");
    opts.innerHTML = "";
    scene.choices.forEach((ch) => {
      const btn = document.createElement("button");
      btn.className = "choice-opt";
      const sub = ch.label_translations?.[state.lang] || ch.label_translations?.en || "";
      btn.innerHTML = `<div>${ch.label_ar}</div><small dir="ltr" style="color:#5d6f72">${sub}</small>`;
      btn.addEventListener("click", () => {
        opts.querySelectorAll(".choice-opt").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
        $("outcomeEmoji").textContent = ch.outcome_emoji || "✨";
        $("outcomeAr").textContent = ch.outcome_ar;
        $("outcomeTr").textContent = ch.outcome_translations?.[state.lang] || ch.outcome_translations?.en || "";
        outcomeBox.classList.remove("hidden");
        speakArabic(ch.outcome_ar);
      });
      opts.appendChild(btn);
    });
  } else {
    choiceBox.classList.add("hidden");
  }

  // Quick Quiz on last scene
  const quizBox = $("quizBox");
  if (isLast && story.questions && story.questions.length) {
    quizBox.classList.remove("hidden");
    const q = story.questions[0];
    $("quizQAr").textContent = q.question_ar;
    $("quizQTr").textContent = q.question_translations?.[state.lang] || q.question_translations?.en || "";
    $("quizFeedback").textContent = "";
    const summaryEl = $("storySummary");
    if (summaryEl) summaryEl.classList.add("hidden");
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
          if (summaryEl) {
            const storyWordCount = (story.scenes || []).reduce((a, sc) => a + (sc.glossary || []).length, 0);
            const badges = getBadges();
            summaryEl.innerHTML = `🌟 Story complete! <strong>${storyWordCount} Arabic words</strong> practiced • ${badges.length} badge(s) unlocked!`;
            summaryEl.classList.remove("hidden");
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

  if (!state.progress.words.some((x) => x.word_ar === word.word_ar)) {
    state.progress.words.unshift({
      word_ar: word.word_ar,
      translations: word.translations || {},
      mastered: false,
    });
    saveProgress();
  }
  speakArabic(word.word_ar);
}

async function loadStoriesWithFallback() {
  try {
    const res = await fetch("/api/stories");
    if (res.ok && (res.headers.get("content-type") || "").includes("json")) {
      return await res.json();
    }
  } catch {
    // Fall back to static stories.json when hosted on S3/CloudFront
  }
  const res = await fetch("./stories.json");
  return await res.json();
}

function buildClientFallbackStory(childName, ageTier, topic) {
  const name = (childName || "سَامِي").trim();
  const map = {
    space: { ar: "الفَضَاء", en: "Space", fr: "l'espace", de: "den Weltraum", es: "el espacio", emoji: "🚀" },
    animals: { ar: "الحَيَوَانَات", en: "Animals", fr: "les animaux", de: "Tiere", es: "los animales", emoji: "🦁" },
    football: { ar: "كُرَة القَدَم", en: "Football", fr: "le football", de: "Fußball", es: "el fútbol", emoji: "⚽" },
    science: { ar: "العُلُوم", en: "Science", fr: "la science", de: "Wissenschaft", es: "la ciencia", emoji: "🔬" },
  };
  const t = map[topic] || map.space;
  return {
    story_id: `local-${Date.now()}`,
    age_tier: ageTier,
    topic,
    emoji: t.emoji,
    source: "static-preview",
    title_ar_tashkeel: `مُغَامَرَةُ ${name} فِي ${t.ar}`,
    title_ar_plain: `مغامرة ${name} في ${t.ar}`,
    title_translations: {
      en: `${name}'s Adventure in ${t.en}`,
      fr: `L'aventure de ${name} dans ${t.fr}`,
      de: `${name}s Abenteuer: ${t.de}`,
      es: `La aventura de ${name} en ${t.es}`,
    },
    scenes: [
      {
        scene_number: 1,
        emoji: t.emoji,
        text_ar_tashkeel: `فِي صَبَاحٍ جَمِيلٍ، بَدَأَ ${name} رِحْلَةً جَدِيدَةً لِاسْتِكْشَافِ ${t.ar}.`,
        text_ar_plain: `في صباح جميل، بدأ ${name} رحلة جديدة لاستكشاف ${t.ar}.`,
        glossary: [
          { word_ar: "صَبَاحٍ", translations: { en: "morning", fr: "matin", de: "Morgen", es: "mañana" } },
          { word_ar: "رِحْلَةً", translations: { en: "journey", fr: "voyage", de: "Reise", es: "viaje" } },
        ],
      },
      {
        scene_number: 2,
        emoji: "✨",
        text_ar_tashkeel: `تَعَلَّمَ ${name} كَلِمَاتٍ عَرَبِيَّةً جَدِيدَةً وَكَانَ فَرِحًا جِدًّا!`,
        text_ar_plain: `تعلم ${name} كلمات عربية جديدة وكان فرحا جدا!`,
        glossary: [
          { word_ar: "كَلِمَاتٍ", translations: { en: "words", fr: "mots", de: "Wörter", es: "palabras" } },
          { word_ar: "فَرِحًا", translations: { en: "happy", fr: "heureux", de: "glücklich", es: "feliz" } },
        ],
      },
    ],
    questions: [
      {
        question_ar: `كَيْفَ كَانَ شُعُورُ ${name}؟`,
        question_translations: {
          en: `How did ${name} feel?`,
          fr: `Comment ${name} se sentait-il ?`,
          de: `Wie fühlte sich ${name}?`,
          es: `¿Cómo se sintió ${name}?`,
        },
        options_ar: ["فَرِحًا جِدًّا", "حَزِينًا", "غَاضِبًا"],
        correct_index: 0,
      },
    ],
  };
}

async function init() {
  saveProgress();
  state.stories = await loadStoriesWithFallback();
  renderLibrary();
  renderFlashcards();

  // Mode Tabs
  $("tabStories").addEventListener("click", () => {
    $("tabStories").classList.add("active");
    $("tabWords").classList.remove("active");
    $("storiesPanel").classList.remove("hidden");
    $("wordsPanel").classList.add("hidden");
  });
  $("tabWords").addEventListener("click", () => {
    $("tabWords").classList.add("active");
    $("tabStories").classList.remove("active");
    $("wordsPanel").classList.remove("hidden");
    $("storiesPanel").classList.add("hidden");
    state.flashFlipped = false;
    renderFlashcards();
  });

  // Flashcards controls
  $("flashcard").addEventListener("click", (e) => {
    if (e.target.closest("#flashSpeakBtn")) return;
    state.flashFlipped = !state.flashFlipped;
    renderFlashcards();
  });
  $("flashSpeakBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    const w = state.progress.words[state.flashIndex];
    if (w) speakArabic(w.word_ar);
  });
  $("flashPrevBtn").addEventListener("click", () => {
    if (!state.progress.words.length) return;
    state.flashIndex = (state.flashIndex - 1 + state.progress.words.length) % state.progress.words.length;
    state.flashFlipped = false;
    renderFlashcards();
  });
  $("flashNextBtn").addEventListener("click", () => {
    if (!state.progress.words.length) return;
    state.flashIndex = (state.flashIndex + 1) % state.progress.words.length;
    state.flashFlipped = false;
    renderFlashcards();
  });
  $("flashMasterBtn").addEventListener("click", () => {
    const w = state.progress.words[state.flashIndex];
    if (!w) return;
    w.mastered = !w.mastered;
    saveProgress();
    renderFlashcards();
  });

  // Tier switcher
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
    renderFlashcards();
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
    speakArabic(scene.text_ar_tashkeel || scene.text_ar_plain);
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
    const heroName = $("heroNameInput").value;
    const topic = $("topicSelect").value;
    btn.textContent = "Creating...";
    btn.disabled = true;
    try {
      let story;
      try {
        const resp = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            child_name: heroName,
            age_tier: state.tier,
            topic,
          }),
        });
        if (resp.ok && (resp.headers.get("content-type") || "").includes("json")) {
          story = await resp.json();
        }
      } catch {
        // Static hosting fallback
      }
      if (!story) {
        story = buildClientFallbackStory(heroName, state.tier, topic);
      }
      state.stories.unshift(story);
      $("createModal").classList.add("hidden");
      openStory(story);
    } finally {
      btn.textContent = "Generate Story";
      btn.disabled = false;
    }
  });

  $("parentBtn").addEventListener("click", () => {
    updateParentDashboard();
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
    state.flashIndex = 0;
    saveProgress();
    renderLibrary();
    renderFlashcards();
  });
}

init();
