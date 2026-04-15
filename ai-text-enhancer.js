const state = {
  selectedTone: "professional",
  currentMode: "enhanced",
  currentOutput: "",
  loading: false,
  history: JSON.parse(localStorage.getItem("textify_history") || "[]")
};

const elements = {
  inputText: document.getElementById("inputText"),
  btnEnhance: document.getElementById("btnEnhance"),
  btnClear: document.getElementById("btnClear"),
  btnCopy: document.getElementById("btnCopy"),
  btnReuseAsInput: document.getElementById("btnReuseAsInput"),
  btnDownload: document.getElementById("btnDownload"),
  btnClearHistory: document.getElementById("btnClearHistory"),
  charCount: document.getElementById("charCount"),
  outputSection: document.getElementById("outputSection"),
  skeleton: document.getElementById("skeleton"),
  errorBox: document.getElementById("errorBox"),
  enhancedView: document.getElementById("enhancedView"),
  diffView: document.getElementById("diffView"),
  statsBar: document.getElementById("statsBar"),
  outputText: document.getElementById("outputText"),
  diffOriginal: document.getElementById("diffOriginal"),
  diffImproved: document.getElementById("diffImproved"),
  historySection: document.getElementById("historySection"),
  historyList: document.getElementById("historyList"),
  statWords: document.getElementById("statWords"),
  statChars: document.getElementById("statChars"),
  statDiff: document.getElementById("statDiff"),
  statTone: document.getElementById("statTone")
};

const enhanceButtonMarkup = elements.btnEnhance.innerHTML;
const copyButtonLabel = elements.btnCopy.textContent;

initializeApp();

function initializeApp() {
  bindToneButtons();
  bindModeButtons();
  bindActions();
  renderHistory();
  updateCounts();
}

function bindToneButtons() {
  document.querySelectorAll(".tone-btn").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".tone-btn").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      state.selectedTone = button.dataset.tone;
      if (state.currentOutput) {
        showOutput(state.currentOutput, elements.inputText.value.trim());
      }
    });
  });
}

function bindModeButtons() {
  document.querySelectorAll(".mode-btn").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".mode-btn").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      state.currentMode = button.dataset.mode;
      if (state.currentOutput) {
        showOutput(state.currentOutput, elements.inputText.value.trim());
      }
    });
  });
}

function bindActions() {
  elements.inputText.addEventListener("input", updateCounts);

  elements.btnClear.addEventListener("click", () => {
    elements.inputText.value = "";
    state.currentOutput = "";
    updateCounts();
    hideOutput();
  });

  elements.btnEnhance.addEventListener("click", enhanceText);

  elements.btnCopy.addEventListener("click", async () => {
    if (!state.currentOutput) return;
    await navigator.clipboard.writeText(state.currentOutput);
    elements.btnCopy.classList.add("copied");
    elements.btnCopy.textContent = "Copied";
    setTimeout(() => {
      elements.btnCopy.classList.remove("copied");
      elements.btnCopy.textContent = copyButtonLabel;
    }, 1600);
  });

  elements.btnReuseAsInput.addEventListener("click", () => {
    if (!state.currentOutput) return;
    elements.inputText.value = state.currentOutput;
    state.currentOutput = "";
    updateCounts();
    hideOutput();
    elements.inputText.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  elements.btnDownload.addEventListener("click", () => {
    if (!state.currentOutput) return;
    const blob = new Blob([state.currentOutput], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "enhanced-text.txt";
    link.click();
    URL.revokeObjectURL(url);
  });

  elements.btnClearHistory.addEventListener("click", () => {
    state.history = [];
    localStorage.removeItem("textify_history");
    renderHistory();
  });
}

function updateCounts() {
  const value = elements.inputText.value;
  const chars = value.length;
  const words = getWordCount(value);
  elements.charCount.textContent = `${chars} character${chars === 1 ? "" : "s"} - ${words} word${words === 1 ? "" : "s"}`;
}

function enhanceText() {
  const text = elements.inputText.value.trim();

  if (!text || state.loading) {
    if (!text) {
      showInlineError("Add some text first, then try again.");
    }
    return;
  }

  state.loading = true;
  setLoadingState(true);
  showLoadingState();

  window.setTimeout(() => {
    const output = buildEnhancedResult(text, state.selectedTone);
    state.currentOutput = output;
    saveToHistory(text, output, state.selectedTone);
    showOutput(output, text);
    state.loading = false;
    setLoadingState(false);
  }, 350);
}

function buildEnhancedResult(text, tone) {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => polishParagraph(paragraph, tone));

  if (!paragraphs.length) {
    return "Please enter some text so I can improve it.";
  }

  return paragraphs.join("\n\n");
}

function polishParagraph(paragraph, tone) {
  let value = paragraph
    .replace(/\s+/g, " ")
    .replace(/\bi\b/g, "I")
    .replace(/\bdont\b/gi, "don't")
    .replace(/\bcant\b/gi, "can't")
    .replace(/\bwont\b/gi, "won't")
    .replace(/\bim\b/gi, "I'm")
    .replace(/\bive\b/gi, "I've")
    .replace(/\bid\b/gi, "I'd")
    .replace(/\bill\b/gi, "I'll")
    .replace(/\bu\b/gi, "you")
    .replace(/\bur\b/gi, "your")
    .replace(/\btho\b/gi, "though")
    .replace(/\bpls\b/gi, "please")
    .replace(/\bmsg\b/gi, "message")
    .replace(/\be-mail\b/gi, "email")
    .trim();

  value = fixSentenceSpacing(value);
  value = capitalizeSentences(value);
  value = ensureSentencePunctuation(value);
  value = applyTone(value, tone);
  return value;
}

function fixSentenceSpacing(text) {
  return text
    .replace(/\s+([,.;!?])/g, "$1")
    .replace(/([,.;!?])([^\s])/g, "$1 $2")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function capitalizeSentences(text) {
  return text.replace(/(^|[.!?]\s+)([a-z])/g, (match, prefix, char) => `${prefix}${char.toUpperCase()}`);
}

function ensureSentencePunctuation(text) {
  if (!text) return text;
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

function applyTone(text, tone) {
  switch (tone) {
    case "formal":
      return text
        .replace(/\bcan't\b/gi, "cannot")
        .replace(/\bdon't\b/gi, "do not")
        .replace(/\bwon't\b/gi, "will not")
        .replace(/\bI'm\b/g, "I am");
    case "friendly":
      return softenText(text, "friendly");
    case "persuasive":
      return softenText(text, "persuasive");
    case "concise":
      return makeConcise(text);
    case "academic":
      return text
        .replace(/\bget\b/gi, "obtain")
        .replace(/\bshow\b/gi, "demonstrate")
        .replace(/\bhelp\b/gi, "assist");
    case "creative":
      return softenText(text, "creative");
    case "casual":
      return softenText(text, "casual");
    case "professional":
    default:
      return text;
  }
}

function softenText(text, tone) {
  if (tone === "friendly") {
    return text.replace(/\bPlease\b/g, "Please").replace(/\bI need\b/gi, "I'd like");
  }

  if (tone === "persuasive") {
    return text.replace(/\bI think\b/gi, "I strongly believe");
  }

  if (tone === "creative") {
    return text.replace(/\bvery\b/gi, "remarkably");
  }

  if (tone === "casual") {
    return text.replace(/\bdo not\b/gi, "don't").replace(/\bcannot\b/gi, "can't");
  }

  return text;
}

function makeConcise(text) {
  return text
    .replace(/\bin order to\b/gi, "to")
    .replace(/\bdue to the fact that\b/gi, "because")
    .replace(/\bat this point in time\b/gi, "now")
    .replace(/\bfor the purpose of\b/gi, "for")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function showLoadingState() {
  elements.outputSection.style.display = "block";
  elements.skeleton.style.display = "block";
  elements.errorBox.style.display = "none";
  elements.enhancedView.style.display = "none";
  elements.diffView.style.display = "none";
  elements.statsBar.style.display = "none";
}

function showOutput(output, original) {
  elements.outputSection.style.display = "block";
  elements.skeleton.style.display = "none";
  elements.errorBox.style.display = "none";

  if (state.currentMode === "enhanced") {
    elements.enhancedView.style.display = "block";
    elements.diffView.style.display = "none";
    elements.outputText.textContent = output;
  } else {
    elements.enhancedView.style.display = "none";
    elements.diffView.style.display = "block";
    elements.diffOriginal.textContent = original;
    elements.diffImproved.textContent = output;
  }

  updateStats(output, original);
}

function updateStats(output, original) {
  const originalWords = getWordCount(original);
  const outputWords = getWordCount(output);
  const delta = outputWords - originalWords;

  elements.statWords.textContent = String(outputWords);
  elements.statChars.textContent = String(output.length);
  elements.statDiff.textContent = `${delta >= 0 ? "+" : ""}${delta}`;
  elements.statDiff.className = `stat-value ${delta <= 0 ? "green" : "red"}`;
  elements.statTone.textContent = capitalize(state.selectedTone);
  elements.statsBar.style.display = "flex";
}

function hideOutput() {
  elements.outputSection.style.display = "none";
  elements.errorBox.style.display = "none";
  elements.skeleton.style.display = "none";
  elements.enhancedView.style.display = "none";
  elements.diffView.style.display = "none";
  elements.statsBar.style.display = "none";
}

function setLoadingState(isLoading) {
  elements.btnEnhance.disabled = isLoading;
  elements.btnEnhance.innerHTML = isLoading
    ? '<div class="spinner"></div> Enhancing...'
    : enhanceButtonMarkup;
}

function showInlineError(message) {
  elements.outputSection.style.display = "block";
  elements.errorBox.textContent = message;
  elements.errorBox.style.display = "block";
}

function saveToHistory(original, enhanced, tone) {
  const entry = {
    id: Date.now(),
    original,
    enhanced,
    tone,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  };

  state.history.unshift(entry);
  state.history = state.history.slice(0, 10);
  localStorage.setItem("textify_history", JSON.stringify(state.history));
  renderHistory();
}

function renderHistory() {
  if (!state.history.length) {
    elements.historySection.style.display = "none";
    elements.historyList.innerHTML = "";
    return;
  }

  elements.historySection.style.display = "block";
  elements.historyList.innerHTML = "";

  state.history.forEach((item) => {
    const node = document.createElement("div");
    node.className = "history-item";
    node.innerHTML = `
      <span class="history-preview">${escapeHtml(item.original)}</span>
      <div class="history-meta">
        <span class="history-tone">${escapeHtml(item.tone)}</span>
        <span class="history-time">${escapeHtml(item.time)}</span>
      </div>
    `;

    node.addEventListener("click", () => {
      elements.inputText.value = item.original;
      state.currentOutput = item.enhanced;
      state.selectedTone = item.tone;
      updateCounts();
      syncToneButtons(item.tone);
      showOutput(item.enhanced, item.original);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    elements.historyList.appendChild(node);
  });
}

function syncToneButtons(tone) {
  document.querySelectorAll(".tone-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.tone === tone);
  });
}

function getWordCount(value) {
  const trimmed = value.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
