/**
 * Site search (v67, Pro plan) — progressive enhancement for the /search page
 * (components/SiteSearch.tsx). Without this script the page still works: a
 * GET form plus server-rendered results and Previous/Next links.
 *
 * With it:
 *   - submitting the form fetches /api/search and swaps the results in place
 *     (loading / empty / error states, URL kept in sync via history),
 *   - Previous/Next is replaced by a "Show more" button that appends the next
 *     page.
 *
 * Scoped to [data-vms-search] — touches nothing else on the page, defines no
 * globals. Snippet HTML from the API is already escaped server-side (only
 * <mark> added); titles/URLs are set via textContent/href.
 */
(function () {
  "use strict";

  function fill(t, vars) {
    return String(t).replace(/\{(\w+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m;
    });
  }

  function init(root) {
    if (root.getAttribute("data-vms-search-ready")) return;
    root.setAttribute("data-vms-search-ready", "1");

    var strings = {};
    try { strings = JSON.parse(root.getAttribute("data-strings") || "{}"); } catch (e) { strings = {}; }
    var lang = root.getAttribute("data-lang") || "";
    var form = root.querySelector(".vms-search-form");
    var input = root.querySelector(".vms-search-input");
    var status = root.querySelector(".vms-search-status");
    var list = root.querySelector(".vms-search-results");
    var pager = root.querySelector(".vms-search-pager");
    var more = root.querySelector(".vms-search-more");
    var hint = root.querySelector(".vms-search-hint");
    if (!form || !input || !status || !list || !more) return;

    var state = {
      q: input.value || "",
      page: parseInt(root.getAttribute("data-page") || "1", 10) || 1,
      pageCount: parseInt(root.getAttribute("data-page-count") || "0", 10) || 0,
      seq: 0
    };

    if (pager) pager.hidden = true;
    more.hidden = !(state.pageCount > state.page);

    function setStatus(text, isError) {
      status.textContent = text;
      status.classList.toggle("vms-search-status--error", !!isError);
    }

    function setHint(show) {
      if (!hint) {
        hint = document.createElement("p");
        hint.className = "vms-search-hint";
        hint.textContent = strings.noResultsHint || "";
        status.parentNode.insertBefore(hint, status.nextSibling);
      }
      hint.hidden = !show;
    }

    function renderItem(r) {
      var li = document.createElement("li");
      li.className = "vms-search-result" + (r.promoted ? " vms-search-result--pinned" : "");
      if (r.promoted) {
        var pin = document.createElement("span");
        pin.className = "vms-search-pinned";
        pin.textContent = strings.pinned || "";
        li.appendChild(pin);
      }
      var a = document.createElement("a");
      a.className = "vms-search-result-title";
      a.href = r.url;
      a.textContent = r.title || r.url;
      li.appendChild(a);
      var u = document.createElement("div");
      u.className = "vms-search-result-url";
      u.textContent = r.url;
      li.appendChild(u);
      if (r.snippetHtml) {
        var p = document.createElement("p");
        p.className = "vms-search-snippet";
        p.innerHTML = r.snippetHtml; // escaped server-side; only <mark> tags
        li.appendChild(p);
      }
      return li;
    }

    function load(q, page, append) {
      var mySeq = ++state.seq;
      root.setAttribute("aria-busy", "true");
      more.disabled = true;
      if (!append) setStatus(strings.loading || "…", false);
      var url = "/api/search?q=" + encodeURIComponent(q) + "&lang=" + encodeURIComponent(lang) + "&page=" + page;
      return fetch(url, { headers: { Accept: "application/json" } })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then(function (data) {
          if (mySeq !== state.seq) return;
          if (!append) list.innerHTML = "";
          (data.results || []).forEach(function (r) { list.appendChild(renderItem(r)); });
          state.q = q;
          state.page = data.page || page;
          state.pageCount = data.pageCount || 0;
          if (!data.total) setStatus(fill(strings.noResults || "", { q: q }), false);
          else setStatus(fill(data.total === 1 ? strings.oneResultFor : strings.resultsFor, { n: data.total, q: q }), false);
          setHint(!data.total);
          more.hidden = !(state.pageCount > state.page);
        })
        .catch(function () {
          if (mySeq !== state.seq) return;
          setStatus(strings.error || "Error", true);
          if (!append) list.innerHTML = "";
          more.hidden = !append || !(state.pageCount > state.page);
        })
        .then(function () {
          if (mySeq !== state.seq) return;
          root.removeAttribute("aria-busy");
          more.disabled = false;
        });
    }

    form.addEventListener("submit", function (e) {
      var q = (input.value || "").replace(/\s+/g, " ").trim();
      if (!q || !window.fetch) return; // empty: let the plain GET clear the page
      e.preventDefault();
      var next = form.getAttribute("action") + "?q=" + encodeURIComponent(q);
      if (window.history && history.pushState) history.pushState({ vmsSearch: q }, "", next);
      load(q, 1, false);
    });

    more.addEventListener("click", function () {
      if (state.page < state.pageCount) load(state.q, state.page + 1, true);
    });

    window.addEventListener("popstate", function () {
      var q = new URLSearchParams(location.search).get("q") || "";
      input.value = q;
      if (q) load(q, 1, false);
      else {
        list.innerHTML = "";
        setStatus("", false);
        setHint(false);
        more.hidden = true;
      }
    });
  }

  function boot() {
    var roots = document.querySelectorAll("[data-vms-search]");
    for (var i = 0; i < roots.length; i++) init(roots[i]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
