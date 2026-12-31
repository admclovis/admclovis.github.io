/* Google Analytics 4 — somente páginas e eventos fixos, sem dados de formulários. */
(() => {
  "use strict";
  if (window.clovisAnalytics) return;
  const id = "G-8EWR73ZP5C";
  const dashboard = "https://clovis-gestao-recrutamento.clovisbasilio.chatgpt.site";
  const page = document.currentScript?.dataset.page;
  const sitePages = {
    termo: ["/", "Termo STAFF"],
    modelo: ["/modelo.html", "Modelo do Termo STAFF"],
    portal: ["/portal-central/", "Portal Central"],
    recrutamento_redirect: ["/portal-central/recrutamento.html", "Recrutamento — redirecionamento"],
    painel_redirect: ["/portal-recrutamento/", "Painel — redirecionamento"]
  };
  const panelViews = {
    acesso: "Acesso ao painel", overview: "Visão geral", team: "Entrevistadores",
    history: "Histórico", reports: "Relatórios", access: "Controle de acesso",
    audit: "Auditoria", notifications: "Notificações", settings: "Configurações"
  };
  const events = new Set(["staff_term_open", "staff_pdf_generated", "staff_pdf_download", "staff_pdf_open", "staff_model_open", "recruitment_open", "screen_open", "instagram_open", "youtube_open"]);
  if (page !== "bridge" && !Object.hasOwn(sitePages, page)) return;
  if (page === "bridge" && window.parent === window) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  const initial = page === "bridge" ? [dashboard + "/", "Painel de recrutamento"] : [location.origin + sitePages[page][0], sitePages[page][1]];
  window.gtag("set", "allow_google_signals", false);
  window.gtag("set", "allow_ad_personalization_signals", false);
  window.gtag("set", {page_location: initial[0], page_title: initial[1], page_referrer: ""});
  window.gtag("js", new Date());
  window.gtag("config", id, {send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, page_location: initial[0], page_title: initial[1], page_referrer: ""});

  const tag = document.createElement("script");
  tag.async = true;
  tag.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
  document.head.appendChild(tag);

  let previous = page === "bridge" ? "" : (() => { try { return new URL(document.referrer).origin + "/"; } catch { return ""; } })();
  function view(url, title) {
    const referrer = previous;
    previous = url;
    window.gtag("set", {page_location: url, page_title: title, page_referrer: referrer});
    window.gtag("event", "page_view", {send_to: id, page_location: url, page_title: title, page_referrer: referrer});
  }
  if (page === "bridge") {
    addEventListener("message", event => {
      if (event.origin !== dashboard || event.source !== window.parent) return;
      const data = event.data;
      if (data?.type !== "clovis-analytics-view" || typeof data.section !== "string" || !Object.hasOwn(panelViews, data.section)) return;
      if (data.section === "acesso") view(dashboard + "/painel/acesso", "Painel — Acesso");
      else view(dashboard + "/painel/" + data.section, "Painel — " + panelViews[data.section]);
    });
    window.parent.postMessage({type: "clovis-analytics-ready"}, dashboard);
    return;
  }
  view(initial[0], initial[1]);
  window.clovisAnalytics = name => {
    if (events.has(name)) window.gtag("event", name, {send_to: id, page_location: initial[0], page_title: initial[1]});
  };
  const clickEvents = {
    "staff-access-link": "staff_term_open",
    "recruitment-link": "recruitment_open",
    "screen-link": "screen_open",
    "save-pdf": "staff_pdf_download",
    "open-pdf": "staff_pdf_open"
  };
  document.addEventListener("click", event => {
    const element = event.target instanceof Element ? event.target.closest("a,button") : null;
    if (!element) return;
    const name = clickEvents[element.id] ||
      (element.matches("a.original") ? "staff_model_open" :
      element.matches("a.instagram") ? "instagram_open" :
      element.matches("a.youtube") ? "youtube_open" : null);
    if (name) window.clovisAnalytics(name);
  });
})();
