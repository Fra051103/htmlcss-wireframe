const SIMBOLI = ["<", ">", "/", "{", "}", ";", "(", ")", "=", "#"];
const menoAnimazioni = matchMedia("(prefers-reduced-motion: reduce)").matches;

const simboloCasuale = () => SIMBOLI[Math.floor(Math.random() * SIMBOLI.length)];

/* ---------- 1. Sfondo: griglia di simboli che reagisce al mouse ---------- */
function avviaSfondo() {
    const hero = document.querySelector(".hero");
    const canvas = document.getElementById("sfondo");
    const ctx = canvas.getContext("2d");
    const PASSO = 34;    // distanza tra i simboli
    const RAGGIO = 170;  // area illuminata attorno al mouse
    let simboli = [];
    let larghezza = 0;
    let altezza = 0;
    let mouse = null;
    let frame = null;

    function ridimensiona() {
        const scala = Math.min(window.devicePixelRatio || 1, 2);
        larghezza = hero.clientWidth;
        altezza = hero.clientHeight;
        canvas.width = larghezza * scala;
        canvas.height = altezza * scala;
        ctx.setTransform(scala, 0, 0, scala, 0, 0);
        ctx.font = "15px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--primario").trim();

        simboli = [];
        for (let y = PASSO / 2; y < altezza; y += PASSO) {
            for (let x = PASSO / 2; x < larghezza; x += PASSO) {
                simboli.push({ x, y, testo: simboloCasuale() });
            }
        }
        disegna(0);
    }

    function disegna(tempo) {
        ctx.clearRect(0, 0, larghezza, altezza);
        for (const s of simboli) {
            // Onda lenta che attraversa la griglia in diagonale
            const onda = Math.sin(s.x * 0.006 + s.y * 0.009 - tempo * 0.0009);
            let luce = 0.1 + Math.max(0, onda) ** 3 * 0.35;

            if (mouse) {
                const distanza = Math.hypot(s.x - mouse.x, s.y - mouse.y);
                const vicinanza = Math.max(0, 1 - distanza / RAGGIO);
                luce += vicinanza * 0.8;
                if (vicinanza > 0 && Math.random() < 0.03) s.testo = simboloCasuale();
            }
            ctx.globalAlpha = Math.min(luce, 1);
            ctx.fillText(s.testo, s.x, s.y);
        }
    }

    function ciclo(tempo) {
        disegna(tempo);
        frame = requestAnimationFrame(ciclo);
    }

    new ResizeObserver(ridimensiona).observe(hero);
    if (menoAnimazioni) return;

    hero.addEventListener("pointermove", (e) => {
        const area = hero.getBoundingClientRect();
        mouse = { x: e.clientX - area.left, y: e.clientY - area.top };
    });
    hero.addEventListener("pointerleave", () => { mouse = null; });

    // L'animazione si ferma quando l'intestazione non è visibile
    new IntersectionObserver(([voce]) => {
        cancelAnimationFrame(frame);
        if (voce.isIntersecting) frame = requestAnimationFrame(ciclo);
    }).observe(hero);
}

/* ---------- 2. Titolo che si "decifra" al caricamento ---------- */
function decifraTitolo() {
    if (menoAnimazioni) return;
    const titolo = document.getElementById("titolo");
    const finale = titolo.textContent;
    const DURATA = 1100;
    const inizio = performance.now();
    titolo.setAttribute("aria-label", finale);

    function passo(ora) {
        const avanzamento = Math.max(0, (ora - inizio) / DURATA);
        if (avanzamento >= 1) {
            titolo.textContent = finale;
            titolo.removeAttribute("aria-label");
            return;
        }
        const fissate = Math.floor(avanzamento * finale.length);
        titolo.textContent = [...finale]
            .map((lettera, i) => (i < fissate || lettera === " " ? lettera : simboloCasuale()))
            .join("");
        requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
}

/* ---------- 3. Conto alla rovescia ---------- */
function avviaCountdown() {
    const INIZIO_EVENTO = new Date("2026-12-12T09:00:00+01:00"); // ora di Milano
    const contenitore = document.getElementById("countdown");
    let timer = null;

    function aggiorna() {
        const secondi = Math.floor((INIZIO_EVENTO - Date.now()) / 1000);
        if (secondi <= 0) {
            contenitore.hidden = true;
            clearInterval(timer);
            return;
        }
        const valori = {
            giorni: String(Math.floor(secondi / 86400)),
            ore: String(Math.floor(secondi / 3600) % 24).padStart(2, "0"),
            minuti: String(Math.floor(secondi / 60) % 60).padStart(2, "0"),
            secondi: String(secondi % 60).padStart(2, "0"),
        };
        for (const [unita, valore] of Object.entries(valori)) {
            const cifra = contenitore.querySelector(`[data-unita="${unita}"]`);
            if (cifra.textContent === valore) continue;
            cifra.textContent = valore;
            if (!menoAnimazioni) {
                cifra.animate(
                    [{ opacity: 0.2, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }],
                    { duration: 280, easing: "ease-out" }
                );
            }
        }
        contenitore.hidden = false;
    }

    timer = setInterval(aggiorna, 1000);
    aggiorna();
}

/* ---------- 4. Checklist cliccabile, salvata nel browser ---------- */
function attivaChecklist() {
    const CHIAVE = "devfest-checklist";
    const lista = document.getElementById("checklist");
    let salvati = {};
    try {
        salvati = JSON.parse(localStorage.getItem(CHIAVE)) || {};
    } catch { /* memoria non disponibile: si parte dai valori dell'HTML */ }

    const caselle = [...lista.children].map((voce) => {
        const originale = voce.textContent.trim();
        const testo = originale.replace(/\s*[✓✗]$/, "");
        const casella = document.createElement("input");
        casella.type = "checkbox";
        casella.checked = salvati[testo] ?? originale.endsWith("✓");
        const scritta = document.createElement("span");
        scritta.textContent = testo;
        const etichetta = document.createElement("label");
        etichetta.append(casella, scritta);
        voce.replaceChildren(etichetta);
        return { testo, casella };
    });
    lista.classList.add("attiva");

    const stato = document.createElement("p");
    stato.className = "avanzamento";
    const barra = document.createElement("div");
    barra.className = "barra";
    const riempimento = document.createElement("div");
    barra.append(riempimento);
    lista.after(stato, barra);

    function aggiorna() {
        const fatte = caselle.filter((c) => c.casella.checked).length;
        stato.textContent = fatte === caselle.length
            ? "Tutto pronto per l'evento!"
            : `${fatte} di ${caselle.length} completate`;
        riempimento.style.transform = `scaleX(${fatte / caselle.length})`;
    }

    lista.addEventListener("change", () => {
        aggiorna();
        try {
            localStorage.setItem(CHIAVE, JSON.stringify(
                Object.fromEntries(caselle.map((c) => [c.testo, c.casella.checked]))
            ));
        } catch { /* salvataggio non disponibile */ }
    });
    aggiorna();
}

/* ---------- 5. Foto ingrandibili ---------- */
function attivaVisore() {
    const visore = document.getElementById("visore");
    const grande = visore.querySelector("img");
    const foto = [...document.querySelectorAll(".galleria img")];
    let attuale = 0;

    function mostra(indice) {
        attuale = (indice + foto.length) % foto.length;
        grande.src = foto[attuale].src;
        grande.alt = foto[attuale].alt;
    }

    foto.forEach((img, i) => {
        const bottone = document.createElement("button");
        bottone.type = "button";
        bottone.className = "foto";
        bottone.setAttribute("aria-label", `Ingrandisci: ${img.alt}`);
        img.replaceWith(bottone);
        bottone.append(img);
        bottone.addEventListener("click", () => {
            mostra(i);
            visore.showModal();
        });
    });

    visore.addEventListener("click", (e) => {
        const azione = e.target.dataset.azione;
        if (azione === "precedente") mostra(attuale - 1);
        else if (azione === "successiva") mostra(attuale + 1);
        else if (azione === "chiudi" || e.target === visore) visore.close();
    });
    visore.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") mostra(attuale - 1);
        if (e.key === "ArrowRight") mostra(attuale + 1);
    });
}

/* ---------- 6. Comparsa allo scorrimento e totale che conta da zero ---------- */
function contaTotale() {
    const cella = document.getElementById("totale");
    const finale = parseInt(cella.textContent, 10);
    const inizio = performance.now();

    function passo(ora) {
        const t = Math.min(1, Math.max(0, (ora - inizio) / 1000));
        cella.textContent = `${Math.round(finale * (1 - (1 - t) ** 3))}€`;
        if (t < 1) requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
}

function attivaComparsa() {
    if (menoAnimazioni) return;
    const elementi = document.querySelectorAll(".sezione:not(.due-colonne), .pannello");

    const osservatore = new IntersectionObserver((voci) => {
        for (const voce of voci) {
            if (!voce.isIntersecting) continue;
            osservatore.unobserve(voce.target);
            voce.target.classList.add("rivelato");
            voce.target.classList.remove("da-rivelare");
            if (voce.target.querySelector("#totale")) contaTotale();
        }
    }, { threshold: 0.15 });

    for (const elemento of elementi) {
        elemento.classList.add("da-rivelare");
        osservatore.observe(elemento);
    }
}

avviaSfondo();
decifraTitolo();
avviaCountdown();
attivaChecklist();
attivaVisore();
attivaComparsa();
