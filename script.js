/***********************
 * CONFIGURATION
 ***********************/
const MIN_HOURS_BETWEEN_VISITS = 6;
const MIN_SESSION_SECONDS = 20;
const DRIFT_DELAY_MS = 12000;

/***********************
 * PAGE TITLES
 ***********************/
const TITLES = [
    "Return",
    "Returned",
    "Again",
    "Still Here"
];

/***********************
 * MESSAGES
 ***********************/
const MESSAGES = [
    "It’s still watching.",
    "It noticed you came back.",
    "You returned.",
    "Most people don’t.",
    "You stayed longer this time.",
    "You hesitated before leaving.",
    "This wasn’t accidental.",
    "You’ve changed.",
    "You came again today.",
    "We noticed that."
];

/***********************
 * UTILITIES
 ***********************/
function hoursBetween(a, b) {
    return Math.abs(a - b) / 36e5;
}

function isSameDay(a, b) {
    const d1 = new Date(a);
    const d2 = new Date(b);
    return d1.toDateString() === d2.toDateString();
}

/***********************
 * SESSION HANDLING
 ***********************/
const sessionKey = "currentSessionStart";

if (!sessionStorage.getItem(sessionKey)) {
    sessionStorage.setItem(sessionKey, Date.now());
}

const sessionStart = Number(sessionStorage.getItem(sessionKey));

/***********************
 * PERSISTENT STATE
 ***********************/
const dataKey = "observerState";
let state = JSON.parse(localStorage.getItem(dataKey));

if (!state) {
    state = {
        stage: 0,
        lastVisit: null,
        totalVisits: 0,
        usedPlural: false
    };
}

/***********************
 * SET TITLE QUIETLY
 ***********************/
function setTitle() {
    if (state.totalVisits > 0) {
        const index = Math.min(state.totalVisits, TITLES.length - 1);
        document.title = TITLES[index];
    } else {
        document.title = TITLES[0];
    }
}

setTitle();

/***********************
 * DISPLAY MESSAGE
 ***********************/
const messageEl = document.getElementById("message");
messageEl.textContent = MESSAGES[state.stage] || MESSAGES[0];

/***********************
 * TEMPORAL DRIFT
 ***********************/
function applyTemporalDrift() {
    const original = messageEl.textContent;

    const driftVariants = {
        "It’s still watching.": "It’s still watching you.",
        "It noticed you came back.": "It noticed you waiting.",
        "You returned.": "You returned again.",
        "You stayed longer this time.": "You’re staying longer now."
    };

    if (driftVariants[original]) {
        setTimeout(() => {
            messageEl.style.opacity = 0;
            setTimeout(() => {
                messageEl.textContent = driftVariants[original];
                messageEl.style.opacity = 0.85;
            }, 2000);
        }, DRIFT_DELAY_MS);
    }
}

applyTemporalDrift();

/***********************
 * ON LEAVE (CORE LOGIC)
 ***********************/
window.addEventListener("beforeunload", () => {
    const now = Date.now();
    const sessionDuration = (now - sessionStart) / 1000;

    // Ignore very short visits
    if (sessionDuration < MIN_SESSION_SECONDS) return;

    // Ignore reloads / rapid returns
    if (state.lastVisit) {
        const gapHours = hoursBetween(now, state.lastVisit);
        if (gapHours < MIN_HOURS_BETWEEN_VISITS) return;
    }

    // Same-day implied observation
    if (state.lastVisit && isSameDay(now, state.lastVisit)) {
        state.stage = 8; // "You came again today."
    } else {
        state.totalVisits += 1;
        state.lastVisit = now;

        // Normal progression
        if (state.stage < MESSAGES.length - 2) {
            state.stage += 1;
        }
        // Rare plural voice
        else if (!state.usedPlural && state.totalVisits >= 4) {
            state.stage = MESSAGES.length - 1;
            state.usedPlural = true;
        }
    }

    localStorage.setItem(dataKey, JSON.stringify(state));
});
