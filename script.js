/* -------------------- PREMIUM AUTH SCREEN -------------------- */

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
    ? "Welcome Back!"
    : "Create Your Account";

  $("authSubtitle").textContent = login
    ? "Sign in to continue to your Smart Attendance dashboard."
    : "Create your account and get started with Smart Attendance.";

  $("loginMessage").textContent = "";
  $("signupMessage").textContent = "";

  const activeForm = login ? $("loginForm") : $("signupForm");

  activeForm?.querySelector("input")?.focus({
    preventScroll: true
  });
}

