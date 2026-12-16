// geng generate docs --html (geng-lang geng-doc.md §DC24): search, the package filter and the light/dark switch.
// The pages read without it.
(function () {
  "use strict";
  var root = document.body.getAttribute("data-root") || "";
  var modeButton = document.getElementById("mode");
  var html = document.documentElement;
  function showMode() { modeButton.textContent = html.getAttribute("data-mode") || "auto"; }
  if (modeButton) {
    showMode();
    modeButton.addEventListener("click", function () {
      var next = { auto: "light", light: "dark", dark: "auto" }[html.getAttribute("data-mode") || "auto"];
      if (next === "auto") html.removeAttribute("data-mode"); else html.setAttribute("data-mode", next);
      try { if (next === "auto") localStorage.removeItem("mode"); else localStorage.setItem("mode", next); } catch (e) {}
      showMode();
    });
  }

  var input = document.getElementById("search");
  var box = document.getElementById("results");
  var items = window.GENG_SEARCH || [];
  var shown = [];
  var selected = 0;
  function norm(s) { return s.toLowerCase().replace(/\s+/g, " ").trim(); }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // A query with -> or : is a type, matched against each signature's type; otherwise a name.
  function score(item, q, typeQuery) {
    var name = item[0].toLowerCase(), qual = (item[1] ? item[1] + "." : "") + item[0];
    if (typeQuery) {
      var sig = norm(item[4]), at = sig.indexOf(" : ");
      var tipe = at >= 0 ? sig.slice(at + 3) : sig;
      if (tipe === q) return 1;
      if (tipe.indexOf(q) >= 0) return 2 + tipe.length / 1000;
      return -1;
    }
    if (name === q || qual.toLowerCase() === q) return item[3] === "module" || item[3] === "package" ? 0 : 1;
    if (name.indexOf(q) === 0) return 2 + name.length / 1000;
    if (qual.toLowerCase().indexOf(q) >= 0) return 3 + qual.length / 1000;
    if (q.length > 2 && item[5].toLowerCase().indexOf(q) >= 0) return 5;
    return -1;
  }
  function search() {
    var q = norm(input.value);
    if (!q) { box.hidden = true; return; }
    var typeQuery = q.indexOf("->") >= 0 || q.charAt(0) === ":";
    if (q.charAt(0) === ":") q = q.slice(1).trim();
    var found = [];
    for (var i = 0; i < items.length; i++) {
      var s = score(items[i], q, typeQuery);
      if (s >= 0) found.push([s, items[i]]);
    }
    found.sort(function (a, b) { return a[0] - b[0] || a[1][0].length - b[1][0].length; });
    shown = found.slice(0, 40).map(function (f) { return f[1]; });
    selected = 0;
    if (!shown.length) { box.innerHTML = '<div class="none">Nothing matches.</div>'; box.hidden = false; return; }
    box.innerHTML = shown.map(function (it, i) {
      var where = it[3] === "package" ? "package" : it[3] === "module" ? "module · " + it[2] : it[1] + " · " + it[2];
      var summary = esc(it[5]).replace(/`([^`]+)`/g, "<code>$1</code>");
  return '<a role="option" href="' + esc(root + it[6]) + '"' + (i === 0 ? ' aria-selected="true"' : "") + '>' +
        '<span class="rn">' + esc(it[0]) + '</span><span class="rw">' + esc(where) + '</span>' +
        (it[4] ? '<span class="rs">' + esc(it[4]) + '</span>' : "") +
        (it[5] ? '<span class="rd">' + summary + '</span>' : "") + '</a>';
    }).join("");
    box.hidden = false;
  }
  function select(i) {
    var links = box.querySelectorAll("a");
    if (!links.length) return;
    selected = (i + links.length) % links.length;
    for (var k = 0; k < links.length; k++) links[k].setAttribute("aria-selected", k === selected ? "true" : "false");
    links[selected].scrollIntoView({ block: "nearest" });
  }
  if (input) {
    input.addEventListener("input", search);
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { select(selected + 1); e.preventDefault(); }
      else if (e.key === "ArrowUp") { select(selected - 1); e.preventDefault(); }
      else if (e.key === "Enter") { var a = box.querySelectorAll("a")[selected]; if (a) { window.location.href = a.getAttribute("href"); } }
      else if (e.key === "Escape") { input.value = ""; box.hidden = true; input.blur(); }
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".search")) box.hidden = true; });
    document.addEventListener("keydown", function (e) {
      if ((e.key === "/" || e.key === "s") && document.activeElement !== input && !e.ctrlKey && !e.metaKey && !e.altKey &&
          !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); input.select(); }
    });
  }

  // The header's height, for the sticky module list below it and for anchors.
  var top = document.querySelector(".top");
  function topHeight() { document.documentElement.style.setProperty("--top", top.offsetHeight + "px"); }
  if (top) {
    topHeight();
    if (window.ResizeObserver) new ResizeObserver(topHeight).observe(top);
  }

  // A link clicked in the module list is where it was on the screen when
  // its page loads, though the list is not the same on every page: each
  // module's page opens that module's contents. A page reached another
  // way scrolls the list only as far as it must to show the current
  // module. The page itself does not move.
  var side = document.querySelector(".side");
  var current = document.querySelector(".side li.current > a");
  if (side) {
    var key = "geng-docs-side";
    try {
      var kept = JSON.parse(sessionStorage.getItem(key) || "null");
      sessionStorage.removeItem(key);
      if (kept && current && current.href.split("#")[0] === kept.href) {
        side.scrollTop += current.getBoundingClientRect().top - side.getBoundingClientRect().top - kept.at;
      }
      side.addEventListener("click", function (e) {
        var a = e.target.closest("a");
        if (a && a.href) {
          sessionStorage.setItem(key, JSON.stringify({ href: a.href.split("#")[0], at: a.getBoundingClientRect().top - side.getBoundingClientRect().top }));
        }
      });
    } catch (e) {}
    if (current) {
      var box = side.getBoundingClientRect(), link = current.getBoundingClientRect();
      if (link.top < box.top) side.scrollTop -= box.top - link.top;
      else if (link.bottom > box.bottom) side.scrollTop += link.bottom - box.bottom;
    }
  }

  // The package's filter: modules, and on a module's page the names, that contain what is typed.
  var filter = document.getElementById("filter");
  if (filter) {
    filter.hidden = false;
    filter.addEventListener("input", function () {
      var q = filter.value.toLowerCase().trim();
      var lis = document.querySelectorAll(".side li");
      for (var i = 0; i < lis.length; i++) {
        var text = lis[i].textContent.toLowerCase();
        lis[i].classList.toggle("hide", q !== "" && text.indexOf(q) < 0);
      }
    });
  }
})();