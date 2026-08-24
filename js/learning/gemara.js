import { api } from '../utils/api.js';
import { calcQuizReward } from '../utils/xp-formulas.js';
import { getCurrentPlayer } from '../auth/auth.js';

let dictionary = [];
let consecutiveWrong = 0;
let onQuizReward = null;

const DEMO_CARDS = [
  {
    ContentID: 'demo_1',
    GemaraText: 'מֵאֵימָתַי קוֹרִין אֶת שְׁמַע בָּעַרְבִית? מִשָּׁעָה שֶׁהַכֹּהֲנִים נִכְנָסִים לֶאֱכֹל בִּתְרוּמָתָן.',
    IsAggadah: 'FALSE',
    VideoDriveLink: '',
    QuizQuestion: 'מתי קורין את שמע בערב?',
    QuizOptionsJSON: ['משעה שהכהנים נכנסים לאכול בתרומתן', 'מחצות הלילה', 'משעלה עמוד השחר', 'מהנץ החמה'],
    QuizCorrectIndex: 0,
  },
  {
    ContentID: 'demo_2',
    GemaraText: 'עַד סוֹף הָאַשְׁמוּרָה הָרִאשׁוֹנָה, דִּבְרֵי רַבִּי אֱלִיעֶזֶר. וַחֲכָמִים אוֹמְרִים: עַד חֲצוֹת.',
    IsAggadah: 'FALSE',
    VideoDriveLink: '',
    QuizQuestion: 'עד מתי לפי רבי אליעזר?',
    QuizOptionsJSON: ['עד סוף האשמורה הראשונה', 'עד חצות', 'עד עלות השחר', 'עד הנץ'],
    QuizCorrectIndex: 0,
  },
  {
    ContentID: 'demo_3',
    GemaraText: 'רַבָּן גַּמְלִיאֵל אוֹמֵר: עַד שֶׁיַּעֲלֶה עַמּוּד הַשַּׁחַר. מַעֲשֶׂה וּבָאוּ בָנָיו מִבֵּית הַמִּשְׁתֶּה.',
    IsAggadah: 'TRUE',
    VideoDriveLink: '',
    QuizQuestion: 'מה אומר רבן גמליאל?',
    QuizOptionsJSON: ['עד חצות', 'עד עלות השחר', 'עד הנץ', 'עד סוף האשמורה'],
    QuizCorrectIndex: 1,
  },
];

const DEMO_DICT = [
  { Word: 'מֵאֵימָתַי', LiteralTranslation: 'מאימתי / מתי', SchottensteinNote: 'שאלת זמן — מתי מתחיל זמן ק"ש', RootWord: 'אימתי' },
  { Word: 'קוֹרִין', LiteralTranslation: 'קורין / קוראים', SchottensteinNote: 'קריאת שמע — לקרוא', RootWord: 'קרה' },
  { Word: 'בִּתְרוּמָתָן', LiteralTranslation: 'בתרומתן', SchottensteinNote: 'תרומה — מתנת כהנים', RootWord: 'תרומה' },
  { Word: 'אַשְׁמוּרָה', LiteralTranslation: 'אשמורה', SchottensteinNote: 'שמורת הלילה — שליש מהלילה', RootWord: 'שמר' },
  { Word: 'עַמּוּד', LiteralTranslation: 'עמוד / זריחה', SchottensteinNote: 'עמוד השחר — עלות השחר', RootWord: 'עמד' },
];

export function initLearning(onReward) {
  onQuizReward = onReward;
  loadSugya('sugya_001');
}

async function loadSugya(sugyaId) {
  const container = document.getElementById('learning-cards');
  container.innerHTML = '<p style="text-align:center;padding:2rem;">טוען סוגיה...</p>';

  try {
    const [contentRes, dictRes] = await Promise.all([
      api.getContent(sugyaId),
      api.getDictionary(sugyaId),
    ]);
    renderCards(contentRes.cards.length ? contentRes.cards : DEMO_CARDS);
    dictionary = dictRes.entries.length ? dictRes.entries : DEMO_DICT;
  } catch {
    renderCards(DEMO_CARDS);
    dictionary = DEMO_DICT;
  }
}

function renderCards(cards) {
  const container = document.getElementById('learning-cards');
  container.innerHTML = '';

  cards.forEach((card, idx) => {
    const el = document.createElement('div');
    el.className = 'gemara-card';
    el.dataset.cardIndex = idx;

    const textHtml = tokenizeGemara(card.GemaraText);
    el.innerHTML = textHtml;

    el.querySelectorAll('.gemara-word').forEach((wordEl) => {
      wordEl.addEventListener('click', (e) => showWordPopup(e, wordEl.dataset.word));
    });

    if (card.QuizQuestion) {
      el.appendChild(buildQuiz(card));
    }

    if (String(card.IsAggadah).toUpperCase() === 'TRUE') {
      const storyBtn = document.createElement('button');
      storyBtn.className = 'btn btn-story';
      storyBtn.textContent = '🎬 צפה בסיפור';
      storyBtn.addEventListener('click', () => openVideoModal(card.VideoDriveLink));
      el.appendChild(storyBtn);
    }

    container.appendChild(el);
  });
}

function tokenizeGemara(text) {
  const words = text.split(/(\s+)/);
  return words
    .map((w) => {
      if (/^\s+$/.test(w)) return w;
      const clean = w.replace(/[.,?!;:]/g, '');
      const inDict = dictionary.some((d) => d.Word === clean || clean.includes(d.Word.replace(/[\u0591-\u05C7]/g, '')));
      if (inDict || w.length > 2) {
        return `<span class="gemara-word" data-word="${clean}">${w}</span>`;
      }
      return w;
    })
    .join('');
}

function showWordPopup(event, word) {
  document.querySelectorAll('.word-popup').forEach((p) => p.remove());

  const entry = dictionary.find((d) => d.Word === word || word.includes(d.Word));
  if (!entry) return;

  const popup = document.createElement('div');
  popup.className = 'word-popup';
  popup.innerHTML = `
    <h4>${entry.Word}</h4>
    <p><strong>תרגום:</strong> ${entry.LiteralTranslation}</p>
    <p>${entry.SchottensteinNote}</p>
    <p class="root">שורש: ${entry.RootWord}</p>
  `;

  popup.style.top = event.clientY + 10 + 'px';
  popup.style.right = window.innerWidth - event.clientX + 10 + 'px';

  document.body.appendChild(popup);

  const close = (e) => {
    if (!popup.contains(e.target)) {
      popup.remove();
      document.removeEventListener('click', close);
    }
  };
  setTimeout(() => document.addEventListener('click', close), 100);
}

function buildQuiz(card) {
  const section = document.createElement('div');
  section.className = 'quiz-section';
  section.innerHTML = `<h3>❓ ${card.QuizQuestion}</h3>`;

  const options = Array.isArray(card.QuizOptionsJSON)
    ? card.QuizOptionsJSON
    : JSON.parse(card.QuizOptionsJSON || '[]');

  options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-option';
    btn.textContent = opt;
    btn.addEventListener('click', () => handleQuizAnswer(btn, section, i, Number(card.QuizCorrectIndex), card));
    section.appendChild(btn);
  });

  return section;
}

async function handleQuizAnswer(btn, section, selected, correct, card) {
  section.querySelectorAll('.quiz-option').forEach((b) => (b.disabled = true));

  const isCorrect = selected === correct;
  btn.classList.add(isCorrect ? 'correct' : 'wrong');

  if (!isCorrect) {
    consecutiveWrong++;
    section.querySelectorAll('.quiz-option')[correct]?.classList.add('correct');

    if (consecutiveWrong >= 3) {
      const hint = document.createElement('div');
      hint.className = 'hint-box';
      hint.innerHTML = '💡 <strong>רמז Schottenstein:</strong> עיין בפירוש — הכוונה לזמן שבו הכהנים אוכלים את תרומתן.';
      section.appendChild(hint);
      consecutiveWrong = 0;
    }
    return;
  }

  consecutiveWrong = 0;
  const player = getCurrentPlayer();
  const level = Number(player?.Level) || 1;
  const streakTier = Number(player?.StreakTier) || 1;
  const reward = calcQuizReward(level, streakTier);

  try {
    const result = await api.submitQuiz({
      email: player?.Email,
      correct: true,
      reward,
    });
    if (onQuizReward) onQuizReward(reward, result.newZuzim);
  } catch {
    if (onQuizReward) onQuizReward(reward, (Number(player?.Zuzim) || 0) + reward);
  }

  const feedback = document.createElement('div');
  feedback.className = 'hint-box';
  feedback.innerHTML = `✅ נכון! +${reward} זוז`;
  section.appendChild(feedback);
}

function openVideoModal(driveLink) {
  const modal = document.getElementById('video-modal');
  const video = document.getElementById('story-video');
  modal.classList.remove('hidden');

  if (driveLink) {
    const fileId = extractDriveFileId(driveLink);
    video.src = fileId
      ? `https://drive.google.com/uc?export=download&id=${fileId}`
      : '';
  } else {
    video.removeAttribute('src');
  }

  document.getElementById('close-video').onclick = () => {
    modal.classList.add('hidden');
    video.pause();
    video.removeAttribute('src');
  };
}

function extractDriveFileId(url) {
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}
