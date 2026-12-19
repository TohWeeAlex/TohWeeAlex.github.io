// Voice to text (JavaScript Components page).
// SpeechRecognition (Web Speech API) turns speech into text, and an
// AnalyserNode (Web Audio API) drives the bars that react to the microphone.

(() => {
  const BAR_COUNT = 16;

  const startButton = document.getElementById("VPStartBtn");
  const stopButton = document.getElementById("VPStopBtn");
  const copyButton = document.getElementById("copyText");
  const textarea = document.getElementById("prompt");
  const container = document.getElementById("audio-visual-container");

  // Everything that has to be shut down when listening stops.
  let session = null;

  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(textarea.value);
      copyButton.textContent = "Copied!";
    } catch {
      textarea.select();
      copyButton.textContent = "Press Ctrl+C to copy";
    }
    setTimeout(() => (copyButton.textContent = "Copy"), 2000);
  });

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    startButton.disabled = true;
    textarea.placeholder = "Voice input isn't supported in this browser. Try Chrome, Edge or Safari.";
    return;
  }

  // Draws the bars from the microphone's frequency data on every frame.
  function startVisualizer(visualizer, stream) {
    const audioContext = new AudioContext();
    const analyser = audioContext.createAnalyser();
    analyser.smoothingTimeConstant = 0.5;
    analyser.fftSize = 32;
    audioContext.createMediaStreamSource(stream).connect(analyser);

    const bars = Array.from({ length: BAR_COUNT }, () => visualizer.appendChild(document.createElement("div")));
    const data = new Uint8Array(analyser.frequencyBinCount);
    let frame = 0;
    const draw = () => {
      analyser.getByteFrequencyData(data);
      bars.forEach((bar, i) => {
        const value = data[i] / 255;
        bar.style.transform = `scaleY(${value})`;
        bar.style.opacity = Math.max(0.25, value);
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      audioContext.close();
    };
  }

  function stopListening() {
    if (!session) {
      return;
    }
    session.recognition.stop();
    session.stopVisualizer?.();
    // Release the microphone so the browser's "recording" indicator goes away.
    session.stream?.getTracks().forEach((track) => track.stop());
    session.visualizer.remove();
    session = null;

    textarea.classList.remove("listening");
    startButton.disabled = false;
    stopButton.classList.add("d-none");
  }

  async function startListening() {
    if (session) {
      return;
    }
    const visualizer = document.createElement("div");
    visualizer.id = "audio-visual";
    container.prepend(visualizer);

    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.onresult = (event) => {
      const words = event.results[0][0].transcript;
      textarea.value = textarea.value === "" ? words : `${textarea.value} ${words}`;
    };
    recognition.onend = stopListening;
    session = { recognition, visualizer };

    startButton.disabled = true;
    stopButton.classList.remove("d-none");
    textarea.classList.add("listening");
    recognition.start();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (session?.recognition !== recognition) {
        // Stopped while the browser was asking for permission.
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      session.stream = stream;
      session.stopVisualizer = startVisualizer(visualizer, stream);
    } catch {
      visualizer.classList.add("error");
      visualizer.textContent = "Please allow access to your microphone in order to see this demo.";
    }
  }

  startButton.addEventListener("click", startListening);
  stopButton.addEventListener("click", stopListening);
})();
