// Checksum verifier (JavaScript Components page).
// Hashes a file in the browser with the Web Crypto API and compares it with
// the hash the user pastes in. The file never leaves the visitor's computer.

(() => {
  const dropzone = document.getElementById("dropzone_checksum");
  const fileInput = document.getElementById("fileInput_checksum");
  const expectedHashInput = document.getElementById("expectedHash");
  const algorithmLabel = document.getElementById("checksumID");
  const computeButton = document.getElementById("computeChecksum");
  const result = document.getElementById("result");
  let selectedFile = null;

  // Web Crypto can't do MD5, so only the SHA family is offered.
  const ALGORITHM_BY_LENGTH = { 40: "SHA-1", 64: "SHA-256", 96: "SHA-384", 128: "SHA-512" };

  function detectAlgorithm(hash) {
    return /^[0-9a-f]+$/.test(hash) ? ALGORITHM_BY_LENGTH[hash.length] : undefined;
  }

  function selectFile(file) {
    if (!file) {
      return;
    }
    selectedFile = file;
    dropzone.textContent = `Selected: ${file.name}`;
  }

  function showResult(text, className) {
    result.replaceChildren(Object.assign(document.createElement("p"), { className, textContent: text }));
  }

  dropzone.addEventListener("click", () => fileInput.click());
  dropzone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener("change", () => selectFile(fileInput.files[0]));

  // The browser only fires "drop" if "dragover" is cancelled first.
  dropzone.addEventListener("dragover", (event) => event.preventDefault());
  dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    selectFile(event.dataTransfer.files[0]);
  });

  expectedHashInput.addEventListener("input", () => {
    const hash = expectedHashInput.value.trim().toLowerCase();
    const algorithm = detectAlgorithm(hash);
    if (hash === "") {
      algorithmLabel.textContent = "";
    } else if (algorithm) {
      algorithmLabel.textContent = `${algorithm} hash detected`;
    } else if (hash.length === 32) {
      algorithmLabel.textContent = "This looks like MD5, which browsers can't compute. Use a SHA-1, SHA-256, SHA-384 or SHA-512 hash.";
    } else {
      algorithmLabel.textContent = "Not a recognised hash yet";
    }
  });

  computeButton.addEventListener("click", async () => {
    if (!selectedFile) {
      showResult("Choose a file first.", "mismatch");
      return;
    }
    const expected = expectedHashInput.value.trim().toLowerCase();
    const algorithm = detectAlgorithm(expected);
    if (!algorithm) {
      showResult("Paste a SHA-1, SHA-256, SHA-384 or SHA-512 hash to compare against.", "mismatch");
      return;
    }

    const digest = await crypto.subtle.digest(algorithm, await selectedFile.arrayBuffer());
    const actual = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const match = actual === expected;

    result.replaceChildren(
      Object.assign(document.createElement("p"), { textContent: `Computed: ${actual}` }),
      Object.assign(document.createElement("p"), {
        className: match ? "match" : "mismatch",
        textContent: match ? "Checksum matches!" : "Checksum does not match.",
      })
    );
  });
})();
