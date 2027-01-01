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
    create: "✨ Créer une histoire",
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
    create: "✨ Geschichte erstellen",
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
    create: "✨ Crear cuento",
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
  createSubtopic: "",
  createLangMode: "ar",
  createCompanionLang: "en",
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
  const arName = displayName && typeof lookupArabicName === "function" ? lookupArabicName(displayName) : "";
  let arEl = $("welcomeNameAr");
  if (arName) {
    if (!arEl && $("welcomeHeading")?.parentElement) {
      arEl = document.createElement("div");
      arEl.id = "welcomeNameAr";
      arEl.setAttribute("dir", "rtl");
      arEl.style.cssText = "font-family:'Amiri',serif;font-size:1.25rem;line-height:1.25;color:#0f766e;font-weight:700;margin:1px 0 2px;display:inline-block";
      $("welcomeHeading").insertAdjacentElement("afterend", arEl);
    }
    if (arEl) arEl.textContent = arName;
  } else if (arEl) {
    arEl.remove();
  }
  $("welcomeSub").textContent = t.ready;
}

function storyBelongsToChild(story, child) {
  if (!story || story.source !== "bedrock") return true; // Classic stories are shared
  if (!child || !String(child.name || "").trim()) return false;
  if (story.child_id) return story.child_id === child.id;
  // Legacy fallback for stories generated before child_id tagging
  const nm = String(child.name || "").trim().toLowerCase();
  if (story.child_name && String(story.child_name).trim().toLowerCase() === nm) return true;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const trAll = `${story.title_translations?.en || ""} ${story.title_translations?.fr || ""} ${story.title_translations?.de || ""} ${story.title_translations?.es || ""}`;
  return nm.length >= 2 && new RegExp(`\\b${esc(nm)}\\b`, "i").test(trAll);
}

function updateContinueCard() {
  const t = UI_TEXT[state.lang] || UI_TEXT.en;
  const activeChild = typeof getActiveChild === "function" ? getActiveChild() : null;
  const visibleStories = state.stories.filter((s) => storyBelongsToChild(s, activeChild));
  if (!visibleStories.length) return;

  let story = null;
  let sceneIdx = 0;
  let hasStarted = false;

  if (state.progress.lastRead) {
    const matched = visibleStories.find((s) => s.story_id === state.progress.lastRead.storyId);
    if (matched) {
      story = matched;
      sceneIdx = state.progress.lastRead.sceneIndex || 0;
      hasStarted = true;
    }
  }
  if (!story) {
    story = visibleStories.find((s) => !state.progress.completed.includes(s.story_id)) || visibleStories[0];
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

  const activeCh = typeof getActiveChild === "function" ? getActiveChild() : null;
  const aiCreatedCnt = activeCh
    ? (state.stories || []).filter((s) => s.source === "bedrock" && storyBelongsToChild(s, activeCh)).length
    : 0;
  const doneCnt = Array.isArray(state.progress.completed) ? state.progress.completed.length : 0;
  if ($("pCompleted")) $("pCompleted").textContent = aiCreatedCnt > 0 ? `${doneCnt} / ${aiCreatedCnt}` : String(doneCnt);
  if ($("pdStatStories") && aiCreatedCnt > 0) {
    const readCreated = {
      en: "Read / Created",
      fr: "Lues / Créées",
      de: "Gelesen / Erstellt",
      es: "Leídos / Creados",
    }[state.lang] || "Read / Created";
    $("pdStatStories").textContent = readCreated;
  }
  if ($("pLetters")) $("pLetters").textContent = `${lettersLearned}/28`;
  if ($("pMasteryPct")) $("pMasteryPct").textContent = `${pct}%`;
  if ($("pMasteryFill")) $("pMasteryFill").style.width = `${pct}%`;

  const wrBox = $("pdWeeklyReportBox");
  if (wrBox) {
    const chName = (activeCh?.name || state.progress.childName || "").trim() || (state.lang === "fr" ? "Votre enfant" : state.lang === "de" ? "Ihr Kind" : state.lang === "es" ? "Tu hijo" : "Your child");
    const stStreak = Math.max(1, Number(state.progress.streak || 1));
    const wrCopy = {
      en: { t: "📊 This Week’s Family Report", c: "📋 Copy", copied: "✅ Copied!", txt: `${chName} discovered ${totalWords} Arabic word(s), completed ${doneCnt} story(ies) (${aiCreatedCnt} created), learned ${lettersLearned}/28 letters, and is on a ${stStreak}-day streak! 🌟` },
      fr: { t: "📊 Bilan de la semaine", c: "📋 Copier", copied: "✅ Copié !", txt: `${chName} a découvert ${totalWords} mot(s) arabe(s), terminé ${doneCnt} histoire(s) (${aiCreatedCnt} créée(s)), appris ${lettersLearned}/28 lettres — série de ${stStreak} jour(s) ! 🌟` },
      de: { t: "📊 Wochenbericht", c: "📋 Kopieren", copied: "✅ Kopiert!", txt: `${chName} hat ${totalWords} arabische Wörter entdeckt, ${doneCnt} Geschichte(n) abgeschlossen (${aiCreatedCnt} erstellt), ${lettersLearned}/28 Buchstaben gelernt — ${stStreak}-Tage-Serie! 🌟` },
      es: { t: "📊 Informe semanal", c: "📋 Copiar", copied: "✅ ¡Copiado!", txt: `${chName} descubrió ${totalWords} palabra(s) árabe(s), completó ${doneCnt} cuento(s) (${aiCreatedCnt} creado(s)), aprendió ${lettersLearned}/28 letras — ¡racha de ${stStreak} día(s)! 🌟` },
    }[state.lang] || { t: "📊 This Week’s Family Report", c: "📋 Copy", copied: "✅ Copied!", txt: `${chName} discovered ${totalWords} Arabic word(s), completed ${doneCnt} story(ies), learned ${lettersLearned}/28 letters, and is on a ${stStreak}-day streak! 🌟` };
    if ($("pdWrTitle")) $("pdWrTitle").textContent = wrCopy.t;
    if ($("pdWrText")) $("pdWrText").textContent = wrCopy.txt;
    const cpBtn = $("pdWrCopyBtn");
    if (cpBtn) {
      cpBtn.textContent = wrCopy.c;
      cpBtn.onclick = () => {
        navigator.clipboard?.writeText(wrCopy.txt).catch(() => {});
        cpBtn.textContent = wrCopy.copied;
        setTimeout(() => { cpBtn.textContent = wrCopy.c; }, 1600);
      };
    }
  }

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

const COGNITO_REGION = "us-east-1";
const COGNITO_CLIENT_ID = "1nhhavkihvna0mb0me0ikfs60q";
const COGNITO_ENDPOINT = `https://cognito-idp.${COGNITO_REGION}.amazonaws.com/`;

async function cognitoCall(target, payload) {
  const resp = await fetch(COGNITO_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-amz-json-1.1",
      "X-Amz-Target": `AWSCognitoIdentityProviderService.${target}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.message || data.__type || "Auth request failed");
  }
  return data;
}

function getAuthSession() {
  try { return JSON.parse(localStorage.getItem("rawinest_cognito") || "null"); } catch { return null; }
}

function setAuthSession(session) {
  if (!session) {
    localStorage.removeItem("rawinest_cognito");
    return;
  }
  localStorage.setItem("rawinest_cognito", JSON.stringify(session));
  if (session.sub) {
    localStorage.setItem("rawinest_owner_id", `cognito:${session.sub}`);
  }
}

function decodeJwtPayload(token) {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(part));
  } catch {
    return {};
  }
}

function mergeProgressLocalAndCloud(localP, cloudP) {
  if (!cloudP || typeof cloudP !== "object") return localP;
  const wordMap = new Map();
  [...(cloudP.words || []), ...(localP.words || [])].forEach((w) => {
    const k = stripTashkeel(w.word_ar || "").trim();
    if (!k) return;
    const prev = wordMap.get(k);
    wordMap.set(k, prev ? { ...prev, ...w, mastered: Boolean(prev.mastered || w.mastered) } : w);
  });
  const completed = Array.from(new Set([...(cloudP.completed || []), ...(localP.completed || [])]));
  const puzzleDone = Array.from(new Set([...(cloudP.puzzleDone || []), ...(localP.puzzleDone || [])]));
  const letters = Array.from(new Set([...(cloudP.letters || []), ...getLearnedLetters()]));
  localStorage.setItem("rawinest_letters", JSON.stringify(letters));
  return {
    childName: localP.childName || cloudP.childName || "",
    stars: Math.max(Number(localP.stars || 0), Number(cloudP.stars || 0)),
    streak: Math.max(Number(localP.streak || 1), Number(cloudP.streak || 1)),
    completed,
    words: Array.from(wordMap.values()),
    puzzleDone,
    lastRead: localP.lastRead || cloudP.lastRead || null,
    activeChildId: localP.activeChildId || cloudP.activeChildId || "",
    plan: cloudP.plan || localP.plan || "free",
    limits: cloudP.limits || localP.limits || { max_children: 1, max_letters: 3, ai_stories_per_month: 2 },
    ai_stories_used: Number(cloudP.ai_stories_used ?? localP.ai_stories_used ?? 0),
    children: (Array.isArray(cloudP.children) && cloudP.children.length > (localP.children || []).length)
      ? cloudP.children
      : (localP.children || cloudP.children || []),
  };
}

let cloudSyncTimer = null;

async function syncProgressToCloud(immediate = false) {
  const sess = getAuthSession();
  if (!sess?.idToken) return;
  const doPut = async () => {
    try {
      const payload = { ...state.progress, letters: getLearnedLetters() };
      const resp = await fetch("/api/progress", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sess.idToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (resp.status === 401 && sess.refreshToken) {
        const refreshed = await cognitoCall("InitiateAuth", {
          AuthFlow: "REFRESH_TOKEN_AUTH",
          ClientId: COGNITO_CLIENT_ID,
          AuthParameters: { REFRESH_TOKEN: sess.refreshToken },
        });
        const nextTok = refreshed.AuthenticationResult?.IdToken;
        if (nextTok) {
          setAuthSession({ ...sess, idToken: nextTok });
          await fetch("/api/progress", {
            method: "PUT",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${nextTok}` },
            body: JSON.stringify(payload),
          });
        }
      }
    } catch {
      // Fail softly; local progress remains saved
    }
  };
  if (immediate) {
    await doPut();
    return;
  }
  clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(doPut, 1200);
}

async function pullAndMergeCloudProgress() {
  const sess = getAuthSession();
  if (!sess?.idToken) return;
  const resp = await fetch("/api/progress", {
    headers: { Authorization: `Bearer ${sess.idToken}` },
  });
  if (!resp.ok) return;
  const cloud = await resp.json();
  state.progress = mergeProgressLocalAndCloud(state.progress, cloud);
  localStorage.setItem("rawinest_progress", JSON.stringify(state.progress));
  saveProgress();
  await syncProgressToCloud(true);
}

function renderCloudSyncUI() {
  const sess = getAuthSession();
  const loggedOut = $("csLoggedOut");
  const loggedIn = $("csLoggedIn");
  const badge = $("csStatusBadge");
  if (!loggedOut || !loggedIn || !badge) return;
  if (sess?.idToken) {
    loggedOut.classList.add("hidden");
    loggedIn.classList.remove("hidden");
    if ($("csUserEmail")) $("csUserEmail").textContent = sess.email || "Parent account";
    badge.textContent = "☁️ Synced";
    badge.classList.add("synced");
  } else {
    loggedOut.classList.remove("hidden");
    loggedIn.classList.add("hidden");
    badge.textContent = "Local only";
    badge.classList.remove("synced");
  }
}

function bindCloudSyncHandlers() {
  renderCloudSyncUI();
  const msgEl = $("csMsg");
  const setMsg = (m) => { if (msgEl) msgEl.textContent = m; };

  $("csSignUpBtn")?.addEventListener("click", async () => {
    const email = ($("csEmail")?.value || "").trim().toLowerCase();
    const password = $("csPass")?.value || "";
    if (!email || password.length < 8) { setMsg("Enter email & 8+ char password (with a number)."); return; }
    try {
      setMsg("Creating account...");
      await cognitoCall("SignUp", {
        ClientId: COGNITO_CLIENT_ID,
        Username: email,
        Password: password,
        UserAttributes: [{ Name: "email", Value: email }],
      });
      $("csCodeRow")?.classList.remove("hidden");
      setMsg("📩 Check your email for the 6-digit verification code.");
    } catch (err) {
      setMsg(err.message);
    }
  });

  $("csConfirmBtn")?.addEventListener("click", async () => {
    const email = ($("csEmail")?.value || "").trim().toLowerCase();
    const code = ($("csCode")?.value || "").trim();
    if (!email || !code) { setMsg("Enter the 6-digit code from your email."); return; }
    try {
      setMsg("Verifying...");
      await cognitoCall("ConfirmSignUp", {
        ClientId: COGNITO_CLIENT_ID,
        Username: email,
        ConfirmationCode: code,
      });
      $("csCodeRow")?.classList.add("hidden");
      setMsg("✅ Verified! Now click Sign In.");
    } catch (err) {
      setMsg(err.message);
    }
  });

  $("csSignInBtn")?.addEventListener("click", async () => {
    const email = ($("csEmail")?.value || "").trim().toLowerCase();
    const password = $("csPass")?.value || "";
    if (!email || !password) { setMsg("Enter your email and password."); return; }
    try {
      setMsg("Signing in...");
      const res = await cognitoCall("InitiateAuth", {
        AuthFlow: "USER_PASSWORD_AUTH",
        ClientId: COGNITO_CLIENT_ID,
        AuthParameters: { USERNAME: email, PASSWORD: password },
      });
      const auth = res.AuthenticationResult || {};
      const claims = decodeJwtPayload(auth.IdToken || "");
      setAuthSession({
        email: claims.email || email,
        sub: claims.sub || "",
        idToken: auth.IdToken,
        refreshToken: auth.RefreshToken,
      });
      renderCloudSyncUI();
      setMsg("☁️ Syncing your family library...");
      await pullAndMergeCloudProgress();
      state.stories = await loadStoriesWithFallback();
      renderLibrary();
      updateContinueCard();
      setMsg("✅ Signed in & synced across devices!");
    } catch (err) {
      setMsg(err.message);
    }
  });

  $("csSyncNowBtn")?.addEventListener("click", async () => {
    setMsg("Syncing...");
    await pullAndMergeCloudProgress();
    setMsg("✅ Synced!");
  });

  $("csSignOutBtn")?.addEventListener("click", () => {
    setAuthSession(null);
    window.location.href = "/";
  });
  $("sidebarSignOutBtn")?.addEventListener("click", () => {
    setAuthSession(null);
    window.location.href = "/";
  });
  $("whoSignOutBtn")?.addEventListener("click", () => {
    setAuthSession(null);
    window.location.href = "/";
  });
}

function ensureChildProfiles(p) {
  if (!Array.isArray(p.children)) {
    p.children = [];
  }
  // Strip any legacy/phantom unnamed child profiles
  p.children = p.children.filter((c) => c && String(c.name || "").trim().length > 0);
  if (!p.children.length) {
    p.activeChildId = "";
    return p;
  }
  if (!p.children.some((c) => c.id === p.activeChildId)) {
    p.activeChildId = p.children[0].id;
  }
  return p;
}

function getActiveChild() {
  ensureChildProfiles(state.progress);
  if (!Array.isArray(state.progress.children) || !state.progress.children.length) return null;
  return state.progress.children.find((c) => c.id === state.progress.activeChildId) || state.progress.children[0];
}

function snapshotActiveChild() {
  const c = getActiveChild();
  if (!c) return;
  c.name = state.progress.childName || "";
  c.stars = state.progress.stars || 0;
  c.streak = state.progress.streak || 1;
  c.completed = Array.isArray(state.progress.completed) ? state.progress.completed : [];
  c.words = Array.isArray(state.progress.words) ? state.progress.words : [];
  c.puzzleDone = Array.isArray(state.progress.puzzleDone) ? state.progress.puzzleDone : [];
  c.lastRead = state.progress.lastRead || null;
  c.letters = getLearnedLetters();
}

const AV_SKINS = ["#fde2c8", "#f3c7a0", "#d9a06d", "#a96e43", "#6b4226"];
const AV_HAIR_COLS = ["#1e1b18", "#4a2c16", "#8c5527", "#d9a441", "#9b2c2c", "#0f766e"];
const AV_SHIRTS = ["#14a098", "#7c5df7", "#f59e0b", "#ec4899", "#3b82f6", "#22c55e"];

function defaultAvatarCfg() {
  return { skin: AV_SKINS[1], hairStyle: "short", hairColor: AV_HAIR_COLS[1], shirt: AV_SHIRTS[0], accessory: "none" };
}

function renderChildAvatarSvg(child, size = 44) {
  const cfg = child?.avatarCfg;
  if (!cfg || !cfg.skin) return child?.avatar || "👧";
  const sk = cfg.skin || AV_SKINS[1];
  const hc = cfg.hairColor || AV_HAIR_COLS[1];
  const sh = cfg.shirt || AV_SHIRTS[0];
  const hs = cfg.hairStyle || "short";
  const ac = cfg.accessory || "none";

  let hairBack = "";
  let hairFront = "";
  if (hs === "long") {
    hairBack = `<path d="M18 46 Q18 14 50 14 Q82 14 82 46 L84 78 Q72 86 50 86 Q28 86 16 78 Z" fill="${hc}"/>`;
    hairFront = `<path d="M24 38 Q30 22 50 22 Q70 22 76 38 Q68 29 50 30 Q32 29 24 38 Z" fill="${hc}"/>`;
  } else if (hs === "curly") {
    hairBack = `<circle cx="28" cy="30" r="13" fill="${hc}"/><circle cx="50" cy="21" r="15" fill="${hc}"/><circle cx="72" cy="30" r="13" fill="${hc}"/><circle cx="22" cy="46" r="10" fill="${hc}"/><circle cx="78" cy="46" r="10" fill="${hc}"/>`;
    hairFront = `<path d="M26 36 Q50 20 74 36 Q66 28 50 28 Q34 28 26 36 Z" fill="${hc}"/>`;
  } else if (hs === "ponytail") {
    hairBack = `<ellipse cx="78" cy="42" rx="11" ry="18" transform="rotate(-18 78 42)" fill="${hc}"/><circle cx="69" cy="28" r="5" fill="#fbbf24"/>`;
    hairFront = `<path d="M24 42 Q26 16 50 16 Q74 16 76 42 Q64 28 50 28 Q36 28 24 42 Z" fill="${hc}"/>`;
  } else if (hs === "hijab") {
    hairBack = `<path d="M16 56 Q16 14 50 14 Q84 14 84 56 L86 92 L14 92 Z" fill="${hc}"/>`;
    hairFront = `<path d="M22 44 Q26 18 50 18 Q74 18 78 44 Q72 28 50 28 Q28 28 22 44 Z" fill="${hc}"/>`;
  } else {
    hairFront = `<path d="M25 42 Q25 17 50 17 Q75 17 75 42 Q67 28 50 29 Q33 28 25 42 Z" fill="${hc}"/>`;
  }

  let accSvg = "";
  if (ac === "glasses") {
    accSvg = `<circle cx="40" cy="49" r="7" fill="none" stroke="#1e293b" stroke-width="2.5"/><circle cx="60" cy="49" r="7" fill="none" stroke="#1e293b" stroke-width="2.5"/><line x1="47" y1="49" x2="53" y2="49" stroke="#1e293b" stroke-width="2.5"/>`;
  } else if (ac === "crown") {
    accSvg = `<path d="M34 21 L38 11 L45 17 L50 9 L55 17 L62 11 L66 21 Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.5"/>`;
  } else if (ac === "stars") {
    accSvg = `<text x="20" y="27" font-size="14">✨</text><text x="68" y="27" font-size="13">⭐</text>`;
  }

  return `<svg class="rn-av-svg" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
    <rect width="100" height="100" fill="#e6f6f4"/>
    ${hairBack}
    <path d="M22 100 Q24 72 50 72 Q76 72 78 100 Z" fill="${sh}"/>
    <rect x="44" y="64" width="12" height="12" rx="5" fill="${sk}"/>
    <circle cx="50" cy="49" r="24" fill="${sk}"/>
    <circle cx="33" cy="54" r="4" fill="#f472b6" opacity="0.28"/>
    <circle cx="67" cy="54" r="4" fill="#f472b6" opacity="0.28"/>
    <circle cx="40" cy="49" r="3" fill="#1e293b"/>
    <circle cx="60" cy="49" r="3" fill="#1e293b"/>
    <circle cx="41" cy="48" r="1" fill="#fff"/>
    <circle cx="61" cy="48" r="1" fill="#fff"/>
    <path d="M42 60 Q50 67 58 60" fill="none" stroke="#9a3412" stroke-width="2.6" stroke-linecap="round"/>
    ${hairFront}
    ${accSvg}
  </svg>`;
}

function describeChildAvatar(child) {
  const cfg = child?.avatarCfg;
  if (!cfg || !cfg.skin) return "";
  const hairNames = { "#1e1b18": "black", "#4a2c16": "dark brown", "#8c5527": "brown", "#d9a441": "blonde", "#9b2c2c": "auburn", "#0f766e": "teal" };
  const shirtNames = { "#14a098": "teal", "#7c5df7": "purple", "#f59e0b": "amber", "#ec4899": "pink", "#3b82f6": "blue", "#22c55e": "green" };
  const parts = [];
  if (cfg.hairStyle === "hijab") parts.push(`wearing a ${hairNames[cfg.hairColor] || "colorful"} hijab`);
  else parts.push(`${cfg.hairStyle || "short"} ${hairNames[cfg.hairColor] || "brown"} hair`);
  if (cfg.accessory === "glasses") parts.push("round glasses");
  if (cfg.accessory === "crown") parts.push("a little golden crown");
  parts.push(`a ${shirtNames[cfg.shirt] || "teal"} shirt`);
  return parts.join(", ");
}

let pendingNewAvatarCfg = null;

function renderParentAvatarBuilder() {
  const box = $("pdAvatarBuilder");
  if (!box) return;
  const c = typeof getActiveChild === "function" ? getActiveChild() : null;
  box.classList.remove("hidden");

  const copy = {
    en: { title: "🎨 Cartoon Hero Avatar", sub: "100% private · no child photo needed", reset: "Use Emoji", skin: "Skin", style: "Hair", col: "Color", shirt: "Shirt", acc: "Extra",
      styles: { short: "Short", curly: "Curly", long: "Long", ponytail: "Ponytail", hijab: "Hijab" },
      accs: { none: "None", glasses: "Glasses", stars: "Stars", crown: "Crown" } },
    fr: { title: "🎨 Avatar héros dessin animé", sub: "100 % privé · aucune photo requise", reset: "Émoji", skin: "Peau", style: "Coiffure", col: "Couleur", shirt: "T-shirt", acc: "Bonus",
      styles: { short: "Courts", curly: "Bouclés", long: "Longs", ponytail: "Queue", hijab: "Hijab" },
      accs: { none: "Aucun", glasses: "Lunettes", stars: "Étoiles", crown: "Couronne" } },
    de: { title: "🎨 Cartoon-Helden-Avatar", sub: "100 % privat · kein Kinderfoto nötig", reset: "Emoji", skin: "Haut", style: "Haare", col: "Farbe", shirt: "Shirt", acc: "Extra",
      styles: { short: "Kurz", curly: "Lockig", long: "Lang", ponytail: "Zopf", hijab: "Hijab" },
      accs: { none: "Keins", glasses: "Brille", stars: "Sterne", crown: "Krone" } },
    es: { title: "🎨 Avatar héroe animado", sub: "100 % privado · sin foto del niño", reset: "Emoji", skin: "Piel", style: "Pelo", col: "Color", shirt: "Camisa", acc: "Extra",
      styles: { short: "Corto", curly: "Rizado", long: "Largo", ponytail: "Coleta", hijab: "Hijab" },
      accs: { none: "Nada", glasses: "Gafas", stars: "Estrellas", crown: "Corona" } },
  }[state.lang] || { title: "🎨 Cartoon Hero Avatar", sub: "100% private · no child photo needed", reset: "Use Emoji", skin: "Skin", style: "Hair", col: "Color", shirt: "Shirt", acc: "Extra",
    styles: { short: "Short", curly: "Curly", long: "Long", ponytail: "Ponytail", hijab: "Hijab" },
    accs: { none: "None", glasses: "Glasses", stars: "Stars", crown: "Crown" } };

  if ($("pdAvTitle")) $("pdAvTitle").textContent = copy.title;
  if ($("pdAvSub")) $("pdAvSub").textContent = copy.sub;
  if ($("pdAvResetBtn")) $("pdAvResetBtn").textContent = copy.reset;
  if ($("pdAvSkinLbl")) $("pdAvSkinLbl").textContent = copy.skin;
  if ($("pdAvStyleLbl")) $("pdAvStyleLbl").textContent = copy.style;
  if ($("pdAvHairColLbl")) $("pdAvHairColLbl").textContent = copy.col;
  if ($("pdAvShirtLbl")) $("pdAvShirtLbl").textContent = copy.shirt;
  if ($("pdAvAccLbl")) $("pdAvAccLbl").textContent = copy.acc;

  const activeCfg = c ? (c.avatarCfg || defaultAvatarCfg()) : (pendingNewAvatarCfg || defaultAvatarCfg());
  const cfg = activeCfg;
  if ($("pdAvPreview")) {
    $("pdAvPreview").innerHTML = (c && !c.avatarCfg)
      ? `<span style="font-size:2.3rem">${c.avatar || "👧"}</span>`
      : renderChildAvatarSvg({ avatarCfg: cfg }, 66);
  }

  const applyChange = (patch) => {
    if (c) {
      c.avatarCfg = { ...(c.avatarCfg || defaultAvatarCfg()), ...patch };
      saveProgress();
      renderParentAvatarBuilder();
      if ($("childAvatar")) $("childAvatar").innerHTML = renderChildAvatarSvg(c, 42);
      if ($("pdPrefsAv")) $("pdPrefsAv").innerHTML = renderChildAvatarSvg(c, 36);
      renderChildProfilesUI();
    } else {
      pendingNewAvatarCfg = { ...(pendingNewAvatarCfg || defaultAvatarCfg()), ...patch };
      renderParentAvatarBuilder();
    }
  };

  const renderSwatches = (id, list, field) => {
    const el = $(id); if (!el) return;
    el.innerHTML = "";
    list.forEach((hex) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pd-av-swatch" + (cfg[field] === hex ? " active" : "");
      b.style.background = hex;
      b.addEventListener("click", () => applyChange({ [field]: hex }));
      el.appendChild(b);
    });
  };
  const renderPills = (id, obj, field) => {
    const el = $(id); if (!el) return;
    el.innerHTML = "";
    Object.entries(obj).forEach(([k, lbl]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pd-av-pill" + (cfg[field] === k ? " active" : "");
      b.textContent = lbl;
      b.addEventListener("click", () => applyChange({ [field]: k }));
      el.appendChild(b);
    });
  };

  renderSwatches("pdAvSkinBtns", AV_SKINS, "skin");
  renderPills("pdAvStyleBtns", copy.styles, "hairStyle");
  renderSwatches("pdAvHairColBtns", AV_HAIR_COLS, "hairColor");
  renderSwatches("pdAvShirtBtns", AV_SHIRTS, "shirt");
  renderPills("pdAvAccBtns", copy.accs, "accessory");

  if ($("pdAvResetBtn")) {
    $("pdAvResetBtn").onclick = () => {
      if (c) {
        delete c.avatarCfg;
        saveProgress();
        renderParentAvatarBuilder();
        if ($("childAvatar")) $("childAvatar").textContent = c.avatar || "👧";
        renderChildProfilesUI();
      } else {
        pendingNewAvatarCfg = null;
        renderParentAvatarBuilder();
      }
    };
  }
}

function applyActiveChildProfile(shouldSave = false) {
  const c = getActiveChild();
  if (!c) return;
  state.progress.childName = c.name || "";
  state.progress.stars = c.stars || 0;
  state.progress.streak = c.streak || 1;
  state.progress.completed = Array.isArray(c.completed) ? [...c.completed] : [];
  state.progress.words = Array.isArray(c.words) ? [...c.words] : [];
  state.progress.puzzleDone = Array.isArray(c.puzzleDone) ? [...c.puzzleDone] : [];
  state.progress.lastRead = c.lastRead || null;
  localStorage.setItem("rawinest_letters", JSON.stringify(Array.isArray(c.letters) ? c.letters : []));

  if ($("childAvatar")) {
    if (c.avatarCfg) $("childAvatar").innerHTML = renderChildAvatarSvg(c, 42);
    else $("childAvatar").textContent = c.avatar || "👧";
  }
  if ($("heroNameInput") && c.name) $("heroNameInput").value = c.name;
  if ($("childNameInput")) $("childNameInput").value = c.name || "";

  const tier = ["sprout", "explorer", "navigator"].includes(c.ageTier) ? c.ageTier : "explorer";
  state.tier = tier;
  document.body.classList.remove("tier-sprout", "tier-explorer", "tier-navigator");
  document.body.classList.add(`tier-${tier}`);
  state.showTashkeel = tier !== "navigator";
  document.querySelectorAll(".tier-btn").forEach((b) => b.classList.toggle("active", b.dataset.tier === tier));
  if ($("navAlphabet")) {
    $("navAlphabet").classList.toggle("hidden", tier === "navigator");
  }
  if ($("mbnAlphabet")) {
    $("mbnAlphabet").classList.toggle("hidden", tier === "navigator");
  }
  if (tier === "navigator" && !$("alphabetPanel")?.classList.contains("hidden")) {
    showView("homeView");
    setActiveNav("navHome");
  }

  updateWelcome();
  updateContinueCard();
  renderWordsPreview();
  renderLibrary();
  renderAlphabet();
  if (typeof renderMagicHome === "function") renderMagicHome();
  renderFlashcards();
  renderChildProfilesUI();
  if (shouldSave) saveProgress();
}

function switchChildProfile(childId) {
  if (childId === state.progress.activeChildId) {
    $("childSwitcherMenu")?.classList.add("hidden");
    return;
  }
  snapshotActiveChild();
  state.progress.activeChildId = childId;
  $("childSwitcherMenu")?.classList.add("hidden");
  applyActiveChildProfile(true);
}

const TIER_SHORT_LABELS = {
  sprout: "🌱 2–5",
  explorer: "🧭 6–9",
  navigator: "🚀 10–14",
};

let _feNamesIndex = null;
function _feNameKey(s) {
  let x = String(s || "").trim().toLowerCase()
    .replace(/[èéêë]/g, "e").replace(/[àâä]/g, "a").replace(/[ïî]/g, "i")
    .replace(/[ôö]/g, "o").replace(/[üû]/g, "u").replace(/ç/g, "s").replace(/[\s'-]/g, "");
  return x.replace(/ou|oo/g, "u").replace(/ee|ei/g, "i").replace(/dj/g, "j")
    .replace(/ai|ay|ey/g, "a").replace(/ph/g, "f").replace(/q/g, "k").replace(/[yj]/g, "i")
    .replace(/(.)\1+/g, "$1").replace(/(?<=.{3})[eh]$/, "");
}
async function ensureNamesKbLoaded() {
  if (_feNamesIndex) return;
  _feNamesIndex = { exact: {}, ph: {} };
  try {
    const r = await fetch("/arabic_names_kb.json");
    if (!r.ok) return;
    const arr = await r.json();
    (arr || []).forEach((e) => {
      if (!e?.ar) return;
      _feNamesIndex.exact[e.ar] = e.ar;
      (e.aliases || []).forEach((a) => {
        const k = String(a).trim().toLowerCase();
        if (!k) return;
        _feNamesIndex.exact[k] = e.ar;
        const pk = _feNameKey(k);
        if (pk && !_feNamesIndex.ph[pk]) _feNamesIndex.ph[pk] = e.ar;
      });
    });
    if (typeof renderChildProfilesUI === "function") renderChildProfilesUI();
  } catch {}
}
function lookupArabicName(name) {
  if (!_feNamesIndex || !name) return "";
  const raw = String(name).trim();
  if (/[\u0600-\u06FF]/.test(raw)) return "";
  const low = raw.toLowerCase();
  if (_feNamesIndex.exact[low]) return _feNamesIndex.exact[low];
  const pk = _feNameKey(low);
  return _feNamesIndex.ph[pk] || "";
}
function updateHeroArPreview() {
  const pv = $("heroNameArPreview");
  const inp = $("heroNameInput");
  if (!pv || !inp) return;
  const ar = lookupArabicName(inp.value);
  if (ar) {
    pv.innerHTML = `✨ <span dir="rtl" style="font-family:'Amiri',serif;font-size:1.18rem;line-height:1">${ar}</span>`;
    pv.classList.remove("hidden");
  } else {
    pv.classList.add("hidden");
  }
}
ensureNamesKbLoaded();

function renderChildProfilesUI() {
  ensureChildProfiles(state.progress);
  const menu = $("childSwitcherMenu");
  if (menu) {
    menu.innerHTML = "";
    const pmBadge = $("pmPlanBadge");
    if (pmBadge) {
      const pName = String(state.progress.plan || "free").toUpperCase();
      const lim = state.progress.limits || { max_children: 1, ai_stories_per_month: 2 };
      const used = Number(state.progress.ai_stories_used || 0);
      pmBadge.textContent = `${pName} · ${used}/${lim.ai_stories_per_month} AI`;
      pmBadge.classList.toggle("synced", pName !== "FREE");
    }
    if (!state.progress.children.length) {
      const emptyMsg = {
        en: "No child profiles yet — add your first child below!",
        fr: "Aucun profil enfant — ajoutez votre premier enfant ci-dessous !",
        de: "Noch kein Kinderprofil — fügen Sie unten Ihr erstes Kind hinzu!",
        es: "Aún no hay perfiles — ¡añade a tu primer hijo abajo!",
      }[state.lang] || "No child profiles yet — add your first child below!";
      pmList.innerHTML = `<div style="padding:12px;text-align:center;color:#64748b;font-size:0.86rem;font-weight:600;background:#fff;border:1.5px dashed #cbd5e1;border-radius:12px">${emptyMsg}</div>`;
    }
    state.progress.children.forEach((c) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pm-menu-item" + (c.id === state.progress.activeChildId ? " active" : "");
      const nm = c.name || "Child";
      btn.innerHTML = `<span style="font-size:1.35rem">${c.avatar || "👧"}</span><div><div>${escapeHtml(nm)}</div><small>${TIER_SHORT_LABELS[c.ageTier] || "🧭 6–9"} · ⭐ ${c.stars || 0}</small></div>`;
      btn.addEventListener("click", () => switchChildProfile(c.id));
      menu.appendChild(btn);
    });
    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "pm-menu-item";
    const addLbl = { en: "Manage / Add Child", fr: "Gérer / Ajouter un enfant", de: "Kind hinzufügen", es: "Añadir niño/a" }[state.lang] || "Manage / Add Child";
    addBtn.innerHTML = `<span style="font-size:1.1rem">➕</span><div><strong>${addLbl}</strong></div>`;
    addBtn.addEventListener("click", () => {
      menu.classList.add("hidden");
      $("parentBtn")?.click();
    });
    menu.appendChild(addBtn);
    const outBtn = document.createElement("button");
    outBtn.type = "button";
    outBtn.className = "pm-menu-item";
    const outLbl = (typeof appT === "function" ? appT().navSignOut : "Sign Out") || "Sign Out";
    outBtn.innerHTML = `<span style="font-size:1.1rem">🚪</span><div><strong style="color:#b91c1c">${outLbl}</strong></div>`;
    outBtn.addEventListener("click", () => {
      menu.classList.add("hidden");
      setAuthSession(null);
      window.location.href = "/";
    });
    menu.appendChild(outBtn);
  }

  // Populate "Who's learning today?" card switcher on Home
  const whoBar = $("whoLearningBar");
  const whoCards = $("whoCards");
  if (whoBar) {
    // Show "Who's learning today?" bar only when a family has 2+ children (single child uses top-left avatar)
    whoBar.classList.toggle("hidden", state.progress.children.length < 2);
  }
  if (whoCards) {
    const wcCopy = {
      en: { title: "Who's learning today?", active: "Active", add: "Add child", addSub: "New profile", tiers: { sprout: "Sprout · 2–5", explorer: "Explorer · 6–9", navigator: "Navigator · 10–14" } },
      fr: { title: "Qui apprend aujourd'hui ?", active: "Actif", add: "Ajouter un enfant", addSub: "Nouveau profil", tiers: { sprout: "Sprout · 2–5", explorer: "Explorer · 6–9", navigator: "Navigator · 10–14" } },
      de: { title: "Wer lernt heute?", active: "Aktiv", add: "Kind hinzufügen", addSub: "Neues Profil", tiers: { sprout: "Sprout · 2–5", explorer: "Explorer · 6–9", navigator: "Navigator · 10–14" } },
      es: { title: "¿Quién aprende hoy?", active: "Activo", add: "Añadir niño/a", addSub: "Nuevo perfil", tiers: { sprout: "Sprout · 2–5", explorer: "Explorer · 6–9", navigator: "Navigator · 10–14" } },
    }[state.lang] || { title: "Who's learning today?", active: "Active", add: "Add child", addSub: "New profile", tiers: { sprout: "Sprout · 2–5", explorer: "Explorer · 6–9", navigator: "Navigator · 10–14" } };
    if ($("whoTitle")) $("whoTitle").textContent = wcCopy.title;
    whoCards.innerHTML = "";
    state.progress.children.forEach((c) => {
      const card = document.createElement("button");
      card.type = "button";
      const isAct = c.id === state.progress.activeChildId;
      card.className = "who-card" + (isAct ? " active" : "");
      const arName = lookupArabicName(c.name);
      card.innerHTML = `
        <span class="who-av">${c.avatarCfg ? renderChildAvatarSvg(c, 54) : (c.avatar || "👧")}</span>
        <span class="who-name">${escapeHtml(c.name || "Child")}</span>
        ${arName ? `<span class="who-ar-name" dir="rtl" style="font-family:'Amiri',serif;font-size:1.18rem;line-height:1.2;color:#0f766e;font-weight:700">${arName}</span>` : ""}
        ${isAct ? `<span class="who-active-pill">${wcCopy.active}</span>` : ""}
        <span class="who-tier">${wcCopy.tiers[c.ageTier] || wcCopy.tiers.explorer}</span>
      `;
      card.addEventListener("click", () => {
        if (!isAct) {
          switchChildProfile(c.id);
          updateContinueCard();
          renderLibrary();
          if (typeof renderMagicHome === "function") renderMagicHome();
        }
      });
      whoCards.appendChild(card);
    });
    const addCard = document.createElement("button");
    addCard.type = "button";
    addCard.className = "who-card who-add";
    addCard.innerHTML = `
      <span class="who-av" style="font-weight:900;color:#64748b">+</span>
      <span class="who-name">${wcCopy.add}</span>
      <span class="who-tier">${wcCopy.addSub}</span>
    `;
    addCard.addEventListener("click", () => {
      if (!state.progress.children.length) {
        if (typeof openParentModal === "function") openParentModal();
      } else {
        openParentModal();
      }
    });
    whoCards.appendChild(addCard);
  }

  const pmList = $("pmChildrenList");
  if (pmList) {
    pmList.innerHTML = "";
    const pmBadge = $("pmPlanBadge");
    if (pmBadge) {
      const pName = String(state.progress.plan || "free").toUpperCase();
      const lim = state.progress.limits || { max_children: 1, ai_stories_per_month: 2 };
      const used = Number(state.progress.ai_stories_used || 0);
      pmBadge.textContent = `${pName} · ${used}/${lim.ai_stories_per_month} AI`;
      pmBadge.classList.toggle("synced", pName !== "FREE");
    }
    const delCopy = {
      en: { remove: "Remove", ask: (n) => `Remove ${n}'s profile? Their stories, stars, progress & words will be deleted.`, cancel: "Cancel", confirm: "Delete Profile" },
      fr: { remove: "Supprimer", ask: (n) => `Supprimer le profil de ${n} ? Ses histoires, étoiles, progrès et mots seront effacés.`, cancel: "Annuler", confirm: "Supprimer" },
      de: { remove: "Entfernen", ask: (n) => `Profil von ${n} entfernen? Geschichten, Sterne, Fortschritt & Wörter werden gelöscht.`, cancel: "Abbrechen", confirm: "Löschen" },
      es: { remove: "Eliminar", ask: (n) => `¿Eliminar el perfil de ${n}? Se borrarán sus cuentos, estrellas, progreso y palabras.`, cancel: "Cancelar", confirm: "Eliminar" },
    }[state.lang] || { remove: "Remove", ask: (n) => `Remove ${n}'s profile? Their stories, stars, progress & words will be deleted.`, cancel: "Cancel", confirm: "Delete Profile" };

    if (!state.progress.children.length) {
      const emptyMsg = {
        en: "No child profiles yet — add your first child below!",
        fr: "Aucun profil enfant — ajoutez votre premier enfant ci-dessous !",
        de: "Noch kein Kinderprofil — fügen Sie unten Ihr erstes Kind hinzu!",
        es: "Aún no hay perfiles — ¡añade a tu primer hijo abajo!",
      }[state.lang] || "No child profiles yet — add your first child below!";
      pmList.innerHTML = `<div style="padding:12px;text-align:center;color:#64748b;font-size:0.86rem;font-weight:600;background:#fff;border:1.5px dashed #cbd5e1;border-radius:12px">${emptyMsg}</div>`;
    }
    state.progress.children.forEach((c) => {
      const row = document.createElement("div");
      row.className = "pm-child-row" + (c.id === state.progress.activeChildId ? " active" : "");
      const nm = c.name || "Child";
      const letCnt = Array.isArray(c.letters) ? c.letters.length : 0;
      const prefBits = [];
      if (c.learningLang) prefBits.push(c.learningLang === "arabic" ? "📖 Arabic" : "🌍 Bilingual");
      const themeEmo = { space: "🚀", animals: "🦁", football: "⚽", science: "🔬", ocean: "🌊", heritage: "🏰", cooking: "🍳", nature: "🌲" };
      if (c.favTheme && themeEmo[c.favTheme]) prefBits.push(`${themeEmo[c.favTheme]} ${c.favTheme}`);
      const rowAr = lookupArabicName(nm);
      row.innerHTML = `
        <div class="pm-child-info">
          <span style="font-size:1.4rem;width:36px;height:36px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0">${c.avatarCfg ? renderChildAvatarSvg(c, 36) : (c.avatar || "👧")}</span>
          <div>
            <strong>${escapeHtml(nm)}${rowAr ? ` <span dir="rtl" style="font-family:'Amiri',serif;font-size:1.05rem;color:#0f766e;margin-left:4px">(${rowAr})</span>` : ""}</strong>
            <small>${TIER_SHORT_LABELS[c.ageTier] || "🧭 6–9"} · ⭐ ${c.stars || 0} · ${letCnt}/28${prefBits.length ? " · " + prefBits.join(" · ") : ""}</small>
          </div>
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          ${c.id === state.progress.activeChildId ? '<span class="cs-badge synced">Active</span>' : `<button type="button" class="ghost-btn small pm-use-btn">Use</button>`}
          <button type="button" class="pm-del-btn" title="${delCopy.remove}" aria-label="${delCopy.remove}">🗑️</button>
        </div>
      `;
      row.querySelector(".pm-use-btn")?.addEventListener("click", () => switchChildProfile(c.id));
      row.querySelector(".pm-del-btn")?.addEventListener("click", () => {
        pmList.querySelectorAll(".pm-confirm-box").forEach((el) => el.remove());
        const confirmBox = document.createElement("div");
        confirmBox.className = "pm-confirm-box";
        confirmBox.innerHTML = `
          <span>⚠️ ${escapeHtml(delCopy.ask(nm))}</span>
          <div class="pm-confirm-actions">
            <button type="button" class="ghost-btn small pm-cancel-del">${delCopy.cancel}</button>
            <button type="button" class="pm-confirm-del">${delCopy.confirm}</button>
          </div>
        `;
        confirmBox.querySelector(".pm-cancel-del")?.addEventListener("click", () => confirmBox.remove());
        confirmBox.querySelector(".pm-confirm-del")?.addEventListener("click", () => {
          const targetName = String(c.name || "").trim().toLowerCase();
          const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const nameRe = targetName.length >= 2 ? new RegExp(`\\b${escapeRe(targetName)}\\b`, "i") : null;
          const deletedIds = new Set(Array.isArray(state.progress.deletedStoryIds) ? state.progress.deletedStoryIds : []);

          // Purge AI-generated stories attached to this child (never touch shared Classic stories)
          state.stories = (state.stories || []).filter((s) => {
            if (s.source !== "bedrock") return true;
            const byId = s.child_id && s.child_id === c.id;
            const byChildName = targetName && String(s.child_name || "").trim().toLowerCase() === targetName;
            const trAll = `${s.title_translations?.en || ""} ${s.title_translations?.fr || ""} ${s.title_translations?.de || ""} ${s.title_translations?.es || ""}`;
            const byTitle = nameRe && nameRe.test(trAll);
            const isLast = state.progress.children.length <= 1;
            if (byId || byChildName || byTitle || isLast) {
              if (s.story_id) deletedIds.add(s.story_id);
              return false;
            }
            return true;
          });
          state.progress.deletedStoryIds = [...deletedIds];
          state.progress.completed = (state.progress.completed || []).filter((id) => !deletedIds.has(id));
          if (state.progress.lastRead?.storyId && deletedIds.has(state.progress.lastRead.storyId)) {
            state.progress.lastRead = null;
          }

          state.progress.children = state.progress.children.filter((x) => x.id !== c.id);
          if (!state.progress.children.length) {
            state.progress.activeChildId = "";
            state.progress.childName = "";
            state.progress.stars = 0;
            state.progress.streak = 0;
            state.progress.words = [];
            state.progress.completed = [];
            state.progress.letters = [];
            state.progress.lastStoryId = "";
            state.progress.lastRead = null;
            state.progress.onboarded = false;
            localStorage.removeItem("rawinest_letters");
            localStorage.setItem("rawinest_progress", JSON.stringify(state.progress));
            if (typeof syncProgressToCloud === "function") syncProgressToCloud(true);
            $("parentModal")?.classList.add("hidden");
            // Keep the deleted view clean without popping up the legacy Welcome onboarding modal
        $("onboardModal")?.classList.add("hidden");
            renderChildProfilesUI();
            if ($("obNameInput")) $("obNameInput").value = "";
            if ($("obErr")) $("obErr").textContent = "";
            updateWelcome();
            updateContinueCard();
            renderWordsPreview();
            renderLibrary();
            if (typeof renderMagicHome === "function") renderMagicHome();
            return;
          }
          if (state.progress.activeChildId === c.id) {
            state.progress.activeChildId = state.progress.children[0].id;
          }
          applyActiveChildProfile(true);
          if (typeof syncProgressToCloud === "function") syncProgressToCloud(true);
          updateContinueCard();
          renderLibrary();
          if (typeof renderMagicHome === "function") renderMagicHome();
        });
        row.after(confirmBox);
      });
      pmList.appendChild(row);
    });
  }
}

const ONBOARD_I18N = {
  en: {
    title: "Welcome to RawiNest!", sub: "Let's set up your first child's learning experience.",
    av: "1. Pick an avatar", nm: "2. Child's name", ph: "e.g. Sami or Yomna",
    tier: "3. Choose their age group",
    t1: "Arabic letters, full tashkeel & short tales",
    t2: "Interactive stories, choices & word games",
    t3: "Science, heritage & mystery adventures",
    cta: "✨ Start Reading!", err: "Please enter your child's name to continue.",
  },
  fr: {
    title: "Bienvenue sur RawiNest !", sub: "Configurons le profil de votre premier enfant.",
    av: "1. Choisissez un avatar", nm: "2. Prénom de l'enfant", ph: "ex. Sami ou Yomna",
    tier: "3. Choisissez sa tranche d'âge",
    t1: "Lettres arabes, tachkil complet et contes courts",
    t2: "Histoires interactives, choix et jeux de mots",
    t3: "Sciences, patrimoine et aventures mystères",
    cta: "✨ Commencer l'aventure !", err: "Veuillez saisir le prénom de votre enfant.",
  },
  de: {
    title: "Willkommen bei RawiNest!", sub: "Richten wir das Profil deines ersten Kindes ein.",
    av: "1. Avatar wählen", nm: "2. Name des Kindes", ph: "z. B. Sami oder Yomna",
    tier: "3. Altersgruppe wählen",
    t1: "Arabische Buchstaben, volles Taschkil & kurze Geschichten",
    t2: "Interaktive Geschichten, Entscheidungen & Wortspiele",
    t3: "Wissenschaft, Kultur & Rätsel-Abenteuer",
    cta: "✨ Los geht's!", err: "Bitte gib den Namen deines Kindes ein.",
  },
  es: {
    title: "¡Bienvenido a RawiNest!", sub: "Configuremos el perfil de tu primer hijo o hija.",
    av: "1. Elige un avatar", nm: "2. Nombre del niño o niña", ph: "ej. Sami o Yomna",
    tier: "3. Elige su grupo de edad",
    t1: "Letras árabes, tashkil completo y cuentos cortos",
    t2: "Cuentos interactivos, opciones y juegos de palabras",
    t3: "Ciencia, patrimonio y aventuras de misterio",
    cta: "✨ ¡Empezar a leer!", err: "Por favor escribe el nombre para continuar.",
  },
};

let obSelectedAvatar = "👧";
let obSelectedTier = "explorer";

function maybeShowFirstLoginOnboarding() {
  // Blocking onboarding popup removed: parents manage/add children directly inside Parent Zone.
  $("onboardModal")?.classList.add("hidden");
  return;
}

function bindOnboardingHandlers() {
  document.querySelectorAll("#obAvatars .ob-av").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#obAvatars .ob-av").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      obSelectedAvatar = btn.dataset.av || "👧";
    });
  });
  document.querySelectorAll("#obTiers .ob-tier").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#obTiers .ob-tier").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      obSelectedTier = btn.dataset.tier || "explorer";
    });
  });
  $("obNameInput")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); $("obSubmitBtn")?.click(); }
  });
  $("obSubmitBtn")?.addEventListener("click", () => {
    const nm = ($("obNameInput")?.value || "").trim().slice(0, 24);
    const t = ONBOARD_I18N[state.lang] || ONBOARD_I18N.en;
    if (!nm) {
      if ($("obErr")) $("obErr").textContent = t.err;
      $("obNameInput")?.focus();
      return;
    }
    if ($("obErr")) $("obErr").textContent = "";
    if (!Array.isArray(state.progress.children)) state.progress.children = [];
    let c = getActiveChild();
    if (!c) {
      c = {
        id: `child-${Date.now()}`,
        name: nm,
        avatar: obSelectedAvatar,
        ageTier: obSelectedTier,
        stars: 0,
        streak: 1,
        completed: [],
        words: [],
        letters: [],
        puzzleDone: [],
        lastRead: null,
      };
      state.progress.children = [c];
      state.progress.activeChildId = c.id;
    } else {
      c.name = nm;
      c.avatar = obSelectedAvatar;
      c.ageTier = obSelectedTier;
    }
    state.progress.onboarded = true;
    state.progress.childName = nm;
    $("onboardModal")?.classList.add("hidden");
    applyActiveChildProfile(true);
    updateContinueCard();
    renderLibrary();
    if (typeof renderMagicHome === "function") renderMagicHome();
    if (obSelectedTier === "sprout") {
      $("navAlphabet")?.click();
    }
  });
}

function bindChildProfilesHandlers() {
  $("childSwitcherBtn")?.addEventListener("click", (e) => {
    e.stopPropagation();
    renderChildProfilesUI();
    $("childSwitcherMenu")?.classList.toggle("hidden");
  });
  document.addEventListener("click", () => {
    $("childSwitcherMenu")?.classList.add("hidden");
  });
  $("pmAddBtn")?.addEventListener("click", () => {
    const errEl = $("pmAddErr");
    if (errEl) errEl.textContent = "";
    const name = ($("pmAddName")?.value || "").trim().slice(0, 24);
    const msgs = {
      en: { need: "Please enter a child name above first.", dup: (n) => `A profile named "${n}" already exists.` },
      fr: { need: "Veuillez saisir un prénom ci-dessus.", dup: (n) => `Un profil nommé « ${n} » existe déjà.` },
      de: { need: "Bitte gib oben zuerst einen Namen ein.", dup: (n) => `Ein Profil mit dem Namen „${n}“ existiert bereits.` },
      es: { need: "Introduce primero un nombre arriba.", dup: (n) => `Ya existe un perfil llamado "${n}".` },
    }[state.lang] || { need: "Please enter a child name above first.", dup: (n) => `A profile named "${n}" already exists.` };
    if (!name) {
      if (errEl) errEl.textContent = msgs.need;
      $("pmAddName")?.focus();
      return;
    }
    const isDup = state.progress.children.some((c) => String(c.name || "").trim().toLowerCase() === name.toLowerCase());
    if (isDup) {
      if (errEl) errEl.textContent = msgs.dup(name);
      $("pmAddName")?.focus();
      return;
    }
    const lim = state.progress.limits || { max_children: 1 };
    const maxCh = Number(lim.max_children || 1);
    if (state.progress.children.length >= maxCh) {
      const planUp = String(state.progress.plan || "free").toUpperCase();
      alert(`Your ${planUp} plan supports up to ${maxCh} child profile(s). Upgrade to RawiNest Plus (€39.99/yr) for up to 3 child profiles!`);
      return;
    }
    const avatar = $("pmAddAvatar")?.value || "👧";
    const ageTier = $("pmAddTier")?.value || "explorer";
    const learningLang = $("pmAddLang")?.value || "bilingual";
    const favTheme = $("pmAddTheme")?.value || "space";
    snapshotActiveChild();
    const id = `child-${Date.now().toString(36)}`;
    state.progress.children.push({
      id, name, avatar, ageTier, learningLang, favTheme,
      avatarCfg: pendingNewAvatarCfg ? { ...pendingNewAvatarCfg } : undefined,
      stars: 0, streak: 1, completed: [], words: [], letters: [], puzzleDone: [], lastRead: null,
    });
    pendingNewAvatarCfg = null;
    state.progress.activeChildId = id;
    if ($("pmAddName")) $("pmAddName").value = "";
    applyActiveChildProfile(true);
  });
}

const WORDS_OF_THE_DAY = [
  { ar: "شَجَرَةٌ", tts: "شَجَرَتُنْ", tr: "shajara", emoji: "🌳", en: "a tree", fr: "un arbre", de: "ein Baum", es: "un árbol" },
  { ar: "نَجْمَةٌ", tts: "نَجْمَتُنْ", tr: "najma", emoji: "⭐", en: "a star", fr: "une étoile", de: "ein Stern", es: "una estrella" },
  { ar: "بَحْرٌ", tts: "بَحْرُنْ", tr: "baḥr", emoji: "🌊", en: "a sea", fr: "la mer", de: "das Meer", es: "el mar" },
  { ar: "سَمَكَةٌ", tts: "سَمَكَتُنْ", tr: "samaka", emoji: "🐟", en: "a fish", fr: "un poisson", de: "ein Fisch", es: "un pez" },
  { ar: "كِتَابٌ", tts: "كِتَابُنْ", tr: "kitāb", emoji: "📖", en: "a book", fr: "un livre", de: "ein Buch", es: "un libro" },
  { ar: "فَرَاشَةٌ", tts: "فَرَاشَتُنْ", tr: "farāsha", emoji: "🦋", en: "a butterfly", fr: "un papillon", de: "ein Schmetterling", es: "una mariposa" },
  { ar: "شَمْسٌ", tts: "شَمْسُنْ", tr: "shams", emoji: "☀️", en: "the sun", fr: "le soleil", de: "die Sonne", es: "el sol" },
  { ar: "وَرْدَةٌ", tts: "وَرْدَتُنْ", tr: "warda", emoji: "🌹", en: "a rose", fr: "une rose", de: "eine Rose", es: "una rosa" },
];

const HOME_MAGIC_I18N = {
  en: {
    lrHead: "📊 My Progress", lrDet: "Details →", lrProg: "Progress",
    lrLet: "Letters", lrWrd: "Words", lrSt: "Stories",
    bravo: (n) => n ? `🏆 Bravo ${n}! Keep exploring!` : "🏆 Great job! Keep exploring!",
    actHead: "✨ What would you like to do?",
    a1: "Read Stories", a1s: "Discover magical adventures",
    a2: "Learn Alphabet", a2s: "Listen, trace & play",
    a3: "Play & Review", a3s: "Grow your Arabic words",
    a4: "Create a Story", a4s: "Invent an adventure with your name",
    wotd: "💡 Word of the Day", wotdMore: "More words →",
  },
  fr: {
    lrHead: "📊 Mon apprentissage", lrDet: "Voir le détail →", lrProg: "Progression",
    lrLet: "Lettres", lrWrd: "Mots", lrSt: "Histoires",
    bravo: (n) => n ? `🏆 Bravo ${n} ! Continue d'explorer !` : "🏆 Bravo ! Continue d'explorer !",
    actHead: "✨ Que veux-tu faire ?",
    a1: "Lire des histoires", a1s: "Découvre de belles aventures",
    a2: "Apprendre l'alphabet", a2s: "Écoute, trace et joue",
    a3: "Jouer & Réviser", a3s: "Enrichis ton vocabulaire arabe",
    a4: "Créer une histoire", a4s: "Invente une aventure avec ton nom",
    wotd: "💡 Mot du jour", wotdMore: "Plus de mots →",
  },
  de: {
    lrHead: "📊 Mein Fortschritt", lrDet: "Details →", lrProg: "Fortschritt",
    lrLet: "Buchstaben", lrWrd: "Wörter", lrSt: "Geschichten",
    bravo: (n) => n ? `🏆 Bravo ${n}! Weiter so!` : "🏆 Super! Weiter entdecken!",
    actHead: "✨ Was möchtest du tun?",
    a1: "Geschichten lesen", a1s: "Entdecke magische Abenteuer",
    a2: "Alphabet lernen", a2s: "Hören, nachfahren & spielen",
    a3: "Spielen & Üben", a3s: "Erweitere deinen Wortschatz",
    a4: "Geschichte erstellen", a4s: "Erfinde dein eigenes Abenteuer",
    wotd: "💡 Wort des Tages", wotdMore: "Mehr Wörter →",
  },
  es: {
    lrHead: "📊 Mi progreso", lrDet: "Ver detalle →", lrProg: "Progreso",
    lrLet: "Letras", lrWrd: "Palabras", lrSt: "Cuentos",
    bravo: (n) => n ? `🏆 ¡Bravo ${n}! ¡Sigue explorando!` : "🏆 ¡Genial! ¡Sigue explorando!",
    actHead: "✨ ¿Qué te gustaría hacer?",
    a1: "Leer cuentos", a1s: "Descubre aventuras mágicas",
    a2: "Aprender el alfabeto", a2s: "Escucha, traza y juega",
    a3: "Jugar y repasar", a3s: "Aprende más palabras en árabe",
    a4: "Crear un cuento", a4s: "Inventa una aventura con tu nombre",
    wotd: "💡 Palabra del día", wotdMore: "Más palabras →",
  },
};

function renderRawiPet() {
  const stars = Math.max(0, Number(state.progress.stars || 0));
  const lang = state.lang || "en";
  const stages = [
    { min: 0,  max: 5,  ico: "🥚", en: "Rawi Egg",        fr: "Œuf Rawi",          de: "Rawi-Ei",         es: "Huevo Rawi" },
    { min: 5,  max: 15, ico: "🐣", en: "Baby Chick",      fr: "Poussin Rawi",      de: "Küken Rawi",      es: "Pollito Rawi" },
    { min: 15, max: 30, ico: "🐤", en: "Happy Bird",      fr: "Oiseau joyeux",     de: "Froher Vogel",    es: "Pajarito feliz" },
    { min: 30, max: 60, ico: "🦜", en: "Story Explorer",  fr: "Oiseau explorateur",de: "Abenteuer-Vogel", es: "Explorador" },
    { min: 60, max: 60, ico: "👑", en: "Golden Rawi!",    fr: "Rawi d'or !",       de: "Goldener Rawi!",  es: "¡Rawi Dorado!" },
  ];
  let cur = stages[0];
  for (const s of stages) { if (stars >= s.min) cur = s; }
  const isMax = cur.min === cur.max;
  const pct = isMax ? 100 : Math.min(100, Math.round(((stars - cur.min) / (cur.max - cur.min)) * 100));
  const left = Math.max(0, cur.max - stars);
  const nextTxt = {
    en: isMax ? "Max level! ✨" : `${left}★ to evolve`,
    fr: isMax ? "Niveau max ! ✨" : `${left}★ pour évoluer`,
    de: isMax ? "Max-Level! ✨" : `${left}★ bis Level-up`,
    es: isMax ? "¡Nivel máx.! ✨" : `${left}★ para crecer`,
  }[lang] || `${left}★ to evolve`;

  if ($("rpEmoji")) $("rpEmoji").textContent = cur.ico;
  if ($("rpName")) $("rpName").textContent = cur[lang] || cur.en;
  if ($("rpNext")) $("rpNext").textContent = nextTxt;
  if ($("rpFill")) $("rpFill").style.width = `${pct}%`;
}

// ---------- SOUND POP MINI-GAME (Arabic Letters & Vowels) ----------
const SP_COLORS = ["#14a098", "#7c5df7", "#ec4899", "#f59e0b", "#3b82f6", "#10b981", "#f43f5e"];
let spState = { mode: "letters", round: 0, total: 5, score: 0, answer: null, locked: false };

function spCopy() {
  return {
    en: {
      title: "🫧 Sound Pop Game", sub: "Listen to the Arabic sound and pop the matching bubble!",
      letters: "Letters", vowels: "Vowels", play: "🎮 Play", replay: "🔊 Hear Again",
      round: (r, t) => `Round ${r} / ${t}`,
      nice: "🎉 Pop! Great listening!",
      tryAgain: "Oops! Listen again and try another bubble!",
      done: (sc, t) => `🏆 Amazing! You popped ${sc}/${t} — +1 Star earned!`,
      again: "🔄 Play Again",
    },
    fr: {
      title: "🫧 Jeu des bulles sonores", sub: "Écoute le son arabe et éclate la bonne bulle !",
      letters: "Lettres", vowels: "Voyelles", play: "🎮 Jouer", replay: "🔊 Réécouter",
      round: (r, t) => `Tour ${r} / ${t}`,
      nice: "🎉 Bravo ! Bien écouté !",
      tryAgain: "Presque ! Réécoute et essaie une autre bulle !",
      done: (sc, t) => `🏆 Super ! ${sc}/${t} réussis — +1 étoile gagnée !`,
      again: "🔄 Rejouer",
    },
    de: {
      title: "🫧 Laut-Blasen-Spiel", sub: "Höre den arabischen Laut und lass die richtige Blase platzen!",
      letters: "Buchstaben", vowels: "Vokale", play: "🎮 Spielen", replay: "🔊 Nochmal",
      round: (r, t) => `Runde ${r} / ${t}`,
      nice: "🎉 Super gehört!",
      tryAgain: "Fast! Hör nochmal hin und versuche eine andere Blase!",
      done: (sc, t) => `🏆 Klasse! ${sc}/${t} richtig — +1 Stern verdient!`,
      again: "🔄 Nochmal spielen",
    },
    es: {
      title: "🫧 Juego de burbujas", sub: "¡Escucha el sonido árabe y explota la burbuja correcta!",
      letters: "Letras", vowels: "Vocales", play: "🎮 Jugar", replay: "🔊 Escuchar",
      round: (r, t) => `Ronda ${r} / ${t}`,
      nice: "🎉 ¡Genial! ¡Buen oído!",
      tryAgain: "¡Casi! Escucha otra vez y prueba otra burbuja.",
      done: (sc, t) => `🏆 ¡Increíble! ${sc}/${t} — ¡+1 estrella ganada!`,
      again: "🔄 Jugar de nuevo",
    },
  }[state.lang] || {
    title: "🫧 Sound Pop Game", sub: "Listen to the Arabic sound and pop the matching bubble!",
    letters: "Letters", vowels: "Vowels", play: "🎮 Play", replay: "🔊 Hear Again",
    round: (r, t) => `Round ${r} / ${t}`,
    nice: "🎉 Pop! Great listening!",
    tryAgain: "Oops! Listen again and try another bubble!",
    done: (sc, t) => `🏆 Amazing! You popped ${sc}/${t} — +1 Star earned!`,
    again: "🔄 Play Again",
  };
}

function spApplyLocale() {
  const c = spCopy();
  if ($("spTitle")) $("spTitle").textContent = c.title;
  if ($("spSub")) $("spSub").textContent = c.sub;
  if ($("spModeLetters")) $("spModeLetters").textContent = c.letters;
  if ($("spModeVowels")) $("spModeVowels").textContent = c.vowels;
  if ($("spReplayBtn")) $("spReplayBtn").textContent = c.replay;
  if ($("spStartBtn") && $("spStage")?.classList.contains("hidden")) $("spStartBtn").textContent = c.play;
}

function spPlayTarget(target) {
  if (!target) return;
  if (spState.mode === "letters") {
    playLetterAudio(target.item);
  } else {
    speakArabic(target.tts, "", "syllable");
  }
}

function spPickChoices() {
  if (spState.mode === "letters") {
    const pool = [...ARABIC_ALPHABET].sort(() => Math.random() - 0.5).slice(0, 4);
    return pool.map((item) => ({ key: item.id, label: item.ch, tts: item.tts || item.name, item }));
  }
  const baseItem = ARABIC_ALPHABET[Math.floor(Math.random() * ARABIC_ALPHABET.length)];
  const v = getLetterVowels(baseItem);
  const allForms = [...(v.short || []), ...(v.long || []), ...(v.tanween || [])];
  const picked = [...allForms].sort(() => Math.random() - 0.5).slice(0, 4);
  return picked.map((f, i) => ({ key: `${baseItem.id}-${i}-${f.text}`, label: f.text, tts: f.tts, item: baseItem }));
}

function spNextRound() {
  const c = spCopy();
  if (spState.round >= spState.total) {
    state.progress.stars = (state.progress.stars || 0) + 1;
    saveProgress();
    updateStats();
    renderRawiPet();
    if ($("spFeedback")) $("spFeedback").textContent = c.done(spState.score, spState.total);
    if ($("spBubbles")) $("spBubbles").innerHTML = "";
    if ($("spStartBtn")) $("spStartBtn").textContent = c.again;
    return;
  }
  spState.round += 1;
  spState.locked = false;
  const choices = spPickChoices();
  spState.answer = choices[Math.floor(Math.random() * choices.length)];
  if ($("spRound")) $("spRound").textContent = c.round(spState.round, spState.total);
  if ($("spScore")) $("spScore").textContent = `⭐ ${spState.score}`;
  if ($("spFeedback")) $("spFeedback").textContent = "";

  const wrap = $("spBubbles");
  if (wrap) {
    wrap.innerHTML = "";
    const colors = [...SP_COLORS].sort(() => Math.random() - 0.5);
    choices.forEach((ch, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sp-bubble";
      btn.style.background = colors[idx % colors.length];
      btn.textContent = ch.label;
      btn.addEventListener("click", () => {
        if (spState.locked) return;
        if (ch.key === spState.answer.key) {
          spState.locked = true;
          spState.score += 1;
          btn.classList.add("correct");
          if ($("spScore")) $("spScore").textContent = `⭐ ${spState.score}`;
          if ($("spFeedback")) $("spFeedback").textContent = c.nice;
          setTimeout(spNextRound, 950);
        } else {
          btn.classList.add("wrong");
          if ($("spFeedback")) $("spFeedback").textContent = c.tryAgain;
          setTimeout(() => btn.classList.remove("wrong"), 360);
          spPlayTarget(spState.answer);
        }
      });
      wrap.appendChild(btn);
    });
  }
  spPlayTarget(spState.answer);
}

document.querySelectorAll(".sp-mode").forEach((btn) => {
  btn.addEventListener("click", () => {
    spState.mode = btn.dataset.spMode || "letters";
    document.querySelectorAll(".sp-mode").forEach((b) => b.classList.toggle("active", b === btn));
    if (!$("spStage")?.classList.contains("hidden")) {
      spState.round = 0;
      spState.score = 0;
      spNextRound();
    }
  });
});

$("spStartBtn")?.addEventListener("click", () => {
  $("spStage")?.classList.remove("hidden");
  spState.round = 0;
  spState.score = 0;
  spNextRound();
});

$("spReplayBtn")?.addEventListener("click", () => spPlayTarget(spState.answer));

function renderQuestAndStickers(lettersCnt, wordsCnt, storiesCnt) {
  const lang = state.lang || "en";
  const streak = Math.max(1, Number(state.progress.streak || 1));
  const puzzlesCnt = Array.isArray(state.progress.puzzleDone) ? state.progress.puzzleDone.length : 0;
  const isNav = state.tier === "navigator";

  const copy = {
    en: {
      qTitle: "🎯 Today’s Adventure",
      qSub: "Finish 3 quick steps to earn stars and stickers!",
      qDoneAll: "🎉 Quest Complete!",
      s1: isNav ? "Review a Word" : "Learn a Letter",
      s1s: isNav ? "1 min · My Words" : "1 min · Arabic Letters",
      s2: "Read a Story",
      s2s: "5 min · With audio",
      s3: "Play Word Game",
      s3s: "1 min · Fun practice",
      stTitle: "🏆 My Sticker Album",
      stSub: "Read, listen & learn letters to unlock every sticker!",
      unlocked: "✅ Earned",
      stickers: [
        { ico: "🌱", name: "First Letter", goal: "1 letter", ok: lettersCnt >= 1 },
        { ico: "📖", name: "First Story", goal: "1 story", ok: storiesCnt >= 1 },
        { ico: "⭐", name: "Word Collector", goal: "5 words", ok: wordsCnt >= 5 },
        { ico: "🔥", name: "3-Day Streak", goal: "3 days", ok: streak >= 3 },
        { ico: "🚀", name: "Story Hero", goal: "3 stories", ok: storiesCnt >= 3 },
        { ico: "👑", name: "Alphabet Master", goal: "28 letters", ok: lettersCnt >= 28 },
      ],
    },
    fr: {
      qTitle: "🎯 L’aventure du jour",
      qSub: "Termine 3 étapes rapides pour gagner étoiles et stickers !",
      qDoneAll: "🎉 Mission accomplie !",
      s1: isNav ? "Réviser un mot" : "Découvrir une lettre",
      s1s: isNav ? "1 min · Mes mots" : "1 min · Lettres arabes",
      s2: "Lire une histoire",
      s2s: "5 min · Avec audio",
      s3: "Jeu de mots",
      s3s: "1 min · Pratique ludique",
      stTitle: "🏆 Mon album de stickers",
      stSub: "Lis, écoute et apprends des lettres pour tout débloquer !",
      unlocked: "✅ Gagné",
      stickers: [
        { ico: "🌱", name: "1re lettre", goal: "1 lettre", ok: lettersCnt >= 1 },
        { ico: "📖", name: "1re histoire", goal: "1 histoire", ok: storiesCnt >= 1 },
        { ico: "⭐", name: "Collectionneur", goal: "5 mots", ok: wordsCnt >= 5 },
        { ico: "🔥", name: "Série 3 jours", goal: "3 jours", ok: streak >= 3 },
        { ico: "🚀", name: "Héros du récit", goal: "3 histoires", ok: storiesCnt >= 3 },
        { ico: "👑", name: "Maître ABC", goal: "28 lettres", ok: lettersCnt >= 28 },
      ],
    },
    de: {
      qTitle: "🎯 Heutiges Abenteuer",
      qSub: "Schaffe 3 kurze Schritte für Sterne und Sticker!",
      qDoneAll: "🎉 Quest geschafft!",
      s1: isNav ? "Wort üben" : "Buchstabe lernen",
      s1s: isNav ? "1 Min · Meine Wörter" : "1 Min · Arabisches ABC",
      s2: "Geschichte lesen",
      s2s: "5 Min · Mit Audio",
      s3: "Wortspiel",
      s3s: "1 Min · Spielerisch üben",
      stTitle: "🏆 Mein Sticker-Album",
      stSub: "Lies, höre und lerne, um alle Sticker freizuschalten!",
      unlocked: "✅ Erhalten",
      stickers: [
        { ico: "🌱", name: "Erster Buchst.", goal: "1 Buchstabe", ok: lettersCnt >= 1 },
        { ico: "📖", name: "Erste Geschichte", goal: "1 Geschichte", ok: storiesCnt >= 1 },
        { ico: "⭐", name: "Wortsammler", goal: "5 Wörter", ok: wordsCnt >= 5 },
        { ico: "🔥", name: "3-Tage-Serie", goal: "3 Tage", ok: streak >= 3 },
        { ico: "🚀", name: "Lese-Held", goal: "3 Geschichten", ok: storiesCnt >= 3 },
        { ico: "👑", name: "ABC-Meister", goal: "28 Buchstaben", ok: lettersCnt >= 28 },
      ],
    },
    es: {
      qTitle: "🎯 Aventura de hoy",
      qSub: "¡Completa 3 pasos rápidos para ganar estrellas y pegatinas!",
      qDoneAll: "🎉 ¡Misión completa!",
      s1: isNav ? "Repasar palabra" : "Aprender letra",
      s1s: isNav ? "1 min · Mis palabras" : "1 min · Letras árabes",
      s2: "Leer un cuento",
      s2s: "5 min · Con audio",
      s3: "Juego de palabras",
      s3s: "1 min · Práctica divertida",
      stTitle: "🏆 Mi álbum de pegatinas",
      stSub: "¡Lee, escucha y aprende letras para desbloquearlas todas!",
      unlocked: "✅ Ganada",
      stickers: [
        { ico: "🌱", name: "1.ª letra", goal: "1 letra", ok: lettersCnt >= 1 },
        { ico: "📖", name: "1.er cuento", goal: "1 cuento", ok: storiesCnt >= 1 },
        { ico: "⭐", name: "Coleccionista", goal: "5 palabras", ok: wordsCnt >= 5 },
        { ico: "🔥", name: "Racha 3 días", goal: "3 días", ok: streak >= 3 },
        { ico: "🚀", name: "Héroe lector", goal: "3 cuentos", ok: storiesCnt >= 3 },
        { ico: "👑", name: "Maestro ABC", goal: "28 letras", ok: lettersCnt >= 28 },
      ],
    },
  }[lang] || null;
  if (!copy) return;

  const qTitleEl = $("questTitle"); if (qTitleEl) qTitleEl.textContent = copy.qTitle;
  const qSubEl = $("questSub"); if (qSubEl) qSubEl.textContent = copy.qSub;
  const qSteps = [
    { label: copy.s1, sub: copy.s1s, ok: isNav ? wordsCnt >= 1 : lettersCnt >= 1, go: () => $(isNav ? "navWords" : "navAlphabet")?.click() },
    { label: copy.s2, sub: copy.s2s, ok: storiesCnt >= 1, go: () => $("resumeStoryBtn")?.click() },
    { label: copy.s3, sub: copy.s3s, ok: puzzlesCnt >= 1 || wordsCnt >= 3, go: () => $("navWords")?.click() },
  ];
  const doneCnt = qSteps.filter((x) => x.ok).length;
  const qBadge = $("questBadge");
  if (qBadge) {
    qBadge.textContent = doneCnt === 3 ? copy.qDoneAll : `${doneCnt} / 3`;
    qBadge.classList.toggle("done", doneCnt === 3);
  }
  const qWrap = $("questSteps");
  if (qWrap) {
    qWrap.innerHTML = "";
    qSteps.forEach((st, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quest-step" + (st.ok ? " done" : "");
      btn.innerHTML = `<span class="qs-num">${st.ok ? "✓" : i + 1}</span><span class="qs-body"><strong>${st.label}</strong><small>${st.sub}</small></span>`;
      btn.addEventListener("click", st.go);
      qWrap.appendChild(btn);
    });
  }

  const stTitleEl = $("stickerTitle"); if (stTitleEl) stTitleEl.textContent = copy.stTitle;
  const stSubEl = $("stickerSub"); if (stSubEl) stSubEl.textContent = copy.stSub;
  const browseLbl = { en: "📚 Browse All Stories →", fr: "📚 Voir toutes les histoires →", de: "📚 Alle Geschichten ansehen →", es: "📚 Ver todos los cuentos →" }[lang] || "📚 Browse All Stories →";
  if ($("homeBrowseBtn")) $("homeBrowseBtn").textContent = browseLbl;
  const earnedCnt = copy.stickers.filter((s) => s.ok).length;
  const stBadge = $("stickerBadge");
  if (stBadge) stBadge.textContent = `${earnedCnt} / ${copy.stickers.length}`;
  const stGrid = $("stickerGrid");
  if (stGrid) {
    stGrid.innerHTML = "";
    copy.stickers.forEach((s) => {
      const div = document.createElement("div");
      div.className = "sticker-item" + (s.ok ? " earned" : "");
      div.innerHTML = `<span class="st-ico">${s.ico}</span><span class="st-name">${s.name}</span><span class="st-goal">${s.ok ? copy.unlocked : s.goal}</span>`;
      stGrid.appendChild(div);
    });
  }
}

function renderMagicHome() {
  const lang = state.lang || "en";
  const m = HOME_MAGIC_I18N[lang] || HOME_MAGIC_I18N.en;
  const setTxt = (id, val) => { const el = $(id); if (el) el.textContent = val; };
  setTxt("lrHeading", m.lrHead);
  setTxt("lrDetailsBtn", m.lrDet);
  setTxt("lrProgLbl", m.lrProg);
  setTxt("lrLettersLbl", m.lrLet);
  setTxt("lrWordsLbl", m.lrWrd);
  setTxt("lrStoriesLbl", m.lrSt);
  setTxt("actHeading", m.actHead);
  setTxt("actReadTitle", m.a1); setTxt("actReadSub", m.a1s);
  setTxt("actAlphaTitle", m.a2); setTxt("actAlphaSub", m.a2s);
  setTxt("actPlayTitle", m.a3); setTxt("actPlaySub", m.a3s);
  setTxt("actCreateTitle", m.a4); setTxt("actCreateSub", m.a4s);
  setTxt("wotdBadge", m.wotd);
  setTxt("wotdMoreBtn", m.wotdMore);

  // Hide Learn Alphabet card for Navigator (10-14)
  $("actAlphaBtn")?.classList.toggle("hidden", state.tier === "navigator");

  // Live data-driven progress ring (letters 50% + stories 25% + words 25%)
  const lettersCnt = getLearnedLetters().length;
  const wordsCnt = (state.progress.words || []).length;
  const storiesCnt = (state.progress.completed || []).length;
  const score = Math.min(100, Math.round((lettersCnt / 28) * 50 + Math.min(1, storiesCnt / 4) * 25 + Math.min(1, wordsCnt / 12) * 25));
  setTxt("lrPct", `${score}%`);
  setTxt("lrLetters", `${lettersCnt}/28`);
  setTxt("lrWords", String(wordsCnt));
  setTxt("lrStories", String(storiesCnt));
  setTxt("lrBravo", m.bravo((state.progress.childName || "").trim()));

  // Daily 3-Step Quest & Collectible Sticker Album
  if (typeof renderQuestAndStickers === "function") {
    renderQuestAndStickers(lettersCnt, wordsCnt, storiesCnt);
  }
  if (typeof renderRawiPet === "function") {
    renderRawiPet();
  }
  const circle = $("lrCircle");
  if (circle) {
    const circumference = 251.2;
    circle.style.strokeDashoffset = String(circumference - (score / 100) * circumference);
  }

  // Word of the Day (rotates daily)
  const dayIdx = Math.floor(Date.now() / 86400000) % WORDS_OF_THE_DAY.length;
  const w = WORDS_OF_THE_DAY[dayIdx];
  setTxt("wotdAr", w.ar);
  setTxt("wotdTrans", `(${w.tr})`);
  setTxt("wotdMeaning", w[lang] || w.en);
  setTxt("wotdEmoji", w.emoji);
  const listenBtn = $("wotdListenBtn");
  if (listenBtn) listenBtn.onclick = () => speakArabic(w.tts || w.ar, "", "word");
}

function bindMagicHomeHandlers() {
  $("actReadBtn")?.addEventListener("click", () => $("librarySection")?.scrollIntoView({ behavior: "smooth" }));
  $("actAlphaBtn")?.addEventListener("click", () => $("navAlphabet")?.click());
  $("actPlayBtn")?.addEventListener("click", () => {
    $("navWords")?.click();
    if (typeof setWordsMode === "function") setWordsMode("listen");
  });
  $("actCreateBtn")?.addEventListener("click", () => $("openCreateBtn")?.click());
  $("lrDetailsBtn")?.addEventListener("click", () => openParentModal());
  $("wotdMoreBtn")?.addEventListener("click", () => $("navWords")?.click());
}

function saveProgress() {
  snapshotActiveChild();
  localStorage.setItem("rawinest_progress", JSON.stringify(state.progress));
  syncProgressToCloud(false);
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

let karaokeRaf = null;

function clearKaraokeHighlights() {
  if (karaokeRaf) { cancelAnimationFrame(karaokeRaf); karaokeRaf = null; }
  document.querySelectorAll(".read-word.karaoke-active").forEach((el) => el.classList.remove("karaoke-active"));
}

function normArWord(s) {
  return String(s || "")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\u0621-\u064A0-9A-Za-z]/g, "")
    .trim();
}

function attachKaraokeSync(audio, marks) {
  if (!Array.isArray(marks) || !marks.length) return;
  const wordMarks = marks.filter((m) => m && typeof m.value === "string" && !m.value.trim().startsWith("<"));
  if (!wordMarks.length) return;
  const wordEls = Array.from(document.querySelectorAll("#sceneText .read-word"));
  if (!wordEls.length) return;

  // Map each Polly speech mark cleanly to its DOM word element (no drift on TTS overrides/prefixes)
  const elNorms = wordEls.map((el) => normArWord(el.textContent));
  let ptr = 0;
  const markToEl = wordMarks.map((m, idx) => {
    const mn = normArWord(m.value);
    if (!mn) return Math.min(ptr, wordEls.length - 1);
    for (let j = ptr; j < Math.min(ptr + 4, elNorms.length); j++) {
      if (elNorms[j] && elNorms[j] === mn) {
        ptr = j + 1;
        return j;
      }
    }
    for (let j = ptr; j < Math.min(ptr + 4, elNorms.length); j++) {
      if (elNorms[j] && (elNorms[j].includes(mn) || mn.includes(elNorms[j]))) {
        ptr = j + 1;
        return j;
      }
    }
    // Proportional fallback when a word differs due to tts_overrides (e.g. جَدْدِي vs جَدِّي)
    if (wordMarks.length === wordEls.length) {
      ptr = Math.min(idx + 1, wordEls.length - 1);
      return idx;
    }
    return Math.min(ptr, wordEls.length - 1);
  });

  let lastElIdx = -1;
  const sync = () => {
    // Small lead compensates for speaker output buffer latency so highlight matches the heard word
    const ms = audio.currentTime * 1000 + 45;
    let activeMarkIdx = -1;
    for (let i = 0; i < wordMarks.length; i++) {
      if (wordMarks[i].time <= ms) activeMarkIdx = i;
      else break;
    }
    const targetElIdx = activeMarkIdx >= 0 ? markToEl[activeMarkIdx] : -1;
    if (targetElIdx !== lastElIdx) {
      lastElIdx = targetElIdx;
      wordEls.forEach((el, idx) => el.classList.toggle("karaoke-active", idx === targetElIdx));
    }
    if (!audio.paused && !audio.ended) {
      karaokeRaf = requestAnimationFrame(sync);
    }
  };
  audio.addEventListener("play", () => { karaokeRaf = requestAnimationFrame(sync); });
  audio.addEventListener("timeupdate", sync);
  audio.addEventListener("ratechange", sync);
  audio.addEventListener("seeked", sync);
  audio.addEventListener("ended", clearKaraokeHighlights);
}

async function speakArabic(text, character = "", mode = "story") {
  if (!text) return;
  clearKaraokeHighlights();
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  try {
    const voice = $("voiceSelect") ? $("voiceSelect").value : "Hala";
    const effectiveMode = (mode === "story" && document.body.classList.contains("bedtime-mode")) ? "bedtime" : mode;
    const resp = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice, character, mode: effectiveMode }),
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data.audio_url) {
        const audio = new Audio(data.audio_url);
        audio.playbackRate = state.speed;
        activeAudio = audio;
        if (mode === "story" && !character && Array.isArray(data.marks) && data.marks.length) {
          attachKaraokeSync(audio, data.marks);
        }
        if (mode === "story") trackAppEvent("story_audio_played");
        await new Promise((resolve) => {
          audio.onended = () => { clearKaraokeHighlights(); resolve(); };
          audio.onerror = () => { clearKaraokeHighlights(); resolve(); };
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
  document.querySelectorAll("#mobileBottomNav .mbn-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.target === activeId);
  });
  document.body.classList.toggle("tab-home", activeId === "navHome");
  document.body.classList.toggle("tab-stories", activeId === "navStories");
}

const ARABIC_ALPHABET = [
  { id:"alif", ch: "أ", name: "أَلِف", tts: "أَلِفْ", ipa: "/ʔ/", tip: "Crisp open 'a' sound, like in 'apple'.", latin: "Alif", word: "أَسَدٌ", wordTts: "أَسَدُنْ", emoji: "🦁", color: "#EF4444", tr: { en: "Lion", fr: "Lion", de: "Löwe", es: "León" } },
  { id:"ba", ch: "ب", name: "بَاء", tts: "بَاءْ", ipa: "/b/", tip: "Just like English 'b' in 'ball'.", latin: "Ba", word: "بَطَّةٌ", wordTts: "بَطَّتُنْ", emoji: "🦆", color: "#F97316", tr: { en: "Duck", fr: "Canard", de: "Ente", es: "Pato" } },
  { id:"ta", ch: "ت", name: "تَاء", tts: "تَاءْ", ipa: "/t/", tip: "Soft 't' with tongue behind upper teeth.", latin: "Ta", word: "تُفَّاحَةٌ", wordTts: "تُفَّاحَتُنْ", emoji: "🍎", color: "#EAB308", tr: { en: "Apple", fr: "Pomme", de: "Apfel", es: "Manzana" } },
  { id:"tha", ch: "ث", name: "ثَاء", tts: "ثَاءْ", ipa: "/θ/", tip: "Like 'th' in 'think'.", latin: "Tha", word: "ثَعْلَبٌ", wordTts: "ثَعْلَبُنْ", emoji: "🦊", color: "#84CC16", tr: { en: "Fox", fr: "Renard", de: "Fuchs", es: "Zorro" } },
  { id:"jeem", ch: "ج", name: "جِيم", tts: "جِيمْ", ipa: "/d͡ʒ/", tip: "Like 'j' in 'jam', holding the long 'ee'.", latin: "Jeem", word: "جَمَلٌ", wordTts: "جَمَلُنْ", emoji: "🐪", color: "#22C55E", tr: { en: "Camel", fr: "Chameau", de: "Kamel", es: "Camello" } },
  { id:"ha", ch: "ح", name: "حَاء", tts: "حَاءْ", ipa: "/ħ/", tip: "Warm, breathy 'h' from the middle throat.", latin: "Ha", word: "حِصَانٌ", wordTts: "حِصَانُنْ", emoji: "🐴", color: "#14B8A6", tr: { en: "Horse", fr: "Cheval", de: "Pferd", es: "Caballo" } },
  { id:"kha", ch: "خ", name: "خَاء", tts: "خَاءْ", ipa: "/x/", tip: "Like 'ch' in Scottish 'loch' or German 'Bach'.", latin: "Kha", word: "خَرُوفٌ", wordTts: "خَرُوفُنْ", emoji: "🐑", color: "#06B6D4", tr: { en: "Sheep", fr: "Mouton", de: "Schaf", es: "Oveja" } },
  { id:"dal", ch: "د", name: "دَال", tts: "دَالْ", ipa: "/d/", tip: "Soft 'd' just like in 'door'.", latin: "Dal", word: "دُبٌّ", wordTts: "دُبُّنْ", emoji: "🐻", color: "#3B82F6", tr: { en: "Bear", fr: "Ours", de: "Bär", es: "Oso" } },
  { id:"dhal", ch: "ذ", name: "ذَال", tts: "ذَالْ", ipa: "/ð/", tip: "Voiced 'th' like in 'this'.", latin: "Dhal", word: "ذُرَةٌ", wordTts: "ذُرَتُنْ", emoji: "🌽", color: "#6366F1", tr: { en: "Corn", fr: "Maïs", de: "Mais", es: "Maíz" } },
  { id:"ra", ch: "ر", name: "رَاء", tts: "رَاءْ", ipa: "/r/", tip: "Lightly rolled 'r' like in Spanish 'pero'.", latin: "Ra", word: "رُمَّانٌ", wordTts: "رُمَّانُنْ", emoji: "🫐", color: "#8B5CF6", tr: { en: "Pomegranate", fr: "Grenade", de: "Granatapfel", es: "Granada" } },
  { id:"zay", ch: "ز", name: "زَاي", tts: "زَايْ", ipa: "/z/", tip: "Buzzing 'z' like in 'zebra'.", latin: "Zay", word: "زَرَافَةٌ", wordTts: "زَرَافَتُنْ", emoji: "🦒", color: "#A855F7", tr: { en: "Giraffe", fr: "Girafe", de: "Giraffe", es: "Jirafa" } },
  { id:"sin", ch: "س", name: "سِين", tts: "سِينْ", ipa: "/s/", tip: "Crisp 's' like in 'sun'.", latin: "Seen", word: "سَمَكَةٌ", wordTts: "سَمَكَتُنْ", emoji: "🐟", color: "#D946EF", tr: { en: "Fish", fr: "Poisson", de: "Fisch", es: "Pez" } },
  { id:"shin", ch: "ش", name: "شِين", tts: "شِينْ", ipa: "/ʃ/", tip: "Soft 'sh' like in 'shoe'.", latin: "Sheen", word: "شَمْسٌ", wordTts: "شَمْسُنْ", emoji: "☀️", color: "#EC4899", tr: { en: "Sun", fr: "Soleil", de: "Sonne", es: "Sol" } },
  { id:"sad", ch: "ص", name: "صَاد", tts: "صَادْ", ipa: "/sˤ/", tip: "Deep, heavy 's' with raised tongue back.", latin: "Sad", word: "صَارُوخٌ", wordTts: "صَارُوخُنْ", emoji: "🚀", color: "#F43F5E", tr: { en: "Rocket", fr: "Fusée", de: "Rakete", es: "Cohete" } },
  { id:"dad", ch: "ض", name: "ضَاد", tts: "ضَادْ", ipa: "/dˤ/", tip: "Deep emphatic 'd' against upper molars.", latin: "Dad", word: "ضِفْدَعٌ", wordTts: "ضِفْدَعُنْ", emoji: "🐸", color: "#10B981", tr: { en: "Frog", fr: "Grenouille", de: "Frosch", es: "Rana" } },
  { id:"ta-emph", ch: "ط", name: "طَاء", tts: "طَاءْ", ipa: "/tˤ/", tip: "Deep, heavy 't' rounded in the mouth.", latin: "Ta", word: "طَائِرٌ", wordTts: "طَائِرُنْ", emoji: "🐦", color: "#0EA5E9", tr: { en: "Bird", fr: "Oiseau", de: "Vogel", es: "Pájaro" } },
  { id:"dha-emph", ch: "ظ", name: "ظَاء", tts: "ظَاءْ", ipa: "/ðˤ/", tip: "Deep, heavy 'th' (as in 'this').", latin: "Dha", word: "ظَرْفٌ", wordTts: "ظَرْفُنْ", emoji: "✉️", color: "#64748B", tr: { en: "Envelope", fr: "Enveloppe", de: "Umschlag", es: "Sobre" } },
  { id:"ayn", ch: "ع", name: "عَيْن", tts: "عَيْنْ", ipa: "/ʕ/", tip: "Gentle voiced squeeze deep in the throat.", latin: "Ayn", word: "عِنَبٌ", wordTts: "عِنَبُنْ", emoji: "🍇", color: "#7C3AED", tr: { en: "Grapes", fr: "Raisins", de: "Trauben", es: "Uvas" } },
  { id:"ghayn", ch: "غ", name: "غَيْن", tts: "غَيْنْ", ipa: "/ɣ/", tip: "Voiced throat sound like a soft French 'r'.", latin: "Ghayn", word: "غَيْمَةٌ", wordTts: "غَيْمَتُنْ", emoji: "☁️", color: "#0284C7", tr: { en: "Cloud", fr: "Nuage", de: "Wolke", es: "Nube" } },
  { id:"fa", ch: "ف", name: "فَاء", tts: "فَاءْ", ipa: "/f/", tip: "Just like English 'f' in 'fish'.", latin: "Fa", word: "فِيلٌ", wordTts: "فِيلُنْ", emoji: "🐘", color: "#0D9488", tr: { en: "Elephant", fr: "Éléphant", de: "Elefant", es: "Elefante" } },
  { id:"qaf", ch: "ق", name: "قَاف", tts: "قَافْ", ipa: "/q/", tip: "Deep 'k' from the back throat (pure Fusha 'q', NOT 'g').", latin: "Qaf", word: "قَمَرٌ", wordTts: "قَمَرُنْ", emoji: "🌙", color: "#4F46E5", tr: { en: "Moon", fr: "Lune", de: "Mond", es: "Luna" } },
  { id:"kaf", ch: "ك", name: "كَاف", tts: "كَافْ", ipa: "/k/", tip: "Just like English 'k' in 'kite'.", latin: "Kaf", word: "كِتَابٌ", wordTts: "كِتَابُنْ", emoji: "📖", color: "#EA580C", tr: { en: "Book", fr: "Livre", de: "Buch", es: "Libro" } },
  { id:"lam", ch: "ل", name: "لَام", tts: "لَامْ", ipa: "/l/", tip: "Clear, light 'l' like in 'lemon'.", latin: "Lam", word: "لَيْمُونٌ", wordTts: "لَيْمُونُنْ", emoji: "🍋", color: "#CA8A04", tr: { en: "Lemon", fr: "Citron", de: "Zitrone", es: "Limón" } },
  { id:"mim", ch: "م", name: "مِيم", tts: "مِيمْ", ipa: "/m/", tip: "Just like English 'm' in 'moon'.", latin: "Mim", word: "مَوْزٌ", wordTts: "مَوْزُنْ", emoji: "🍌", color: "#D97706", tr: { en: "Banana", fr: "Banane", de: "Banane", es: "Plátano" } },
  { id:"nun", ch: "ن", name: "نُون", tts: "نُونْ", ipa: "/n/", tip: "Just like English 'n' in 'nest'.", latin: "Nun", word: "نَجْمَةٌ", wordTts: "نَجْمَتُنْ", emoji: "⭐", color: "#DB2777", tr: { en: "Star", fr: "Étoile", de: "Stern", es: "Estrella" } },
  { id:"ha-soft", ch: "هـ", name: "هَاء", tts: "هَاءْ", ipa: "/h/", tip: "Light, soft 'h' like in 'hello'.", latin: "Ha", word: "هِلَالٌ", wordTts: "هِلَالُنْ", emoji: "🌙", color: "#059669", tr: { en: "Crescent", fr: "Croissant", de: "Mondsichel", es: "Media luna" } },
  { id:"waw", ch: "و", name: "وَاو", tts: "وَاوْ", ipa: "/w/", tip: "Like 'w' in 'water' or long 'oo'.", latin: "Waw", word: "وَرْدَةٌ", wordTts: "وَرْدَتُنْ", emoji: "🌹", color: "#E11D48", tr: { en: "Rose", fr: "Rose", de: "Rose", es: "Rosa" } },
  { id:"ya", ch: "ي", name: "يَاء", tts: "يَاءْ", ipa: "/j/", tip: "Like 'y' in 'yes' or long 'ee'.", latin: "Ya", word: "يَدٌ", wordTts: "يَدُنْ", emoji: "✋", color: "#2563EB", tr: { en: "Hand", fr: "Main", de: "Hand", es: "Mano" } },
];

let vpRecorder = null;
let vpChunks = [];
let vpAudioUrl = null;
let vpTimer = null;
let vpSeconds = 0;

function vpCopy() {
  return {
    en: {
      rec: "🎤 Try Saying It",
      stop: (s) => `⏹ Stop (${s}s)`,
      play: "▶ Hear Me",
      hint: "100% private · stays on this device",
      recording: "Listening… say the letter aloud!",
      done: "Great try! Tap ▶ Hear Me to compare!",
      playing: "Playing your voice…",
      noMic: "Microphone not available or permission denied.",
    },
    fr: {
      rec: "🎤 À toi de le dire !",
      stop: (s) => `⏹ Stop (${s}s)`,
      play: "▶ M'écouter",
      hint: "100 % privé · reste sur cet appareil",
      recording: "Écoute… prononce la lettre à voix haute !",
      done: "Bravo ! Touche ▶ M'écouter pour comparer !",
      playing: "Lecture de ta voix…",
      noMic: "Micro indisponible ou permission refusée.",
    },
    de: {
      rec: "🎤 Sprich es nach!",
      stop: (s) => `⏹ Stopp (${s}s)`,
      play: "▶ Anhören",
      hint: "100 % privat · bleibt auf diesem Gerät",
      recording: "Aufnahme… sprich den Buchstaben laut!",
      done: "Super! Tippe ▶ Anhören zum Vergleichen!",
      playing: "Deine Stimme wird abgespielt…",
      noMic: "Mikrofon nicht verfügbar oder nicht erlaubt.",
    },
    es: {
      rec: "🎤 ¡Intenta decirlo!",
      stop: (s) => `⏹ Parar (${s}s)`,
      play: "▶ Escucharme",
      hint: "100 % privado · se queda en este dispositivo",
      recording: "Escuchando… ¡di la letra en voz alta!",
      done: "¡Muy bien! Toca ▶ Escucharme para comparar.",
      playing: "Reproduciendo tu voz…",
      noMic: "Micrófono no disponible o permiso denegado.",
    },
  }[state.lang] || {
    rec: "🎤 Try Saying It",
    stop: (s) => `⏹ Stop (${s}s)`,
    play: "▶ Hear Me",
    hint: "100% private · stays on this device",
    recording: "Listening… say the letter aloud!",
    done: "Great try! Tap ▶ Hear Me to compare!",
    playing: "Playing your voice…",
    noMic: "Microphone not available or permission denied.",
  };
}

function stopVpTimer() {
  if (vpTimer) { clearInterval(vpTimer); vpTimer = null; }
}

function resetLocalVoicePractice() {
  stopVpTimer();
  if (vpRecorder && vpRecorder.state === "recording") {
    try { vpRecorder.stop(); } catch {}
  }
  vpRecorder = null;
  vpChunks = [];
  if (vpAudioUrl) { URL.revokeObjectURL(vpAudioUrl); vpAudioUrl = null; }
  const c = vpCopy();
  const recBtn = $("adRecBtn");
  const playBtn = $("adPlayMeBtn");
  const statusEl = $("adRecStatus");
  if (recBtn) { recBtn.classList.remove("recording"); recBtn.textContent = c.rec; }
  if (playBtn) { playBtn.classList.add("hidden"); playBtn.textContent = c.play; }
  if (statusEl) statusEl.textContent = c.hint;
}

$("adRecBtn")?.addEventListener("click", async () => {
  const c = vpCopy();
  const recBtn = $("adRecBtn");
  const playBtn = $("adPlayMeBtn");
  const statusEl = $("adRecStatus");
  if (!recBtn) return;

  if (vpRecorder && vpRecorder.state === "recording") {
    vpRecorder.stop();
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
    if (statusEl) statusEl.textContent = c.noMic;
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    vpChunks = [];
    vpSeconds = 0;
    const rec = new MediaRecorder(stream);
    vpRecorder = rec;
    rec.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) vpChunks.push(ev.data); };
    rec.onstop = () => {
      stopVpTimer();
      stream.getTracks().forEach((t) => t.stop());
      recBtn.classList.remove("recording");
      recBtn.textContent = c.rec;
      if (vpChunks.length) {
        if (vpAudioUrl) URL.revokeObjectURL(vpAudioUrl);
        vpAudioUrl = URL.createObjectURL(new Blob(vpChunks, { type: rec.mimeType || "audio/webm" }));
        if (playBtn) { playBtn.classList.remove("hidden"); playBtn.textContent = c.play; }
        if (statusEl) statusEl.textContent = c.done;
      } else {
        if (statusEl) statusEl.textContent = c.hint;
      }
    };
    rec.start();
    recBtn.classList.add("recording");
    recBtn.textContent = c.stop(5);
    if (statusEl) statusEl.textContent = c.recording;
    vpTimer = setInterval(() => {
      vpSeconds += 1;
      const left = Math.max(0, 5 - vpSeconds);
      recBtn.textContent = c.stop(left);
      if (left <= 0 && rec.state === "recording") {
        rec.stop();
      }
    }, 1000);
  } catch {
    if (statusEl) statusEl.textContent = c.noMic;
  }
});

$("adPlayMeBtn")?.addEventListener("click", () => {
  if (!vpAudioUrl) return;
  const c = vpCopy();
  const statusEl = $("adRecStatus");
  if (activeAudio) { activeAudio.pause(); activeAudio = null; }
  const audio = new Audio(vpAudioUrl);
  activeAudio = audio;
  if (statusEl) statusEl.textContent = c.playing;
  audio.onended = () => { if (statusEl) statusEl.textContent = c.done; };
  audio.play().catch(() => { if (statusEl) statusEl.textContent = c.done; });
});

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
        { text: "أَ", tts: "أَ", name: "فَتْحَة · a" },
        { text: "أُ", tts: "أُ", name: "ضَمَّة · u" },
        { text: "إِ", tts: "إِ", name: "كَسْرَة · i" },
      ],
      long: [
        { text: "آ", tts: "آ", name: "مَدّ أ · ā" },
        { text: "أُو", tts: "أُو", name: "مَدّ و · ū" },
        { text: "إِي", tts: "إِي", name: "مَدّ ي · ī" },
      ],
      tanween: [
        { text: "أً", tts: "أَنْ", name: "تَنْوِين فَتْح · an" },
        { text: "أٌ", tts: "أُنْ", name: "تَنْوِين ضَمّ · un" },
        { text: "إٍ", tts: "إِنْ", name: "تَنْوِين كَسْر · in" },
      ],
    };
  }
  const base = (item.ch || "").replace(/\u0640/g, "");
  return {
    short: [
      { text: `${base}\u064E`, tts: `${base}\u064E`, name: "فَتْحَة · a" },
      { text: `${base}\u064F`, tts: `${base}\u064F`, name: "ضَمَّة · u" },
      { text: `${base}\u0650`, tts: `${base}\u0650`, name: "كَسْرَة · i" },
    ],
    long: [
      { text: `${base}\u064Eا`, tts: `${base}\u064Eا`, name: "مَدّ أ · ā" },
      { text: `${base}\u064Fو`, tts: `${base}\u064Fو`, name: "مَدّ و · ū" },
      { text: `${base}\u0650ي`, tts: `${base}\u0650ي`, name: "مَدّ ي · ī" },
    ],
    tanween: [
      { text: `${base}\u064Bا`, tts: `${base}\u064Eنْ`, name: "تَنْوِين فَتْح · an" },
      { text: `${base}\u064C`, tts: `${base}\u064Fنْ`, name: "تَنْوِين ضَمّ · un" },
      { text: `${base}\u064D`, tts: `${base}\u0650نْ`, name: "تَنْوِين كَسْر · in" },
    ],
  };
}

function renderVowelPill(container, forms, accentColor) {
  if (!container) return;
  container.innerHTML = "";
  forms.forEach((f) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ad-vowel-btn";
    btn.innerHTML = `<span class="av-glyph" dir="rtl">${f.text}</span><span class="av-name">${f.name || ""}</span>`;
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

const LETTER_TIPS_I18N = {
  alif: { fr: "Un son « a » ouvert et clair, comme dans « arbre ».", de: "Ein klares, offenes „a“, wie in „Apfel“.", es: "Una «a» abierta y clara, como en «árbol»." },
  ba: { fr: "Comme le « b » français dans « ballon ».", de: "Wie das deutsche „b“ in „Ball“.", es: "Como la «b» en «barco»." },
  ta: { fr: "Un « t » doux avec la langue derrière les dents.", de: "Weiches „t“ mit der Zunge hinter den Zähnen.", es: "Una «t» suave con la lengua tras los dientes." },
  tha: { fr: "Comme le « th » anglais dans « think ».", de: "Wie das englische „th“ in „think“.", es: "Como la «z» española en «zapato»." },
  jeem: { fr: "Comme le « dj » doux dans « djembé ».", de: "Wie das „dsch“ in „Dschungel“.", es: "Como la «y» fuerte o «j» inglesa en «jam»." },
  ha: { fr: "Un « h » soufflé et chaleureux venu du milieu de la gorge.", de: "Ein warmes, gehauchtes „h“ aus dem Hals.", es: "Una «h» aspirada suave desde la garganta." },
  kha: { fr: "Comme la « jota » espagnole ou le « ch » allemand dans « Bach ».", de: "Wie das „ch“ in „Bach“.", es: "Como la «j» en «jardín»." },
  dal: { fr: "Un « d » doux comme dans « domino ».", de: "Weiches „d“ wie in „Dach“.", es: "Una «d» suave como en «dado»." },
  dhal: { fr: "Comme le « th » anglais doux dans « this ».", de: "Wie das stimmhafte englische „th“ in „this“.", es: "Como la «d» suave entre vocales en «nada»." },
  ra: { fr: "Un « r » légèrement roulé comme en espagnol dans « pero ».", de: "Leicht gerolltes „r“ wie im spanischen „pero“.", es: "Una «r» suave como en «pero»." },
  zay: { fr: "Un « z » vibrant comme dans « zèbre ».", de: "Summendes „s“ wie in „Sonne“ oder englisches „z“.", es: "Una «z» vibrante como en inglés «zebra»." },
  sin: { fr: "Un « s » clair et net comme dans « soleil ».", de: "Klares „s“ wie in „Fluss“.", es: "Una «s» clara como en «sol»." },
  shin: { fr: "Un « ch » doux comme dans « chat ».", de: "Weiches „sch“ wie in „Schule“.", es: "Como «sh» en inglés «shoe»." },
  sad: { fr: "Un « s » profond et grave avec l'arrière de la langue levé.", de: "Tiefes, dunkles „s“.", es: "Una «s» profunda y grave." },
  dad: { fr: "Un « d » profond et appuyé contre les molaires supérieures.", de: "Tiefes, dunkles „d“.", es: "Una «d» profunda y enfática." },
  "ta-emph": { fr: "Un « t » profond et arrondi dans la bouche.", de: "Tiefes, dunkles „t“.", es: "Una «t» profunda y redondeada." },
  "dha-emph": { fr: "Un « th » doux anglais mais grave et profond.", de: "Tiefes, stimmhaftes „th“.", es: "Una «d» interdental profunda y grave." },
  ayn: { fr: "Un son de gorge doux et sonore, typique de l'arabe.", de: "Sanfter, stimmhafter Laut tief aus dem Hals.", es: "Sonido suave y sonoro desde el fondo de la garganta." },
  ghayn: { fr: "Comme un « r » français doux dans la gorge.", de: "Wie das deutsche Zäpfchen-„r“ in „rot“.", es: "Como una «r» francesa suave en la garganta." },
  fa: { fr: "Comme le « f » français dans « fleur ».", de: "Wie das deutsche „f“ in „Fisch“.", es: "Como la «f» en «flor»." },
  qaf: { fr: "Un « k » profond venu du fond de la gorge (pas un « g »).", de: "Tiefes „k“ weit hinten im Hals (kein „g“).", es: "Una «k» profunda desde la garganta (no «g»)." },
  kaf: { fr: "Comme le « k » dans « kiwi ».", de: "Wie das „k“ in „Kind“.", es: "Como la «k» en «kilo»." },
  lam: { fr: "Un « l » clair et léger comme dans « lune ».", de: "Helles „l“ wie in „Lampe“.", es: "Una «l» clara como en «luna»." },
  mim: { fr: "Comme le « m » dans « maison ».", de: "Wie das „m“ in „Mond“.", es: "Como la «m» en «mano»." },
  nun: { fr: "Comme le « n » dans « nuage ».", de: "Wie das „n“ in „Nacht“.", es: "Como la «n» en «nube»." },
  "ha-soft": { fr: "Un « h » léger et doux comme en anglais dans « hello ».", de: "Leichtes „h“ wie in „Haus“.", es: "Una «h» ligera y suave como en inglés «hello»." },
  waw: { fr: "Comme « w » dans « kiwi » ou un long « ou ».", de: "Wie englisches „w“ oder langes „u“.", es: "Como la «w» en «water» o una «u» larga." },
  ya: { fr: "Comme « y » dans « yaourt » ou un long « i ».", de: "Wie „j“ in „ja“ oder langes „i“.", es: "Como la «y» en «yo» o una «i» larga." },
};

function updateDiscoveryPanel(item, autoSpeak = false) {
  const learned = getLearnedLetters();
  const isLearned = learned.includes(item.ch);
  $("adGlyph").textContent = item.ch;
  $("adGlyph").style.color = item.color;
  $("adName").textContent = `${item.name} · ${item.latin} ${item.ipa ? `(${item.ipa})` : ""}`;
  $("adStatePill").textContent = isLearned ? appT().adStateDone : appT().adStateNew;
  if ($("adTip")) {
    $("adTip").textContent = LETTER_TIPS_I18N[item.id]?.[state.lang] || item.tip || "";
  }
  const vowels = getLetterVowels(item);
  renderVowelPill($("adShortVowels"), vowels.short, item.color);
  renderVowelPill($("adLongVowels"), vowels.long, item.color);
  renderVowelPill($("adTanweenVowels"), vowels.tanween, item.color);
  $("adWordAr").textContent = item.word;
  $("adEmoji").textContent = item.emoji;
  $("adTranslations").innerHTML = ["en", "fr", "de", "es"]
    .map((c) => `<div class="tr-pill"><strong>${c.toUpperCase()}</strong>: ${item.tr[c]}</div>`)
    .join("");
  $("adMarkBtn").textContent = isLearned ? appT().adMarked : appT().adMark;

  $("adListenBtn").onclick = () => playLetterAudio(item);
  $("adListenWordBtn").onclick = () => speakArabic(item.wordTts || item.word, "", "word");
  if (typeof resetLocalVoicePractice === "function") resetLocalVoicePractice();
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

let selectedAlphaUnit = -1; // -1 = all 28 letters

function renderAlphaUnitPath(learned) {
  const pathEl = $("alphaUnitPath");
  if (!pathEl) return;
  const lang = state.lang || "en";
  const allLbl = { en: "All 28", fr: "Tous (28)", de: "Alle 28", es: "Todas (28)" }[lang] || "All 28";
  const unitLbl = { en: "Unit", fr: "Étape", de: "Stufe", es: "Unidad" }[lang] || "Unit";

  pathEl.innerHTML = "";
  const allBtn = document.createElement("button");
  allBtn.type = "button";
  allBtn.className = "unit-node" + (selectedAlphaUnit === -1 ? " active" : "");
  allBtn.innerHTML = `<span class="un-top">🌈</span><span class="un-ar" dir="ltr">${allLbl}</span><span class="un-prog">${learned.length}/28</span>`;
  allBtn.addEventListener("click", () => {
    selectedAlphaUnit = -1;
    renderAlphabet();
  });
  pathEl.appendChild(allBtn);

  for (let u = 0; u < 7; u++) {
    const slice = ARABIC_ALPHABET.slice(u * 4, u * 4 + 4);
    const doneCnt = slice.filter((x) => learned.includes(x.ch)).length;
    const isDone = doneCnt === slice.length;
    const preview = slice.map((x) => x.ch.replace(/\u0640/g, "")).join(" ");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "unit-node" + (isDone ? " done" : "") + (selectedAlphaUnit === u ? " active" : "");
    btn.innerHTML = `<span class="un-top">${isDone ? "⭐" : "📍"} ${unitLbl} ${u + 1}</span><span class="un-ar" dir="rtl">${preview}</span><span class="un-prog">${doneCnt}/4</span>`;
    btn.addEventListener("click", () => {
      selectedAlphaUnit = u;
      selectedLetterIdx = u * 4;
      renderAlphabet();
    });
    pathEl.appendChild(btn);
  }
}

function renderAlphabet() {
  const grid = $("alphabetGrid");
  if (!grid) return;
  const learned = getLearnedLetters();
  const pct = Math.round((learned.length / 28) * 100);
  if ($("alphaLearnedCount")) $("alphaLearnedCount").textContent = learned.length;
  if ($("alphaJourneyFill")) $("alphaJourneyFill").style.width = `${pct}%`;
  renderAlphaUnitPath(learned);

  const achievePill = $("alphaAchievePill");
  const achieveHint = $("alphaAchieveHint");
  if (achievePill && achieveHint) {
    const d = appT();
    if (learned.length >= 28) {
      achievePill.textContent = `🏆 ${d.achMaster}`;
      achieveHint.textContent = d.achMasterHint;
    } else if (learned.length >= 14) {
      achievePill.textContent = `🌟 ${d.achHalf}`;
      achieveHint.textContent = d.achHalfHint;
    } else if (learned.length >= 7) {
      achievePill.textContent = `🚀 ${d.achRising}`;
      achieveHint.textContent = d.achRisingHint;
    } else {
      achievePill.textContent = d.achFirst;
      achieveHint.textContent = d.achFirstHint;
    }
  }

  grid.innerHTML = "";
  grid.classList.toggle("unit-focus", selectedAlphaUnit >= 0);
  ARABIC_ALPHABET.forEach((item, idx) => {
    if (selectedAlphaUnit >= 0 && Math.floor(idx / 4) !== selectedAlphaUnit) return;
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
      grid.querySelectorAll(".alpha-tile").forEach((t) => t.classList.remove("selected"));
      btn.classList.add("selected");
      updateDiscoveryPanel(item, true);
    });
    grid.appendChild(btn);
  });

  // Render Prev / Next Unit navigation bar below the 2x2 unit tiles
  let navBar = $("alphaUnitNav");
  if (selectedAlphaUnit >= 0) {
    if (!navBar) {
      navBar = document.createElement("div");
      navBar.id = "alphaUnitNav";
      navBar.className = "alpha-unit-nav";
      grid.parentNode.appendChild(navBar);
    }
    const lang = state.lang || "en";
    const prevLbl = { en: "← Previous Unit", fr: "← Étape préc.", de: "← Vorherige", es: "← Anterior" }[lang] || "← Previous Unit";
    const nextLbl = { en: "Next Unit →", fr: "Étape suiv. →", de: "Nächste →", es: "Siguiente →" }[lang] || "Next Unit →";
    navBar.innerHTML = `
      <button type="button" class="ghost-btn" id="unitPrevBtn" ${selectedAlphaUnit === 0 ? "disabled" : ""}>${prevLbl}</button>
      <button type="button" class="primary-btn" id="unitNextBtn" ${selectedAlphaUnit === 6 ? "disabled" : ""}>${nextLbl}</button>
    `;
    $("unitPrevBtn")?.addEventListener("click", () => {
      if (selectedAlphaUnit > 0) { selectedAlphaUnit -= 1; selectedLetterIdx = selectedAlphaUnit * 4; renderAlphabet(); }
    });
    $("unitNextBtn")?.addEventListener("click", () => {
      if (selectedAlphaUnit < 6) { selectedAlphaUnit += 1; selectedLetterIdx = selectedAlphaUnit * 4; renderAlphabet(); }
    });
  } else if (navBar) {
    navBar.remove();
  }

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
  document.body.classList.toggle("in-reader", viewId === "readerView");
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

const APP_I18N = {
  en: {
    brandSub: "Read · Listen · Grow",
    navHome: "Home", navStories: "My Stories", navWords: "My Words",
    navAlpha: "Arabic Letters", navCreate: "Create Story", navParent: "Parent Zone",
    statStars: "Stars", statDay: "day", statWords: "Words",
    wordsPreviewTitle: "⭐ My Words", viewAll: "View all →", practiceWords: "🎮 Practice Words",
    exploreHeading: "✨ Explore Stories",
    c1Title: "Magical Tales", c1Sub: "Short stories with gentle audio & pictures",
    c2Title: "Adventure Stories", c2Sub: "Fun stories, choices & new vocabulary",
    c3Title: "Epic Adventures", c3Sub: "Deeper stories, science & big ideas",
    exploreChip: "Explore →",
    allAges: "All Ages", searchPh: "🔍 Search stories...",
    topics: { all: "All", animals: "🦁 Animals", space: "🚀 Space", science: "🔬 Science", football: "⚽ Football", ocean: "🌊 Ocean", heritage: "🏰 Heritage", cooking: "🍳 Cooking", nature: "🌲 Nature" },
    libMeta: (n, d) => `${n} stor${n === 1 ? "y" : "ies"} available · ${d} completed`,
    libEmpty: "No stories match your filter. Try clearing search or picking another topic!",
    alphaSub: "Tap a letter to discover its sound, example word, and trace it!",
    alphaHome: "← Home", alphaJourney: "Your learning journey", alphaLettersUnit: "letters",
    alphaExplore: "Explore the letters", alphaTap: "Tap any letter to discover it",
    adTop: "Let's discover!", adStateNew: "Letter discovery", adStateDone: "✅ Mastered!",
    adWordLabel: "Example word", adListen: "🔊 Listen", adWord: "🔊 Word",
    adTrace: "✏️ Trace the letter", adMark: "✅ Mark as Learned", adMarked: "✅ Learned!",
    adTraceHint: "Trace with mouse or finger:", adClear: "Clear",
    alphaAchTitle: "⭐ Little learner achievements",
    achFirst: "First steps", achRising: "Rising Reader", achHalf: "Halfway Hero", achMaster: "Alphabet Master!",
    achFirstHint: "Keep discovering new letters!",
    achRisingHint: "7+ letters learned — wonderful progress!",
    achHalfHint: "Halfway there! Keep going!",
    achMasterHint: "Amazing! You learned all 28 Arabic letters!",
    backHome: "← Back Home", movieBtn: "🎬 Movie", shareBtn: "🔗 Share", shareCopied: "✅ Link copied!", printPdf: "🖨️ Print / PDF", playCast: "🎭 Play Cast Voices",
    puzzleTitle: "🧩 Word-Match Puzzle", puzzleSub: "Tap an Arabic word, hear it, then tap its matching meaning!",
    puzzleReplay: "🔄 Play Again",
    puzzleProgress: (m, t) => `${m} / ${t} matched`,
    puzzlePickAr: "Tap an Arabic word first! 👉",
    puzzleGood: (m, t) => `✅ Great match! ${m} / ${t} matched`,
    puzzleMiss: "Almost! Try another match.",
    puzzleDoneNew: "🎉 Puzzle complete! +1 Star earned!",
    puzzleDoneAgain: "🎉 Awesome job! You matched every word!",
    pdfToolbar: "RawiNest Keepsake Storybook — ready to print or save as PDF",
    pdfPrintBtn: "🖨️ Print / Save as PDF",
    pdfFor: (n) => `💛 Created especially for ${n}`,
    pdfForGeneric: "💛 Personalized Arabic Storybook",
    pdfPage: (i, t) => `Page ${i} of ${t}`,
    pdfVocabTitle: "📚 My New Arabic Words",
    pdfVocabSub: "Review these words together after reading your story!",
    createModalTitle: "✨ Create Your Story", createModalSub: "Let's create a magical adventure just for you!",
    createStep1: "1. Who is the hero?", createStep2: "2. Choose your adventure",
    createStep3: "3. Story language", createStep4: "4. Story length", createStep5: "5. Storytelling cast",
    compWith: "With:",
    langAr: "📖 Arabic", langEn: "🇬🇧 English", langBi: "🌍 Bilingual",
    lenS: "⚡ Short · 5m", lenM: "📖 Medium · 10m", lenL: "🌟 Long · 15m",
    castSingle: "🎙️ Single Narrator", castFamily: "👨‍👩‍👧‍👦 Family Cast",
    castHelper: "Single Narrator: one voice tells the story · Family Cast: each selected character speaks with their own voice.",
    cancel: "Cancel", generateCta: "✨ Generate My Story",
    genTitle: "Your story is coming to life...",
    genSteps: ["Creating your adventure", "Preparing characters and scenes", "Finding new Arabic vocabulary", "Preparing neural narration"],
    summaryBoxTitle: "✨ Your story will include",
    summaryBoxSub: "Age-appropriate Arabic storytelling, matching illustrations, interactive choices, neural audio narration, and new vocabulary saved to My Words.",
    selectedTag: "Selected",
    navSignOut: "Sign Out",
    bn: { home: "Home", stories: "Stories", create: "Create", words: "Words", letters: "Letters" },
    cmTitle: "⚙️ Customize story",
    cmSub: "Language · Length · Voices · Companion · Lesson",
    cmShow: "Show ▾", cmHide: "Hide ▴",
    subtopicOpt: "Optional sub-topic:",
    chars: { grandpa: "👴 Grandpa", grandma: "👵 Grandma", dad: "👨 Dad", mom: "👩 Mom", child: "🧒 Child" },
    cuCompLbl: "Companion (optional)",
    friends: { "": "None", cat: "🐱 Cat", owl: "🦉 Owl", robot: "🤖 Robot", grandma: "👵 Grandma", grandpa: "👴 Grandpa" },
    cuMoralLbl: "Moral / lesson (optional)",
    morals: { "": "Any", curiosity: "✨ Curiosity", kindness: "💛 Kindness", courage: "🦁 Courage", sharing: "🤝 Sharing", honesty: "💎 Honesty" },
    cuNoteLbl: "Special moment to include (optional)",
    cuNotePh: "e.g. First day of school, visiting Grandma, learning to swim...",
    summaryBadges: ["📖 Age-adapted Arabic", "🎨 Matching art", "🎙️ Neural voices", "📘 Saved vocabulary"],
    sequelTitle: "✨ Loved this adventure?",
    sequelSub: "Create Part 2 with the same hero, world, and learned words!",
    sequelBtn: "✨ Continue Adventure (Part 2)",
  },
  fr: {
    brandSub: "Lire · Écouter · Grandir",
    navHome: "Accueil", navStories: "Mes histoires", navWords: "Mes mots",
    navAlpha: "Lettres arabes", navCreate: "Créer une histoire", navParent: "Espace Parents",
    statStars: "Étoiles", statDay: "jour", statWords: "Mots",
    wordsPreviewTitle: "⭐ Mes mots", viewAll: "Voir tout →", practiceWords: "🎮 Réviser les mots",
    exploreHeading: "✨ Explorer les histoires",
    c1Title: "Contes magiques", c1Sub: "Histoires courtes avec audio doux et images",
    c2Title: "Histoires d'aventure", c2Sub: "Histoires ludiques, choix et vocabulaire",
    c3Title: "Grandes aventures", c3Sub: "Récits riches, sciences et grandes idées",
    exploreChip: "Explorer →",
    allAges: "Tous les âges", searchPh: "🔍 Rechercher une histoire...",
    topics: { all: "Tous", animals: "🦁 Animaux", space: "🚀 Espace", science: "🔬 Sciences", football: "⚽ Football", ocean: "🌊 Océan", heritage: "🏰 Patrimoine", cooking: "🍳 Cuisine", nature: "🌲 Nature" },
    libMeta: (n, d) => `${n} histoire${n === 1 ? "" : "s"} disponible${n === 1 ? "" : "s"} · ${d} terminée${d === 1 ? "" : "s"}`,
    libEmpty: "Aucune histoire ne correspond à votre filtre. Essayez un autre thème !",
    alphaSub: "Touche une lettre pour découvrir son son, un mot et la tracer !",
    alphaHome: "← Accueil", alphaJourney: "Ton parcours d'apprentissage", alphaLettersUnit: "lettres",
    alphaExplore: "Explore les lettres", alphaTap: "Touche une lettre pour la découvrir",
    adTop: "Découvrons !", adStateNew: "Découverte", adStateDone: "✅ Maîtrisée !",
    adWordLabel: "Mot d'exemple", adListen: "🔊 Écouter", adWord: "🔊 Mot",
    adTrace: "✏️ Tracer la lettre", adMark: "✅ Marquer comme apprise", adMarked: "✅ Apprise !",
    adTraceHint: "Trace avec la souris ou le doigt :", adClear: "Effacer",
    alphaAchTitle: "⭐ Succès du petit lecteur",
    achFirst: "Premiers pas", achRising: "Lecteur en herbe", achHalf: "Héros à mi-chemin", achMaster: "Maître de l'alphabet !",
    achFirstHint: "Continue à découvrir de nouvelles lettres !",
    achRisingHint: "7+ lettres apprises — bravo !",
    achHalfHint: "Déjà la moitié ! Continue !",
    achMasterHint: "Incroyable ! Tu as appris les 28 lettres !",
    backHome: "← Accueil", movieBtn: "🎬 Film", shareBtn: "🔗 Partager", shareCopied: "✅ Lien copié !", printPdf: "🖨️ Imprimer / PDF", playCast: "🎭 Voix familiales",
    puzzleTitle: "🧩 Jeu d'association", puzzleSub: "Touche un mot arabe, écoute-le, puis touche sa traduction !",
    puzzleReplay: "🔄 Rejouer",
    puzzleProgress: (m, t) => `${m} / ${t} associés`,
    puzzlePickAr: "Touche d'abord un mot arabe ! 👉",
    puzzleGood: (m, t) => `✅ Bravo ! ${m} / ${t} associés`,
    puzzleMiss: "Presque ! Essaie une autre paire.",
    puzzleDoneNew: "🎉 Jeu terminé ! +1 étoile gagnée !",
    puzzleDoneAgain: "🎉 Super ! Tu as tout associé !",
    pdfToolbar: "Livre-souvenir RawiNest — prêt à imprimer ou enregistrer en PDF",
    pdfPrintBtn: "🖨️ Imprimer / PDF",
    pdfFor: (n) => `💛 Créé spécialement pour ${n}`,
    pdfForGeneric: "💛 Livre d'histoires arabe personnalisé",
    pdfPage: (i, t) => `Page ${i} sur ${t}`,
    pdfVocabTitle: "📚 Mes nouveaux mots arabes",
    pdfVocabSub: "Révisez ces mots ensemble après la lecture !",
    createModalTitle: "✨ Créer une histoire", createModalSub: "Créons une aventure magique rien que pour toi !",
    createStep1: "1. Qui est le héros ?", createStep2: "2. Choisis ton aventure",
    createStep3: "3. Langue de l'histoire", createStep4: "4. Longueur", createStep5: "5. Voix des personnages",
    compWith: "Avec :",
    langAr: "📖 Arabe", langEn: "🇬🇧 Anglais", langBi: "🌍 Bilingue",
    lenS: "⚡ Courte · 5m", lenM: "📖 Moyenne · 10m", lenL: "🌟 Longue · 15m",
    castSingle: "🎙️ Narrateur unique", castFamily: "👨‍👩‍👧‍👦 Voix familiales",
    castHelper: "Narrateur unique : une seule voix · Voix familiales : chaque personnage parle avec sa propre voix.",
    cancel: "Annuler", generateCta: "✨ Générer mon histoire",
    genTitle: "Votre histoire prend vie...",
    genSteps: ["Création de l'aventure", "Préparation des personnages et scènes", "Sélection du vocabulaire arabe", "Préparation de la narration neurale"],
    summaryBoxTitle: "✨ Votre histoire inclura",
    summaryBoxSub: "Un récit arabe adapté à l'âge, illustrations, choix interactifs, narration neurale et vocabulaire enregistré dans Mes mots.",
    selectedTag: "Sélectionné",
    navSignOut: "Déconnexion",
    bn: { home: "Accueil", stories: "Histoires", create: "Créer", words: "Mots", letters: "Lettres" },
    cmTitle: "⚙️ Personnaliser l'histoire",
    cmSub: "Langue · Durée · Voix · Compagnon · Valeur",
    cmShow: "Afficher ▾", cmHide: "Masquer ▴",
    subtopicOpt: "Sous-thème (optionnel) :",
    chars: { grandpa: "👴 Papy", grandma: "👵 Mamie", dad: "👨 Papa", mom: "👩 Maman", child: "🧒 Enfant" },
    cuCompLbl: "Compagnon (optionnel)",
    friends: { "": "Aucun", cat: "🐱 Chat", owl: "🦉 Hibou", robot: "🤖 Robot", grandma: "👵 Mamie", grandpa: "👴 Papy" },
    cuMoralLbl: "Morale / valeur (optionnel)",
    morals: { "": "Libre", curiosity: "✨ Curiosité", kindness: "💛 Gentillesse", courage: "🦁 Courage", sharing: "🤝 Partage", honesty: "💎 Honnêteté" },
    cuNoteLbl: "Moment spécial à inclure (optionnel)",
    cuNotePh: "ex. Rentrée scolaire, visite chez Mamie, apprendre à nager...",
    summaryBadges: ["📖 Arabe adapté à l'âge", "🎨 Illustrations assorties", "🎙️ Voix neurales", "📘 Vocabulaire enregistré"],
    sequelTitle: "✨ Tu as aimé cette aventure ?",
    sequelSub: "Crée la suite (Épisode 2) avec le même héros et les mots appris !",
    sequelBtn: "✨ Continuer l'aventure (Épisode 2)",
  },
  de: {
    brandSub: "Lesen · Hören · Wachsen",
    navHome: "Startseite", navStories: "Meine Geschichten", navWords: "Meine Wörter",
    navAlpha: "Arabische Buchstaben", navCreate: "Geschichte erstellen", navParent: "Elternbereich",
    statStars: "Sterne", statDay: "Tag", statWords: "Wörter",
    wordsPreviewTitle: "⭐ Meine Wörter", viewAll: "Alle ansehen →", practiceWords: "🎮 Wörter üben",
    exploreHeading: "✨ Geschichten entdecken",
    c1Title: "Zauberhafte Geschichten", c1Sub: "Kurze Geschichten mit sanftem Audio & Bildern",
    c2Title: "Abenteuergeschichten", c2Sub: "Spannende Geschichten, Entscheidungen & Wortschatz",
    c3Title: "Große Abenteuer", c3Sub: "Tiefere Geschichten, Wissenschaft & Ideen",
    exploreChip: "Entdecken →",
    allAges: "Alle Alter", searchPh: "🔍 Geschichten suchen...",
    topics: { all: "Alle", animals: "🦁 Tiere", space: "🚀 Weltraum", science: "🔬 Wissenschaft", football: "⚽ Fußball", ocean: "🌊 Ozean", heritage: "🏰 Kultur", cooking: "🍳 Kochen", nature: "🌲 Natur" },
    libMeta: (n, d) => `${n} Geschichte${n === 1 ? "" : "n"} verfügbar · ${d} abgeschlossen`,
    libEmpty: "Keine Geschichten gefunden. Versuche ein anderes Thema!",
    alphaSub: "Tippe auf einen Buchstaben, um Laut, Beispielwort und Schreiben zu entdecken!",
    alphaHome: "← Startseite", alphaJourney: "Deine Lernreise", alphaLettersUnit: "Buchstaben",
    alphaExplore: "Entdecke die Buchstaben", alphaTap: "Tippe auf einen Buchstaben",
    adTop: "Lass uns entdecken!", adStateNew: "Entdeckung", adStateDone: "✅ Gemeistert!",
    adWordLabel: "Beispielwort", adListen: "🔊 Anhören", adWord: "🔊 Wort",
    adTrace: "✏️ Nachfahren", adMark: "✅ Als gelernt markieren", adMarked: "✅ Gelernt!",
    adTraceHint: "Mit Maus oder Finger nachfahren:", adClear: "Löschen",
    alphaAchTitle: "⭐ Kleine Lernerfolge",
    achFirst: "Erste Schritte", achRising: "Fleißiger Leser", achHalf: "Halbzeit-Held", achMaster: "Alphabet-Meister!",
    achFirstHint: "Entdecke weiter neue Buchstaben!",
    achRisingHint: "7+ Buchstaben gelernt — super!",
    achHalfHint: "Schon die Hälfte! Weiter so!",
    achMasterHint: "Fantastisch! Alle 28 Buchstaben gelernt!",
    backHome: "← Startseite", movieBtn: "🎬 Film", shareBtn: "🔗 Teilen", shareCopied: "✅ Link kopiert!", printPdf: "🖨️ Drucken / PDF", playCast: "🎭 Familien-Stimmen",
    puzzleTitle: "🧩 Wort-Zuordnungsspiel", puzzleSub: "Tippe ein arabisches Wort an, höre es und finde die Übersetzung!",
    puzzleReplay: "🔄 Nochmal",
    puzzleProgress: (m, t) => `${m} / ${t} zugeordnet`,
    puzzlePickAr: "Tippe zuerst ein arabisches Wort an! 👉",
    puzzleGood: (m, t) => `✅ Super! ${m} / ${t} zugeordnet`,
    puzzleMiss: "Fast! Versuch ein anderes Paar.",
    puzzleDoneNew: "🎉 Geschafft! +1 Stern verdient!",
    puzzleDoneAgain: "🎉 Toll! Alle Wörter richtig zugeordnet!",
    pdfToolbar: "RawiNest Erinnerungsbuch — bereit zum Drucken oder als PDF",
    pdfPrintBtn: "🖨️ Drucken / Als PDF",
    pdfFor: (n) => `💛 Extra erstellt für ${n}`,
    pdfForGeneric: "💛 Personalisiertes arabisches Bilderbuch",
    pdfPage: (i, t) => `Seite ${i} von ${t}`,
    pdfVocabTitle: "📚 Meine neuen arabischen Wörter",
    pdfVocabSub: "Wiederholt diese Wörter gemeinsam nach dem Lesen!",
    createModalTitle: "✨ Geschichte erstellen", createModalSub: "Lass uns ein magisches Abenteuer für dich erfinden!",
    createStep1: "1. Wer ist der Held?", createStep2: "2. Wähle dein Abenteuer",
    createStep3: "3. Sprache", createStep4: "4. Länge", createStep5: "5. Stimmen",
    compWith: "Mit:",
    langAr: "📖 Arabisch", langEn: "🇬🇧 Englisch", langBi: "🌍 Zweisprachig",
    lenS: "⚡ Kurz · 5m", lenM: "📖 Mittel · 10m", lenL: "🌟 Lang · 15m",
    castSingle: "🎙️ Ein Erzähler", castFamily: "👨‍👩‍👧‍👦 Familien-Stimmen",
    castHelper: "Ein Erzähler: eine Stimme · Familien-Stimmen: jede Figur spricht mit eigener Stimme.",
    cancel: "Abbrechen", generateCta: "✨ Geschichte erstellen",
    genTitle: "Deine Geschichte entsteht...",
    genSteps: ["Abenteuer wird erstellt", "Figuren und Szenen werden vorbereitet", "Neuer Wortschatz wird ausgewählt", "Vorlesestimmen werden vorbereitet"],
    summaryBoxTitle: "✨ Deine Geschichte enthält",
    summaryBoxSub: "Altersgerechtes Arabisch, Illustrationen, Entscheidungen, neuronale Stimmen und neue Wörter in Meine Wörter.",
    selectedTag: "Ausgewählt",
    navSignOut: "Abmelden",
    bn: { home: "Start", stories: "Bücher", create: "Neu", words: "Wörter", letters: "ABC" },
    cmTitle: "⚙️ Geschichte anpassen",
    cmSub: "Sprache · Länge · Stimmen · Begleiter · Wert",
    cmShow: "Zeigen ▾", cmHide: "Verbergen ▴",
    subtopicOpt: "Unterthema (optional):",
    chars: { grandpa: "👴 Opa", grandma: "👵 Oma", dad: "👨 Papa", mom: "👩 Mama", child: "🧒 Kind" },
    cuCompLbl: "Begleiter (optional)",
    friends: { "": "Keiner", cat: "🐱 Katze", owl: "🦉 Eule", robot: "🤖 Roboter", grandma: "👵 Oma", grandpa: "👴 Opa" },
    cuMoralLbl: "Moral / Wert (optional)",
    morals: { "": "Beliebig", curiosity: "✨ Neugier", kindness: "💛 Freundlichkeit", courage: "🦁 Mut", sharing: "🤝 Teilen", honesty: "💎 Ehrlichkeit" },
    cuNoteLbl: "Besonderer Moment (optional)",
    cuNotePh: "z.B. Erster Schultag, Besuch bei Oma, Schwimmen lernen...",
    summaryBadges: ["📖 Altersgerechtes Arabisch", "🎨 Passende Bilder", "🎙️ Neuronale Stimmen", "📘 Gespeicherte Wörter"],
    sequelTitle: "✨ Hat dir das Abenteuer gefallen?",
    sequelSub: "Erstelle Teil 2 mit demselben Helden und deinen neuen Wörtern!",
    sequelBtn: "✨ Abenteuer fortsetzen (Teil 2)",
  },
  es: {
    brandSub: "Leer · Escuchar · Crecer",
    navHome: "Inicio", navStories: "Mis cuentos", navWords: "Mis palabras",
    navAlpha: "Letras árabes", navCreate: "Crear cuento", navParent: "Zona Padres",
    statStars: "Estrellas", statDay: "día", statWords: "Palabras",
    wordsPreviewTitle: "⭐ Mis palabras", viewAll: "Ver todo →", practiceWords: "🎮 Practicar palabras",
    exploreHeading: "✨ Explorar cuentos",
    c1Title: "Cuentos mágicos", c1Sub: "Cuentos cortos con audio suave e imágenes",
    c2Title: "Cuentos de aventura", c2Sub: "Historias divertidas, opciones y vocabulario",
    c3Title: "Grandes aventuras", c3Sub: "Historias profundas, ciencia e ideas",
    exploreChip: "Explorar →",
    allAges: "Todas las edades", searchPh: "🔍 Buscar cuentos...",
    topics: { all: "Todos", animals: "🦁 Animales", space: "🚀 Espacio", science: "🔬 Ciencia", football: "⚽ Fútbol", ocean: "🌊 Océano", heritage: "🏰 Patrimonio", cooking: "🍳 Cocina", nature: "🌲 Naturaleza" },
    libMeta: (n, d) => `${n} cuento${n === 1 ? "" : "s"} disponible${n === 1 ? "" : "s"} · ${d} completado${d === 1 ? "" : "s"}`,
    libEmpty: "Ningún cuento coincide con tu filtro. ¡Prueba otro tema!",
    alphaSub: "¡Toca una letra para descubrir su sonido, una palabra y trazarla!",
    alphaHome: "← Inicio", alphaJourney: "Tu camino de aprendizaje", alphaLettersUnit: "letras",
    alphaExplore: "Explora las letras", alphaTap: "Toca una letra para descubrirla",
    adTop: "¡Descubramos!", adStateNew: "Descubrimiento", adStateDone: "✅ ¡Dominada!",
    adWordLabel: "Palabra de ejemplo", adListen: "🔊 Escuchar", adWord: "🔊 Palabra",
    adTrace: "✏️ Trazar la letra", adMark: "✅ Marcar como aprendida", adMarked: "✅ ¡Aprendida!",
    adTraceHint: "Traza con el ratón o el dedo:", adClear: "Borrar",
    alphaAchTitle: "⭐ Logros del pequeño lector",
    achFirst: "Primeros pasos", achRising: "Lector en ascenso", achHalf: "Héroe a mitad", achMaster: "¡Maestro del alfabeto!",
    achFirstHint: "¡Sigue descubriendo nuevas letras!",
    achRisingHint: "7+ letras aprendidas — ¡genial!",
    achHalfHint: "¡Ya vas por la mitad!",
    achMasterHint: "¡Increíble! ¡Aprendiste las 28 letras!",
    backHome: "← Inicio", movieBtn: "🎬 Película", shareBtn: "🔗 Compartir", shareCopied: "✅ ¡Enlace copiado!", printPdf: "🖨️ Imprimir / PDF", playCast: "🎭 Voces familiares",
    puzzleTitle: "🧩 Juego de parejas", puzzleSub: "Toca una palabra árabe, escúchala y toca su significado.",
    puzzleReplay: "🔄 Jugar de nuevo",
    puzzleProgress: (m, t) => `${m} / ${t} emparejadas`,
    puzzlePickAr: "¡Toca primero una palabra árabe! 👉",
    puzzleGood: (m, t) => `✅ ¡Muy bien! ${m} / ${t} emparejadas`,
    puzzleMiss: "¡Casi! Prueba otra pareja.",
    puzzleDoneNew: "🎉 ¡Completado! +1 estrella ganada!",
    puzzleDoneAgain: "🎉 ¡Genial! ¡Emparejaste todas las palabras!",
    pdfToolbar: "Libro-recuerdo RawiNest — listo para imprimir o guardar como PDF",
    pdfPrintBtn: "🖨️ Imprimir / Guardar PDF",
    pdfFor: (n) => `💛 Creado especialmente para ${n}`,
    pdfForGeneric: "💛 Libro de cuentos árabe personalizado",
    pdfPage: (i, t) => `Página ${i} de ${t}`,
    pdfVocabTitle: "📚 Mis nuevas palabras árabes",
    pdfVocabSub: "¡Repasen estas palabras juntos después de leer!",
    createModalTitle: "✨ Crear tu cuento", createModalSub: "¡Creemos una aventura mágica solo para ti!",
    createStep1: "1. ¿Quién es el héroe?", createStep2: "2. Elige tu aventura",
    createStep3: "3. Idioma del cuento", createStep4: "4. Duración", createStep5: "5. Voces",
    compWith: "Con:",
    langAr: "📖 Árabe", langEn: "🇬🇧 Inglés", langBi: "🌍 Bilingüe",
    lenS: "⚡ Corto · 5m", lenM: "📖 Medio · 10m", lenL: "🌟 Largo · 15m",
    castSingle: "🎙️ Un narrador", castFamily: "👨‍👩‍👧‍👦 Voces familiares",
    castHelper: "Un narrador: una sola voz · Voces familiares: cada personaje habla con su propia voz.",
    cancel: "Cancelar", generateCta: "✨ Crear mi cuento",
    genTitle: "Tu cuento está cobrando vida...",
    genSteps: ["Creando tu aventura", "Preparando personajes y escenas", "Buscando vocabulario árabe", "Preparando la narración"],
    summaryBoxTitle: "✨ Tu cuento incluirá",
    summaryBoxSub: "Cuentos en árabe adaptados a su edad, ilustraciones, opciones interactivas, audio neuronal y vocabulario en Mis palabras.",
    selectedTag: "Seleccionado",
    navSignOut: "Cerrar sesión",
    bn: { home: "Inicio", stories: "Cuentos", create: "Crear", words: "Palabras", letters: "Letras" },
    cmTitle: "⚙️ Personalizar cuento",
    cmSub: "Idioma · Duración · Voces · Compañero · Valor",
    cmShow: "Mostrar ▾", cmHide: "Ocultar ▴",
    subtopicOpt: "Subtema (opcional):",
    chars: { grandpa: "👴 Abuelo", grandma: "👵 Abuela", dad: "👨 Papá", mom: "👩 Mamá", child: "🧒 Niño/a" },
    cuCompLbl: "Compañero (opcional)",
    friends: { "": "Ninguno", cat: "🐱 Gato", owl: "🦉 Búho", robot: "🤖 Robot", grandma: "👵 Abuela", grandpa: "👴 Abuelo" },
    cuMoralLbl: "Moraleja / valor (opcional)",
    morals: { "": "Cualquiera", curiosity: "✨ Curiosidad", kindness: "💛 Amabilidad", courage: "🦁 Valentía", sharing: "🤝 Compartir", honesty: "💎 Honestidad" },
    cuNoteLbl: "Momento especial a incluir (opcional)",
    cuNotePh: "ej. Primer día de colegio, visita a la abuela, aprender a nadar...",
    summaryBadges: ["📖 Árabe adaptado", "🎨 Ilustraciones acordes", "🎙️ Voces neuronales", "📘 Vocabulario guardado"],
    sequelTitle: "✨ ¿Te gustó esta aventura?",
    sequelSub: "¡Crea la Parte 2 con el mismo héroe y las palabras aprendidas!",
    sequelBtn: "✨ Continuar aventura (Parte 2)",
  },
};

function appT() {
  return APP_I18N[state.lang] || APP_I18N.en;
}

function applyFullAppLocale() {
  const d = appT();
  const setSpan = (sel, val) => { const el = document.querySelector(sel); if (el) el.textContent = val; };
  setSpan(".sidebar-brand small", d.brandSub);
  setSpan("#navHome span:last-child", d.navHome);
  setSpan("#navStories span:last-child", d.navStories);
  setSpan("#navWords span:last-child", d.navWords);
  setSpan("#navAlphabet span:last-child", d.navAlpha);
  setSpan("#navCreate span:last-child", d.navCreate);
  setSpan("#parentBtn span:last-child", d.navParent);
  setSpan("#sidebarSignOutBtn span:last-child", d.navSignOut);
  setSpan("#whoSignOutBtn", `🚪 ${d.navSignOut}`);
  if (d.bn) {
    document.querySelectorAll("#mobileBottomNav .mbn-lbl").forEach((el) => {
      const k = el.dataset.bn;
      if (k && d.bn[k]) el.textContent = d.bn[k];
    });
  }

  const statSmalls = document.querySelectorAll(".stats-pill small");
  if (statSmalls[0]) statSmalls[0].textContent = d.statStars;
  if (statSmalls[1]) statSmalls[1].textContent = d.statDay;
  if (statSmalls[2]) statSmalls[2].textContent = d.statWords;

  setSpan(".words-preview-card .card-head h3", d.wordsPreviewTitle);
  setSpan("#viewAllWordsBtn", d.viewAll);
  setSpan("#practiceWordsBtn", d.practiceWords);
  setSpan("#exploreHeading", d.exploreHeading);

  const cards = document.querySelectorAll(".age-card");
  const cData = [[d.c1Title, d.c1Sub], [d.c2Title, d.c2Sub], [d.c3Title, d.c3Sub]];
  cards.forEach((c, i) => {
    if (!cData[i]) return;
    const h = c.querySelector("h3"); if (h) h.textContent = cData[i][0];
    const p = c.querySelector("p"); if (p) p.textContent = cData[i][1];
    const chip = c.querySelector(".explore-chip"); if (chip) chip.textContent = d.exploreChip;
  });

  setSpan(".tier-btn[data-tier='all']", d.allAges);
  const searchEl = $("storySearchInput");
  if (searchEl) searchEl.placeholder = d.searchPh;
  document.querySelectorAll(".topic-pill").forEach((pill) => {
    const k = pill.dataset.topic;
    if (d.topics[k]) pill.textContent = d.topics[k];
  });

  // Arabic Letters view
  setSpan("#alphabetPanel .section-head .hint", d.alphaSub);
  setSpan("#backFromAlphaBtn", d.alphaHome);
  setSpan(".alpha-journey .p-row strong", d.alphaJourney);
  const journeySpan = document.querySelector(".alpha-journey .p-row > span");
  if (journeySpan) {
    const cnt = $("alphaLearnedCount")?.textContent || "0";
    journeySpan.innerHTML = `<strong id="alphaLearnedCount">${cnt}</strong> / 28 ${d.alphaLettersUnit}`;
  }
  setSpan(".alpha-subhead strong", d.alphaExplore);
  setSpan(".alpha-subhead .hint", d.alphaTap);
  setSpan(".ad-top-label", d.adTop);
  setSpan(".ad-word-label", d.adWordLabel);
  setSpan("#adListenBtn", d.adListen);
  setSpan("#adListenWordBtn", d.adWord);
  setSpan("#adTraceToggleBtn", d.adTrace);
  setSpan(".ad-trace-head span", d.adTraceHint);
  setSpan("#adClearTraceBtn", d.adClear);
  setSpan(".alpha-achieve-bar strong", d.alphaAchTitle);
  if (typeof vpCopy === "function") {
    const vc = vpCopy();
    if ($("adRecBtn") && !$("adRecBtn").classList.contains("recording")) $("adRecBtn").textContent = vc.rec;
    if ($("adPlayMeBtn")) $("adPlayMeBtn").textContent = vc.play;
    if ($("adRecStatus") && !vpAudioUrl) $("adRecStatus").textContent = vc.hint;
  }
  if (typeof spApplyLocale === "function") spApplyLocale();

  // Story Reader & Puzzle
  setSpan("#backHomeBtn", d.backHome);
  setSpan("#playMovieBtn", d.movieBtn);
  setSpan("#shareStoryBtn", d.shareBtn);
  setSpan("#printPdfBtn", d.printPdf);
  setSpan("#playCastBtn", d.playCast);
  setSpan("#wordPuzzleBox .puzzle-head h3", d.puzzleTitle);
  setSpan("#wordPuzzleBox .puzzle-head .hint", d.puzzleSub);
  setSpan("#puzzleShuffleBtn", d.puzzleReplay);
  setSpan("#sequelTitle", d.sequelTitle);
  setSpan("#sequelSub", d.sequelSub);
  setSpan("#continueAdventureBtn", d.sequelBtn);

  // Create Story Modal
  setSpan(".create-head h3", d.createModalTitle);
  setSpan(".create-head .create-sub", d.createModalSub);
  const allStepLbls = document.querySelectorAll(".create-body .step-label");
  if (allStepLbls[0]) allStepLbls[0].textContent = d.createStep1;
  if (allStepLbls[1]) allStepLbls[1].textContent = d.createStep2;
  if (allStepLbls[2]) allStepLbls[2].textContent = d.createStep3;
  if (allStepLbls[3]) allStepLbls[3].textContent = d.createStep4;
  if (allStepLbls[4]) allStepLbls[4].textContent = d.createStep5;
  setSpan("#createSubtopicLabel", d.subtopicOpt);
  setSpan("#createMoreSummary strong", d.cmTitle);
  setSpan("#createMoreSummary small", d.cmSub);
  const cmPill = document.querySelector("#createMoreSummary .cm-toggle-pill");
  if (cmPill) {
    cmPill.setAttribute("data-show", d.cmShow);
    cmPill.setAttribute("data-hide", d.cmHide);
  }
  setSpan("#createCompanionLabel", d.compWith);
  setSpan("#createLangPills [data-lang-mode='ar']", d.langAr);
  setSpan("#createLangPills [data-lang-mode='bilingual']", d.langBi);
  setSpan("#createLenPills [data-length='short']", d.lenS);
  setSpan("#createLenPills [data-length='medium']", d.lenM);
  setSpan("#createLenPills [data-length='long']", d.lenL);
  setSpan("#createCastPills [data-cast='single']", d.castSingle);
  setSpan("#createCastPills [data-cast='family']", d.castFamily);
  setSpan(".cast-helper", d.castHelper);
  document.querySelectorAll("#createCharChips .char-chip").forEach((chip) => {
    const k = chip.dataset.char;
    if (d.chars && d.chars[k]) chip.textContent = d.chars[k];
  });
  setSpan("#cuCompLbl", d.cuCompLbl);
  document.querySelectorAll("#createFriendPills .cu-pill").forEach((pill) => {
    const k = pill.dataset.comp ?? "";
    if (d.friends && d.friends[k]) pill.textContent = d.friends[k];
  });
  setSpan("#cuMoralLbl", d.cuMoralLbl);
  document.querySelectorAll("#createMoralPills .cu-pill").forEach((pill) => {
    const k = pill.dataset.moral ?? "";
    if (d.morals && d.morals[k]) pill.textContent = d.morals[k];
  });
  setSpan("#cuNoteLbl", d.cuNoteLbl);
  const noteInput = $("parentNoteInput");
  if (noteInput && d.cuNotePh) noteInput.placeholder = d.cuNotePh;
  setSpan(".create-summary-box strong", d.summaryBoxTitle);
  setSpan(".create-summary-box p", d.summaryBoxSub);
  document.querySelectorAll(".create-summary-box .summary-badges span").forEach((sp, i) => {
    if (d.summaryBadges && d.summaryBadges[i]) sp.textContent = d.summaryBadges[i];
  });
  setSpan("#cancelCreateBtn", d.cancel);
  setSpan("#generateStoryBtn", d.generateCta);
  setSpan("#createProgressView h3", d.genTitle);
  const waitNotes = {
    en: "✨ Polishing Arabic spelling, tashkeel & facts… (usually ~45–55s)",
    fr: "✨ Vérification de l’arabe, des voyelles et des faits… (~45–55s)",
    de: "✨ Arabische Rechtschreibung, Tashkeel & Fakten werden geprüft… (~45–55s)",
    es: "✨ Puliendo la ortografía árabe, tashkeel y datos… (~45–55s)",
  };
  setSpan("#genWaitNote", waitNotes[state.lang] || waitNotes.en);
  document.querySelectorAll("#createTopicGrid .topic-card").forEach((tc) => {
    const k = tc.dataset.topic;
    const nm = tc.querySelector(".tc-name");
    const sel = tc.querySelector(".tc-sel");
    if (nm && d.topics[k]) nm.textContent = d.topics[k].replace(/^\S+\s+/, "");
    if (sel) sel.textContent = d.selectedTag;
  });
  document.querySelectorAll("#genStepsList li").forEach((li, i) => {
    if (d.genSteps[i]) li.innerHTML = `<span class="gs-dot">${i + 1}</span> ${d.genSteps[i]}`;
  });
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
  applyFullAppLocale();
  if (typeof renderSubtopics === "function") renderSubtopics();
  updateWelcome();
  updateContinueCard();
  renderWordsPreview();
  renderLibrary();
  renderAlphabet();
  if (typeof renderMagicHome === "function") renderMagicHome();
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
  if ($("navAlphabet")) {
    $("navAlphabet").classList.toggle("hidden", tier === "navigator");
  }
  if ($("mbnAlphabet")) {
    $("mbnAlphabet").classList.toggle("hidden", tier === "navigator");
  }
  renderLibrary();
  if (scrollToLibrary) {
    $("librarySection")?.scrollIntoView({ behavior: "smooth" });
  }
}

function buildStoryCard(story) {
  const card = document.createElement("div");
  card.className = "story-card";
  const arTitle = state.showTashkeel ? story.title_ar_tashkeel : story.title_ar_plain;
  const trTitle = story.title_translations?.[state.lang] || story.title_translations?.en || "";
  const done = state.progress.completed.includes(story.story_id) ? " • ✅" : "";
  const aiBadge = story.source === "bedrock"
    ? `<span class="badge ai-badge">✨ AI</span>`
    : `<span class="badge" style="background:#eef2ff;color:#4f46e5">📚 Classic</span>`;
  card.innerHTML = `
    <img class="cover-thumb" src="${storyCoverUrl(story)}" alt="${trTitle}" />
    <div>
      <div class="ar-title" dir="rtl">${arTitle}</div>
      <div class="tr-title">${trTitle}</div>
      <div class="story-card-foot">
        <span class="badge">${story.age_tier} • ${story.topic}${done}</span>${aiBadge}
        <button type="button" class="card-pdf-btn" title="Download / Print PDF">⬇️ PDF</button>
      </div>
    </div>
  `;
  card.querySelector(".card-pdf-btn")?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    openPrintableBooklet(story);
  });
  card.addEventListener("click", () => openStory(story));
  return card;
}

let activeLibTab = "ai";
function syncLibSourceTabs() {
  const aiSec = $("aiStoriesSection");
  const clSec = $("classicStoriesSection");
  aiSec?.classList.toggle("tab-hidden", activeLibTab !== "ai");
  clSec?.classList.toggle("tab-hidden", activeLibTab !== "classic");
  if (clSec) {
    clSec.style.marginTop = activeLibTab === "classic" ? "14px" : "26px";
    clSec.style.paddingTop = activeLibTab === "classic" ? "0" : "20px";
    clSec.style.borderTop = activeLibTab === "classic" ? "none" : "1.5px dashed #d8e7e5";
  }
  document.querySelectorAll(".lib-src-tab").forEach((b) => {
    const isAct = b.dataset.libTab === activeLibTab;
    b.classList.toggle("active", isAct);
    b.setAttribute("aria-selected", String(isAct));
  });
}

document.querySelectorAll(".lib-src-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeLibTab = btn.dataset.libTab === "classic" ? "classic" : "ai";
    syncLibSourceTabs();
  });
});

function renderLibrary() {
  const aiGrid = $("aiStoryGrid");
  const classicGrid = $("classicStoryGrid");
  if (!aiGrid || !classicGrid) return;
  aiGrid.innerHTML = "";
  classicGrid.innerHTML = "";

  const q = state.searchQuery.trim().toLowerCase();
  const list = state.stories.filter((s) => {
    const matchTier = state.tier === "all" || s.age_tier === state.tier;
    const matchTopic = state.topicFilter === "all" || s.topic === state.topicFilter;
    const hay = `${s.title_ar_plain || ""} ${s.title_translations?.en || ""} ${s.title_translations?.fr || ""} ${s.title_translations?.de || ""} ${s.title_translations?.es || ""} ${s.topic || ""}`.toLowerCase();
    const matchQuery = !q || hay.includes(q);
    return matchTier && matchTopic && matchQuery;
  });

  const activeChild = typeof getActiveChild === "function" ? getActiveChild() : null;
  const aiList = activeChild ? list.filter((s) => s.source === "bedrock" && storyBelongsToChild(s, activeChild)) : [];
  const classicList = list.filter((s) => s.source !== "bedrock");
  const visibleList = [...aiList, ...classicList];
  const doneCount = visibleList.filter((s) => state.progress.completed.includes(s.story_id)).length;

  const lbl = {
    en: { aiH: "✨ My Generated Stories", clH: "📚 Classic Arabic Library", aiEmpty: "No generated stories yet for this filter.", createBtn: "✨ Create Story" },
    fr: { aiH: "✨ Mes histoires générées", clH: "📚 Bibliothèque arabe classique", aiEmpty: "Aucune histoire générée pour ce filtre.", createBtn: "✨ Créer une histoire" },
    de: { aiH: "✨ Meine erstellten Geschichten", clH: "📚 Klassische arabische Bibliothek", aiEmpty: "Noch keine erstellten Geschichten für diesen Filter.", createBtn: "✨ Geschichte erstellen" },
    es: { aiH: "✨ Mis cuentos generados", clH: "📚 Biblioteca árabe clásica", aiEmpty: "Aún no hay cuentos generados para este filtro.", createBtn: "✨ Crear cuento" },
  }[state.lang] || { aiH: "✨ My Generated Stories", clH: "📚 Classic Arabic Library", aiEmpty: "No generated stories yet for this filter.", createBtn: "✨ Create Story" };

  if ($("aiStoriesHeading")) {
    $("aiStoriesHeading").innerHTML = `${lbl.aiH} <span id="aiStoriesCount" class="badge" style="background:#f3e8ff;color:#6d28d9">${aiList.length}</span>`;
  }
  if ($("classicStoriesHeading")) {
    $("classicStoriesHeading").innerHTML = `${lbl.clH} <span id="classicStoriesCount" class="badge" style="background:#e0f2fe;color:#0369a1">${classicList.length}</span>`;
  }
  if ($("libTabAiLbl")) $("libTabAiLbl").textContent = lbl.aiH.replace(/^\S+\s+/, "");
  if ($("libTabAiCount")) $("libTabAiCount").textContent = String(aiList.length);
  if ($("libTabClassicLbl")) $("libTabClassicLbl").textContent = lbl.clH.replace(/^\S+\s+/, "");
  if ($("libTabClassicCount")) $("libTabClassicCount").textContent = String(classicList.length);
  syncLibSourceTabs();
  if ($("libraryMeta")) {
    const base = appT().libMeta(visibleList.length, doneCount);
    $("libraryMeta").textContent = `${base} · ✨ ${aiList.length} AI · 📚 ${classicList.length} Classic`;
  }

  if (!aiList.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.style.gridColumn = "1/-1";
    empty.style.padding = "18px";
    empty.innerHTML = `<p style="margin:0 0 10px">${lbl.aiEmpty}</p><button type="button" class="primary-btn small">${lbl.createBtn}</button>`;
    empty.querySelector("button")?.addEventListener("click", () => $("openCreateBtn")?.click());
    aiGrid.appendChild(empty);
  } else {
    aiList.forEach((story) => aiGrid.appendChild(buildStoryCard(story)));
  }

  if (!classicList.length) {
    classicGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><p>${appT().libEmpty}</p></div>`;
  } else {
    classicList.forEach((story) => classicGrid.appendChild(buildStoryCard(story)));
  }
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

let lgScoreVal = 0;
let lgCurrent = null;
let wordsActiveMode = "flash";

function setWordsMode(mode) {
  wordsActiveMode = mode;
  document.querySelectorAll("#wordsModeTabs .wm-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.wmode === mode);
  });
  const hasWords = state.progress.words.length > 0;
  $("wordsEmpty")?.classList.toggle("hidden", hasWords);
  $("flashcardArea")?.classList.toggle("hidden", !hasWords || mode !== "flash");
  $("listenGameArea")?.classList.toggle("hidden", !hasWords || mode !== "listen");
  $("matchGameArea")?.classList.toggle("hidden", !hasWords || mode !== "match");
  if (hasWords && mode === "flash") renderFlashcards();
  if (hasWords && mode === "listen") renderListenGame();
  if (hasWords && mode === "match") renderMyWordsMatchGame();
}

function renderListenGame() {
  const words = state.progress.words;
  const optsEl = $("lgOptions");
  const fbEl = $("lgFeedback");
  const nextBtn = $("lgNextBtn");
  const scoreEl = $("lgScore");
  if (!optsEl || !words.length) return;

  if (scoreEl) scoreEl.textContent = `Score: ${lgScoreVal}`;
  if (fbEl) fbEl.textContent = "";
  if (nextBtn) nextBtn.classList.add("hidden");

  const picked = words[Math.floor(Math.random() * words.length)];
  lgCurrent = picked;
  if ($("lgWordPrompt")) $("lgWordPrompt").textContent = picked.word_ar;

  const distractors = shuffleArray(words.filter((w) => w.word_ar !== picked.word_ar)).slice(0, 3);
  const choices = shuffleArray([picked, ...distractors]);
  optsEl.innerHTML = "";
  choices.forEach((c) => {
    const tr = c.translations?.[state.lang] || c.translations?.en || c.word_ar;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lg-opt";
    btn.textContent = tr;
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      optsEl.querySelectorAll(".lg-opt").forEach((b) => (b.disabled = true));
      if (c.word_ar === picked.word_ar) {
        btn.classList.add("correct");
        recordWordPractice(picked.word_ar, true);
        lgScoreVal += 1;
        if (scoreEl) scoreEl.textContent = `Score: ${lgScoreVal}`;
        if (lgScoreVal > 0 && lgScoreVal % 3 === 0) {
          state.progress.stars += 1;
          saveProgress();
          if (fbEl) fbEl.textContent = "🎉 Bravo! 3 in a row — +1 Star!";
        } else if (fbEl) {
          fbEl.textContent = "✅ Correct! Well done!";
        }
      } else {
        btn.classList.add("wrong");
        const correctTr = picked.translations?.[state.lang] || picked.translations?.en || "";
        if (fbEl) fbEl.textContent = `Almost! It means: ${correctTr}`;
      }
      if (nextBtn) nextBtn.classList.remove("hidden");
    });
    optsEl.appendChild(btn);
  });

  if ($("lgPlayBtn")) $("lgPlayBtn").onclick = () => speakArabic(picked.word_ar, "", "word");
  if (nextBtn) nextBtn.onclick = () => renderListenGame();
  speakArabic(picked.word_ar, "", "word");
}

function renderMyWordsMatchGame() {
  const words = state.progress.words;
  const arCol = $("mgArCol");
  const trCol = $("mgTrCol");
  const statusEl = $("mgStatus");
  const shuffleBtn = $("mgShuffleBtn");
  if (!arCol || !trCol || !words.length) return;

  const pairs = shuffleArray(words).slice(0, Math.min(4, words.length)).map((w) => ({
    id: stripTashkeel(w.word_ar || "").trim(),
    ar: state.showTashkeel ? w.word_ar : stripTashkeel(w.word_ar),
    arSpeak: w.word_ar,
    tr: w.translations?.[state.lang] || w.translations?.en || "",
  })).filter((p) => p.id && p.tr);

  const trItems = shuffleArray(pairs);
  let selectedAr = null;
  const matched = new Set();

  arCol.innerHTML = "";
  trCol.innerHTML = "";
  if (statusEl) statusEl.textContent = appT().puzzleProgress(0, pairs.length);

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
        if (!selectedAr && statusEl) statusEl.textContent = appT().puzzlePickAr;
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
          state.progress.stars += 1;
          saveProgress();
          if (statusEl) statusEl.textContent = "🎉 All matched! +1 Star earned!";
        } else if (statusEl) {
          statusEl.textContent = appT().puzzleGood(matched.size, pairs.length);
        }
      } else {
        btn.classList.add("wrong");
        if (statusEl) statusEl.textContent = appT().puzzleMiss;
        setTimeout(() => btn.classList.remove("wrong"), 500);
      }
    });
    trCol.appendChild(btn);
  });

  if (shuffleBtn) shuffleBtn.onclick = () => renderMyWordsMatchGame();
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
          <span class="page-num">${appT().pdfPage(idx + 1, scenes.length)}</span>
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
        <h2 class="vocab-title">${appT().pdfVocabTitle}</h2>
        <p class="vocab-sub">${appT().pdfVocabSub}</p>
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
    <span>📖 <strong>${appT().pdfToolbar}</strong></span>
    <button type="button" onclick="window.print()">${appT().pdfPrintBtn}</button>
  </div>

  <section class="book-page cover-page">
    <div class="cover-badge">✨ RawiNest · راوي نيست</div>
    <img class="cover-art" src="${escapeHtml(coverSrc)}" alt="Story cover" />
    <div>
      <h1 class="cover-title-ar ar" dir="rtl">${escapeHtml(titleAr)}</h1>
      <p class="cover-title-tr">${escapeHtml(titleTr)}</p>
      ${childName ? `<div class="cover-for">${escapeHtml(appT().pdfFor(childName))}</div>` : `<div class="cover-for">${appT().pdfForGeneric}</div>`}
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
  if (statusEl) statusEl.textContent = appT().puzzleProgress(0, pairs.length);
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
        if (!selectedAr && statusEl) statusEl.textContent = appT().puzzlePickAr;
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
            if (statusEl) statusEl.textContent = appT().puzzleDoneNew;
          } else {
            if (statusEl) statusEl.textContent = appT().puzzleDoneAgain;
          }
        } else if (statusEl) {
          statusEl.textContent = appT().puzzleGood(matched.size, pairs.length);
        }
      } else {
        btn.classList.add("wrong");
        if (statusEl) statusEl.textContent = appT().puzzleMiss;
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
      span.className = "read-word inline-word" + (savedSet.has(stripTashkeel(match.word_ar)) ? " saved" : "");
      span.textContent = token;
      span.addEventListener("click", () => {
        span.classList.add("saved");
        openWordPopup(match);
      });
      sceneTextEl.appendChild(span);
    } else {
      const span = document.createElement("span");
      span.className = "read-word";
      span.textContent = token;
      sceneTextEl.appendChild(span);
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
    const sq = $("sequelBox");
    if (sq) {
      const sqCopy = {
        en: { t: "✨ Loved this adventure?", s: "Create Part 2 with the same hero, world, and learned words!", b: "✨ Continue Adventure (Part 2)" },
        fr: { t: "✨ Vous avez aimé cette aventure ?", s: "Créez la partie 2 avec le même héros, univers et mots !", b: "✨ Continuer l'aventure (Partie 2)" },
        de: { t: "✨ Hat dir das Abenteuer gefallen?", s: "Erstelle Teil 2 mit demselben Helden, derselben Welt & Wörtern!", b: "✨ Abenteuer fortsetzen (Teil 2)" },
        es: { t: "✨ ¿Te gustó esta aventura?", s: "¡Crea la parte 2 con el mismo héroe, mundo y palabras!", b: "✨ Continuar aventura (Parte 2)" },
      }[state.lang] || { t: "✨ Loved this adventure?", s: "Create Part 2 with the same hero, world, and learned words!", b: "✨ Continue Adventure (Part 2)" };
      if ($("sequelTitle")) $("sequelTitle").textContent = sqCopy.t;
      if ($("sequelSub")) $("sequelSub").textContent = sqCopy.s;
      if ($("continueAdventureBtn")) $("continueAdventureBtn").textContent = sqCopy.b;
      sq.classList.remove("hidden");
    }
  } else {
    $("wordPuzzleBox")?.classList.add("hidden");
    $("sequelBox")?.classList.add("hidden");
  }
}

function trackAppEvent(ev) {
  try {
    fetch("/api/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: ev }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

function openWordPopup(word) {
  trackAppEvent("vocabulary_clicked");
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
  const filterDeleted = (arr) => {
    const del = new Set(Array.isArray(state.progress?.deletedStoryIds) ? state.progress.deletedStoryIds : []);
    if (!del.size || !Array.isArray(arr)) return arr;
    return arr.filter((s) => !del.has(s.story_id));
  };
  try {
    const ownerId = encodeURIComponent(getOwnerId());
    const res = await fetch(`/api/stories?owner_id=${ownerId}`);
    if (res.ok && (res.headers.get("content-type") || "").includes("json")) {
      return filterDeleted(await res.json());
    }
  } catch {
    // Static fallback
  }
  const res = await fetch("./stories.json");
  return filterDeleted(await res.json());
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
  const _syncHeroChild = typeof getActiveChild === "function" ? getActiveChild() : null;
  if ($("heroNameInput")) {
    $("heroNameInput").value = _syncHeroChild?.name || state.progress.childName || "";
  }
  if (typeof updateHeroArPreview === "function") updateHeroArPreview();
  const activeChild = typeof getActiveChild === "function" ? getActiveChild() : null;
  const primaryTheme = activeChild?.favThemes?.[0] || activeChild?.favTheme;
  if (primaryTheme) {
    const tBtn = document.querySelector(`#createTopicGrid .topic-card[data-topic="${primaryTheme}"]`);
    if (tBtn) tBtn.click();
  }
  if (activeChild?.learningLang) {
    const lm = activeChild.learningLang === "arabic" ? "ar" : "bilingual";
    const lBtn = document.querySelector(`#createLangPills .seg-pill[data-lang-mode="${lm}"]`);
    if (lBtn) lBtn.click();
  }
  if (activeChild?.narration) {
    const nBtn = document.querySelector(`#createCastPills .seg-pill[data-cast="${activeChild.narration}"]`);
    if (nBtn) nBtn.click();
  }
  const reviewBox = $("createReviewBox");
  if (reviewBox) {
    const rw = typeof getReviewWordsForStory === "function" ? getReviewWordsForStory() : [];
    if (rw.length) {
      const lbl = { en: "🔁 Will practice:", fr: "🔁 À réviser :", de: "🔁 Wird geübt:", es: "🔁 Practicará:" }[state.lang] || "🔁 Will practice:";
      reviewBox.innerHTML = `<span>${lbl}</span>` + rw.map((w) => `<span class="cr-word" dir="rtl">${escapeHtml(w)}</span>`).join("");
      reviewBox.classList.remove("hidden");
    } else {
      reviewBox.classList.add("hidden");
    }
  }
  resetCreateModalView();
  $("createModal").classList.remove("hidden");
}

function recordWordPractice(wordAr, isCorrect) {
  const key = stripTashkeel(wordAr || "").trim();
  const w = (state.progress.words || []).find((x) => stripTashkeel(x.word_ar || "").trim() === key);
  if (!w) return;
  w.correctCount = Number(w.correctCount || 0) + (isCorrect ? 1 : 0);
  w.lastPracticed = Date.now();
  if (w.correctCount >= 3) {
    w.vocabState = "mastered";
    w.mastered = true;
  } else if (w.correctCount >= 2) {
    w.vocabState = "learning";
  } else {
    w.vocabState = "practicing";
  }
  saveProgress();
}

function getReviewWordsForStory() {
  return (state.progress.words || [])
    .filter((w) => w.vocabState === "practicing" || w.vocabState === "learning" || !w.mastered)
    .slice(0, 3)
    .map((w) => w.word_ar);
}

let pgAnswer = 0;
let pgBound = false;

let pdPrefsBound = false;
function renderParentPrefsCard() {
  const card = $("pdPrefsCard");
  const c = typeof getActiveChild === "function" ? getActiveChild() : null;
  if (!card || !c) { if (card) card.classList.add("hidden"); return; }
  card.classList.remove("hidden");
  const copy = {
    en: { title: (n) => `${n}'s story preferences`, sub: "Used automatically when generating stories", fav: "Favorite adventures", lang: "Story language", tier: "Story difficulty", narr: "Narration" },
    fr: { title: (n) => `Préférences de ${n}`, sub: "Utilisées automatiquement pour les histoires", fav: "Aventures préférées", lang: "Langue", tier: "Difficulté", narr: "Narration" },
    de: { title: (n) => `Vorlieben von ${n}`, sub: "Automatisch für neue Geschichten genutzt", fav: "Lieblingsabenteuer", lang: "Sprache", tier: "Schwierigkeit", narr: "Erzählung" },
    es: { title: (n) => `Preferencias de ${n}`, sub: "Se usan automáticamente al crear cuentos", fav: "Aventuras favoritas", lang: "Idioma", tier: "Dificultad", narr: "Narración" },
  }[state.lang] || { title: (n) => `${n}'s story preferences`, sub: "Used automatically when generating stories", fav: "Favorite adventures", lang: "Story language", tier: "Story difficulty", narr: "Narration" };

  if ($("pdPrefsAv")) {
    $("pdPrefsAv").style.cssText = "width:38px;height:38px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;font-size:1.45rem";
    if (c.avatarCfg) $("pdPrefsAv").innerHTML = renderChildAvatarSvg(c, 38);
    else $("pdPrefsAv").textContent = c.avatar || "👧";
  }
  if ($("pdPrefsTitle")) $("pdPrefsTitle").textContent = copy.title(c.name || "Child");
  if ($("pdPrefsSub")) $("pdPrefsSub").textContent = copy.sub;
  if ($("pdPrefsFavLbl")) $("pdPrefsFavLbl").textContent = copy.fav;
  if ($("pdPrefsLangLbl")) $("pdPrefsLangLbl").textContent = copy.lang;
  if ($("pdPrefsTierLbl")) $("pdPrefsTierLbl").textContent = copy.tier;
  if ($("pdPrefsNarrLbl")) $("pdPrefsNarrLbl").textContent = copy.narr;

  const favs = Array.isArray(c.favThemes) ? c.favThemes : (c.favTheme ? [c.favTheme] : ["space"]);
  document.querySelectorAll("#pdPrefsThemes .pd-theme-pill").forEach((btn) => {
    btn.classList.toggle("active", favs.includes(btn.dataset.ptheme));
  });
  if ($("pdPrefLang")) $("pdPrefLang").value = c.learningLang || "bilingual";
  if ($("pdPrefTier")) $("pdPrefTier").value = c.ageTier || "explorer";
  if ($("pdPrefNarr")) $("pdPrefNarr").value = c.narration || "family";

  if (!pdPrefsBound) {
    pdPrefsBound = true;
    document.querySelectorAll("#pdPrefsThemes .pd-theme-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ch = getActiveChild();
        if (!ch) return;
        const set = new Set(Array.isArray(ch.favThemes) ? ch.favThemes : (ch.favTheme ? [ch.favTheme] : []));
        const key = btn.dataset.ptheme;
        if (set.has(key) && set.size > 1) set.delete(key);
        else set.add(key);
        ch.favThemes = [...set];
        ch.favTheme = ch.favThemes[0] || "space";
        btn.classList.toggle("active", set.has(key));
        saveProgress();
        renderChildProfilesUI();
      });
    });
    $("pdPrefLang")?.addEventListener("change", (e) => {
      const ch = getActiveChild();
      if (!ch) return;
      ch.learningLang = e.target.value;
      saveProgress();
      renderChildProfilesUI();
    });
    $("pdPrefTier")?.addEventListener("change", (e) => {
      const ch = getActiveChild();
      if (!ch) return;
      ch.ageTier = e.target.value;
      applyActiveChildProfile(true);
    });
    $("pdPrefNarr")?.addEventListener("change", (e) => {
      const ch = getActiveChild();
      if (!ch) return;
      ch.narration = e.target.value;
      saveProgress();
    });
  }
}

function openActualParentDashboard() {
  updateParentDashboard();
  renderParentAvatarBuilder();
  renderParentPrefsCard();
  $("childNameInput").value = state.progress.childName || "";
  $("parentPanel").classList.remove("hidden");
  $("parentModal").classList.remove("hidden");
}

function renderParentGateRound() {
  const a = 3 + Math.floor(Math.random() * 6);
  const b = 2 + Math.floor(Math.random() * 6);
  pgAnswer = a + b;

  const copy = {
    en: { title: "Parent Zone Check", sub: "Ask a grown-up to solve this quick sum:", wrong: "Not quite — try this new one!" },
    fr: { title: "Vérification Espace Parents", sub: "Demandez à un parent de résoudre ce petit calcul :", wrong: "Presque ! Essayez ce nouveau calcul." },
    de: { title: "Elternbereich-Prüfung", sub: "Bitte einen Erwachsenen, diese kurze Aufgabe zu lösen:", wrong: "Fast! Versuche diese neue Aufgabe." },
    es: { title: "Verificación Zona Padres", sub: "Pide a un adulto que resuelva esta suma rápida:", wrong: "¡Casi! Prueba con esta nueva suma." },
  }[state.lang] || { title: "Parent Zone Check", sub: "Ask a grown-up to solve this quick sum:", wrong: "Not quite — try this new one!" };

  if ($("pgTitle")) $("pgTitle").textContent = copy.title;
  if ($("pgSub")) $("pgSub").textContent = copy.sub;
  if ($("pgQuestion")) $("pgQuestion").textContent = `${a} + ${b} = ?`;

  const opts = new Set([pgAnswer]);
  while (opts.size < 4) {
    const delta = [-3, -2, -1, 1, 2, 3, 4][Math.floor(Math.random() * 7)];
    const cand = pgAnswer + delta;
    if (cand > 1 && cand <= 25) opts.add(cand);
  }
  const list = shuffleArray([...opts]);
  const box = $("pgChoices");
  if (!box) return;
  box.innerHTML = "";
  list.forEach((n) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = String(n);
    btn.style.cssText = "padding:14px 8px;border-radius:14px;border:2px solid #e2e8f0;background:#ffffff;color:#0f172a;font-size:1.25rem;font-weight:800;cursor:pointer;transition:transform 0.12s,border-color 0.12s,background 0.12s";
    btn.onmouseenter = () => { btn.style.borderColor = "#6366f1"; btn.style.background = "#eef2ff"; btn.style.transform = "translateY(-1px)"; };
    btn.onmouseleave = () => { btn.style.borderColor = "#e2e8f0"; btn.style.background = "#ffffff"; btn.style.transform = ""; };
    btn.addEventListener("click", () => {
      if (n === pgAnswer) {
        $("parentGateModal")?.classList.add("hidden");
        if ($("pgErr")) $("pgErr").textContent = "";
        openActualParentDashboard();
      } else {
        if ($("pgErr")) $("pgErr").textContent = copy.wrong;
        renderParentGateRound();
      }
    });
    box.appendChild(btn);
  });
}

function openParentModal() {
  ensureChildProfiles(state.progress);
  $("onboardModal")?.classList.add("hidden");
  const modal = $("parentGateModal");
  if (!modal) {
    openActualParentDashboard();
    return;
  }
  if (!pgBound) {
    pgBound = true;
    $("pgCloseBtn")?.addEventListener("click", () => modal.classList.add("hidden"));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.add("hidden");
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.classList.contains("hidden")) {
        modal.classList.add("hidden");
      }
    });
  }
  if ($("pgErr")) $("pgErr").textContent = "";
  renderParentGateRound();
  modal.classList.remove("hidden");
}

async function init() {
  const preParams = new URLSearchParams(window.location.search);
  const hasSharedStory = Boolean((preParams.get("story") || "").trim());
  if (!hasSharedStory && !getAuthSession()?.idToken) {
    window.location.replace("/#waitlist");
    return;
  }

  state.stories = await loadStoriesWithFallback();
  if ($("langSelect")) $("langSelect").value = state.lang;
  bindMagicHomeHandlers();
  bindCloudSyncHandlers();
  bindChildProfilesHandlers();
  bindOnboardingHandlers();
  ensureChildProfiles(state.progress);
  applyActiveChildProfile(false);
  if (getAuthSession()?.idToken) {
    pullAndMergeCloudProgress().then(() => {
      ensureChildProfiles(state.progress);
      applyActiveChildProfile(false);
      maybeShowFirstLoginOnboarding();
    }).catch(() => {
      maybeShowFirstLoginOnboarding();
    });
  } else {
    maybeShowFirstLoginOnboarding();
  }
  saveProgress();
  applyLocale();

  // Support shareable read-only story links: /app.html?story=<id>&lang=<en|fr|de|es>
  const urlParams = new URLSearchParams(window.location.search);
  const sharedStoryId = (urlParams.get("story") || "").trim();
  const sharedLang = (urlParams.get("lang") || "").trim().toLowerCase();
  if (sharedLang && UI_TEXT[sharedLang]) {
    state.lang = sharedLang;
    if ($("langSelect")) $("langSelect").value = sharedLang;
    applyLocale();
  }
  if (sharedStoryId) {
    let shared = state.stories.find((s) => s.story_id === sharedStoryId);
    if (!shared) {
      try {
        const resp = await fetch(`/api/stories?id=${encodeURIComponent(sharedStoryId)}`);
        if (resp.ok) shared = await resp.json();
      } catch {
        // Ignore if offline or missing
      }
    }
    if (shared && shared.story_id) {
      openStory(shared, 0);
    }
  }

  // Sidebar navigation
  $("brandHomeBtn")?.addEventListener("click", () => { window.location.href = "/"; });
  $("navHome").addEventListener("click", () => {
    window.speechSynthesis?.cancel();
    state.activeStory = null;
    showView("homeView");
    setActiveNav("navHome");
    window.scrollTo({ top: 0, behavior: "smooth" });
    updateContinueCard();
    renderWordsPreview();
    renderLibrary();
  });
  $("navStories").addEventListener("click", () => {
    window.speechSynthesis?.cancel();
    state.activeStory = null;
    showView("homeView");
    setActiveNav("navStories");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  $("homeBrowseBtn")?.addEventListener("click", () => $("navStories")?.click());
  $("navWords").addEventListener("click", () => {
    window.speechSynthesis?.cancel();
    showView("wordsPanel");
    setActiveNav("navWords");
    state.flashFlipped = false;
    setWordsMode(wordsActiveMode);
  });
  document.querySelectorAll("#wordsModeTabs .wm-tab").forEach((tab) => {
    tab.addEventListener("click", () => setWordsMode(tab.dataset.wmode));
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

document.querySelectorAll("#mobileBottomNav .mbn-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.target;
    if (target) $(target)?.click();
  });
});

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

  // Prevent browser email autofill from emptying the story library
  const clearAutofilledEmail = () => {
    const inp = $("storySearchInput");
    if (!inp) return;
    const val = (inp.value || "").trim().toLowerCase();
    const userEmail = (window.__rawinestAuth?.email || "").trim().toLowerCase();
    if (val && ((userEmail && val === userEmail) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val))) {
      inp.value = "";
      state.searchQuery = "";
      renderLibrary();
    }
  };
  clearAutofilledEmail();
  setTimeout(clearAutofilledEmail, 350);
  setTimeout(clearAutofilledEmail, 1000);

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
    if (typeof renderMagicHome === "function") renderMagicHome();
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
    if (typeof renderMagicHome === "function") renderMagicHome();
  renderFlashcards();
  });
  $("flashNextBtn").addEventListener("click", () => {
    if (!state.progress.words.length) return;
    state.flashIndex = (state.flashIndex + 1) % state.progress.words.length;
    state.flashFlipped = false;
    if (typeof renderMagicHome === "function") renderMagicHome();
  renderFlashcards();
  });
  $("flashMasterBtn").addEventListener("click", () => {
    const w = state.progress.words[state.flashIndex];
    if (!w) return;
    w.mastered = !w.mastered;
    saveProgress();
    if (typeof renderMagicHome === "function") renderMagicHome();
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

  $("shareStoryBtn")?.addEventListener("click", async () => {
    const story = state.activeStory;
    if (!story) return;
    const shareUrl = `${window.location.origin}/app.html?story=${encodeURIComponent(story.story_id)}&lang=${encodeURIComponent(state.lang || "en")}`;
    const title = story.title_translations?.[state.lang] || story.title_translations?.en || "RawiNest Arabic Story";
    const btn = $("shareStoryBtn");
    try {
      if (navigator.share) {
        await navigator.share({ title: `RawiNest — ${title}`, text: story.title_ar_tashkeel || title, url: shareUrl });
        return;
      }
    } catch {
      // User cancelled or share unsupported — fall through to clipboard
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      if (btn) {
        const prev = btn.textContent;
        btn.textContent = appT().shareCopied;
        setTimeout(() => { btn.textContent = appT().shareBtn || prev; }, 2200);
      }
    } catch {
      window.prompt("Copy this story link:", shareUrl);
    }
  });

  let movieActive = false;
  let moviePaused = false;
  let movieIdx = 0;
  let movieAudio = null;
  let movieRaf = null;

  function stopMovieAudio() {
    if (movieRaf) { cancelAnimationFrame(movieRaf); movieRaf = null; }
    if (movieAudio) { movieAudio.pause(); movieAudio = null; }
  }

  function closeMovieMode() {
    movieActive = false;
    moviePaused = false;
    stopMovieAudio();
    $("movieModal")?.classList.add("hidden");
  }

  function renderMovieDots(total, active) {
    const dots = $("mvDots");
    if (!dots) return;
    dots.innerHTML = "";
    for (let i = 0; i < total; i++) {
      const d = document.createElement("span");
      d.className = "mv-dot" + (i === active ? " active" : "");
      dots.appendChild(d);
    }
  }

  async function playMovieSegment(text, character, sceneEl, speakerLabel) {
    stopMovieAudio();
    const subAr = $("mvSubAr");
    const pill = $("mvSpeakerPill");
    if (pill) {
      if (speakerLabel) { pill.textContent = speakerLabel; pill.classList.remove("hidden"); }
      else pill.classList.add("hidden");
    }
    if (subAr) {
      subAr.innerHTML = "";
      text.split(/(\s+)/).forEach((tok) => {
        if (!tok || /^\s+$/.test(tok)) { subAr.appendChild(document.createTextNode(tok)); return; }
        const sp = document.createElement("span");
        sp.className = "mv-word";
        sp.textContent = tok;
        subAr.appendChild(sp);
      });
    }

    const voice = $("voiceSelect")?.value || "Hala";
    let audioUrl = null;
    let marks = [];
    try {
      const r = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice, character: character || "", mode: "story" }),
      });
      if (r.ok) {
        const d = await r.json();
        audioUrl = d.audio_url;
        marks = Array.isArray(d.marks) ? d.marks : [];
      }
    } catch {}

    if (!movieActive) return;
    if (audioUrl) {
      const a = new Audio(audioUrl);
      a.playbackRate = state.speed || 1;
      movieAudio = a;
      const wordEls = Array.from(document.querySelectorAll("#mvSubAr .mv-word"));
      const elNorms = wordEls.map((el) => normArWord(el.textContent));
      const wordMarks = marks.filter((m) => m && typeof m.value === "string" && !m.value.trim().startsWith("<"));
      let ptr = 0;
      const markToEl = wordMarks.map((m) => {
        const mn = normArWord(m.value);
        if (!mn) return Math.min(ptr, wordEls.length - 1);
        for (let j = ptr; j < Math.min(ptr + 5, elNorms.length); j++) {
          if (elNorms[j] && (elNorms[j] === mn || elNorms[j].includes(mn) || mn.includes(elNorms[j]))) {
            ptr = j + (elNorms[j] === mn ? 1 : 0);
            return j;
          }
        }
        return Math.min(ptr, wordEls.length - 1);
      });
      let last = -1;
      const sync = () => {
        if (!movieActive) return;
        const ms = a.currentTime * 1000;
        let am = -1;
        for (let i = 0; i < wordMarks.length; i++) {
          if (wordMarks[i].time <= ms) am = i; else break;
        }
        const ti = am >= 0 ? markToEl[am] : -1;
        if (ti !== last) {
          last = ti;
          wordEls.forEach((el, idx) => el.classList.toggle("active", idx === ti));
        }
        if (!a.paused && !a.ended) movieRaf = requestAnimationFrame(sync);
      };
      a.addEventListener("play", () => { movieRaf = requestAnimationFrame(sync); });
      await new Promise((resolve) => {
        a.onended = resolve;
        a.onerror = resolve;
        a.play().catch(resolve);
      });
      if (movieRaf) { cancelAnimationFrame(movieRaf); movieRaf = null; }
      wordEls.forEach((el) => el.classList.remove("active"));
    } else {
      await new Promise((r) => setTimeout(r, 2500));
    }
  }

  async function playMovieScene(idx) {
    const story = state.activeStory;
    if (!story || !movieActive) return;
    const scenes = story.scenes || [];
    if (idx >= scenes.length) {
      $("mvSubAr")?.classList.add("hidden");
      $("mvSubTr")?.classList.add("hidden");
      $("mvEndCard")?.classList.remove("hidden");
      return;
    }
    movieIdx = idx;
    const sc = scenes[idx];
    $("mvEndCard")?.classList.add("hidden");
    $("mvSubAr")?.classList.remove("hidden");
    $("mvSubTr")?.classList.remove("hidden");
    if ($("mvImg")) {
      const mvImg = $("mvImg");
      mvImg.classList.remove("mv-fade-in");
      void mvImg.offsetWidth;
      mvImg.src = sc.illustration_url || storyCoverUrl(story);
      mvImg.classList.add("mv-fade-in");
    }
    if ($("mvSubTr")) $("mvSubTr").textContent = story.title_translations?.[state.lang] || story.title_translations?.en || "";
    renderMovieDots(scenes.length, idx);

    const txt = state.showTashkeel ? (sc.text_ar_tashkeel || sc.text_ar_plain) : (sc.text_ar_plain || sc.text_ar_tashkeel);
    await playMovieSegment(txt, "", sc, "");
    if (!movieActive || moviePaused || movieIdx !== idx) return;

    const dlg = Array.isArray(sc.dialogue) ? sc.dialogue : [];
    for (const ln of dlg) {
      if (!movieActive || moviePaused || movieIdx !== idx) return;
      const dTxt = state.showTashkeel ? (ln.text_ar_tashkeel || ln.text_ar_plain) : (ln.text_ar_plain || ln.text_ar_tashkeel);
      const spk = (ln.speaker || "narrator").toLowerCase();
      await playMovieSegment(dTxt, spk, sc, ln.name_ar || spk);
    }

    if (movieActive && !moviePaused && movieIdx === idx) {
      await new Promise((r) => setTimeout(r, 600));
      if (movieActive && !moviePaused && movieIdx === idx) playMovieScene(idx + 1);
    }
  }

  function renderMovieParticles(topic) {
    const box = $("mvParticles");
    if (!box) return;
    const pool = {
      space: ["✨", "⭐", "🌟", "·"],
      ocean: ["🫧", "💧", "✨", "·"],
      nature: ["🌸", "🦋", "🍃", "✨"],
      animals: ["🦋", "🌿", "✨", "·"],
    }[topic] || ["✨", "⭐", "·"];
    let html = "";
    for (let i = 0; i < 12; i++) {
      const sym = pool[i % pool.length];
      const left = 6 + ((i * 8.3) % 88);
      const dur = 6 + (i % 5) * 1.4;
      const delay = -(i * 0.9);
      const sz = sym === "·" ? "1.6rem" : (0.9 + (i % 3) * 0.25).toFixed(2) + "rem";
      html += `<span class="mv-p" style="left:${left}%;animation-duration:${dur}s;animation-delay:${delay}s;font-size:${sz}">${sym}</span>`;
    }
    box.innerHTML = html;
  }

  async function exportMovieKeepsakeClip() {
    const btn = $("mvSaveVideoBtn");
    const story = state.activeStory;
    if (!story || !btn) return;
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
      alert("Video export works best in Chrome, Edge, or Firefox on desktop.");
      return;
    }
    const origLbl = btn.textContent;
    btn.disabled = true;
    btn.textContent = "⏳ Rendering...";
    try {
      const sc = (story.scenes || [])[movieIdx] || (story.scenes || [])[0];
      if (!sc) throw new Error("No scene");
      const text = state.showTashkeel ? (sc.text_ar_tashkeel || sc.text_ar_plain) : (sc.text_ar_plain || sc.text_ar_tashkeel);
      const voice = $("voiceSelect")?.value || "Hala";

      const ttsRes = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice, mode: "story" }),
      });
      const ttsJson = ttsRes.ok ? await ttsRes.json() : {};

      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");

      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise((res) => {
        img.onload = res;
        img.onerror = res;
        img.src = sc.illustration_url || storyCoverUrl(story);
      });

      const stream = canvas.captureStream(24);
      let audioEl = null;
      let audioCtx = null;
      if (ttsJson.audio_url) {
        audioEl = new Audio(ttsJson.audio_url);
        audioEl.crossOrigin = "anonymous";
        try {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          const srcNode = audioCtx.createMediaElementSource(audioEl);
          const dest = audioCtx.createMediaStreamDestination();
          srcNode.connect(dest);
          srcNode.connect(audioCtx.destination);
          dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
        } catch {}
      }

      const chunks = [];
      const rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus") ? "video/webm;codecs=vp9,opus" : "video/webm" });
      rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

      const doneP = new Promise((res) => { rec.onstop = res; });
      const titleTr = story.title_translations?.[state.lang] || story.title_translations?.en || "RawiNest Story";
      const snippet = (text || "").slice(0, 110) + ((text || "").length > 110 ? "…" : "");

      const drawFrame = (progress) => {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, 1280, 720);
        const scale = 1.0 + progress * 0.08;
        const dw = 1280 * scale;
        const dh = 720 * scale;
        try { ctx.drawImage(img, (1280 - dw) / 2, (720 - dh) / 2, dw, dh); } catch {}
        const grad = ctx.createLinearGradient(0, 440, 0, 720);
        grad.addColorStop(0, "rgba(15,23,42,0)");
        grad.addColorStop(1, "rgba(15,23,42,0.88)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 440, 1280, 280);
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 28px Cairo, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`🪺 RawiNest · ${titleTr}`, 640, 560);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 36px Amiri, serif";
        ctx.direction = "rtl";
        ctx.fillText(snippet, 640, 628, 1160);
        ctx.direction = "ltr";
      };

      rec.start();
      const startTs = performance.now();
      let maxMs = 6000;
      if (audioEl) {
        await audioEl.play().catch(() => {});
        if (audioEl.duration && isFinite(audioEl.duration)) {
          maxMs = Math.min(25000, Math.max(4000, audioEl.duration * 1000));
        }
      }

      const loop = (now) => {
        const elapsed = now - startTs;
        drawFrame(Math.min(1, elapsed / maxMs));
        if (elapsed < maxMs && (!audioEl || !audioEl.ended)) {
          requestAnimationFrame(loop);
        } else {
          rec.stop();
        }
      };
      requestAnimationFrame(loop);
      await doneP;
      if (audioEl) audioEl.pause();
      if (audioCtx) audioCtx.close().catch(() => {});

      const blob = new Blob(chunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(story.story_id || "rawinest-story")}-scene-${movieIdx + 1}.webm`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      btn.textContent = "✅ Saved!";
      setTimeout(() => { btn.textContent = origLbl; btn.disabled = false; }, 1800);
    } catch {
      btn.textContent = origLbl;
      btn.disabled = false;
      alert("Could not export video clip in this browser.");
    }
  }

  $("mvSaveVideoBtn")?.addEventListener("click", exportMovieKeepsakeClip);

  $("playMovieBtn")?.addEventListener("click", () => {
    const story = state.activeStory;
    if (!story) return;
    if (activeAudio) { activeAudio.pause(); activeAudio = null; }
    movieActive = true;
    moviePaused = false;
    if ($("mvTitleTr")) $("mvTitleTr").textContent = story.title_translations?.[state.lang] || story.title_translations?.en || "";
    if ($("mvToggleBtn")) $("mvToggleBtn").textContent = "⏸";
    renderMovieParticles(story.topic || "space");
    $("movieModal")?.classList.remove("hidden");
    playMovieScene(state.sceneIndex || 0);
  });
  $("mvCloseBtn")?.addEventListener("click", closeMovieMode);
  $("mvFinishBtn")?.addEventListener("click", closeMovieMode);
  $("mvReplayBtn")?.addEventListener("click", () => { moviePaused = false; playMovieScene(0); });
  $("mvPrevBtn")?.addEventListener("click", () => { moviePaused = false; playMovieScene(Math.max(0, movieIdx - 1)); });
  $("mvNextBtn")?.addEventListener("click", () => { moviePaused = false; playMovieScene(movieIdx + 1); });
  $("mvToggleBtn")?.addEventListener("click", () => {
    if (!movieAudio) return;
    if (movieAudio.paused) { moviePaused = false; $("mvToggleBtn").textContent = "⏸"; movieAudio.play(); }
    else { moviePaused = true; $("mvToggleBtn").textContent = "▶"; movieAudio.pause(); }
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
const SUBTOPICS_BY_TOPIC = {
  space: [
    { id: "astronaut", en: "👩‍🚀 Astronaut", fr: "👩‍🚀 Astronaute", de: "👩‍🚀 Astronaut", es: "👩‍🚀 Astronauta" },
    { id: "moon and stars", en: "🌙 Moon & Stars", fr: "🌙 Lune & Étoiles", de: "🌙 Mond & Sterne", es: "🌙 Luna y Estrellas" },
    { id: "rockets", en: "🚀 Rockets", fr: "🚀 Fusées", de: "🚀 Raketen", es: "🚀 Cohetes" },
    { id: "planets", en: "🪐 Planets", fr: "🪐 Planètes", de: "🪐 Planeten", es: "🪐 Planetas" },
  ],
  animals: [
    { id: "jungle", en: "🐒 Jungle", fr: "🐒 Jungle", de: "🐒 Dschungel", es: "🐒 Selva" },
    { id: "dinosaurs", en: "🦕 Dinosaurs", fr: "🦕 Dinosaures", de: "🦕 Dinosaurier", es: "🦕 Dinosaurios" },
    { id: "pets", en: "🐱 Cute Pets", fr: "🐱 Animaux de compagnie", de: "🐱 Haustiere", es: "🐱 Mascotas" },
    { id: "desert animals", en: "🐪 Desert Animals", fr: "🐪 Désert", de: "🐪 Wüstentiere", es: "🐪 Desierto" },
  ],
  football: [
    { id: "football match", en: "⚽ Football", fr: "⚽ Football", de: "⚽ Fußball", es: "⚽ Fútbol" },
    { id: "swimming", en: "🏊 Swimming", fr: "🏊 Natation", de: "🏊 Schwimmen", es: "🏊 Natación" },
    { id: "basketball", en: "🏀 Basketball", fr: "🏀 Basket", de: "🏀 Basketball", es: "🏀 Baloncesto" },
    { id: "running race", en: "🏃 Running", fr: "🏃 Course", de: "🏃 Laufen", es: "🏃 Carrera" },
  ],
  science: [
    { id: "robots", en: "🤖 Robots", fr: "🤖 Robots", de: "🤖 Roboter", es: "🤖 Robots" },
    { id: "experiments", en: "🧪 Experiments", fr: "🧪 Expériences", de: "🧪 Experimente", es: "🧪 Experimentos" },
    { id: "inventions", en: "💡 Inventions", fr: "💡 Inventions", de: "💡 Erfindungen", es: "💡 Inventos" },
    { id: "weather", en: "🌈 Weather", fr: "🌈 Météo", de: "🌈 Wetter", es: "🌈 Clima" },
  ],
  ocean: [
    { id: "coral reef", en: "🐠 Coral Reef", fr: "🐠 Récif corallien", de: "🐠 Korallenriff", es: "🐠 Arrecife" },
    { id: "dolphins", en: "🐬 Dolphins", fr: "🐬 Dauphins", de: "🐬 Delfine", es: "🐬 Delfines" },
    { id: "submarine", en: "🚤 Submarine", fr: "🚤 Sous-marin", de: "🚤 U-Boot", es: "🚤 Submarino" },
    { id: "treasure map", en: "🗺️ Treasure Map", fr: "🗺️ Carte au trésor", de: "🗺️ Schatzkarte", es: "🗺️ Mapa del tesoro" },
  ],
  heritage: [
    { id: "arab legends", en: "📜 Arab Legends", fr: "📜 Légendes arabes", de: "📜 Arabische Legenden", es: "📜 Leyendas árabes" },
    { id: "world cities", en: "🏛️ World Cities", fr: "🏛️ Villes du monde", de: "🏛️ Weltstädte", es: "🏛️ Ciudades del mundo" },
    { id: "ancient history", en: "⏳ Ancient History", fr: "⏳ Histoire ancienne", de: "⏳ Geschichte", es: "⏳ Historia antigua" },
    { id: "family traditions", en: "🪔 Traditions", fr: "🪔 Traditions", de: "🪔 Traditionen", es: "🪔 Tradiciones" },
  ],
  cooking: [
    { id: "baking bread", en: "🥖 Baking Bread", fr: "🥖 Faire du pain", de: "🥖 Brot backen", es: "🥖 Hacer pan" },
    { id: "family recipe", en: "🍲 Family Recipe", fr: "🍲 Recette familiale", de: "🍲 Familienrezept", es: "🍲 Receta familiar" },
    { id: "fruit salad", en: "🍓 Fruit Salad", fr: "🍓 Salade de fruits", de: "🍓 Obstsalat", es: "🍓 Ensalada de frutas" },
    { id: "sweet treats", en: "🧁 Sweet Treats", fr: "🧁 Douceurs", de: "🧁 Leckereien", es: "🧁 Dulces" },
  ],
  nature: [
    { id: "forest", en: "🌲 Forest", fr: "🌲 Forêt", de: "🌲 Wald", es: "🌲 Bosque" },
    { id: "gardening", en: "🌻 Gardening", fr: "🌻 Jardinage", de: "🌻 Gärtnern", es: "🌻 Jardinería" },
    { id: "mountains", en: "⛰️ Mountains", fr: "⛰️ Montagnes", de: "⛰️ Berge", es: "⛰️ Montañas" },
    { id: "seasons", en: "🍂 Seasons", fr: "🍂 Saisons", de: "🍂 Jahreszeiten", es: "🍂 Estaciones" },
  ],
};

function renderSubtopics() {
  const wrap = $("createSubtopicChips");
  const lbl = $("createSubtopicLabel");
  if (!wrap) return;
  const lang = state.lang || "en";
  const lblMap = { en: "Optional sub-topic:", fr: "Sous-thème (optionnel) :", de: "Unterthema (optional):", es: "Subtema (opcional):" };
  const anyMap = { en: "✨ Surprise me", fr: "✨ Surprends-moi", de: "✨ Überrasch mich", es: "✨ Sorpréndeme" };
  if (lbl) lbl.textContent = lblMap[lang] || lblMap.en;
  const items = SUBTOPICS_BY_TOPIC[state.createTopic] || [];
  wrap.innerHTML = "";
  const allChip = document.createElement("button");
  allChip.type = "button";
  allChip.className = "subtopic-chip" + (!state.createSubtopic ? " active" : "");
  allChip.textContent = anyMap[lang] || anyMap.en;
  allChip.addEventListener("click", () => {
    state.createSubtopic = "";
    renderSubtopics();
  });
  wrap.appendChild(allChip);
  items.forEach((it) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "subtopic-chip" + (state.createSubtopic === it.id ? " active" : "");
    b.textContent = it[lang] || it.en;
    b.addEventListener("click", () => {
      state.createSubtopic = it.id;
      renderSubtopics();
    });
    wrap.appendChild(b);
  });
}

  document.querySelectorAll("#createTopicGrid .topic-card").forEach((card) => {
    card.addEventListener("click", () => {
      document.querySelectorAll("#createTopicGrid .topic-card").forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      state.createTopic = card.dataset.topic;
      state.createSubtopic = "";
      renderSubtopics();
    });
  });
  renderSubtopics();

  // Create modal language & length pills
  document.querySelectorAll("#createLangPills .seg-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll("#createLangPills .seg-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      state.createLangMode = pill.dataset.langMode;
      const compWrap = $("createCompanionWrap");
      if (compWrap) compWrap.classList.toggle("hidden", state.createLangMode !== "bilingual");
      if (state.createLangMode === "bilingual") {
        state.createCompanionLang = state.lang || "en";
        document.querySelectorAll("#createCompanionPills .comp-pill").forEach((cp) => {
          cp.classList.toggle("active", cp.dataset.comp === state.createCompanionLang);
        });
      }
    });
  });
  document.querySelectorAll("#createCompanionPills .comp-pill").forEach((cp) => {
    cp.addEventListener("click", () => {
      document.querySelectorAll("#createCompanionPills .comp-pill").forEach((x) => x.classList.remove("active"));
      cp.classList.add("active");
      state.createCompanionLang = cp.dataset.comp;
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
          subtopic: state.createSubtopic || "",
          review_words: getReviewWordsForStory(),
          story_language: state.createLangMode,
          story_length: state.createLength,
          multi_character: state.createMultiChar,
          characters: state.createCharacters,
          owner_id: getOwnerId(),
          child_id: getActiveChild()?.id || "",
          companion: document.querySelector("#createFriendPills .cu-pill.active")?.dataset.comp || "",
          moral_value: document.querySelector("#createMoralPills .cu-pill.active")?.dataset.moral || "",
          parent_note: ($("parentNoteInput")?.value || "").trim().slice(0, 140),
          avatar_desc: describeChildAvatar(typeof getActiveChild === "function" ? getActiveChild() : null),
          avoid_titles: (state.stories || [])
            .filter((s) => s.source === "bedrock")
            .slice(0, 8)
            .map((s) => s.title_translations?.en || s.title_ar_plain || "")
            .filter(Boolean),
        }),
      });
      if (resp.status === 202) {
        // Async job: poll GET /api/stories?id=<job_id> so Pass-2 Sonnet 4.6 proofreading ALWAYS completes
        const job = await resp.json();
        const jobId = job.story_id;
        let readyStory = null;
        for (let attempt = 0; attempt < 34; attempt++) {
          await new Promise((r) => setTimeout(r, 2500));
          const poll = await fetch(`/api/stories?id=${encodeURIComponent(jobId)}`);
          if (!poll.ok) continue;
          const data = await poll.json();
          if (data.status === "error") {
            throw new Error(data.error || "Story generation failed");
          }
          if (data.status !== "generating" && Array.isArray(data.scenes)) {
            readyStory = data;
            break;
          }
        }
        if (!readyStory) {
          throw new Error("Story generation is still finishing — please check My Generated Stories in a moment.");
        }
        const ac = getActiveChild();
        if (ac) {
          readyStory.child_id = readyStory.child_id || ac.id;
          readyStory.child_name = readyStory.child_name || ac.name || "";
        }
        stepEls.forEach((el) => {
          el.classList.remove("active");
          el.classList.add("done");
        });
        state.stories.unshift(readyStory);
        setTimeout(() => {
          $("createModal").classList.add("hidden");
          resetCreateModalView();
          openStory(readyStory);
        }, 450);
      } else if (resp.ok) {
        const story = await resp.json();
        const ac = getActiveChild();
        if (ac) {
          story.child_id = story.child_id || ac.id;
          story.child_name = story.child_name || ac.name || "";
        }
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
      } else if (resp.status === 503 || resp.status === 504) {
        // Lambda may finish saving right after API Gateway's 30s timeout — poll once
        const beforeIds = new Set((state.stories || []).map((x) => x.story_id));
        await new Promise((r) => setTimeout(r, 4500));
        const refreshed = await loadStoriesWithFallback();
        const freshStory = (refreshed || []).find((x) => x.source === "bedrock" && !beforeIds.has(x.story_id));
        if (freshStory) {
          state.stories = refreshed;
          renderLibrary();
          $("createModal").classList.add("hidden");
          resetCreateModalView();
          openStory(freshStory);
        } else {
          resetCreateModalView();
          alert("Story generation took longer than usual. Please check My Generated Stories in a moment or try Short (5m).");
        }
      } else {
        const errData = await resp.json().catch(() => ({}));
        resetCreateModalView();
        alert(errData.error || `Could not generate story (HTTP ${resp.status}). Please try again.`);
      }
    } catch {
      resetCreateModalView();
      alert("Network error while generating story. Please try again.");
    } finally {
      clearInterval(stepTimer);
      btn.textContent = "✨ Generate My Story";
      btn.disabled = false;
    }
  });

  // Bedtime Mode toggle (calm dark theme + native Polly 82% bedtime voice — no pitch warping)
  $("bedtimeBtn")?.addEventListener("click", () => {
    const on = document.body.classList.toggle("bedtime-mode");
    $("bedtimeBtn").textContent = on ? "☀️ Day" : "🌙 Bedtime";
    state.speed = 1.0;
    if ($("speedBtn")) $("speedBtn").textContent = "1.0×";
    if (activeAudio) activeAudio.playbackRate = 1.0;
  });

  // Continue this Adventure (Episode 2 sequel generator)
  $("continueAdventureBtn")?.addEventListener("click", () => {
    const prev = state.activeStory;
    if (!prev) return;
    openCreateModal();
    if (prev.topic) {
      const tCard = document.querySelector(`#createTopicGrid .topic-card[data-topic="${prev.topic}"]`);
      if (tCard) tCard.click();
    }
    if (prev.companion) {
      const cPill = document.querySelector(`#createFriendPills .cu-pill[data-comp="${prev.companion}"]`);
      if (cPill) cPill.click();
    }
    if (prev.moral_value) {
      const mPill = document.querySelector(`#createMoralPills .cu-pill[data-moral="${prev.moral_value}"]`);
      if (mPill) mPill.click();
    }
    const prevTitle = prev.title_translations?.en || prev.title_ar_plain || "the last adventure";
    const noteEl = $("parentNoteInput");
    if (noteEl) noteEl.value = `Part 2 sequel continuing directly after: ${prevTitle}`.slice(0, 140);
    const detailsEl = $("createMoreOpts");
    if (detailsEl) detailsEl.open = true;
  });

  $("heroNameInput")?.addEventListener("input", updateHeroArPreview);

  // Story Universe pill toggles
  document.querySelectorAll("#createFriendPills .cu-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll("#createFriendPills .cu-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
    });
  });
  document.querySelectorAll("#createMoralPills .cu-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll("#createMoralPills .cu-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
    });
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
    if (typeof renderMagicHome === "function") renderMagicHome();
  renderFlashcards();
  });
}

init();
