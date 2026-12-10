/**
 * Duburi Android Native <-> Website Control Bridge
 * Drop this single vanilla JS file into beta.duburi.org (e.g. before </body>).
 */
(function () {
  "use strict";

  var ROUTES = {
    home: "/index.html",
    courses: "/courses.html",
    writings: "/writings.html",
    books: "/library.html",
    studio: "https://studio.duburi.org",
    account: "/account.html",
    notifications: "/notifications.html",
    contact: "/contact.html",
    about: "/about.html"
  };

  function getNativeBridge() {
    return window.DuburiNative || null;
  }

  function detectActiveTab() {
    var host = (window.location.hostname || "").toLowerCase();
    var path = (window.location.pathname || "/").toLowerCase();

    if (host.indexOf("studio.duburi.org") !== -1) return "studio";
    if (path.indexOf("courses") !== -1) return "courses";
    if (path.indexOf("writings") !== -1) return "writings";
    if (path.indexOf("library") !== -1 || path.indexOf("books") !== -1) return "books";
    if (path === "/" || path.indexOf("index") !== -1) return "home";
    return "";
  }

  function syncTabToNative() {
    var native = getNativeBridge();
    if (!native || typeof native.setActiveTab !== "function") return;
    native.setActiveTab(detectActiveTab());
  }

  function syncUnreadBadgeToNative() {
    var native = getNativeBridge();
    if (!native || typeof native.setUnreadCount !== "function") return;
    var badge = document.querySelector("[data-unread-badge]");
    if (!badge || badge.hidden) {
      native.setUnreadCount(0);
      return;
    }
    var count = parseInt((badge.textContent || "0").trim(), 10);
    native.setUnreadCount(isNaN(count) ? 0 : count);
  }

  function syncAuthToNative() {
    var native = getNativeBridge();
    if (!native || typeof native.setAuthState !== "function") return;
    var isAuthed = document.documentElement.classList.contains("is-authed");
    var accountEl = document.querySelector("[data-account-nav]");
    var label = accountEl ? (accountEl.textContent || "").trim() : "";
    native.setAuthState(isAuthed, label || (isAuthed ? "Account" : "Sign In"));
  }

  function syncMenuToNative() {
    var native = getNativeBridge();
    if (!native || typeof native.setMenuOpen !== "function") return;
    var toggle = document.querySelector(".menu-toggle");
    var drawer = document.getElementById("mobile-drawer");
    var isOpen =
      (toggle && toggle.getAttribute("aria-expanded") === "true") ||
      (drawer && (drawer.classList.contains("is-open") || drawer.classList.contains("open")));
    native.setMenuOpen(Boolean(isOpen));
  }

  function toggleNotifications() {
    var wrap = document.querySelector("[data-notif-wrap]");
    var bell = document.querySelector("[data-notif-bell]");
    if (wrap && !wrap.hidden && bell) {
      bell.click();
      var expanded = bell.getAttribute("aria-expanded") === "true";
      var native = getNativeBridge();
      if (native && typeof native.setTopActionState === "function") {
        native.setTopActionState("notifications", expanded);
      }
      return;
    }
    window.location.href = ROUTES.notifications;
  }

  function toggleDrawerMenu() {
    var toggle = document.querySelector(".menu-toggle");
    if (toggle) {
      toggle.click();
      setTimeout(syncMenuToNative, 50);
      return;
    }
    var drawer = document.getElementById("mobile-drawer");
    if (drawer) {
      drawer.classList.toggle("is-open");
      syncMenuToNative();
    }
  }

  window.DuburiApp = Object.assign(window.DuburiApp || {}, {
    handleNativeAction: function (actionName) {
      var action = String(actionName || "").trim().toLowerCase();
      switch (action) {
        case "home":
        case "courses":
        case "writings":
        case "books":
        case "studio":
        case "account":
        case "contact":
        case "about":
          window.location.href = ROUTES[action];
          break;
        case "notifications":
          toggleNotifications();
          break;
        case "menu":
          toggleDrawerMenu();
          break;
        default:
          break;
      }
    },
    syncNativeUI: function () {
      syncTabToNative();
      syncUnreadBadgeToNative();
      syncAuthToNative();
      syncMenuToNative();
    }
  });

  function initObservers() {
    window.DuburiApp.syncNativeUI();

    var badge = document.querySelector("[data-unread-badge]");
    if (badge && typeof MutationObserver !== "undefined") {
      new MutationObserver(syncUnreadBadgeToNative).observe(badge, {
        attributes: true,
        childList: true,
        characterData: true,
        subtree: true
      });
    }

    var accountEl = document.querySelector("[data-account-nav]");
    if (accountEl && typeof MutationObserver !== "undefined") {
      new MutationObserver(syncAuthToNative).observe(accountEl, {
        attributes: true,
        childList: true,
        characterData: true,
        subtree: true
      });
    }

    var menuToggle = document.querySelector(".menu-toggle");
    if (menuToggle && typeof MutationObserver !== "undefined") {
      new MutationObserver(syncMenuToNative).observe(menuToggle, {
        attributes: true,
        attributeFilter: ["aria-expanded", "class"]
      });
    }

    window.addEventListener("popstate", syncTabToNative);
    window.addEventListener("storage", syncAuthToNative);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initObservers);
  } else {
    initObservers();
  }
})();
