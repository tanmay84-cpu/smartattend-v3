
/* =========================================================
   PREMIUM MORNING SKY LOGIN UI
   Smart Attendance System V4.0
   Login + Signup only
   ========================================================= */

(() => {
  "use strict";

  const $ = id => document.getElementById(id);

  /* INJECT LOGIN STYLES */

  const style = document.createElement("style");

  style.textContent = `
    body.auth-mode {
      background: #eaf5ff;
    }

    body.auth-mode #authScreen {
      min-height: 100vh;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 25px;
      position: relative;
      overflow: hidden;
      background:
        linear-gradient(
          180deg,
          rgba(120,190,255,.18),
          rgba(255,255,255,.12),
          rgba(255,215,150,.25)
        ),
        url("https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=2000&q=85")
        center/cover no-repeat;
    }

    body.auth-mode #authScreen::before {
      content: "";
      position: absolute;
      inset: 0;
      background: linear-gradient(
        135deg,
        rgba(15,55,100,.15),
        rgba(255,255,255,.12),
        rgba(255,190,120,.15)
      );
      pointer-events: none;
    }

    body.auth-mode #authScreen > * {
      position: relative;
      z-index: 1;
    }

    body.auth-mode #authScreen .auth-card {
      width: 100%;
      max-width: 430px;
      padding: 35px;
      border-radius: 25px;
      background: rgba(255,255,255,.86);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid rgba(255,255,255,.9);
      box-shadow: 0 20px 65px rgba(20,65,110,.2);
      animation: skyEnter .65s ease;
    }

    body.auth-mode #authScreen h1,
    body.auth-mode #authScreen h2 {
      color: #174b78;
      font-weight: 800;
      letter-spacing: -.5px;
    }

    body.auth-mode #authScreen p {
      color: #66819a;
      line-height: 1.6;
    }

    body.auth-mode #authScreen input,
    body.auth-mode #authScreen select {
      width: 100%;
      padding: 14px 15px;
      margin: 7px 0 15px;
      border: 1px solid #d5e7f7;
      border-radius: 12px;
      background: rgba(255,255,255,.9);
      color: #214768;
      outline: none;
      font-size: 15px;
      transition: .25s;
      box-sizing: border-box;
    }

    body.auth-mode #authScreen input:focus,
    body.auth-mode #authScreen select:focus {
      border-color: #4299e1;
      box-shadow: 0 0 0 4px rgba(66,153,225,.13);
    }

    body.auth-mode #authScreen label {
      color: #315b7c;
      font-size: 13px;
      font-weight: 700;
    }

    body.auth-mode #authScreen button {
      cursor: pointer;
      transition: .25s ease;
    }

    body.auth-mode #authScreen button[type="submit"] {
      width: 100%;
      padding: 14px;
      border: none;
      border-radius: 13px;
      color: white;
      font-size: 16px;
      font-weight: 700;
      background: linear-gradient(110deg,#268bd2,#5865d9);
      box-shadow: 0 7px 18px rgba(54,120,210,.25);
    }

    body.auth-mode #authScreen button[type="submit"]:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 23px rgba(54,120,210,.35);
    }

    body.auth-mode #authScreen button:active {
      transform: scale(.98);
    }

    body.auth-mode #authScreen .active {
      color: #1766a7;
      border-color: #4599dc;
    }

    body.auth-mode #authScreen .hidden {
      display: none !important;
    }

    body.auth-mode #authScreen #loginMessage,
    body.auth-mode #authScreen #signupMessage {
      color: #d04444;
      font-size: 13px;
      margin: 8px 0;
    }

    @keyframes skyEnter {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @media(max-width: 500px) {
      body.auth-mode #authScreen {
        padding: 15px;
      }

      body.auth-mode #authScreen .auth-card {
        padding: 24px 19px;
        border-radius: 20px;
      }
    }
  `;

  document.head.appendChild(style);

  /* AUTH SCREEN */

  function showAuth() {
    $("authScreen")?.classList.remove("hidden");
    $("appShell")?.classList.add("hidden");
    document.body.classList.add("auth-mode");
    authTab("login");
  }

  function showApp() {
    $("authScreen")?.classList.add("hidden");
    $("appShell")?.classList.remove("hidden");
    document.body.classList.remove("auth-mode");
  }

  function authTab(mode) {
    const login = mode === "login";

    $("loginForm")?.classList.toggle("hidden", !login);
    $("signupForm")?.classList.toggle("hidden", login);

    $("loginTab")?.classList.toggle("active", login);
    $("signupTab")?.classList.toggle("active", !login);

    $("authTitle").textContent = login
      ? "Good Morning ☀️"
      : "Create Your Account";

    $("authSubtitle").textContent = login
      ? "A fresh day, a fresh start. Welcome back!"
      : "Join Smart Attendance System today.";

    $("loginMessage").textContent = "";
    $("signupMessage").textContent = "";
  }

  $("loginTab")?.addEventListener("click", () => authTab("login"));
  $("signupTab")?.addEventListener("click", () => authTab("signup"));

  // Expose functions to the existing application.
  window.showAuth = showAuth;
  window.showApp = showApp;
  window.authTab = authTab;

})();
