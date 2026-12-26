const UI_TEXT = {
  en: {
    hello: (n) => `Hello ${n}! ✨`,
    ready: "Ready for a new Arabic adventure?",
    pick: "Pick a Story",
    create: "✨ Create Story",
    continueTag: "▶ Continue Reading",
    resumeBtn: "▶ Resume Story",
    startBtn: "▶ Start Reading",
    hint: "Tap a word below or inside the sentence to hear, translate & save it:",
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
    hello: (n) => `Bonjour ${n} ! ✨`,
    ready: "Prêt pour une nouvelle aventure en arabe ?",
    pick: "Choisis une histoire",
    create: "✨ Créer",
    continueTag: "▶ Reprendre la lecture",
    resumeBtn: "▶ Reprendre",
    startBtn: "▶ Commencer",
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
    hello: (n) => `Hallo ${n}! ✨`,
    ready: "Bereit für ein neues Arabisch-Abenteuer?",
    pick: "Wähle eine Geschichte",
    create: "✨ Erstellen",
    continueTag: "▶ Weiterlesen",
    resumeBtn: "▶ Fortsetzen",
    startBtn: "▶ Starten",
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
    hello: (n) => `¡Hola ${n}! ✨`,
    ready: "¿Listo para una nueva aventura en árabe?",
    pick: "Elige un cuento",
    create: "✨ Crear",
    continueTag: "▶ Seguir leyendo",
    resumeBtn: "▶ Continuar",
    startBtn: "▶ Empezar",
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
      childName: raw.childName || "",
      stars: raw.stars || 0,
      streak: raw.streak || 1,
      completed: Array.isArray(raw.completed) ? raw.completed : [],
      words: Array.isArray(raw.words) ? raw.words : [],
      lastRead: raw.lastRead || null, // { storyId, sceneIndex, totalScenes }
    };
  } catch {
    return { childName: "", stars: 0, streak: 1, completed: [], words: [], lastRead: null };
  }
}

const state = {
  stories: [],
  tier: "all",
  topicFilter: "all",
  searchQuery: "",
  createTopic: "space",
  createLangMode: "ar",
  createLength: "short",
  createMultiChar: true,
  createCharacters: ["grandpa", "grandma", "dad", "mom", "child"],
  lang: ["en", "fr", "de", "es"].includes(localStorage.getItem("rawinest_ui_lang"))
    ? localStorage.getItem("rawinest_ui_lang")
    : "en",
  activeStory: null,
  sceneIndex: 0,
  showTashkeel: true,
  speed: 1.0,
  flashIndex: 0,
  flashFlipped: false,
  progress: loadProgress(),
};

function storyCoverUrl(story) {
  if (story.cover_url) return story.cover_url;
  const byTopic = {
    animals: "/images/topic-animals.svg",
    space: "/images/explorer-star-sami.svg",
    football: "/images/topic-football.svg",
    science: "/images/topic-science.svg",
    ocean: "/images/explorer-star-sami.svg",
    heritage: "/images/navigator-library-secret.svg",
    cooking: "/images/sprout-little-cat.svg",
    nature: "/images/topic-animals.svg",
  };
  return byTopic[story.topic] || "/images/explorer-star-sami.svg";
}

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

function updateWelcome() {
  const t = UI_TEXT[state.lang] || UI_TEXT.en;
  const displayName = (state.progress.childName || "").trim();
  const bareGreeting = {
    en: "Hello! ✨",
    fr: "Bonjour ! ✨",
    de: "Hallo! ✨",
    es: "¡Hola! ✨",
  };
  $("welcomeHeading").textContent = displayName
    ? t.hello(displayName)
    : (bareGreeting[state.lang] || bareGreeting.en);
  $("welcomeSub").textContent = t.ready;
}

function updateContinueCard() {
  const t = UI_TEXT[state.lang] || UI_TEXT.en;
  if (!state.stories.length) return;

  let story = null;
  let sceneIdx = 0;
  let hasStarted = false;

  if (state.progress.lastRead) {
    const matched = state.stories.find((s) => s.story_id === state.progress.lastRead.storyId);
    if (matched) {
      story = matched;
      sceneIdx = state.progress.lastRead.sceneIndex || 0;
      hasStarted = true;
    }
  }
  if (!story) {
    story = state.stories.find((s) => !state.progress.completed.includes(s.story_id)) || state.stories[0];
    sceneIdx = 0;
    hasStarted = false;
  }

  const total = Math.max(1, (story.scenes || []).length);
  const completed = state.progress.completed.includes(story.story_id);
  const pct = completed ? 100 : (hasStarted ? Math.round(((sceneIdx + 1) / total) * 100) : 0);

  if (completed) {
    $("continueTag").textContent = "✅ Completed";
    $("continuePct").textContent = "Completed";
    $("continueFill").style.width = "100%";
    $("continueFill").parentElement.classList.remove("hidden");
    $("resumeStoryBtn").textContent = "↺ Read Again";
  } else if (hasStarted && pct > 0) {
    $("continueTag").textContent = t.continueTag;
    $("continuePct").textContent = `${pct}% complete`;
    $("continueFill").style.width = `${pct}%`;
    $("continueFill").parentElement.classList.remove("hidden");
    $("resumeStoryBtn").textContent = t.resumeBtn;
  } else {
    $("continueTag").textContent = "✨ Recommended for You";
    $("continuePct").textContent = "Not started";
    $("continueFill").style.width = "0%";
    $("continueFill").parentElement.classList.add("hidden");
    $("resumeStoryBtn").textContent = t.startBtn;
  }

  $("continueTitleAr").textContent = state.showTashkeel ? story.title_ar_tashkeel : story.title_ar_plain;
  $("continueTitleTr").textContent = story.title_translations?.[state.lang] || story.title_translations?.en || "";
  $("continueImg").src = storyCoverUrl(story);
  $("resumeStoryBtn").onclick = () => openStory(story, completed ? 0 : sceneIdx);
}

function renderWordsPreview() {
  const box = $("wordsPreviewList");
  if (!box) return;
  box.innerHTML = "";

  // Show user's real saved words first; if none yet, preview 3 starter words from library
  let preview = state.progress.words.slice(0, 3);
  if (!preview.length && state.stories.length) {
    const starter = [];
    for (const s of state.stories) {
      for (const sc of (s.scenes || [])) {
        for (const w of (sc.glossary || [])) {
          if (starter.length < 3 && !starter.some((x) => x.word_ar === w.word_ar)) {
            starter.push(w);
          }
        }
      }
    }
    preview = starter;
  }

  preview.forEach((w) => {
    const row = document.createElement("div");
    row.className = "word-preview-row";
    const tr = w.translations?.[state.lang] || w.translations?.en || "-";
    row.innerHTML = `
      <div>
        <div class="w-tr">${tr}</div>
        <div class="w-ar" dir="rtl">${w.word_ar}</div>
      </div>
      <button class="w-snd" type="button" title="Listen">🔊</button>
    `;
    row.querySelector(".w-snd").addEventListener("click", (e) => {
      e.stopPropagation();
      speakArabic(w.word_ar, "", "word");
    });
    row.addEventListener("click", () => openWordPopup(w));
    box.appendChild(row);
  });
}

const PARENT_I18N = {
  en: { title: "📊 Parent Dashboard", child: "Child Display Name", saved: "✅ Saved!", stories: "Stories", words: "Words", mastered: "Mastered", letters: "Letters", mastery: "Vocabulary Mastery", level: "Active Level", badges: "Badges Earned", rec: "Recommended Next", reset: "Reset Local Progress", noBadges: "Complete a story or save 3 words to unlock badges!", toLearn: "words to learn" },
  fr: { title: "📊 Tableau de bord parents", child: "Prénom de l'enfant", saved: "✅ Enregistré !", stories: "Histoires", words: "Mots", mastered: "Maîtrisés", letters: "Lettres", mastery: "Maîtrise du vocabulaire", level: "Niveau actif", badges: "Badges obtenus", rec: "Recommandé ensuite", reset: "Réinitialiser la progression", noBadges: "Termine une histoire ou enregistre 3 mots pour débloquer des badges !", toLearn: "mots à apprendre" },
  de: { title: "📊 Eltern-Dashboard", child: "Name des Kindes", saved: "✅ Gespeichert!", stories: "Geschichten", words: "Wörter", mastered: "Gemeistert", letters: "Buchstaben", mastery: "Wortschatz-Beherrschung", level: "Aktives Niveau", badges: "Abzeichen", rec: "Als Nächstes empfohlen", reset: "Fortschritt zurücksetzen", noBadges: "Schließe eine Geschichte ab oder speichere 3 Wörter für Abzeichen!", toLearn: "Wörter zu lernen" },
  es: { title: "📊 Panel de padres", child: "Nombre del niño/a", saved: "✅ ¡Guardado!", stories: "Cuentos", words: "Palabras", mastered: "Dominadas", letters: "Letras", mastery: "Dominio de vocabulario", level: "Nivel activo", badges: "Insignias ganadas", rec: "Recomendado siguiente", reset: "Restablecer progreso", noBadges: "¡Completa un cuento o guarda 3 palabras para desbloquear insignias!", toLearn: "palabras por aprender" },
};

function updateParentDashboard() {
  const pt = PARENT_I18N[state.lang] || PARENT_I18N.en;
  if ($("pdTitle")) $("pdTitle").textContent = pt.title;
  if ($("pdChildLabel")) $("pdChildLabel").textContent = pt.child;
  if ($("pdSavedToast")) $("pdSavedToast").textContent = pt.saved;
  if ($("pdStatStories")) $("pdStatStories").textContent = pt.stories;
  if ($("pdStatWords")) $("pdStatWords").textContent = pt.words;
  if ($("pdStatMastered")) $("pdStatMastered").textContent = pt.mastered;
  if ($("pdStatLetters")) $("pdStatLetters").textContent = pt.letters;
  if ($("pdMasteryLabel")) $("pdMasteryLabel").textContent = pt.mastery;
  if ($("pdLevelLabel")) $("pdLevelLabel").textContent = pt.level;
  if ($("pdBadgesLabel")) $("pdBadgesLabel").textContent = pt.badges;
  if ($("pdRecLabel")) $("pdRecLabel").textContent = pt.rec;
  if ($("resetProgressBtn")) $("resetProgressBtn").textContent = pt.reset;

  const totalWords = state.progress.words.length;
  const mastered = state.progress.words.filter((w) => w.mastered).length;
  const lettersLearned = getLearnedLetters().length;
  const pct = totalWords ? Math.round((mastered / totalWords) * 100) : 0;

  if ($("pLetters")) $("pLetters").textContent = `${lettersLearned}/28`;
  if ($("pMasteryPct")) $("pMasteryPct").textContent = `${pct}%`;
  if ($("pMasteryFill")) $("pMasteryFill").style.width = `${pct}%`;

  const tierLabels = {
    all: "All Levels (2–14)",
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
      : `<span class="hint">${pt.noBadges}</span>`;
  }

  const recEl = $("pRecommend");
  if (recEl) {
    const unread = state.stories.find((s) => !state.progress.completed.includes(s.story_id));
    if (unread) {
      const tr = unread.title_translations?.[state.lang] || unread.title_translations?.en || unread.title_ar_plain;
      const newCount = (unread.scenes || []).reduce((acc, sc) => acc + (sc.glossary || []).length, 0);
      recEl.textContent = `${unread.emoji || "📖"} ${tr} (${newCount} ${pt.toLearn})`;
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
  $("streakCount").textContent = state.progress.streak;
  $("wordsCount").textContent = totalWords;
  $("tabWordsCount").textContent = totalWords;
  $("masteredCount").textContent = mastered;
  $("pCompleted").textContent = state.progress.completed.length;
  $("pWords").textContent = totalWords;
  $("pMastered").textContent = mastered;
  updateWelcome();
  updateContinueCard();
  renderWordsPreview();
  updateParentDashboard();
}

let activeAudio = null;

const SPEAKER_EMOJI = {
  narrator: "📖",
  grandpa: "👴",
  grandma: "👵",
  dad: "👨",
  mom: "👩",
  child: "🧒",
};

async function speakArabic(text, character = "", mode = "story") {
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
      body: JSON.stringify({ text, voice, character, mode }),
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data.audio_url) {
        const audio = new Audio(data.audio_url);
        audio.playbackRate = state.speed;
        activeAudio = audio;
        await new Promise((resolve) => {
          audio.onended = resolve;
          audio.onerror = resolve;
          audio.play().catch(resolve);
        });
        return;
      }
    }
  } catch {
    // Fallback to browser TTS
  }

  if (!("speechSynthesis" in window)) return;
  await new Promise((resolve) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "ar-SA";
    utter.rate = state.speed;
    utter.onend = resolve;
    utter.onerror = resolve;
    window.speechSynthesis.speak(utter);
  });
}

function setActiveNav(activeId) {
  document.querySelectorAll(".side-nav .nav-item").forEach((b) => b.classList.remove("active"));
  if ($(activeId)) $(activeId).classList.add("active");
}

const ARABIC_ALPHABET = [
  { id:"alif", ch: "أ", name: "أَلِف", tts: "أَلِفْ", ipa: "/ʔ/", tip: "Crisp open 'a' sound, like in 'apple'.", latin: "Alif", word: "أَسَدٌ", wordTts: "أَسَدُنْ", emoji: "🦁", color: "#EF4444", tr: { en: "Lion", fr: "Lion", de: "Löwe", es: "León" } },
  { id:"ba", ch: "ب", name: "بَاء", tts: "بَاء", ipa: "/b/", tip: "Just like English 'b' in 'ball'.", latin: "Ba", word: "بَطَّةٌ", wordTts: "بَطَّتُنْ", emoji: "🦆", color: "#F97316", tr: { en: "Duck", fr: "Canard", de: "Ente", es: "Pato" } },
  { id:"ta", ch: "ت", name: "تَاء", tts: "تَاء", ipa: "/t/", tip: "Soft 't' with tongue behind upper teeth.", latin: "Ta", word: "تُفَّاحَةٌ", wordTts: "تُفَّاحَتُنْ", emoji: "🍎", color: "#EAB308", tr: { en: "Apple", fr: "Pomme", de: "Apfel", es: "Manzana" } },
  { id:"tha", ch: "ث", name: "ثَاء", tts: "ثَاء", ipa: "/θ/", tip: "Like 'th' in 'think'.", latin: "Tha", word: "ثَعْلَبٌ", wordTts: "ثَعْلَبُنْ", emoji: "🦊", color: "#84CC16", tr: { en: "Fox", fr: "Renard", de: "Fuchs", es: "Zorro" } },
  { id:"jeem", ch: "ج", name: "جِيم", tts: "جِييم", ipa: "/d͡ʒ/", tip: "Like 'j' in 'jam', holding the long 'ee'.", latin: "Jeem", word: "جَمَلٌ", wordTts: "جَمَلُنْ", emoji: "🐪", color: "#22C55E", tr: { en: "Camel", fr: "Chameau", de: "Kamel", es: "Camello" } },
  { id:"ha", ch: "ح", name: "حَاء", tts: "حَاء", ipa: "/ħ/", tip: "Warm, breathy 'h' from the middle throat.", latin: "Ha", word: "حِصَانٌ", wordTts: "حِصَانُنْ", emoji: "🐴", color: "#14B8A6", tr: { en: "Horse", fr: "Cheval", de: "Pferd", es: "Caballo" } },
  { id:"kha", ch: "خ", name: "خَاء", tts: "خَاء", ipa: "/x/", tip: "Like 'ch' in Scottish 'loch' or German 'Bach'.", latin: "Kha", word: "خَرُوفٌ", wordTts: "خَرُوفُنْ", emoji: "🐑", color: "#06B6D4", tr: { en: "Sheep", fr: "Mouton", de: "Schaf", es: "Oveja" } },
  { id:"dal", ch: "د", name: "دَال", tts: "دَال", ipa: "/d/", tip: "Soft 'd' just like in 'door'.", latin: "Dal", word: "دُبٌّ", wordTts: "دُبُّنْ", emoji: "🐻", color: "#3B82F6", tr: { en: "Bear", fr: "Ours", de: "Bär", es: "Oso" } },
  { id:"dhal", ch: "ذ", name: "ذَال", tts: "ذَال", ipa: "/ð/", tip: "Voiced 'th' like in 'this'.", latin: "Dhal", word: "ذُرَةٌ", wordTts: "ذُرَتُنْ", emoji: "🌽", color: "#6366F1", tr: { en: "Corn", fr: "Maïs", de: "Mais", es: "Maíz" } },
  { id:"ra", ch: "ر", name: "رَاء", tts: "رَاء", ipa: "/r/", tip: "Lightly rolled 'r' like in Spanish 'pero'.", latin: "Ra", word: "رُمَّانٌ", wordTts: "رُمَّانُنْ", emoji: "🫐", color: "#8B5CF6", tr: { en: "Pomegranate", fr: "Grenade", de: "Granatapfel", es: "Granada" } },
  { id:"zay", ch: "ز", name: "زَاي", tts: "زَاي", ipa: "/z/", tip: "Buzzing 'z' like in 'zebra'.", latin: "Zay", word: "زَرَافَةٌ", wordTts: "زَرَافَتُنْ", emoji: "🦒", color: "#A855F7", tr: { en: "Giraffe", fr: "Girafe", de: "Giraffe", es: "Jirafa" } },
  { id:"sin", ch: "س", name: "سِين", tts: "سِيين", ipa: "/s/", tip: "Crisp 's' like in 'sun'.", latin: "Seen", word: "سَمَكَةٌ", wordTts: "سَمَكَتُنْ", emoji: "🐟", color: "#D946EF", tr: { en: "Fish", fr: "Poisson", de: "Fisch", es: "Pez" } },
  { id:"shin", ch: "ش", name: "شِين", tts: "شِيين", ipa: "/ʃ/", tip: "Soft 'sh' like in 'shoe'.", latin: "Sheen", word: "شَمْسٌ", wordTts: "شَمْسُنْ", emoji: "☀️", color: "#EC4899", tr: { en: "Sun", fr: "Soleil", de: "Sonne", es: "Sol" } },
  { id:"sad", ch: "ص", name: "صَاد", tts: "صَاد", ipa: "/sˤ/", tip: "Deep, heavy 's' with raised tongue back.", latin: "Sad", word: "صَارُوخٌ", wordTts: "صَارُوخُنْ", emoji: "🚀", color: "#F43F5E", tr: { en: "Rocket", fr: "Fusée", de: "Rakete", es: "Cohete" } },
  { id:"dad", ch: "ض", name: "ضَاد", tts: "ضَاد", ipa: "/dˤ/", tip: "Deep emphatic 'd' against upper molars.", latin: "Dad", word: "ضِفْدَعٌ", wordTts: "ضِفْدَعُنْ", emoji: "🐸", color: "#10B981", tr: { en: "Frog", fr: "Grenouille", de: "Frosch", es: "Rana" } },
  { id:"ta-emph", ch: "ط", name: "طَاء", tts: "طَاء", ipa: "/tˤ/", tip: "Deep, heavy 't' rounded in the mouth.", latin: "Ta", word: "طَائِرٌ", wordTts: "طَائِرُنْ", emoji: "🐦", color: "#0EA5E9", tr: { en: "Bird", fr: "Oiseau", de: "Vogel", es: "Pájaro" } },
  { id:"dha-emph", ch: "ظ", name: "ظَاء", tts: "ظَاء", ipa: "/ðˤ/", tip: "Deep, heavy 'th' (as in 'this').", latin: "Dha", word: "ظَرْفٌ", wordTts: "ظَرْفُنْ", emoji: "✉️", color: "#64748B", tr: { en: "Envelope", fr: "Enveloppe", de: "Umschlag", es: "Sobre" } },
  { id:"ayn", ch: "ع", name: "عَيْن", tts: "عَيْن", ipa: "/ʕ/", tip: "Gentle voiced squeeze deep in the throat.", latin: "Ayn", word: "عِنَبٌ", wordTts: "عِنَبُنْ", emoji: "🍇", color: "#7C3AED", tr: { en: "Grapes", fr: "Raisins", de: "Trauben", es: "Uvas" } },
  { id:"ghayn", ch: "غ", name: "غَيْن", tts: "غَيْن", ipa: "/ɣ/", tip: "Voiced throat sound like a soft French 'r'.", latin: "Ghayn", word: "غَيْمَةٌ", wordTts: "غَيْمَتُنْ", emoji: "☁️", color: "#0284C7", tr: { en: "Cloud", fr: "Nuage", de: "Wolke", es: "Nube" } },
  { id:"fa", ch: "ف", name: "فَاء", tts: "فَاء", ipa: "/f/", tip: "Just like English 'f' in 'fish'.", latin: "Fa", word: "فِيلٌ", wordTts: "فِيلُنْ", emoji: "🐘", color: "#0D9488", tr: { en: "Elephant", fr: "Éléphant", de: "Elefant", es: "Elefante" } },
  { id:"qaf", ch: "ق", name: "قَاف", tts: "قَاف", ipa: "/q/", tip: "Deep 'k' from the back throat (pure Fusha 'q', NOT 'g').", latin: "Qaf", word: "قَمَرٌ", wordTts: "قَمَرُنْ", emoji: "🌙", color: "#4F46E5", tr: { en: "Moon", fr: "Lune", de: "Mond", es: "Luna" } },
  { id:"kaf", ch: "ك", name: "كَاف", tts: "كَاف", ipa: "/k/", tip: "Just like English 'k' in 'kite'.", latin: "Kaf", word: "كِتَابٌ", wordTts: "كِتَابُنْ", emoji: "📖", color: "#EA580C", tr: { en: "Book", fr: "Livre", de: "Buch", es: "Libro" } },
  { id:"lam", ch: "ل", name: "لَام", tts: "لَام", ipa: "/l/", tip: "Clear, light 'l' like in 'lemon'.", latin: "Lam", word: "لَيْمُونٌ", wordTts: "لَيْمُونُنْ", emoji: "🍋", color: "#CA8A04", tr: { en: "Lemon", fr: "Citron", de: "Zitrone", es: "Limón" } },
  { id:"mim", ch: "م", name: "مِيم", tts: "مِييم", ipa: "/m/", tip: "Just like English 'm' in 'moon'.", latin: "Mim", word: "مَوْزٌ", wordTts: "مَوْزُنْ", emoji: "🍌", color: "#D97706", tr: { en: "Banana", fr: "Banane", de: "Banane", es: "Plátano" } },
  { id:"nun", ch: "ن", name: "نُون", tts: "نُون", ipa: "/n/", tip: "Just like English 'n' in 'nest'.", latin: "Nun", word: "نَجْمَةٌ", wordTts: "نَجْمَتُنْ", emoji: "⭐", color: "#DB2777", tr: { en: "Star", fr: "Étoile", de: "Stern", es: "Estrella" } },
  { id:"ha-soft", ch: "هـ", name: "هَاء", tts: "هَاء", ipa: "/h/", tip: "Light, soft 'h' like in 'hello'.", latin: "Ha", word: "هِلَالٌ", wordTts: "هِلَالُنْ", emoji: "🌙", color: "#059669", tr: { en: "Crescent", fr: "Croissant", de: "Mondsichel", es: "Media luna" } },
  { id:"waw", ch: "و", name: "وَاو", tts: "وَاو", ipa: "/w/", tip: "Like 'w' in 'water' or long 'oo'.", latin: "Waw", word: "وَرْدَةٌ", wordTts: "وَرْدَتُنْ", emoji: "🌹", color: "#E11D48", tr: { en: "Rose", fr: "Rose", de: "Rose", es: "Rosa" } },
  { id:"ya", ch: "ي", name: "يَاء", tts: "يَاء", ipa: "/j/", tip: "Like 'y' in 'yes' or long 'ee'.", latin: "Ya", word: "يَدٌ", wordTts: "يَدُنْ", emoji: "✋", color: "#2563EB", tr: { en: "Hand", fr: "Main", de: "Hand", es: "Mano" } },
];

async function playLetterAudio(item) {
  if (!item) return;
  const staticUrl = `/audio/letters/${item.id}.mp3`;
  if (activeAudio) { activeAudio.pause(); activeAudio = null; }
  try {
    const test = await fetch(staticUrl, { method: "HEAD" });
    if (test.ok) {
      const audio = new Audio(staticUrl);
      activeAudio = audio;
      await audio.play();
      return;
    }
  } catch {
    // Fall through to Polly TTS fallback until native MP3 is uploaded
  }
  await speakArabic(item.tts || item.name, "", "letter");
}

function getLearnedLetters() {
  try { return JSON.parse(localStorage.getItem("rawinest_letters") || "[]"); } catch { return []; }
}

let selectedLetterIdx = 0;

function drawTraceGuide(item) {
  const canvas = $("traceCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.font = "800 120px Cairo, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(20, 160, 152, 0.14)";
  ctx.fillText(item.ch, canvas.width / 2, canvas.height / 2 + 8);
  ctx.restore();
}

function initTraceCanvas() {
  const canvas = $("traceCanvas");
  if (!canvas || canvas.dataset.bound) return;
  canvas.dataset.bound = "1";
  const ctx = canvas.getContext("2d");
  let drawing = false;

  const getPos = (e) => {
    const r = canvas.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return {
      x: (p.clientX - r.left) * (canvas.width / r.width),
      y: (p.clientY - r.top) * (canvas.height / r.height),
    };
  };

  const start = (e) => {
    drawing = true;
    const p = getPos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  const move = (e) => {
    if (!drawing) return;
    e.preventDefault();
    const p = getPos(e);
    ctx.strokeStyle = ARABIC_ALPHABET[selectedLetterIdx]?.color || "#14a098";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const end = () => { drawing = false; };

  canvas.addEventListener("mousedown", start);
  canvas.addEventListener("mousemove", move);
  window.addEventListener("mouseup", end);
  canvas.addEventListener("touchstart", start, { passive: false });
  canvas.addEventListener("touchmove", move, { passive: false });
  window.addEventListener("touchend", end);

  $("adClearTraceBtn")?.addEventListener("click", () => {
    drawTraceGuide(ARABIC_ALPHABET[selectedLetterIdx]);
  });
}

function getLetterVowels(item) {
  if (item.id === "alif") {
    return {
      short: [
        { text: "أَ", tts: "أَ" },
        { text: "أُ", tts: "أُ" },
        { text: "إِ", tts: "إِ" },
      ],
      long: [
        { text: "آ", tts: "آ" },
        { text: "أُو", tts: "أُو" },
        { text: "إِي", tts: "إِي" },
      ],
    };
  }
  const base = (item.ch || "").replace(/\u0640/g, "");
  return {
    short: [
      { text: `${base}\u064E`, tts: `${base}\u064E` },
      { text: `${base}\u064F`, tts: `${base}\u064F` },
      { text: `${base}\u0650`, tts: `${base}\u0650` },
    ],
    long: [
      { text: `${base}\u064Eا`, tts: `${base}\u064Eا` },
      { text: `${base}\u064Fو`, tts: `${base}\u064Fو` },
      { text: `${base}\u0650ي`, tts: `${base}\u0650ي` },
    ],
  };
}

function renderVowelPill(container, forms, accentColor) {
  if (!container) return;
  container.innerHTML = "";
  forms.forEach((f) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ad-vowel-btn ar-text";
    btn.textContent = f.text;
    btn.title = `Listen to ${f.text}`;
    btn.addEventListener("click", async () => {
      document.querySelectorAll(".ad-vowel-btn.active").forEach((el) => {
        el.classList.remove("active");
        el.style.background = "";
        el.style.color = "";
      });
      btn.classList.add("active");
      btn.style.background = accentColor || "#14a098";
      btn.style.color = "#fff";
      await speakArabic(f.tts, "", "syllable");
      setTimeout(() => {
        btn.classList.remove("active");
        btn.style.background = "";
        btn.style.color = "";
      }, 900);
    });
    container.appendChild(btn);
  });
}

function updateDiscoveryPanel(item, autoSpeak = false) {
  const learned = getLearnedLetters();
  const isLearned = learned.includes(item.ch);
  $("adGlyph").textContent = item.ch;
  $("adGlyph").style.color = item.color;
  $("adName").textContent = `${item.name} · ${item.latin} ${item.ipa ? `(${item.ipa})` : ""}`;
  $("adStatePill").textContent = isLearned ? "✅ Mastered!" : "Letter discovery";
  if ($("adTip")) $("adTip").textContent = item.tip || "";
  const vowels = getLetterVowels(item);
  renderVowelPill($("adShortVowels"), vowels.short, item.color);
  renderVowelPill($("adLongVowels"), vowels.long, item.color);
  $("adWordAr").textContent = item.word;
  $("adEmoji").textContent = item.emoji;
  $("adTranslations").innerHTML = ["en", "fr", "de", "es"]
    .map((c) => `<div class="tr-pill"><strong>${c.toUpperCase()}</strong>: ${item.tr[c]}</div>`)
    .join("");
  $("adMarkBtn").textContent = isLearned ? "✅ Learned!" : "✅ Mark as Learned";

  $("adListenBtn").onclick = () => playLetterAudio(item);
  $("adListenWordBtn").onclick = () => speakArabic(item.wordTts || item.word, "", "word");
  $("adTraceToggleBtn").onclick = () => {
    const wrap = $("adTraceWrap");
    wrap.classList.toggle("hidden");
    if (!wrap.classList.contains("hidden")) {
      initTraceCanvas();
      drawTraceGuide(item);
    }
  };
  $("adMarkBtn").onclick = () => {
    const arr = getLearnedLetters();
    if (!arr.includes(item.ch)) {
      arr.push(item.ch);
      localStorage.setItem("rawinest_letters", JSON.stringify(arr));
      saveProgress();
    }
    renderAlphabet();
  };

  if (!$("adTraceWrap")?.classList.contains("hidden")) {
    drawTraceGuide(item);
  }
  if (autoSpeak) playLetterAudio(item);
}

function renderAlphabet() {
  const grid = $("alphabetGrid");
  if (!grid) return;
  const learned = getLearnedLetters();
  const pct = Math.round((learned.length / 28) * 100);
  if ($("alphaLearnedCount")) $("alphaLearnedCount").textContent = learned.length;
  if ($("alphaJourneyFill")) $("alphaJourneyFill").style.width = `${pct}%`;

  const achievePill = $("alphaAchievePill");
  const achieveHint = $("alphaAchieveHint");
  if (achievePill && achieveHint) {
    if (learned.length >= 28) {
      achievePill.textContent = "🏆 Alphabet Master!";
      achieveHint.textContent = "Amazing! You learned all 28 Arabic letters!";
    } else if (learned.length >= 14) {
      achievePill.textContent = "🌟 Halfway Hero";
      achieveHint.textContent = "Halfway there! Keep going!";
    } else if (learned.length >= 7) {
      achievePill.textContent = "🚀 Rising Reader";
      achieveHint.textContent = "7+ letters learned — wonderful progress!";
    } else {
      achievePill.textContent = "First steps";
      achieveHint.textContent = "Keep discovering new letters!";
    }
  }

  grid.innerHTML = "";
  ARABIC_ALPHABET.forEach((item, idx) => {
    const isLearned = learned.includes(item.ch);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "alpha-tile" + (isLearned ? " learned" : "") + (idx === selectedLetterIdx ? " selected" : "");
    btn.style.background = item.color;
    btn.innerHTML = `
      ${isLearned ? '<span class="at-check">✅</span>' : ''}
      <span class="at-char">${item.ch}</span>
      <span class="at-sub">${item.emoji} ${item.latin}</span>
    `;
    btn.addEventListener("click", () => {
      selectedLetterIdx = idx;
      grid.querySelectorAll(".alpha-tile").forEach((t, i) => t.classList.toggle("selected", i === idx));
      updateDiscoveryPanel(item, true);
    });
    grid.appendChild(btn);
  });

  updateDiscoveryPanel(ARABIC_ALPHABET[selectedLetterIdx] || ARABIC_ALPHABET[0], false);
}

function openLetterModal(item) {
  $("lmGlyph").textContent = item.ch;
  $("lmGlyph").style.color = item.color;
  $("lmName").textContent = `${item.name} (${item.latin})`;
  $("lmEmoji").textContent = item.emoji;
  $("lmWordAr").textContent = item.word;
  $("lmTranslations").innerHTML = ["en", "fr", "de", "es"]
    .map((c) => `<div class="tr-pill"><strong>${c.toUpperCase()}</strong>: ${item.tr[c]}</div>`)
    .join("");

  $("lmSpeakLetterBtn").onclick = () => speakArabic(item.name, "", "letter");
  $("lmSpeakWordBtn").onclick = () => speakArabic(item.word, "", "word");
  $("lmMarkBtn").onclick = () => {
    const arr = getLearnedLetters();
    if (!arr.includes(item.ch)) {
      arr.push(item.ch);
      localStorage.setItem("rawinest_letters", JSON.stringify(arr));
      renderAlphabet();
    }
    $("letterModal").classList.add("hidden");
  };

  $("letterModal").classList.remove("hidden");
  speakArabic(`${item.name}، ${item.word}`);
}

function showView(viewId) {
  ["homeView", "wordsPanel", "alphabetPanel", "kbPanel", "readerView"].forEach((id) => {
    $(id)?.classList.toggle("hidden", id !== viewId);
  });
}

let kbDataCache = null;

async function loadKb() {
  if (!kbDataCache) {
    try {
      const r = await fetch("/api/kb");
      if (r.ok) kbDataCache = await r.json();
    } catch {
      kbDataCache = { faq: [] };
    }
  }
  renderKbFaq();
}

function renderKbFaq() {
  const list = $("kbFaqList");
  if (!list || !kbDataCache) return;
  const q = ($("kbSearchInput")?.value || "").trim().toLowerCase();
  const items = (kbDataCache.faq || []).filter((it) =>
    !q || `${it.category} ${it.q} ${it.a}`.toLowerCase().includes(q)
  );
  list.innerHTML = items.length
    ? items.map((it) => `
      <div class="kb-faq-card">
        <span class="kb-faq-cat">${it.category || "Guide"}</span>
        <h4>${it.q}</h4>
        <p>${it.a}</p>
      </div>
    `).join("")
    : `<div class="empty-state"><p>No matching guides found. Try asking RawiNest above!</p></div>`;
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
  updateWelcome();
  updateContinueCard();
  renderWordsPreview();
  renderLibrary();
  renderFlashcards();
  if (state.activeStory) renderScene();
}

function selectTier(tier, scrollToLibrary = false) {
  state.tier = tier;
  if (tier !== "all") {
    document.body.className = `tier-${tier}`;
    state.showTashkeel = tier !== "navigator";
  }
  document.querySelectorAll(".tier-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tier === tier);
  });
  renderLibrary();
  if (scrollToLibrary) {
    $("librarySection")?.scrollIntoView({ behavior: "smooth" });
  }
}

function renderLibrary() {
  const grid = $("storyGrid");
  grid.innerHTML = "";
  const q = state.searchQuery.trim().toLowerCase();
  const list = state.stories.filter((s) => {
    const matchTier = state.tier === "all" || s.age_tier === state.tier;
    const matchTopic = state.topicFilter === "all" || s.topic === state.topicFilter;
    const hay = `${s.title_ar_plain || ""} ${s.title_translations?.en || ""} ${s.title_translations?.fr || ""} ${s.title_translations?.de || ""} ${s.title_translations?.es || ""} ${s.topic || ""}`.toLowerCase();
    const matchQuery = !q || hay.includes(q);
    return matchTier && matchTopic && matchQuery;
  });

  const doneCount = list.filter((s) => state.progress.completed.includes(s.story_id)).length;
  if ($("libraryMeta")) {
    $("libraryMeta").textContent = `${list.length} stor${list.length === 1 ? "y" : "ies"} available · ${doneCount} completed`;
  }

  if (!list.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><p>No stories match your filter. Try clearing search or picking another topic!</p></div>`;
    return;
  }

  list.forEach((story) => {
    const card = document.createElement("div");
    card.className = "story-card";
    const arTitle = state.showTashkeel ? story.title_ar_tashkeel : story.title_ar_plain;
    const trTitle = story.title_translations?.[state.lang] || story.title_translations?.en || "";
    const done = state.progress.completed.includes(story.story_id) ? " • ✅" : "";
    const aiBadge = story.source === "bedrock" ? `<span class="badge ai-badge">✨ AI</span>` : "";
    card.innerHTML = `
      <img class="cover-thumb" src="${storyCoverUrl(story)}" alt="${trTitle}" />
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

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function openPrintableBooklet(story) {
  if (!story) return;
  const win = window.open("", "_blank", "width=900,height=720");
  if (!win) {
    alert("Please allow pop-ups for RawiNest to open your printable PDF storybook.");
    return;
  }

  const lang = state.lang || "en";
  const showTash = Boolean(state.showTashkeel);
  const childName = (state.progress?.childName || "").trim();
  const titleAr = showTash ? (story.title_ar_tashkeel || story.title_ar_plain) : (story.title_ar_plain || story.title_ar_tashkeel);
  const titleTr = story.title_translations?.[lang] || story.title_translations?.en || "";
  const coverSrc = new URL(storyCoverUrl(story), location.origin).href;
  const tierLabels = {
    sprout: "Sprout · Ages 2–5",
    explorer: "Explorer · Ages 6–9",
    navigator: "Navigator · Ages 10–14",
  };
  const tierLabel = tierLabels[story.age_tier] || "RawiNest Story";
  const scenes = Array.isArray(story.scenes) ? story.scenes : [];

  const seenWords = new Set();
  const vocabList = [];
  scenes.forEach((sc) => {
    (sc.glossary || []).forEach((w) => {
      const key = stripTashkeel(w.word_ar || "").trim();
      if (!key || seenWords.has(key)) return;
      seenWords.add(key);
      vocabList.push(w);
    });
  });

  const speakerIcons = {
    narrator: "🎙️",
    mom: "👩",
    dad: "👨",
    child: "🧒",
    grandpa: "👴",
    grandma: "👵",
  };

  const scenePagesHtml = scenes
    .map((sc, idx) => {
      const imgUrl = new URL(sc.illustration_url || storyCoverUrl(story), location.origin).href;
      const bodyAr = showTash
        ? (sc.text_ar_tashkeel || sc.text_ar_plain || "")
        : (sc.text_ar_plain || sc.text_ar_tashkeel || "");
      const dialogue = Array.isArray(sc.dialogue) ? sc.dialogue : [];
      const dialogueHtml = dialogue.length
        ? `<div class="dlg-list" dir="rtl">${dialogue
            .map((ln) => {
              const spk = (ln.speaker || "narrator").toLowerCase();
              const icon = speakerIcons[spk] || "💬";
              const txt = showTash
                ? (ln.text_ar_tashkeel || ln.text_ar_plain || "")
                : (ln.text_ar_plain || ln.text_ar_tashkeel || "");
              return `<div class="dlg-item"><strong>${icon} ${escapeHtml(ln.speaker_label || spk)}</strong><span class="ar">${escapeHtml(txt)}</span></div>`;
            })
            .join("")}</div>`
        : "";
      const choices = Array.isArray(sc.choices) ? sc.choices : [];
      const choiceHtml = choices.length
        ? `<div class="choice-note"><strong>✨ Story Moment:</strong> ${choices
            .map((c) => `<span class="ar-inline">${escapeHtml(c.label_ar || c.text_ar || "")}</span>`)
            .join(" · ")}</div>`
        : "";
      return `
      <section class="book-page">
        <div class="page-head">
          <span class="brand-mini">RawiNest · راوي نيست</span>
          <span class="page-num">Page ${idx + 1} of ${scenes.length}</span>
        </div>
        <div class="scene-frame">
          <img src="${escapeHtml(imgUrl)}" alt="Scene ${idx + 1}" />
        </div>
        <div class="scene-body ar" dir="rtl">${escapeHtml(bodyAr)}</div>
        ${dialogueHtml}
        ${choiceHtml}
      </section>`;
    })
    .join("");

  const vocabHtml = vocabList.length
    ? `<section class="book-page vocab-page">
        <div class="page-head">
          <span class="brand-mini">RawiNest · راوي نيست</span>
          <span class="page-num">My New Words</span>
        </div>
        <h2 class="vocab-title">📚 My New Arabic Words</h2>
        <p class="vocab-sub">Review these words together after reading your story!</p>
        <div class="vocab-grid" dir="rtl">
          ${vocabList
            .map((w) => {
              const tr = w.translations?.[lang] || w.translations?.en || "";
              const trAll = ["en", "fr", "de", "es"]
                .filter((c) => w.translations?.[c])
                .map((c) => `<span><strong>${c.toUpperCase()}:</strong> ${escapeHtml(w.translations[c])}</span>`)
                .join(" · ");
              return `<div class="vocab-card">
                <div class="vocab-ar ar">${escapeHtml(w.word_ar || "")}</div>
                <div class="vocab-main" dir="ltr">${escapeHtml(tr)}</div>
                <div class="vocab-all" dir="ltr">${trAll}</div>
              </div>`;
            })
            .join("")}
        </div>
        <div class="keepsake-footer">
          <strong>RawiNest</strong> — Arabic storytelling &amp; vocabulary companion · storrytelling.mycloudhomelab.click
        </div>
      </section>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="${escapeHtml(lang)}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(titleTr || "RawiNest Storybook")} — Printable Booklet</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Nunito:wght@600;700;800&display=swap" />
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Nunito", system-ui, sans-serif;
      background: #eef4f3;
      color: #163033;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .ar { font-family: "Amiri", Georgia, serif; }
    .ar-inline { font-family: "Amiri", Georgia, serif; font-size: 1.15em; }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 10;
      background: #0f4c4c;
      color: #fff;
      padding: 12px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.14);
    }
    .toolbar button {
      background: #f5b700;
      color: #182b2d;
      border: none;
      border-radius: 999px;
      padding: 9px 20px;
      font-family: inherit;
      font-weight: 800;
      font-size: 0.95rem;
      cursor: pointer;
    }
    .book-page {
      width: 190mm;
      min-height: 268mm;
      margin: 18px auto;
      background: #fffdf7;
      border: 3px solid #cce7e4;
      border-radius: 22px;
      padding: 18mm 16mm;
      position: relative;
      display: flex;
      flex-direction: column;
      box-shadow: 0 12px 30px rgba(15, 76, 76, 0.08);
      page-break-after: always;
      break-after: page;
    }
    .book-page:last-child { page-break-after: auto; break-after: auto; }
    .cover-page {
      background: linear-gradient(165deg, #e8f7f5 0%, #fffdf7 50%, #fef6de 100%);
      border: 4px solid #14a098;
      text-align: center;
      justify-content: space-between;
      align-items: center;
    }
    .cover-badge {
      display: inline-block;
      background: #14a098;
      color: #fff;
      padding: 6px 18px;
      border-radius: 999px;
      font-weight: 800;
      font-size: 0.92rem;
      letter-spacing: 0.04em;
    }
    .cover-art {
      width: 100%;
      max-width: 132mm;
      height: 102mm;
      object-fit: cover;
      border-radius: 22px;
      border: 4px solid #fff;
      box-shadow: 0 12px 26px rgba(15, 76, 76, 0.14);
    }
    .cover-title-ar {
      font-size: 3rem;
      line-height: 1.5;
      color: #0f4c4c;
      margin: 12px 0 4px;
    }
    .cover-title-tr {
      font-size: 1.35rem;
      font-weight: 800;
      color: #466669;
      margin: 0 0 12px;
    }
    .cover-for {
      display: inline-block;
      background: #fef3c7;
      border: 2px dashed #f59e0b;
      color: #92400e;
      padding: 8px 20px;
      border-radius: 999px;
      font-weight: 800;
      font-size: 1.05rem;
    }
    .cover-tier { font-size: 0.9rem; font-weight: 700; color: #5c7678; margin-top: 8px; }
    .page-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1.5px solid #e1efed;
      padding-bottom: 8px;
      margin-bottom: 14px;
      font-size: 0.85rem;
      color: #5c7678;
      font-weight: 700;
    }
    .brand-mini { color: #14a098; font-weight: 800; }
    .scene-frame {
      text-align: center;
      margin-bottom: 16px;
    }
    .scene-frame img {
      width: 100%;
      max-height: 112mm;
      object-fit: cover;
      border-radius: 18px;
      border: 2px solid #d9eeec;
    }
    .scene-body {
      font-size: 2rem;
      line-height: 2;
      color: #163033;
      text-align: center;
      padding: 12px 10px;
      background: #fff;
      border: 1.5px solid #e7f2f1;
      border-radius: 16px;
    }
    .dlg-list { margin-top: 12px; display: grid; gap: 8px; }
    .dlg-item {
      background: #f3faf9;
      border: 1px solid #d5ece9;
      border-radius: 12px;
      padding: 8px 12px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .dlg-item strong { font-size: 0.8rem; color: #0f766e; }
    .dlg-item .ar { font-size: 1.45rem; line-height: 1.75; }
    .choice-note {
      margin-top: 12px;
      background: #fef9e7;
      border: 1.5px dashed #eab308;
      border-radius: 12px;
      padding: 8px 12px;
      font-size: 0.9rem;
      color: #713f12;
      text-align: center;
    }
    .vocab-title { text-align: center; font-size: 1.7rem; color: #0f4c4c; margin: 4px 0 2px; }
    .vocab-sub { text-align: center; color: #5c7678; margin: 0 0 18px; font-size: 0.95rem; }
    .vocab-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      flex: 1;
      align-content: start;
    }
    .vocab-card {
      background: #fff;
      border: 1.5px solid #d9eeec;
      border-radius: 16px;
      padding: 12px;
      text-align: center;
    }
    .vocab-ar { font-size: 2rem; line-height: 1.5; color: #0f4c4c; font-weight: 700; }
    .vocab-main { font-size: 1rem; font-weight: 800; color: #163033; margin-top: 2px; }
    .vocab-all { font-size: 0.72rem; color: #5c7678; margin-top: 4px; }
    .keepsake-footer {
      margin-top: 18px;
      padding-top: 12px;
      border-top: 1.5px solid #e1efed;
      text-align: center;
      font-size: 0.85rem;
      color: #5c7678;
    }
    @media print {
      body { background: #fff; }
      .toolbar { display: none !important; }
      .book-page {
        margin: 0;
        width: 100%;
        min-height: 266mm;
        box-shadow: none;
        border-radius: 16px;
      }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span>📖 <strong>RawiNest Keepsake Storybook</strong> — ready to print or save as PDF</span>
    <button type="button" onclick="window.print()">🖨️ Print / Save as PDF</button>
  </div>

  <section class="book-page cover-page">
    <div class="cover-badge">✨ RawiNest · راوي نيست</div>
    <img class="cover-art" src="${escapeHtml(coverSrc)}" alt="Story cover" />
    <div>
      <h1 class="cover-title-ar ar" dir="rtl">${escapeHtml(titleAr)}</h1>
      <p class="cover-title-tr">${escapeHtml(titleTr)}</p>
      ${childName ? `<div class="cover-for">💛 Created especially for ${escapeHtml(childName)}</div>` : `<div class="cover-for">💛 Personalized Arabic Storybook</div>`}
      <div class="cover-tier">${escapeHtml(tierLabel)}</div>
    </div>
    <div class="keepsake-footer" style="width:100%;margin-top:0">
      Read together · Learn Arabic naturally · Ad-free &amp; Child-safe
    </div>
  </section>

  ${scenePagesHtml}
  ${vocabHtml}
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

function openStory(story, startScene = 0) {
  state.activeStory = story;
  state.sceneIndex = Math.min(startScene, Math.max(0, (story.scenes || []).length - 1));
  state.showTashkeel = story.age_tier !== "navigator";
  $("tashkeelToggle").checked = state.showTashkeel;
  state.progress.lastRead = {
    storyId: story.story_id,
    sceneIndex: state.sceneIndex,
    totalScenes: (story.scenes || []).length,
  };
  saveProgress();
  showView("readerView");
  setActiveNav("navStories");
  renderScene();
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function renderWordPuzzle(story) {
  const box = $("wordPuzzleBox");
  const arCol = $("puzzleArCol");
  const trCol = $("puzzleTrCol");
  const statusEl = $("puzzleStatus");
  const shuffleBtn = $("puzzleShuffleBtn");
  if (!box || !arCol || !trCol) return;

  const seen = new Set();
  const pool = [];
  (story.scenes || []).forEach((sc) => {
    (sc.glossary || []).forEach((w) => {
      const key = stripTashkeel(w.word_ar || "").trim();
      const tr = w.translations?.[state.lang] || w.translations?.en || "";
      if (!key || !tr || seen.has(key)) return;
      seen.add(key);
      pool.push({
        id: key,
        ar: state.showTashkeel ? w.word_ar : stripTashkeel(w.word_ar),
        arSpeak: w.word_ar,
        tr,
      });
    });
  });

  if (pool.length < 2) {
    box.classList.add("hidden");
    return;
  }

  const pairs = shuffleArray(pool).slice(0, 4);
  const trItems = shuffleArray(pairs);
  let selectedAr = null;
  const matched = new Set();

  arCol.innerHTML = "";
  trCol.innerHTML = "";
  if (statusEl) statusEl.textContent = `0 / ${pairs.length} matched`;
  box.classList.remove("hidden");

  pairs.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "puzzle-tile ar-text";
    btn.dataset.id = item.id;
    btn.textContent = item.ar;
    btn.addEventListener("click", () => {
      if (matched.has(item.id)) return;
      arCol.querySelectorAll(".puzzle-tile").forEach((b) => b.classList.remove("selected", "wrong"));
      btn.classList.add("selected");
      selectedAr = item;
      speakArabic(item.arSpeak, "", "word");
    });
    arCol.appendChild(btn);
  });

  trItems.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "puzzle-tile";
    btn.dataset.id = item.id;
    btn.textContent = item.tr;
    btn.addEventListener("click", () => {
      if (matched.has(item.id) || !selectedAr) {
        if (!selectedAr && statusEl) statusEl.textContent = "Tap an Arabic word first! 👉";
        return;
      }
      if (item.id === selectedAr.id) {
        matched.add(item.id);
        const arBtn = arCol.querySelector(`.puzzle-tile[data-id="${CSS.escape(item.id)}"]`);
        if (arBtn) {
          arBtn.classList.remove("selected");
          arBtn.classList.add("matched");
          arBtn.disabled = true;
        }
        btn.classList.add("matched");
        btn.disabled = true;
        selectedAr = null;

        if (matched.size === pairs.length) {
          const rewardKey = `puzzle_${story.story_id}`;
          state.progress.puzzleDone = Array.isArray(state.progress.puzzleDone) ? state.progress.puzzleDone : [];
          if (!state.progress.puzzleDone.includes(rewardKey)) {
            state.progress.puzzleDone.push(rewardKey);
            state.progress.stars += 1;
            saveProgress();
            if (statusEl) statusEl.textContent = "🎉 Puzzle complete! +1 Star earned!";
          } else {
            if (statusEl) statusEl.textContent = "🎉 Awesome job! You matched every word!";
          }
        } else if (statusEl) {
          statusEl.textContent = `✅ Great match! ${matched.size} / ${pairs.length} matched`;
        }
      } else {
        btn.classList.add("wrong");
        if (statusEl) statusEl.textContent = "Almost! Try another match.";
        setTimeout(() => btn.classList.remove("wrong"), 500);
      }
    });
    trCol.appendChild(btn);
  });

  if (shuffleBtn) {
    shuffleBtn.onclick = () => renderWordPuzzle(story);
  }
}

function renderScene() {
  const story = state.activeStory;
  const scene = story.scenes[state.sceneIndex];
  const isLast = state.sceneIndex === story.scenes.length - 1;

  state.progress.lastRead = {
    storyId: story.story_id,
    sceneIndex: state.sceneIndex,
    totalScenes: story.scenes.length,
  };
  localStorage.setItem("rawinest_progress", JSON.stringify(state.progress));

  const imgUrl = scene.illustration_url || storyCoverUrl(story);
  $("sceneImg").src = imgUrl;
  $("sceneImg").classList.remove("hidden");
  $("sceneEmoji").classList.add("hidden");

  $("storyTitleAr").textContent = state.showTashkeel ? story.title_ar_tashkeel : story.title_ar_plain;
  $("storyTitleTr").textContent = story.title_translations?.[state.lang] || story.title_translations?.en || "";

  const pct = Math.round(((state.sceneIndex + 1) / story.scenes.length) * 100);
  if ($("readerProgressFill")) $("readerProgressFill").style.width = `${pct}%`;

  const rawText = state.showTashkeel ? scene.text_ar_tashkeel : scene.text_ar_plain;
  const sceneTextEl = $("sceneText");
  sceneTextEl.innerHTML = "";
  const glossary = scene.glossary || [];
  const savedSet = new Set(state.progress.words.map((x) => stripTashkeel(x.word_ar)));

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

  const glossaryRow = $("glossaryRow");
  glossaryRow.innerHTML = "";
  glossary.forEach((w) => {
    const chip = document.createElement("button");
    chip.className = "word-chip";
    chip.textContent = w.word_ar;
    chip.addEventListener("click", () => openWordPopup(w));
    glossaryRow.appendChild(chip);
  });

  // Family Cast multi-character dialogue bubbles
  const dlgEl = $("dialogueList");
  const playCastBtn = $("playCastBtn");
  const dialogue = Array.isArray(scene.dialogue) ? scene.dialogue : [];
  if (dialogue.length && dlgEl && playCastBtn) {
    dlgEl.innerHTML = "";
    dlgEl.classList.remove("hidden");
    playCastBtn.classList.remove("hidden");
    const bubbles = [];
    dialogue.forEach((line) => {
      const spk = (line.speaker || "narrator").toLowerCase();
      const b = document.createElement("div");
      b.className = `dialogue-bubble spk-${spk}`;
      const lineText = state.showTashkeel ? (line.text_ar_tashkeel || line.text_ar_plain) : (line.text_ar_plain || line.text_ar_tashkeel);
      b.innerHTML = `
        <div style="flex:1">
          <div class="dlg-speaker">${SPEAKER_EMOJI[spk] || "🎙️"} ${line.name_ar || spk}</div>
          <div class="dlg-text">${lineText}</div>
        </div>
        <button class="dlg-play" type="button" title="Play line">🔊</button>
      `;
      b.querySelector(".dlg-play").addEventListener("click", async () => {
        bubbles.forEach((x) => x.classList.remove("speaking"));
        b.classList.add("speaking");
        await speakArabic(line.text_ar_tashkeel || line.text_ar_plain, spk);
        b.classList.remove("speaking");
      });
      dlgEl.appendChild(b);
      bubbles.push(b);
    });
    playCastBtn.onclick = async () => {
      playCastBtn.disabled = true;
      for (let i = 0; i < dialogue.length; i++) {
        bubbles.forEach((x) => x.classList.remove("speaking"));
        bubbles[i].classList.add("speaking");
        await speakArabic(dialogue[i].text_ar_tashkeel || dialogue[i].text_ar_plain, (dialogue[i].speaker || "narrator").toLowerCase());
        bubbles[i].classList.remove("speaking");
      }
      playCastBtn.disabled = false;
    };
  } else if (dlgEl && playCastBtn) {
    dlgEl.classList.add("hidden");
    playCastBtn.classList.add("hidden");
  }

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
      btn.innerHTML = `<div>${ch.label_ar}</div><small dir="ltr" style="color:#5c7175">${sub}</small>`;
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
            summaryEl.innerHTML = `🌟 Story complete! <strong>${storyWordCount} Arabic words</strong> practiced • ${getBadges().length} badge(s) unlocked!`;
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

  if (isLast) {
    renderWordPuzzle(story);
  } else if ($("wordPuzzleBox")) {
    $("wordPuzzleBox").classList.add("hidden");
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
  $("speakWordBtn").onclick = () => speakArabic(word.word_ar, "", "word");
  $("wordModal").classList.remove("hidden");

  if (!state.progress.words.some((x) => x.word_ar === word.word_ar)) {
    state.progress.words.unshift({
      word_ar: word.word_ar,
      translations: word.translations || {},
      mastered: false,
    });
    saveProgress();
  }
  speakArabic(word.word_ar, "", "word");
}

function getOwnerId() {
  let id = localStorage.getItem("rawinest_owner_id");
  if (!id) {
    id = (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : `fam-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem("rawinest_owner_id", id);
  }
  return id;
}

async function loadStoriesWithFallback() {
  try {
    const ownerId = encodeURIComponent(getOwnerId());
    const res = await fetch(`/api/stories?owner_id=${ownerId}`);
    if (res.ok && (res.headers.get("content-type") || "").includes("json")) {
      return await res.json();
    }
  } catch {
    // Static fallback
  }
  const res = await fetch("./stories.json");
  return await res.json();
}

function resetCreateModalView() {
  document.querySelector(".create-body")?.classList.remove("hidden");
  $("createFooter")?.classList.remove("hidden");
  $("createProgressView")?.classList.add("hidden");
  document.querySelectorAll("#genStepsList li").forEach((li, i) => {
    li.classList.remove("done", "active");
    if (i === 0) li.classList.add("active");
  });
}

function openCreateModal() {
  const tierLabels = {
    all: "Explorer · 6–9",
    sprout: "Sprout · 2–5",
    explorer: "Explorer · 6–9",
    navigator: "Navigator · 10–14",
  };
  if ($("createTierBadge")) {
    $("createTierBadge").textContent = tierLabels[state.tier] || "Explorer · 6–9";
  }
  if (state.progress.childName && $("heroNameInput")) {
    $("heroNameInput").value = state.progress.childName;
  }
  resetCreateModalView();
  $("createModal").classList.remove("hidden");
}

function openParentModal() {
  updateParentDashboard();
  $("childNameInput").value = state.progress.childName || "";
  $("parentPanel").classList.remove("hidden");
  $("parentModal").classList.remove("hidden");
}

async function init() {
  state.stories = await loadStoriesWithFallback();
  if ($("langSelect")) $("langSelect").value = state.lang;
  saveProgress();
  applyLocale();

  // Sidebar navigation
  $("brandHomeBtn")?.addEventListener("click", () => $("navHome").click());
  $("navHome").addEventListener("click", () => {
    window.speechSynthesis?.cancel();
    state.activeStory = null;
    showView("homeView");
    setActiveNav("navHome");
    updateContinueCard();
    renderWordsPreview();
    renderLibrary();
  });
  $("navStories").addEventListener("click", () => {
    window.speechSynthesis?.cancel();
    state.activeStory = null;
    showView("homeView");
    setActiveNav("navStories");
    $("librarySection")?.scrollIntoView({ behavior: "smooth" });
  });
  $("navWords").addEventListener("click", () => {
    window.speechSynthesis?.cancel();
    showView("wordsPanel");
    setActiveNav("navWords");
    state.flashFlipped = false;
    renderFlashcards();
  });
  $("navAlphabet")?.addEventListener("click", () => {
    window.speechSynthesis?.cancel();
    showView("alphabetPanel");
    setActiveNav("navAlphabet");
    renderAlphabet();
  });
  $("navKb")?.addEventListener("click", () => {
    window.speechSynthesis?.cancel();
    showView("kbPanel");
    setActiveNav("navKb");
    loadKb();
  });
  $("backFromKbBtn")?.addEventListener("click", () => $("navHome").click());
  $("kbSearchInput")?.addEventListener("input", renderKbFaq);
  $("kbAskBtn")?.addEventListener("click", async () => {
    const q = ($("kbQuestionInput")?.value || "").trim();
    const box = $("kbAnswerBox");
    if (!q || !box) return;
    box.classList.remove("hidden");
    box.textContent = "✨ Searching RawiNest Knowledge Base...";
    try {
      const r = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, language: state.lang }),
      });
      const d = await r.json();
      box.textContent = r.ok ? d.answer : (d.error || "Could not answer right now.");
    } catch {
      box.textContent = "Network error. Please try again.";
    }
  });
  $("backFromAlphaBtn")?.addEventListener("click", () => $("navHome").click());
  $("closeLetterModal")?.addEventListener("click", () => $("letterModal").classList.add("hidden"));
  $("navCreate").addEventListener("click", openCreateModal);

  $("viewAllWordsBtn").addEventListener("click", () => $("navWords").click());
  $("practiceWordsBtn").addEventListener("click", () => $("navWords").click());
  $("backFromWordsBtn").addEventListener("click", () => $("navHome").click());

  // Illustrated age-category cards
  document.querySelectorAll(".age-card").forEach((card) => {
    card.addEventListener("click", () => selectTier(card.dataset.tier, true));
  });

  // Library tier filter pills
  document.querySelectorAll(".tier-btn").forEach((btn) => {
    btn.addEventListener("click", () => selectTier(btn.dataset.tier, false));
  });

  // Search and topic filters
  $("storySearchInput")?.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderLibrary();
  });
  document.querySelectorAll(".topic-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".topic-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      state.topicFilter = pill.dataset.topic;
      renderLibrary();
    });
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
    if (w) speakArabic(w.word_ar, "", "word");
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

  $("langSelect").addEventListener("change", (e) => {
    state.lang = e.target.value;
    applyLocale();
  });

  $("backHomeBtn").addEventListener("click", () => $("navHome").click());

  $("tashkeelToggle").addEventListener("change", (e) => {
    state.showTashkeel = e.target.checked;
    renderScene();
  });

  $("printPdfBtn")?.addEventListener("click", () => {
    if (state.activeStory) openPrintableBooklet(state.activeStory);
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
  $("openCreateBtn").addEventListener("click", openCreateModal);
  $("closeCreateModal").addEventListener("click", () => $("createModal").classList.add("hidden"));
  $("cancelCreateBtn")?.addEventListener("click", () => $("createModal").classList.add("hidden"));

  // Close any modal when clicking the backdrop or pressing Escape
  document.querySelectorAll(".modal").forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) m.classList.add("hidden");
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal").forEach((m) => m.classList.add("hidden"));
    }
  });

  // Create modal visual topic cards
  document.querySelectorAll("#createTopicGrid .topic-card").forEach((card) => {
    card.addEventListener("click", () => {
      document.querySelectorAll("#createTopicGrid .topic-card").forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      state.createTopic = card.dataset.topic;
    });
  });

  // Create modal language & length pills
  document.querySelectorAll("#createLangPills .seg-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll("#createLangPills .seg-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      state.createLangMode = pill.dataset.langMode;
    });
  });
  document.querySelectorAll("#createLenPills .seg-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll("#createLenPills .seg-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      state.createLength = pill.dataset.length;
    });
  });
  document.querySelectorAll("#createCastPills .seg-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll("#createCastPills .seg-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      state.createMultiChar = pill.dataset.cast === "family";
      $("createCharChips")?.classList.toggle("hidden", !state.createMultiChar);
    });
  });

  document.querySelectorAll("#createCharChips .char-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      chip.classList.toggle("active");
      const active = [...document.querySelectorAll("#createCharChips .char-chip.active")].map((c) => c.dataset.char);
      if (!active.length) {
        chip.classList.add("active");
        state.createCharacters = [chip.dataset.char];
      } else {
        state.createCharacters = active;
      }
    });
  });

  $("generateStoryBtn").addEventListener("click", async () => {
    const btn = $("generateStoryBtn");
    const stepEls = [...document.querySelectorAll("#genStepsList li")];
    document.querySelector(".create-body")?.classList.add("hidden");
    $("createFooter")?.classList.add("hidden");
    $("createProgressView")?.classList.remove("hidden");
    btn.disabled = true;

    let idx = 0;
    const stepTimer = setInterval(() => {
      if (idx < stepEls.length - 1) {
        stepEls[idx].classList.remove("active");
        stepEls[idx].classList.add("done");
        idx++;
        stepEls[idx].classList.add("active");
      }
    }, 3200);

    try {
      const resp = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          child_name: $("heroNameInput").value,
          age_tier: state.tier === "all" ? "explorer" : state.tier,
          topic: state.createTopic,
          story_language: state.createLangMode,
          story_length: state.createLength,
          multi_character: state.createMultiChar,
          characters: state.createCharacters,
          owner_id: getOwnerId(),
        }),
      });
      if (resp.ok) {
        const story = await resp.json();
        stepEls.forEach((el) => {
          el.classList.remove("active");
          el.classList.add("done");
        });
        state.stories.unshift(story);
        setTimeout(() => {
          $("createModal").classList.add("hidden");
          resetCreateModalView();
          openStory(story);
        }, 450);
      } else {
        resetCreateModalView();
      }
    } catch {
      resetCreateModalView();
    } finally {
      clearInterval(stepTimer);
      btn.textContent = "✨ Generate My Story";
      btn.disabled = false;
    }
  });

  // Parent Dashboard
  $("parentBtn").addEventListener("click", openParentModal);
  $("mobileParentBtn")?.addEventListener("click", openParentModal);
  $("closeParentModal").addEventListener("click", () => $("parentModal").classList.add("hidden"));
  let savedToastTimer = null;
  $("childNameInput").addEventListener("input", (e) => {
    state.progress.childName = e.target.value;
    saveProgress();
    const toast = $("pdSavedToast");
    if (toast) {
      toast.classList.remove("hidden");
      clearTimeout(savedToastTimer);
      savedToastTimer = setTimeout(() => toast.classList.add("hidden"), 1500);
    }
  });
  $("resetProgressBtn").addEventListener("click", () => {
    state.progress = { childName: "", stars: 0, streak: 1, completed: [], words: [], lastRead: null };
    state.flashIndex = 0;
    saveProgress();
    renderLibrary();
    renderFlashcards();
  });
}

init();
