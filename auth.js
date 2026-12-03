// Prosty system kont i logowania w localStorage
// Zasady:
// - Podajesz dowolny login i hasło.
// - Jeśli konto o takim loginie nie istnieje -> tworzy konto z tym hasłem i loguje (bez potwierdzenia).
// - Jeśli konto istnieje -> sprawdza hasło.
// - Po 2 błędnych próbach wpisania hasła konto dostaje BANa i trzeba je zresetować (albo zresetować stan konta).

const AUTH_STORAGE_KEY = "motoforum24_accounts_v1";
const SESSION_STORAGE_KEY = "motoforum24_session_v1";

function loadAccounts() {
    try {
        return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)) || {};
    } catch (e) {
        return {};
    }
}

function saveAccounts(accounts) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(accounts));
}

function getCurrentUser() {
    return localStorage.getItem(SESSION_STORAGE_KEY) || null;
}

function setCurrentUser(username) {
    if (username) {
        localStorage.setItem(SESSION_STORAGE_KEY, username);
    } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
    }
}

function handleAuthSubmit(event) {
    event.preventDefault();
    const userInput = document.getElementById("auth-username");
    const passInput = document.getElementById("auth-password");
    const msgBox = document.getElementById("auth-message");

    const username = (userInput.value || "").trim();
    const password = passInput.value || "";

    if (!username || !password) {
        showAuthMessage(msgBox, "Wpisz nazwę użytkownika oraz hasło.", "error");
        return;
    }

    const accounts = loadAccounts();
    const acc = accounts[username];

    if (!acc) {
        // Tworzenie nowego konta bez potwierdzenia i automatyczne zalogowanie
        accounts[username] = {
            password: password,
            failedAttempts: 0,
            banned: false,
            createdAt: new Date().toLocaleDateString("pl-PL")
        };
        saveAccounts(accounts);
        setCurrentUser(username);
        passInput.value = "";
        showAuthMessage(msgBox, `Utworzono nowe konto "${username}" i zalogowano pomyślnie!`, "success");
        renderAuthUI();
        return;
    }

    if (acc.banned) {
        setCurrentUser(null);
        showAuthMessage(
            msgBox,
            `Konto "${username}" posiada BANA po 2 błędnych próbach logowania! Kliknij "Resetuj konto / ban", aby odblokować.`,
            "error"
        );
        renderAuthUI();
        return;
    }

    if (acc.password === password) {
        acc.failedAttempts = 0;
        saveAccounts(accounts);
        setCurrentUser(username);
        passInput.value = "";
        showAuthMessage(msgBox, `Zalogowano pomyślnie jako ${username}.`, "success");
        renderAuthUI();
    } else {
        acc.failedAttempts = (acc.failedAttempts || 0) + 1;
        if (acc.failedAttempts >= 2) {
            acc.banned = true;
            saveAccounts(accounts);
            if (getCurrentUser() === username) {
                setCurrentUser(null);
            }
            showAuthMessage(
                msgBox,
                `Błędne hasło (próba 2/2)! Konto "${username}" otrzymało BANA. Musisz je zresetować.`,
                "error"
            );
        } else {
            saveAccounts(accounts);
            showAuthMessage(
                msgBox,
                `Błędne hasło dla użytkownika "${username}" (próba 1/2). Jeszcze jeden błąd i konto dostanie BANA!`,
                "error"
            );
        }
        renderAuthUI();
    }
}

function resetAccountBan() {
    const userInput = document.getElementById("auth-username");
    const msgBox = document.getElementById("auth-message");
    const currentUser = getCurrentUser();
    const targetName = ((userInput && userInput.value) || currentUser || "").trim();

    if (!targetName) {
        showAuthMessage(msgBox, "Wpisz nazwę użytkownika, którego konto chcesz zresetować.", "error");
        return;
    }

    const accounts = loadAccounts();
    if (!accounts[targetName]) {
        showAuthMessage(msgBox, `Konto "${targetName}" nie istnieje w bazie.`, "error");
        return;
    }

    delete accounts[targetName];
    saveAccounts(accounts);
    if (currentUser === targetName) {
        setCurrentUser(null);
    }
    showAuthMessage(
        msgBox,
        `Konto "${targetName}" zostało zresetowane (ban i hasło wyczyszczone). Możesz założyć je ponownie.`,
        "success"
    );
    renderAuthUI();
}

function logoutUser() {
    setCurrentUser(null);
    const msgBox = document.getElementById("auth-message");
    if (msgBox) {
        showAuthMessage(msgBox, "Wylogowano z forum.", "success");
    }
    renderAuthUI();
}

function showAuthMessage(el, text, type) {
    if (!el) return;
    el.textContent = text;
    el.className = "auth-msg " + (type || "");
    el.style.display = "block";
}

function renderAuthUI() {
    const accounts = loadAccounts();
    const currentUser = getCurrentUser();
    const headerStatus = document.getElementById("header-auth-status");
    const activeSessionBox = document.getElementById("active-session-box");

    if (headerStatus) {
        if (currentUser && accounts[currentUser] && !accounts[currentUser].banned) {
            headerStatus.innerHTML = `Zalogowany jako: <b>${escapeHtml(currentUser)}</b> <span class="auth-badge active">Aktywny</span> [ <a href="#" onclick="logoutUser(); return false;">Wyloguj</a> ]`;
        } else if (currentUser && accounts[currentUser] && accounts[currentUser].banned) {
            headerStatus.innerHTML = `Konto <b>${escapeHtml(currentUser)}</b> <span class="auth-badge banned">ZBANOWANY</span> [ <a href="#panel-konta">Resetuj</a> ]`;
        } else {
            headerStatus.innerHTML = `Zalogowany jako: <b>Gość</b> [ <a href="#panel-konta">Zaloguj / Załóż konto</a> ]`;
        }
    }

    if (activeSessionBox) {
        if (currentUser && accounts[currentUser]) {
            const acc = accounts[currentUser];
            if (acc.banned) {
                activeSessionBox.innerHTML = `Status konta <b>${escapeHtml(currentUser)}</b>: <span class="auth-badge banned">BAN (2/2 błędów)</span> — użyj przycisku <b>Resetuj konto / ban</b>, aby odblokować.`;
            } else {
                activeSessionBox.innerHTML = `Obecnie zalogowany: <b>${escapeHtml(currentUser)}</b> (błędne próby: ${acc.failedAttempts || 0}/2) — <button type="button" class="btn" onclick="logoutUser()">Wyloguj</button>`;
            }
        } else {
            activeSessionBox.innerHTML = `Status: <b>Gość</b> (niezalogowany). Wpisz dowolny login i hasło, aby utworzyć konto od ręki lub zalogować się na istniejące.`;
        }
    }
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

document.addEventListener("DOMContentLoaded", renderAuthUI);
