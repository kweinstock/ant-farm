// A popup telling a visitor the colony they knew has died out and a new one has
// begun, and that their pinned ants were cleared with it. Shown once per change,
// after the loading screen has gone (see main.ts). It never says anything about
// how the new colony was made.
const STYLE_ID = "ant-farm-new-colony-style";

function injectStyles(): void {
    if (document.getElementById(STYLE_ID)) {
        return;
    }
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
        .ant-farm-notice {
            position: fixed;
            inset: 0;
            z-index: 2900;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 1.5rem;
            box-sizing: border-box;
            background: rgba(10, 7, 3, 0.62);
            font: 14px/1.5 sans-serif;
        }
        .ant-farm-notice[hidden] { display: none; }
        .ant-farm-notice-card {
            max-width: 24rem;
            padding: 1.4rem 1.5rem 1.2rem;
            border-radius: 14px;
            border: 1px solid rgba(200, 184, 152, 0.4);
            background: #231a0f;
            color: #f0e6d2;
            box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
        }
        .ant-farm-notice-title {
            margin: 0 0 0.6rem;
            font-family: Georgia, "Times New Roman", serif;
            font-size: 1.35rem;
            line-height: 1.2;
        }
        .ant-farm-notice-body { margin: 0 0 0.6rem; color: #e6d9bd; }
        .ant-farm-notice-ok {
            margin-top: 0.6rem;
            padding: 0.5rem 1.2rem;
            border-radius: 10px;
            border: 1px solid rgba(224, 179, 74, 0.7);
            background: rgba(224, 179, 74, 0.18);
            color: #f0e6d2;
            font: inherit;
            cursor: pointer;
        }
        .ant-farm-notice-ok:hover { background: rgba(224, 179, 74, 0.3); }
    `;
    document.head.appendChild(style);
}

export type NewColonyNotice = {
    show: (pinsCleared: boolean) => void;
};

export function mountNewColonyNotice(parent: HTMLElement): NewColonyNotice {
    injectStyles();

    const root = document.createElement("div");
    root.className = "ant-farm-notice";
    root.hidden = true;

    const card = document.createElement("div");
    card.className = "ant-farm-notice-card";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.setAttribute("aria-labelledby", "ant-farm-notice-title");

    const title = document.createElement("h2");
    title.className = "ant-farm-notice-title";
    title.id = "ant-farm-notice-title";
    title.textContent = "A new colony has begun";

    const body = document.createElement("p");
    body.className = "ant-farm-notice-body";
    body.textContent = "The colony you were watching has died out. A new one has been founded and is starting from scratch, with a new queen and a fresh set of ants.";

    const pinsNote = document.createElement("p");
    pinsNote.className = "ant-farm-notice-body";
    pinsNote.textContent = "Your pinned ants belonged to the old colony, so they have been cleared. You can pin new ones any time.";

    const ok = document.createElement("button");
    ok.type = "button";
    ok.className = "ant-farm-notice-ok";
    ok.textContent = "Meet the new colony";

    card.append(title, body, pinsNote, ok);
    root.appendChild(card);
    parent.appendChild(root);

    function close(): void {
        root.hidden = true;
    }
    ok.addEventListener("click", close);
    root.addEventListener("click", (event) => {
        if (event.target === root) close();
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !root.hidden) close();
    });

    return {
        show: (pinsCleared) => {
            pinsNote.hidden = !pinsCleared;
            root.hidden = false;
            ok.focus();
        },
    };
}
