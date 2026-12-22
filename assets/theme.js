(function () {
  var root = document.documentElement;
  var stored = null;
  try { stored = localStorage.getItem("cyberenso-theme"); } catch (error) { stored = null; }
  root.dataset.theme = stored === "dark" ? "dark" : "light";
  root.classList.add("js");
})();
