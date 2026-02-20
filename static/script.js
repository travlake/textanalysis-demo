const uploadZone = document.getElementById("upload-zone");
const fileInput = document.getElementById("file-input");
const fileNameEl = document.getElementById("file-name");
const analyzeBtn = document.getElementById("analyze-btn");
const loadingEl = document.getElementById("loading");
const errorEl = document.getElementById("error-msg");
const resultsEl = document.getElementById("results");

let selectedFile = null;

// Drag and drop
uploadZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  uploadZone.classList.add("drag-over");
});
uploadZone.addEventListener("dragleave", () => {
  uploadZone.classList.remove("drag-over");
});
uploadZone.addEventListener("drop", (e) => {
  e.preventDefault();
  uploadZone.classList.remove("drag-over");
  if (e.dataTransfer.files.length) selectFile(e.dataTransfer.files[0]);
});
uploadZone.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => {
  if (fileInput.files.length) selectFile(fileInput.files[0]);
});

function selectFile(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  if (!["pdf", "txt"].includes(ext)) {
    showError("Only PDF and TXT files are supported.");
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    showError("File size must be under 10 MB.");
    return;
  }
  selectedFile = file;
  fileNameEl.textContent = file.name;
  fileNameEl.style.display = "block";
  analyzeBtn.style.display = "inline-block";
  hideError();
}

analyzeBtn.addEventListener("click", async () => {
  if (!selectedFile) return;
  analyzeBtn.disabled = true;
  loadingEl.style.display = "block";
  resultsEl.style.display = "none";
  hideError();

  const form = new FormData();
  form.append("file", selectedFile);

  try {
    const res = await fetch("/analyze", { method: "POST", body: form });
    const data = await res.json();
    if (data.error) {
      showError(data.error);
    } else {
      renderResults(data);
    }
  } catch (err) {
    showError("Network error. Is the server running?");
  } finally {
    loadingEl.style.display = "none";
    analyzeBtn.disabled = false;
  }
});

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.style.display = "block";
}
function hideError() {
  errorEl.style.display = "none";
}

function renderResults(data) {
  // Summary
  document.getElementById("summary-text").textContent = data.summary || "";

  // Sentiment gauge
  const score = data.sentiment.score;           // -1 to 1
  const pct = ((score + 1) / 2) * 100;          // 0-100
  const circumference = 2 * Math.PI * 45;       // r=45
  const offset = circumference - (pct / 100) * circumference;
  const gaugeCircle = document.getElementById("gauge-fill");
  gaugeCircle.style.strokeDasharray = circumference;
  gaugeCircle.style.strokeDashoffset = offset;
  gaugeCircle.style.stroke = sentimentColor(score);
  document.getElementById("gauge-score").textContent = score.toFixed(2);
  document.getElementById("gauge-score").style.color = sentimentColor(score);
  document.getElementById("gauge-label").textContent = data.sentiment.label;
  document.getElementById("sentiment-explanation").textContent =
    data.sentiment.explanation || "";

  // Topics
  const topicsGrid = document.getElementById("topics-grid");
  topicsGrid.innerHTML = "";
  (data.topics || []).forEach((t) => {
    const rel = (t.relevance || "Medium").toLowerCase();
    const card = document.createElement("div");
    card.className = "topic-card";
    card.innerHTML = `
      <h3>${esc(t.topic)}</h3>
      <span class="relevance-badge relevance-${rel}">${esc(t.relevance)}</span>
      <p>${esc(t.summary)}</p>`;
    topicsGrid.appendChild(card);
  });

  // Narratives
  const narList = document.getElementById("narratives-list");
  narList.innerHTML = "";
  (data.narratives || []).forEach((n) => {
    const card = document.createElement("div");
    card.className = "narrative-card";
    card.innerHTML = `
      <h3>${esc(n.title)}</h3>
      <div class="desc">${esc(n.description)}</div>
      <div class="evidence">${esc(n.evidence)}</div>`;
    narList.appendChild(card);
  });

  resultsEl.style.display = "block";
  resultsEl.scrollIntoView({ behavior: "smooth", block: "start" });
}

function sentimentColor(score) {
  if (score >= 0.3) return "#34d399";
  if (score >= -0.3) return "#fbbf24";
  return "#f87171";
}

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str || "";
  return d.innerHTML;
}
