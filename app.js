const documentDetails = new Map([
  ["karnataka-fda-sda-2026-3000-dsert-gs-one-liners-10-full-mock-tests-kannada.pdf", {
    title: "3000 DSERT GS One-Liners + 10 Mock Tests",
    colors: ["#edf1ff", "#dce4ff", "#7089d8"]
  }],
  ["karnataka-fda-sda-2026-karnataka-gk-budget-2026-27-current-affairs-kannada.pdf", {
    title: "Karnataka GK, Budget & Current Affairs",
    colors: ["#eaf4f1", "#d8eee7", "#579a83"]
  }],
  ["karnataka-fda-sda-2026-paper-2-master-guide-general-kannada-general-english-computer-knowledge-kannada.pdf", {
    title: "Paper 2 Master Guide",
    colors: ["#fff2e8", "#ffe4d1", "#cc885a"]
  }],
  ["karnataka-fda-sda-2026-previous-paper-pattern-question-bank-topic-wise-solved-kannada.pdf", {
    title: "Previous Paper Pattern Question Bank",
    colors: ["#f3edfa", "#e7dcf4", "#9574b5"]
  }]
]);
const coverColors = [
  ["#edf1ff", "#dce4ff", "#7089d8"],
  ["#eaf4f1", "#d8eee7", "#579a83"],
  ["#fff2e8", "#ffe4d1", "#cc885a"],
  ["#f3edfa", "#e7dcf4", "#9574b5"]
];
let documents = [];

const grid = document.querySelector("#document-grid");
const search = document.querySelector("#search");
const count = document.querySelector("#document-count");
const emptyState = document.querySelector("#empty-state");
const libraryStatus = document.querySelector("#library-status");
const viewer = document.querySelector("#viewer");
const viewerTitle = document.querySelector("#viewer-title");
const viewerFilename = document.querySelector("#viewer-filename");
const pdfFrame = document.querySelector("#pdf-frame");
const downloadLink = document.querySelector("#download-link");
const themeToggle = document.querySelector("#theme-toggle");
const themeLabel = document.querySelector("#theme-label");

function setTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
  themeLabel.textContent = isDark ? "Light mode" : "Dark mode";
  document.querySelector('meta[name="theme-color"]').content = isDark ? "#0e1520" : "#f6f7fb";
}

const savedTheme = localStorage.getItem("papertrail-theme");
setTheme(savedTheme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("papertrail-theme", nextTheme);
  setTheme(nextTheme);
});

function documentCard(document, index) {
  const [background, line, ink] = document.colors;
  return `
    <a class="document-card" href="${escapeHtml(document.path)}" data-index="${index}" aria-label="Open ${escapeHtml(document.title)}">
      <div class="cover" style="--cover-bg:${background};--cover-line:${line};--cover-ink:${ink}">
        <span class="cover-symbol" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M7 3.75h7l4 4v12.5H7V3.75Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
            <path d="M14 3.75v4h4M9.5 12h6M9.5 15h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
        </span>
        <iframe class="cover-preview" src="${escapeHtml(document.path)}#page=1&zoom=Fit&toolbar=0&navpanes=0" title="Cover preview: ${escapeHtml(document.title)}" loading="lazy" tabindex="-1" aria-hidden="true"></iframe>
      </div>
      <div class="card-info">
        <div class="card-type"><span>PDF DOCUMENT</span><span>0${index + 1}</span></div>
        <h3 class="card-title" title="${escapeHtml(document.title)}">${escapeHtml(document.title)}</h3>
        <div class="card-actions">
          <span class="open-button">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4.5 12s2.7-5 7.5-5 7.5 5 7.5 5-2.7 5-7.5 5-7.5-5-7.5-5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
              <circle cx="12" cy="12" r="2" stroke="currentColor" stroke-width="1.7"/>
            </svg>
            Open PDF
          </span>
          <span class="file-name">${escapeHtml(document.filename)}</span>
        </div>
      </div>
    </a>`;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function renderDocuments(query = "") {
  const normalizedQuery = query.trim().toLowerCase();
  const matches = documents
    .map((document, index) => ({ document, index }))
    .filter(({ document }) => `${document.title} ${document.filename}`.toLowerCase().includes(normalizedQuery));

  grid.innerHTML = matches.map(({ document, index }) => documentCard(document, index)).join("");
  count.textContent = String(matches.length).padStart(2, "0");
  emptyState.hidden = matches.length > 0;
}

function titleFromFilename(filename) {
  return filename
    .replace(/\.pdf$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b[a-z]/g, character => character.toUpperCase());
}

async function loadDocuments() {
  const files = [];
  let page = 1;

  while (true) {
    const response = await fetch(
      `https://api.github.com/repos/Shravan553/FDA-Exam/contents/pdfs?ref=main&per_page=100&page=${page}`,
      { headers: { Accept: "application/vnd.github+json" }, cache: "no-store" }
    );
    if (!response.ok) {
      throw new Error(`GitHub returned ${response.status} while listing PDFs.`);
    }

    const entries = await response.json();
    if (!Array.isArray(entries)) {
      throw new Error("GitHub returned an unexpected response while listing PDFs.");
    }

    files.push(...entries.filter(entry => entry.type === "file" && /\.pdf$/i.test(entry.name)));
    if (entries.length < 100) break;
    page += 1;
  }

  documents = files
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((file, index) => {
      const details = documentDetails.get(file.name);
      return {
        title: details ? details.title : titleFromFilename(file.name),
        filename: file.name,
        path: `pdfs/${encodeURIComponent(file.name)}`,
        colors: details ? details.colors : coverColors[index % coverColors.length]
      };
    });

  libraryStatus.textContent = documents.length
    ? `${documents.length} PDF${documents.length === 1 ? "" : "s"} synced from the GitHub pdfs folder.`
    : "No PDF files found in the GitHub pdfs folder.";
  renderDocuments(search.value);
}

function openDocument(index) {
  const document = documents[index];
  if (!document) return;

  viewerTitle.textContent = document.title;
  viewerFilename.textContent = document.filename;
  pdfFrame.src = document.path;
  downloadLink.href = document.path;
  downloadLink.download = document.filename;
  viewer.showModal();
}

search.addEventListener("input", event => renderDocuments(event.target.value));

document.addEventListener("click", event => {
  const link = event.target.closest(".document-card");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openDocument(Number(link.dataset.index));
});

document.querySelector("#close-viewer").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener("close", () => {
  pdfFrame.removeAttribute("src");
});
document.addEventListener("keydown", event => {
  if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    search.focus();
  }
});

loadDocuments().catch(error => {
  console.error("Could not load the PDF library from GitHub.", error);
  libraryStatus.textContent = "Could not load PDFs from GitHub. Refresh the page to try again.";
});
