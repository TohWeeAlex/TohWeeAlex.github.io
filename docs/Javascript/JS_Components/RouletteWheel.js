// Valorant agent roulette wheel (JavaScript Components page).
// Fetches the current agent list from valorant-api.com, lays the agents out in
// a long strip, and slides the strip to a random agent when the button is pressed.

(() => {
  const AGENTS_URL = "https://valorant-api.com/v1/agents?isPlayableCharacter=true";
  const CARD_WIDTH = 75 + 3.5 * 2; // card width plus its side margins, in px (see the page's styles)
  const ROWS = 45; // copies of the agent list in the strip, so it looks endless while spinning
  const SPIN_ROWS = 12; // how many copies it passes before stopping
  const SPIN_SECONDS = 6;

  const wheel = document.querySelector(".roulette-wrapper .wheel");
  const spinButton = document.getElementById("spin-wheel");
  let agentCount = 0;

  // Gradient colours come from the API as RRGGBBAA hex. Anything else is ignored,
  // so data from the API can only ever end up in the page as a colour.
  function gradient(colours) {
    const valid = (colours || []).filter((colour) => /^[0-9a-f]{6,8}$/i.test(colour));
    return valid.length > 1 ? `linear-gradient(${valid.map((colour) => "#" + colour).join(", ")})` : "";
  }

  function agentCard(agent) {
    const card = document.createElement("div");
    card.className = "card border border-3";
    card.style.backgroundImage = gradient(agent.backgroundGradientColors);
    const image = document.createElement("img");
    image.className = "card-img m-0 object-fit-cover";
    image.src = agent.displayIcon;
    image.alt = agent.displayName;
    image.decoding = "async";
    card.append(image);
    return card;
  }

  async function initWheel() {
    spinButton.disabled = true;
    try {
      const response = await fetch(AGENTS_URL);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const agents = (await response.json()).data;
      agentCount = agents.length;

      const row = document.createElement("div");
      row.className = "row m-0 d-flex flex-nowrap";
      row.append(...agents.map(agentCard));
      for (let i = 0; i < ROWS; i++) {
        wheel.append(row.cloneNode(true));
      }
      spinButton.disabled = false;
    } catch (error) {
      console.error("Roulette wheel:", error);
      const message = document.createElement("p");
      message.className = "p-3 m-0";
      message.textContent = "The agent list couldn't be loaded from valorant-api.com. Refresh the page to try again.";
      wheel.replaceChildren(message);
    }
  }

  function spinWheel() {
    spinButton.disabled = true;
    const position = Math.floor(Math.random() * agentCount);
    // Land somewhere inside the chosen card, not always dead centre.
    const offset = Math.floor(Math.random() * CARD_WIDTH) - CARD_WIDTH / 2;
    const landingPosition = SPIN_ROWS * agentCount * CARD_WIDTH + position * CARD_WIDTH + offset;
    // A slightly different easing each spin, so it doesn't feel scripted.
    const easeX = Math.floor(Math.random() * 50) / 100;
    const easeY = Math.floor(Math.random() * 20) / 100;

    wheel.style.transitionTimingFunction = `cubic-bezier(0, ${easeX}, ${easeY}, 1)`;
    wheel.style.transitionDuration = `${SPIN_SECONDS}s`;
    wheel.style.transform = `translate3d(-${landingPosition}px, 0px, 0px)`;

    setTimeout(() => {
      // Jump back to the same agent near the start of the strip, without animating,
      // so the next spin has room to run.
      wheel.style.transitionTimingFunction = "";
      wheel.style.transitionDuration = "";
      wheel.style.transform = `translate3d(${-(position * CARD_WIDTH + offset)}px, 0px, 0px)`;
      spinButton.disabled = false;
    }, SPIN_SECONDS * 1000);
  }

  spinButton.addEventListener("click", spinWheel);
  initWheel();
})();
