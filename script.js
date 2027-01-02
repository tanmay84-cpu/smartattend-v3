
/* =====================================================
   SMART ATTENDANCE V5 - DARK NAVY LOGIN DESIGN
   Screenshot-inspired responsive login interface
   ===================================================== */

(function () {
  "use strict";

  const style = document.createElement("style");

  style.id = "smart-login-theme";

  style.textContent = `

  /* MAIN BACKGROUND */

  body.auth-mode {
    background: #101827 !important;
    color: #f5f7fb;
  }

  body.auth-mode #authScreen {
    min-height: 100vh;
    width: 100%;
    box-sizing: border-box;
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 35px 16px;
    background: #101827 !important;
    overflow-x: hidden;
  }

  /* LOGIN CARD */

  body.auth-mode #authScreen .auth-card,
  body.auth-mode #authScreen .login-card {
    width: 100%;
    max-width: 510px;
    box-sizing: border-box;
    padding: 38px 40px;
    border-radius: 27px;
    background: #1b2b40;
    border: 1px solid #34465d;
    box-shadow: 0 15px 45px rgba(0,0,0,.18);
    color: #f5f7fb;
    animation: loginAppear .5s ease;
  }

  /* HEADING */

  body.auth-mode #authScreen h1,
  body.auth-mode #authScreen h2 {
    color: #ffffff !important;
    font-size: 36px;
    font-weight: 800;
    text-align: center;
    margin-bottom: 14px;
  }

  body.auth-mode #authScreen p {
    color: #aab8ca !important;
    text-align: center;
    line-height: 1.6;
  }

  /* LOGIN / SIGNUP TABS */

  body.auth-mode #authScreen #loginTab,
  body.auth-mode #authScreen #signupTab {
    width: 49%;
    min-height: 62px;
    border-radius: 13px;
    border: none;
    padding: 12px;
    font-size: 16px;
    font-weight: 600;
    background: #f0f0f0;
    color: #151515;
    margin-bottom: 22px;
    transition: .25s ease;
  }

  body.auth-mode #authScreen #loginTab.active,
  body.auth-mode #authScreen #signupTab.active {
    background: #2857d9 !important;
    color: #ffffff !important;
  }

  /* LABELS */

  body.auth-mode #authScreen label {
    display: block;
    color: #f0f4fa !important;
    font-size: 16px;
    font-weight: 700;
    margin: 13px 0 9px;
  }

  /* INPUTS */

  body.auth-mode #authScreen input,
  body.auth-mode #authScreen select {
    width: 100%;
    min-height: 59px;
    box-sizing: border-box;
    padding: 14px 17px;
    border-radius: 14px;
    border: 1px solid #3b4d63;
    background: #1a2a3e !important;
    color: #ffffff !important;
    font-size: 16px;
    outline: none;
    margin-bottom: 13px;
    transition: .2s ease;
  }

  body.auth-mode #authScreen input::placeholder {
    color: #8291a4;
  }

  body.auth-mode #authScreen input:focus,
  body.auth-mode #authScreen select:focus {
    border-color: #3976ff;
    box-shadow: 0 0 0 3px rgba(57,118,255,.16);
  }

  /* MAIN BUTTON */

  body.auth-mode #authScreen button[type="submit"] {
    width: 100%;
    min-height: 63px;
    margin-top: 15px;
    border: none;
    border-radius: 14px;
    background: #2857d9;
    color: white;
    font-size: 18px;
    font-weight: 700;
    box-shadow: 0 5px 15px rgba(40,87,217,.2);
    transition: .2s ease;
  }

  body.auth-mode #authScreen button[type="submit"]:hover {
    background: #3569f0;
    transform: translateY(-2px);
  }

  /* ERROR MESSAGES */

  body.auth-mode #authScreen #loginMessage,
  body.auth-mode #authScreen #signupMessage {
    color: #ff8d8d !important;
    font-size: 14px;
    text-align: center;
  }

  /* CHECKBOX */

  body.auth-mode #authScreen input[type="checkbox"] {
    width: 18px;
    min-height: 18px;
    accent-color: #3976ff;
  }

  /* HIDDEN ELEMENTS */

  body.auth-mode #authScreen .hidden {
    display: none !important;
  }

  /* ANIMATION */

  @keyframes loginAppear {
    from {
      opacity: 0;
      transform: translateY(15px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  /* MOBILE */

  @media(max-width: 600px) {

    body.auth-mode #authScreen {
      padding: 30px 24px;
      align-items: flex-start;
    }

    body.auth-mode #authScreen .auth-card,
    body.auth-mode #authScreen .login-card {
      padding: 30px 40px;
      border-radius: 25px;
    }

    body.auth-mode #authScreen h1,
    body.auth-mode #authScreen h2 {
      font-size: 32px;
    }

    body.auth-mode #authScreen input,
    body.auth-mode #authScreen select {
      min-height: 62px;
      font-size: 16px;
    }

    body.auth-mode #authScreen button[type="submit"] {
      min-height: 63px;
    }
  }

  @media(max-width: 380px) {
    body.auth-mode #authScreen {
      padding: 22px 14px;
    }

    body.auth-mode #authScreen .auth-card,
    body.auth-mode #authScreen .login-card {
      padding: 25px 20px;
    }
  }

  `;

  const oldStyle = document.getElementById("smart-login-theme");

  if (oldStyle) oldStyle.remove();

  document.head.appendChild(style);

})();
