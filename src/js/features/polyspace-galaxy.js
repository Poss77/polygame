// ============================================================================
// PolySpace Milky Way Galaxy & 3D Missions (Public Launch — Unified Galaxy)
// ============================================================================
(function() {
  window.isPolySpaceGalaxyBetaTester = function() {
    // Public Launch: open to all PolySpace pilots
    return true;
  };

  const PSG_CSS = "\n    :root {\n      --bg-dark: #030712;\n      --bg-panel: rgba(8, 15, 32, 0.88);\n      --cyan: #00f0ff;\n      --pink: #ff0055;\n      --purple: #a855f7;\n      --gold: #ffd700;\n      --green: #00ff88;\n      --text: #f8fafc;\n      --muted: #94a3b8;\n    }\n    \n    \n\n    /* Top Control Bar (Sandbox Upgrade Sliders & Mode Switcher) */\n    \n    .brand {\n      display: flex;\n      align-items: center;\n      gap: 10px;\n    }\n    .brand-badge {\n      background: rgba(0, 240, 255, 0.15);\n      border: 1px solid var(--cyan);\n      color: var(--cyan);\n      font-weight: 900;\n      font-size: 0.72rem;\n      padding: 3px 8px;\n      border-radius: 6px;\n      letter-spacing: 0.8px;\n    }\n    .brand-title {\n      font-size: 1rem;\n      font-weight: 900;\n      color: #fff;\n      letter-spacing: 0.5px;\n    }\n\n    /* Sandbox Sliders */\n    .sandbox-controls {\n      display: flex;\n      align-items: center;\n      gap: 14px;\n      background: rgba(0, 0, 0, 0.45);\n      padding: 6px 14px;\n      border-radius: 10px;\n      border: 1px solid rgba(255, 255, 255, 0.1);\n    }\n    .slider-group {\n      display: flex;\n      align-items: center;\n      gap: 6px;\n      font-size: 0.76rem;\n    }\n    .slider-group label {\n      font-weight: 800;\n      white-space: nowrap;\n    }\n    .slider-group input[type=\"range\"] {\n      width: 78px;\n      accent-color: var(--cyan);\n      cursor: pointer;\n    }\n    .lvl-pill {\n      font-family: monospace;\n      font-weight: 900;\n      padding: 2px 6px;\n      border-radius: 4px;\n      background: rgba(255, 255, 255, 0.08);\n      min-width: 44px;\n      text-align: center;\n    }\n\n    .mode-buttons {\n      display: flex;\n      align-items: center;\n      gap: 8px;\n    }\n    #psg-root .btn {\n      background: rgba(0, 240, 255, 0.15);\n      border: 1px solid var(--cyan);\n      color: #fff;\n      font-weight: 800;\n      font-size: 0.78rem;\n      padding: 7px 14px;\n      border-radius: 8px;\n      cursor: pointer;\n      transition: all 0.18s ease;\n      display: inline-flex;\n      align-items: center;\n      gap: 6px;\n    }\n    #psg-root .btn:hover {\n      background: rgba(0, 240, 255, 0.3);\n      box-shadow: 0 0 12px rgba(0, 240, 255, 0.45);\n      transform: translateY(-1px);\n    }\n    .btn.active {\n      background: linear-gradient(135deg, #00f0ff, #0284c7);\n      color: #000;\n      box-shadow: 0 0 15px rgba(0, 240, 255, 0.6);\n    }\n    #psg-root .btn-danger {\n      background: rgba(255, 0, 85, 0.2);\n      border-color: var(--pink);\n      color: #ff94b4;\n    }\n    #psg-root .btn-danger:hover {\n      background: rgba(255, 0, 85, 0.4);\n      box-shadow: 0 0 12px rgba(255, 0, 85, 0.5);\n    }\n    #psg-root .btn-gold {\n      background: linear-gradient(135deg, #ffd700, #f59e0b);\n      border-color: #ffd700;\n      color: #000;\n    }\n\n    /* Main Viewport */\n    #psg-viewport {\n      position: relative;\n      flex: 1;\n      width: 100%;\n      height: 100%;\n      overflow: hidden;\n      background: #02040a;\n    }\n    #psg-viewport canvas {\n      display: block;\n      width: 100%;\n      height: 100%;\n      touch-action: none;\n      -webkit-user-select: none;\n      -webkit-touch-callout: none;\n    }\n\n    /* 2D Galaxy Radar Overlays */\n    #hud-2d {\n      position: absolute;\n      inset: 0;\n      pointer-events: none;\n    }\n    #psg-root .hud-panel {\n      pointer-events: auto;\n      background: var(--bg-panel);\n      border: 1px solid rgba(0, 240, 255, 0.35);\n      border-radius: 10px;\n      padding: 12px 14px;\n      backdrop-filter: blur(8px);\n      box-shadow: 0 8px 28px rgba(0, 0, 0, 0.65);\n    }\n    #nav-telemetry-card {\n      position: absolute;\n      top: 14px;\n      left: 14px;\n      width: 310px;\n    }\n    #system-briefing-card, #boss-raid-card {\n      position: absolute;\n      bottom: 18px;\n      left: 50%;\n      transform: translateX(-50%);\n      min-width: 440px;\n      max-width: 92vw;\n      display: none;\n      border-color: var(--gold);\n      box-shadow: 0 0 25px rgba(255, 215, 0, 0.25);\n    }\n    #boss-raid-card {\n      border-color: #ff0077;\n      box-shadow: 0 0 28px rgba(255, 0, 119, 0.35);\n    }\n    #galaxy-Quick-Jump {\n      position: absolute;\n      top: 14px;\n      right: 14px;\n      width: 265px;\n    }\n\n    /* 3D Combat Overlays */\n    #hud-3d {\n      position: absolute;\n      inset: 0;\n      pointer-events: none;\n      display: none;\n    }\n    #combat-top-hud {\n      position: absolute;\n      top: 14px;\n      left: 50%;\n      transform: translateX(-50%);\n      display: flex;\n      align-items: center;\n      gap: 18px;\n      background: rgba(4, 10, 24, 0.85);\n      border: 1px solid rgba(0, 240, 255, 0.4);\n      border-radius: 12px;\n      padding: 8px 20px;\n      pointer-events: auto;\n    }\n    #combat-left-hud {\n      position: absolute;\n      bottom: 18px;\n      left: 18px;\n      width: 260px;\n      pointer-events: auto;\n    }\n    #combat-right-hud {\n      position: absolute;\n      bottom: 18px;\n      right: 18px;\n      width: 260px;\n      pointer-events: auto;\n    }\n    #psg-root .bar-wrap {\n      width: 100%;\n      height: 11px;\n      background: rgba(0, 0, 0, 0.65);\n      border-radius: 6px;\n      overflow: hidden;\n      border: 1px solid rgba(255, 255, 255, 0.15);\n      margin-top: 4px;\n      margin-bottom: 10px;\n    }\n    #psg-root .bar-fill {\n      height: 100%;\n      transition: width 0.12s linear;\n    }\n\n    /* Toast Banner */\n    #psg-toast-banner {\n      position: fixed;\n      top: 76px;\n      left: 50%;\n      transform: translateX(-50%);\n      background: rgba(6, 18, 38, 0.95);\n      border: 1px solid var(--cyan);\n      color: #fff;\n      font-weight: 800;\n      font-size: 0.86rem;\n      padding: 10px 20px;\n      border-radius: 8px;\n      z-index: 100;\n      box-shadow: 0 0 20px rgba(0, 240, 255, 0.4);\n      display: none;\n      pointer-events: none;\n    }\n\n    /* End of Mission Modal */\n    #mission-modal {\n      position: absolute;\n      inset: 0;\n      background: rgba(2, 6, 18, 0.84);\n      backdrop-filter: blur(6px);\n      display: none;\n      align-items: center;\n      justify-content: center;\n      z-index: 60;\n      pointer-events: auto;\n    }\n    #psg-root .modal-box {\n      background: linear-gradient(145deg, #091326, #040814);\n      border: 2px solid var(--cyan);\n      border-radius: 14px;\n      padding: 24px 30px;\n      max-width: 460px;\n      width: 90%;\n      text-align: center;\n      box-shadow: 0 0 40px rgba(0, 240, 255, 0.3);\n    }\n\n    /* Pilot Hail Card (2D Map) */\n    #pilot-hail-card {\n      position: absolute;\n      bottom: 16px;\n      left: 50%;\n      transform: translateX(-50%);\n      min-width: 440px;\n      max-width: 600px;\n      display: none;\n      border-color: var(--purple);\n      box-shadow: 0 0 28px rgba(168, 85, 247, 0.35);\n      pointer-events: auto;\n      z-index: 35;\n    }\n\n    /* Tactical Duel & Space Trade Modals */\n    #psg-root .overlay-modal {\n      position: absolute;\n      inset: 0;\n      background: rgba(2, 6, 18, 0.86);\n      backdrop-filter: blur(6px);\n      display: none;\n      align-items: center;\n      justify-content: center;\n      z-index: 70;\n      pointer-events: auto;\n    }\n    #psg-root .duel-box {\n      background: linear-gradient(145deg, #091326, #040814);\n      border: 2px solid var(--pink);\n      border-radius: 14px;\n      padding: 20px 24px;\n      width: 94%;\n      max-width: 620px;\n      box-shadow: 0 0 42px rgba(255, 0, 85, 0.28);\n    }\n    #psg-root .trade-box {\n      background: linear-gradient(145deg, #091326, #040814);\n      border: 2px solid var(--green);\n      border-radius: 14px;\n      padding: 20px 24px;\n      width: 94%;\n      max-width: 540px;\n      box-shadow: 0 0 42px rgba(0, 255, 136, 0.25);\n    }\n    #psg-root .vec-group {\n      display: flex;\n      gap: 5px;\n    }\n    #psg-root .vec-btn {\n      background: rgba(15, 23, 42, 0.9);\n      border: 1px solid rgba(148, 163, 184, 0.35);\n      color: var(--muted);\n      font-size: 0.72rem;\n      font-weight: 800;\n      padding: 5px 9px;\n      border-radius: 6px;\n      cursor: pointer;\n      transition: all 0.12s;\n    }\n    #psg-root .vec-btn.atk-active {\n      background: rgba(255, 0, 85, 0.28);\n      border-color: var(--pink);\n      color: #fff;\n      box-shadow: 0 0 10px rgba(255, 0, 85, 0.45);\n    }\n    #psg-root .vec-btn.def-active {\n      background: rgba(0, 240, 255, 0.25);\n      border-color: var(--cyan);\n      color: #fff;\n      box-shadow: 0 0 10px rgba(0, 240, 255, 0.45);\n    }\n    #duel-#psg-viewport canvas {\n      width: 100%;\n      height: 250px;\n      border-radius: 10px;\n      border: 1px solid rgba(0, 240, 255, 0.35);\n      background: #02050d;\n      display: block;\n    }\n\n    /* Mobile Touch Controls & Responsive HUD */\n    #mobile-3d-controls {\n      display: none;\n      position: absolute;\n      bottom: 16px;\n      right: 14px;\n      gap: 10px;\n      align-items: flex-end;\n      pointer-events: auto;\n      z-index: 30;\n    }\n    .touch-action-btn {\n      width: 68px;\n      height: 68px;\n      border-radius: 50%;\n      border: 2px solid var(--cyan);\n      background: rgba(6, 18, 38, 0.84);\n      color: #fff;\n      font-weight: 900;\n      font-size: 0.72rem;\n      display: flex;\n      flex-direction: column;\n      align-items: center;\n      justify-content: center;\n      gap: 2px;\n      box-shadow: 0 0 18px rgba(0, 240, 255, 0.35);\n      touch-action: none;\n      -webkit-tap-highlight-color: transparent;\n      user-select: none;\n    }\n    .touch-action-btn:active, .touch-action-btn.pressed {\n      transform: scale(0.92);\n      background: rgba(0, 240, 255, 0.35);\n    }\n    .touch-action-btn.fire-btn {\n      width: 78px;\n      height: 78px;\n      border-color: var(--pink);\n      box-shadow: 0 0 20px rgba(255, 0, 85, 0.45);\n    }\n    .touch-action-btn.fire-btn:active, .touch-action-btn.fire-btn.pressed {\n      background: rgba(255, 0, 85, 0.4);\n    }\n    .touch-action-btn.missile-btn {\n      border-color: var(--gold);\n      box-shadow: 0 0 18px rgba(255, 215, 0, 0.38);\n    }\n    .touch-autofire-pill {\n      padding: 5px 10px;\n      border-radius: 999px;\n      border: 1px solid var(--green);\n      background: rgba(0, 255, 136, 0.2);\n      color: #a7f3d0;\n      font-size: 0.68rem;\n      font-weight: 900;\n      touch-action: none;\n    }\n    .touch-autofire-pill.off {\n      border-color: rgba(148, 163, 184, 0.4);\n      background: rgba(15, 23, 42, 0.8);\n      color: var(--muted);\n    }\n    #mobile-zoom-btns {\n      display: none;\n      position: absolute;\n      bottom: 16px;\n      right: 12px;\n      flex-direction: column;\n      gap: 6px;\n      pointer-events: auto;\n      z-index: 25;\n    }\n    #mobile-trade-btn {\n      display: flex;\n      position: absolute;\n      top: 12px;\n      right: 14px;\n      pointer-events: auto;\n      z-index: 25;\n    }\n\n    @media (max-width: 900px), (pointer: coarse) {\n      \n      .brand-title { display: none; }\n      .sandbox-controls {\n        width: 100%;\n        justify-content: space-between;\n        gap: 6px;\n        overflow-x: auto;\n        padding-bottom: 2px;\n      }\n      .slider-group { font-size: 0.68rem; gap: 4px; }\n      .slider-group input[type=\"range\"] { width: 54px; }\n      #psg-viewport { width: 100%; height: 100%; flex: 1; }\n      #nav-telemetry-card {\n        top: 6px;\n        left: 6px;\n        width: auto;\n        padding: 4px 7px;\n        font-size: 0.7rem;\n      }\n      .nav-help-text { display: none !important; }\n      #galaxy-Quick-Jump { display: none !important; }\n      #mobile-trade-btn { display: flex; top: 6px; right: 6px; gap: 4px; }\n      #system-briefing-card, #pilot-hail-card {\n        min-width: 0;\n        width: calc(100% - 12px);\n        max-width: calc(100% - 12px);\n        bottom: 8px;\n        padding: 6px 8px;\n        z-index: 40;\n      }\n      #mobile-zoom-btns { display: flex; bottom: 60px; right: 10px; }\n      #combat-top-hud {\n        top: 6px;\n        width: calc(100% - 16px);\n        padding: 6px 10px;\n        gap: 8px;\n        justify-content: space-between;\n        flex-wrap: nowrap;\n        overflow-x: auto;\n      }\n      #combat-top-hud > div { white-space: nowrap; }\n      #combat-left-hud {\n        bottom: auto;\n        top: 78px;\n        left: 8px;\n        width: 136px;\n        padding: 6px 8px;\n      }\n      #combat-left-hud .bar-wrap { height: 7px; margin-bottom: 5px; }\n      #hud3d-shield-txt, #hud3d-hull-txt, .hud3d-regen-hint { display: none !important; }\n      #combat-right-hud { display: none; }\n      #mobile-3d-controls { display: flex; }\n      #psg-root .duel-box, #psg-root .trade-box, #psg-root .modal-box {\n        max-height: 92vh;\n        overflow-y: auto;\n        padding: 14px 14px;\n      }\n      #duel-#psg-viewport canvas { height: 195px; }\n    }\n  \n#psg-root { display: flex; flex-direction: column; position: relative; width: 100%; height: 100%; font-family: inherit; color: #f8fafc; overflow: hidden; }\n#psg-root.psg-fullscreen { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; height: 100dvh !important; z-index: 100000010 !important; background: #02040a !important; border-radius: 0 !important; }\n#psg-root.psg-fullscreen #system-briefing-card,\n#psg-root.psg-fullscreen #pilot-hail-card,\n#psg-root.psg-fullscreen #boss-raid-card { bottom: max(14px, calc(env(safe-area-inset-bottom, 0px) + 12px)) !important; }\n#psg-root:not(.psg-fullscreen) #nav-telemetry-card { top: 6px; left: 6px; width: auto; padding: 4px 7px; }\n#psg-root:not(.psg-fullscreen) #nav-telemetry-card input { width: 48px !important; }\n#psg-root:not(.psg-fullscreen) #mobile-trade-btn { top: 6px; right: 6px; }\n#psg-root:not(.psg-fullscreen) #mobile-zoom-btns { display: none !important; }\n#psg-root:not(.psg-fullscreen) #system-briefing-card,\n#psg-root:not(.psg-fullscreen) #pilot-hail-card,\n#psg-root:not(.psg-fullscreen) #boss-raid-card { min-width: 0; width: calc(100% - 12px); bottom: 8px; padding: 6px 8px; z-index: 40; }\n#psg-toast-banner { position: absolute !important; top: 10px !important; left: 50% !important; transform: translateX(-50%) !important; }\n\n/* Teleported Full-Viewport Modals (Rank, Trade, Tactical Duel, Refinery, Moon Market) */\n#rank-modal, #trade-modal, #tactical-duel-modal, #refinery-modal, #moon-market-modal, #hangar-station-modal, #fleet-command-modal, #ops-hub-modal {\n  display: none;\n  position: fixed !important;\n  inset: 0 !important;\n  width: 100vw !important;\n  height: 100vh !important;\n  height: 100dvh !important;\n  background: rgba(2, 6, 18, 0.86) !important;\n  backdrop-filter: blur(6px);\n  z-index: 100000020 !important;\n  align-items: center;\n  justify-content: center;\n  color: #f8fafc;\n}\n#rank-modal .trade-box, #trade-modal .trade-box, #refinery-modal .trade-box, #moon-market-modal .trade-box, #hangar-station-modal .trade-box, #fleet-command-modal .trade-box, #ops-hub-modal .trade-box {\n  background: linear-gradient(145deg, #091326, #040814);\n  border: 2px solid #00ff88;\n  border-radius: 14px;\n  padding: 20px 24px;\n  width: 94%;\n  max-width: 560px;\n  max-height: 90vh;\n  overflow-y: auto;\n  box-shadow: 0 0 42px rgba(0, 255, 136, 0.25);\n}\n#rank-modal .trade-box { border-color: #ffd700; box-shadow: 0 0 42px rgba(255, 215, 0, 0.28); }\n#refinery-modal .trade-box { border-color: #f59e0b; box-shadow: 0 0 42px rgba(245, 158, 11, 0.30); }\n#moon-market-modal .trade-box { border-color: #38bdf8; box-shadow: 0 0 42px rgba(56, 189, 248, 0.30); }\n#hangar-station-modal .trade-box { border-color: #00f0ff; box-shadow: 0 0 42px rgba(0, 240, 255, 0.30); max-width: 600px; }\n#fleet-command-modal .trade-box { border-color: #00ff88; box-shadow: 0 0 42px rgba(0, 255, 136, 0.30); max-width: 620px; }\n#ops-hub-modal .trade-box { border-color: #f59e0b; box-shadow: 0 0 42px rgba(245, 158, 11, 0.32); max-width: 540px; }\n#tactical-duel-modal .duel-box {\n  background: linear-gradient(145deg, #091326, #040814);\n  border: 2px solid #ff0055;\n  border-radius: 14px;\n  padding: 20px 24px;\n  width: 94%;\n  max-width: 620px;\n  max-height: 90vh;\n  overflow-y: auto;\n  box-shadow: 0 0 42px rgba(255, 0, 85, 0.28);\n}\n#rank-modal .btn, #trade-modal .btn, #tactical-duel-modal .btn, #refinery-modal .btn, #moon-market-modal .btn {\n  background: rgba(0, 240, 255, 0.12);\n  border: 1px solid #00f0ff;\n  color: #fff;\n  font-weight: 800;\n  font-size: 0.78rem;\n  padding: 6px 12px;\n  border-radius: 7px;\n  cursor: pointer;\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n}\n#rank-modal .btn.active, #trade-modal .btn.active, #tactical-duel-modal .btn.active {\n  background: #00f0ff;\n  color: #000;\n}\n#tactical-duel-modal .btn-danger { background: linear-gradient(135deg, #ff0055, #be123c); border-color: #ff0055; }\n#tactical-duel-modal .btn-gold { background: linear-gradient(135deg, #ffd700, #f59e0b); border-color: #ffd700; color: #000; }\n#tactical-duel-modal .vec-btn {\n  background: rgba(15, 23, 42, 0.9);\n  border: 1px solid rgba(148, 163, 184, 0.35);\n  color: #94a3b8;\n  font-size: 0.72rem;\n  font-weight: 800;\n  padding: 5px 9px;\n  border-radius: 6px;\n  cursor: pointer;\n}\n#tactical-duel-modal .vec-btn.atk-active { background: rgba(255, 0, 85, 0.28); border-color: #ff0055; color: #fff; }\n#tactical-duel-modal .vec-btn.def-active { background: rgba(0, 240, 255, 0.25); border-color: #00f0ff; color: #fff; }\n#tactical-duel-modal .bar-wrap { width: 100%; height: 10px; background: rgba(0,0,0,0.65); border-radius: 6px; overflow: hidden; border: 1px solid rgba(255,255,255,0.15); margin-top: 4px; }\n#tactical-duel-modal .bar-fill { height: 100%; transition: width 0.12s linear; }\n#psg-chat-panel { position: absolute; top: 48px; right: 12px; width: 245px; height: 255px; padding: 0 !important; display: flex; flex-direction: column; z-index: 28; pointer-events: auto; background: rgba(5, 12, 28, 0.78) !important; border: 1px solid rgba(0, 240, 255, 0.35) !important; border-radius: 8px !important; overflow: hidden; }\n#psg-root:not(.psg-fullscreen) #psg-chat-panel { top: 38px; right: 6px; width: 215px; height: 210px; }\n#psg-chat-panel.collapsed { height: auto !important; width: auto !important; min-width: 140px; }\n#psg-chat-panel.collapsed #psg-chat-messages, #psg-chat-panel.collapsed #psg-chat-input-row { display: none !important; }\n#psg-chat-header { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 5px 8px; background: rgba(0, 240, 255, 0.08); border-bottom: 1px solid rgba(0, 240, 255, 0.22); cursor: pointer; user-select: none; flex-shrink: 0; }\n#psg-chat-messages { flex: 1; overflow-y: auto; padding: 6px 7px; display: flex; flex-direction: column; gap: 4px; font-size: 0.7rem; line-height: 1.32; color: #e2e8f0; scrollbar-width: thin; }\n#psg-chat-input-row { display: flex; align-items: center; gap: 4px; padding: 5px 6px; border-top: 1px solid rgba(255, 255, 255, 0.1); background: rgba(2, 6, 18, 0.75); flex-shrink: 0; }\n#psg-chat-input { flex: 1; min-width: 0; background: rgba(15, 23, 42, 0.9); border: 1px solid rgba(0, 240, 255, 0.3); color: #fff; border-radius: 5px; padding: 4px 6px; font-size: 0.7rem; outline: none; }\n#psg-chat-input:focus { border-color: #00f0ff; }\n.psg-chat-msg { word-break: break-word; }\n.psg-chat-coord { display: inline-block; margin-left: 4px; padding: 0 4px; border-radius: 4px; background: rgba(0, 240, 255, 0.16); border: 1px solid rgba(0, 240, 255, 0.45); color: #67e8f9; font-family: monospace; font-size: 0.64rem; cursor: pointer; }\n.psg-chat-coord:hover { background: rgba(0, 240, 255, 0.35); color: #fff; }\n#psg-fs-ores-bar { display: none; position: absolute; top: 52px; left: 14px; padding: 4px 9px !important; gap: 8px; align-items: center; font-family: monospace; font-size: 0.7rem; font-weight: 800; z-index: 26; pointer-events: auto; white-space: nowrap; }\n#psg-root.psg-fullscreen #psg-fs-ores-bar { display: flex; }\n#boss-hover-tooltip { display: none; position: fixed; z-index: 100000030; pointer-events: none; min-width: 225px; max-width: 280px; background: rgba(6, 10, 24, 0.95); border: 1px solid #ff0077; border-radius: 10px; padding: 9px 11px; box-shadow: 0 8px 28px rgba(0, 0, 0, 0.78), 0 0 18px rgba(255, 0, 119, 0.28); backdrop-filter: blur(8px); font-size: 0.72rem; color: #f8fafc; }\n@media (max-width: 760px) {\n  #psg-root.psg-fullscreen #psg-fs-ores-bar { top: calc(env(safe-area-inset-top, 0px) + 72px); left: 6px; max-width: calc(100% - 158px); overflow-x: auto; scrollbar-width: none; gap: 6px; padding: 3px 6px !important; font-size: 0.63rem; }\n  #psg-root.psg-fullscreen #psg-fs-ores-bar::-webkit-scrollbar { display: none; }\n  #psg-root #nav-telemetry-card,\n  #psg-root:not(.psg-fullscreen) #nav-telemetry-card { top: 6px; left: 6px; right: 6px; width: auto; max-width: calc(100% - 12px); padding: 4px 6px; }\n  #psg-root.psg-fullscreen #nav-telemetry-card { top: calc(env(safe-area-inset-top, 0px) + 6px); left: 6px; right: 6px; width: auto; max-width: calc(100% - 12px); padding: 4px 6px; }\n  #psg-root #nav-telemetry-card > div { gap: 4px !important; justify-content: space-between; overflow-x: auto; scrollbar-width: none; }\n  #psg-root #nav-telemetry-card > div::-webkit-scrollbar { display: none; }\n  #psg-root #coord-readout, #psg-root #galaxy-pgt-readout { font-size: 0.65rem !important; }\n  #psg-root #nav-telemetry-card .btn { padding: 2px 5px !important; font-size: 0.64rem !important; }\n  #psg-root #mobile-trade-btn,\n  #psg-root:not(.psg-fullscreen) #mobile-trade-btn { top: 40px; right: 6px; gap: 4px !important; }\n  #psg-root.psg-fullscreen #mobile-trade-btn { top: calc(env(safe-area-inset-top, 0px) + 40px); right: 6px; gap: 4px !important; }\n  #psg-root #mobile-trade-btn .btn { padding: 3px 7px !important; font-size: 0.68rem !important; }\n  #psg-root #psg-chat-panel,\n  #psg-root:not(.psg-fullscreen) #psg-chat-panel { top: 72px; right: 6px; width: min(220px, calc(100% - 12px)); height: 185px; }\n  #psg-root.psg-fullscreen #psg-chat-panel { top: calc(env(safe-area-inset-top, 0px) + 72px); right: 6px; width: min(230px, calc(100% - 12px)); height: 210px; }\n  #psg-root #psg-toast-banner { top: 108px !important; max-width: calc(100% - 16px); }\n}\n@keyframes psgFeedIn { from { opacity: 0; transform: translateX(-10px); } to { opacity: 1; transform: translateX(0); } }\n#psg-activity-feed { position: absolute; bottom: 14px; left: 62px; display: flex; flex-direction: column; gap: 5px; z-index: 27; pointer-events: none; max-width: 320px; }\n#psg-root:not(.psg-fullscreen) #psg-activity-feed { bottom: 6px; left: 46px; max-width: 245px; }\n.psg-feed-item { background: rgba(5, 12, 28, 0.88); border: 1px solid rgba(0, 240, 255, 0.35); border-left: 3px solid #00f0ff; border-radius: 7px; padding: 5px 9px; font-size: 0.68rem; font-weight: 700; color: #f8fafc; backdrop-filter: blur(6px); box-shadow: 0 4px 16px rgba(0, 0, 0, 0.55); pointer-events: auto; display: flex; align-items: center; gap: 6px; animation: psgFeedIn 0.25s ease-out; transition: opacity 0.45s ease; line-height: 1.3; }\n#psg-left-shortcuts { position: absolute; top: 88px; left: 14px; display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 5px 4px !important; z-index: 29; pointer-events: auto; }\n#psg-left-shortcuts .btn { width: 34px; min-width: 34px; height: 30px; padding: 0 4px !important; justify-content: center; font-size: 0.78rem; border-radius: 7px; }\n#psg-left-shortcuts #btn-hud-fleet-cmd, #psg-left-shortcuts #btn-hud-ops-hub { width: auto; min-width: 34px; padding: 0 5px !important; font-size: 0.72rem; }\n@keyframes psgFlashAmber { 0%, 100% { box-shadow: 0 0 6px rgba(245, 158, 11, 0.45); background: rgba(245, 158, 11, 0.16); border-color: rgba(245, 158, 11, 0.75); } 50% { box-shadow: 0 0 18px rgba(251, 191, 36, 0.95); background: rgba(245, 158, 11, 0.42); border-color: #fde047; } }\n@keyframes psgFlashGreen { 0%, 100% { box-shadow: 0 0 6px rgba(0, 255, 136, 0.45); background: rgba(0, 255, 136, 0.16); border-color: rgba(0, 255, 136, 0.75); } 50% { box-shadow: 0 0 18px rgba(0, 255, 136, 0.95); background: rgba(0, 255, 136, 0.42); border-color: #6ee7b7; } }\n#psg-left-shortcuts .psg-shortcut-ready-amber { animation: psgFlashAmber 1.25s ease-in-out infinite; color: #fde047 !important; }\n#psg-left-shortcuts .psg-shortcut-ready-green { animation: psgFlashGreen 1.25s ease-in-out infinite; color: #a7f3d0 !important; }\n#psg-left-shortcuts .psg-sc-icon { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; transition: transform 0.22s ease; }\n#psg-left-shortcuts .psg-sc-label { display: inline-block; max-width: 0; opacity: 0; overflow: hidden; white-space: nowrap; font-size: 0.7rem; font-weight: 800; letter-spacing: 0.03em; text-transform: uppercase; margin-left: 0; transition: max-width 0.22s ease, opacity 0.18s ease, margin-left 0.22s ease; pointer-events: none; }\n#psg-left-shortcuts .psg-sc-drawer-toggle { border-color: rgba(0, 240, 255, 0.55); color: #38bdf8; background: rgba(0, 240, 255, 0.08); font-size: 0.65rem; }\n#psg-left-shortcuts.psg-drawer-open { align-items: stretch; }\n#psg-left-shortcuts.psg-drawer-open .btn, #psg-left-shortcuts.psg-drawer-open #btn-hud-fleet-cmd, #psg-left-shortcuts.psg-drawer-open #btn-hud-ops-hub { width: auto !important; min-width: 92px; justify-content: flex-start !important; padding: 0 8px !important; gap: 6px; }\n#psg-left-shortcuts.psg-drawer-open .psg-sc-label { max-width: 68px; opacity: 1; margin-left: 2px; }\n#psg-left-shortcuts.psg-drawer-open .psg-sc-drawer-toggle .psg-sc-icon { transform: rotate(180deg); }\n#psg-root:not(.psg-fullscreen) #psg-left-shortcuts.psg-drawer-open .btn, #psg-root:not(.psg-fullscreen) #psg-left-shortcuts.psg-drawer-open #btn-hud-fleet-cmd, #psg-root:not(.psg-fullscreen) #psg-left-shortcuts.psg-drawer-open #btn-hud-ops-hub { min-width: 78px; padding: 0 6px !important; gap: 4px; }\n#psg-root:not(.psg-fullscreen) #psg-left-shortcuts .psg-sc-label { font-size: 0.64rem; }\n@media (max-width: 760px) { #psg-left-shortcuts.psg-drawer-open .btn, #psg-left-shortcuts.psg-drawer-open #btn-hud-fleet-cmd, #psg-left-shortcuts.psg-drawer-open #btn-hud-ops-hub { min-width: 78px; padding: 0 6px !important; gap: 4px; } #psg-left-shortcuts .psg-sc-label { font-size: 0.64rem; } }\n#psg-root:not(.psg-fullscreen) #psg-left-shortcuts { top: 42px; left: 6px; gap: 3px; padding: 4px 3px !important; }\n#psg-root:not(.psg-fullscreen) #psg-left-shortcuts .btn { width: 28px; min-width: 28px; height: 24px; font-size: 0.68rem; border-radius: 6px; }\n#psg-root:not(.psg-fullscreen) #psg-left-shortcuts #btn-hud-fleet-cmd, #psg-root:not(.psg-fullscreen) #psg-left-shortcuts #btn-hud-ops-hub { width: auto; min-width: 28px; padding: 0 4px !important; font-size: 0.64rem; }\n@media (max-width: 760px) { #psg-root.psg-fullscreen #psg-left-shortcuts { top: calc(env(safe-area-inset-top, 0px) + 104px); left: 6px; gap: 4px; padding: 4px 3px !important; } #psg-root:not(.psg-fullscreen) #psg-left-shortcuts { top: 42px; left: 6px; gap: 3px; padding: 4px 3px !important; } #psg-left-shortcuts .btn { width: 30px; min-width: 30px; height: 26px; font-size: 0.72rem; } #psg-left-shortcuts #btn-hud-fleet-cmd, #psg-left-shortcuts #btn-hud-ops-hub { min-width: 30px; font-size: 0.66rem; } #psg-activity-feed, #psg-root:not(.psg-fullscreen) #psg-activity-feed { bottom: 52px; left: 48px; max-width: calc(100% - 56px); } }\n#psg-btn-fullscreen { background: #2ee59d !important; color: #071a12 !important; border: 1.5px solid #a7f3d0 !important; font-weight: 800 !important; padding: 5px 12px !important; font-size: 0.78rem !important; letter-spacing: 0.02em; box-shadow: 0 2px 12px rgba(46, 229, 157, 0.45), 0 2px 6px rgba(0, 0, 0, 0.55); }\n#psg-btn-fullscreen:hover { filter: brightness(1.08); transform: translateY(-1px); }\n#psg-root.psg-fullscreen #psg-btn-fullscreen { background: #f43f5e !important; color: #ffffff !important; border: 1.5px solid #fda4af !important; box-shadow: 0 2px 14px rgba(244, 63, 94, 0.55), 0 2px 6px rgba(0, 0, 0, 0.6); padding: 6px 14px !important; font-size: 0.8rem !important; }\n@media (max-width: 720px) { #psg-root #mobile-trade-btn #psg-btn-fullscreen { padding: 4px 10px !important; font-size: 0.74rem !important; } }\n";
  const PSG_HTML = "<div id=\"psg-toast-banner\"></div>\n<div id=\"psg-viewport\">\n    <canvas id=\"demo-canvas\"></canvas>\n\n    <!-- ==================== 2D MILKY WAY OVERLAY HUD ==================== -->\n    <div id=\"hud-2d\">\n      <!-- Top-Left: Ultra-Compact Coordinate Pill -->\n      <div class=\"hud-panel\" id=\"nav-telemetry-card\" style=\"padding:4px 7px; width:auto;\">\n        <div style=\"display:flex; align-items:center; gap:6px;\">\n          <span style=\"font-family:monospace; font-size:0.72rem; color:#00ff88; font-weight:800; white-space:nowrap;\" id=\"coord-readout\">X: +0 | Y: +0</span>\n          <button class=\"btn\" style=\"padding:2px 5px; font-size:0.68rem;\" onclick=\"window.PolySpaceGalaxy.instance.centerOnShip()\" title=\"Center on Ship\">\ud83c\udfaf</button>\n          <span style=\"width:1px; height:12px; background:rgba(255,255,255,0.18); flex-shrink:0;\"></span>\n          <span style=\"font-family:monospace; font-size:0.72rem; color:#ffd700; font-weight:900; white-space:nowrap; transition:all 0.25s ease;\" id=\"galaxy-pgt-readout\" title=\"Live On-Site PGT Balance\">\ud83e\ude99 0 PGT</span>\n          <span style=\"width:1px; height:12px; background:rgba(255,255,255,0.18); flex-shrink:0;\"></span>\n          <button class=\"btn\" id=\"btn-gift-scan\" style=\"padding:2px 6px; font-size:0.68rem; border-color:rgba(255,215,0,0.55); color:#fde047;\" onclick=\"window.PolySpaceGalaxy.instance.scanForGalacticGifts(true)\" title=\"Deep-Space Cache Scanner (auto-scans as you fly, or click to ping):&#10;❄️ COLD: >2,900u away&#10;📡 WARM: within 2,900u&#10;🔥 HOT: within 1,150u&#10;🎁 LOCKED: within 260u (reveals on map!)&#10;Fly within 320u &amp; click the 🎁 to claim 50–150 PGT!\">\ud83d\udce1 <span id=\"gift-scan-badge\">\u2744\ufe0f 0/10</span></button>\n        </div>\n      </div>\n\n      <!-- Left-Edge Vertical Shortcut Dock -->\n      <div class=\"hud-panel\" id=\"psg-left-shortcuts\" onmousedown=\"event.stopPropagation()\">\n        <button class=\"btn psg-sc-drawer-toggle\" id=\"btn-hud-shortcuts-drawer\" onclick=\"window.PolySpaceGalaxy.instance.toggleShortcutsDrawer()\" title=\"Show shortcut labels\"><span class=\"psg-sc-icon\">\u25b6</span><span class=\"psg-sc-label\">Labels</span></button>\n        <button class=\"btn\" style=\"border-color:rgba(255,0,119,0.65); color:#ff7597;\" onclick=\"window.PolySpaceGalaxy.instance.closeShortcutsDrawer(); window.PolySpaceGalaxy.instance.flyToWorldBoss()\" title=\"Fly to Quantum Leviathan World Boss (3000, 3000)\"><span class=\"psg-sc-icon\">\ud83d\udc7e</span><span class=\"psg-sc-label\">Boss</span></button>\n        <button class=\"btn\" style=\"border-color:rgba(56,189,248,0.65); color:#7dd3fc;\" onclick=\"window.PolySpaceGalaxy.instance.closeShortcutsDrawer(); window.PolySpaceGalaxy.instance.flyToTradeHub()\" title=\"Fly to Forge Prime (Refinery) &amp; Bazaar Moon (All Player Trades)\"><span class=\"psg-sc-icon\">\ud83c\udf19</span><span class=\"psg-sc-label\">Trade</span></button>\n        <button class=\"btn\" style=\"border-color:rgba(0,240,255,0.65); color:#00f0ff;\" onclick=\"window.PolySpaceGalaxy.instance.closeShortcutsDrawer(); window.PolySpaceGalaxy.instance.flyToHangarStation()\" title=\"Fly to Aegis Shipyard (Hangar &amp; Defense Upgrade Station)\"><span class=\"psg-sc-icon\">\u2699\ufe0f</span><span class=\"psg-sc-label\">Hangar</span></button>\n        <button class=\"btn\" id=\"btn-hud-ops-hub\" style=\"border-color:rgba(245,158,11,0.65); color:#fbbf24;\" onclick=\"window.PolySpaceGalaxy.instance.closeShortcutsDrawer(); window.PolySpaceGalaxy.instance.flyToOpsHub(true)\" title=\"Vanguard Relay — Deep-Space Operations &amp; Outpost Hub (Poke, Raid &amp; Anomaly Scan)\"><span class=\"psg-sc-icon\">\ud83d\udce1</span><span class=\"psg-sc-label\">Ops</span></button>\n        <button class=\"btn\" id=\"btn-hud-home-planet\" style=\"border-color:rgba(16,185,129,0.7); color:#34d399;\" onclick=\"window.PolySpaceGalaxy.instance.closeShortcutsDrawer(); window.PolySpaceGalaxy.instance.flyToHomePlanet(true)\" title=\"Terra Command — Home Planet (Your Stats &amp; 3D Enemy Ship Codex)\"><span class=\"psg-sc-icon\">\ud83c\udf0d</span><span class=\"psg-sc-label\">Home</span></button>\n        <button class=\"btn\" id=\"btn-hud-staking-station\" style=\"border-color:rgba(255,215,0,0.7); color:#fde047;\" onclick=\"window.PolySpaceGalaxy.instance.closeShortcutsDrawer(); window.PolySpaceGalaxy.instance.flyToStakingStation(true)\" title=\"Vault Citadel — Staking Station (Stake PGT &amp; All 4 PolySpace Ores)\"><span class=\"psg-sc-icon\">\ud83c\udfe6</span><span class=\"psg-sc-label\">Vault</span></button>\n        <button class=\"btn\" id=\"btn-hud-fleet-cmd\" style=\"border-color:rgba(0,255,136,0.65); color:#00ff88;\" onclick=\"window.PolySpaceGalaxy.instance.closeShortcutsDrawer(); window.PolySpaceGalaxy.instance.openFleetCommandModal(null)\" title=\"Open Fleet Command Hub (Launch &amp; Claim Mining Expeditions)\"><span class=\"psg-sc-icon\">\ud83d\udef0\ufe0f</span><span class=\"psg-sc-label\">Fleet</span></button>\n        <button class=\"btn\" id=\"btn-hud-bookmarks\" style=\"border-color:rgba(192,132,252,0.7); color:#d8b4fe;\" onclick=\"window.PolySpaceGalaxy.instance.closeShortcutsDrawer(); window.PolySpaceGalaxy.instance.openBookmarksModal()\" title=\"Galaxy Coordinate Bookmarks (Quick-Jump &amp; Saved Sectors)\"><span class=\"psg-sc-icon\">\ud83d\udccc</span><span class=\"psg-sc-label\">Pins</span></button>\n        <button class=\"btn\" onclick=\"window.PolySpaceGalaxy.instance.closeShortcutsDrawer(); window.PolySpaceGalaxy.instance.shareLocation()\" title=\"Share Coordinates\"><span class=\"psg-sc-icon\">\ud83d\udce4</span><span class=\"psg-sc-label\">Share</span></button>\n      </div>\n\n      <!-- Fullscreen-Only Ore Resources Pill -->\n      <div class=\"hud-panel\" id=\"psg-fs-ores-bar\">\n        <span style=\"color:#cbd5e1;\" title=\"Iron Ore\">\ud83e\udea8 <span id=\"fs-ore-iron\">0</span></span>\n        <span style=\"width:1px; height:11px; background:rgba(255,255,255,0.16);\"></span>\n        <span style=\"color:#38bdf8;\" title=\"Titanium Alloy\">\u2699\ufe0f <span id=\"fs-ore-titanium\">0</span></span>\n        <span style=\"width:1px; height:11px; background:rgba(255,255,255,0.16);\"></span>\n        <span style=\"color:#c084fc;\" title=\"Quantum Crystals\">\ud83d\udc8e <span id=\"fs-ore-quantum\">0</span></span>\n        <span style=\"width:1px; height:11px; background:rgba(255,255,255,0.16);\"></span>\n        <span style=\"color:#fde047;\" title=\"Rare PGT Ore\">\u2604\ufe0f <span id=\"fs-ore-pgt\">0</span></span>\n      </div>\n\n      <!-- World Boss Hover Top-5 Hunters Tooltip -->\n      <div id=\"boss-hover-tooltip\"></div>\n\n      <!-- Bottom-Center: Compact 1-Row Pilot Hail Bar -->\n      <div class=\"hud-panel\" id=\"pilot-hail-card\" style=\"padding:5px 10px; min-width:0; width:auto; max-width:calc(100% - 12px); z-index:40;\">\n        <div style=\"display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:nowrap;\">\n          <div style=\"display:flex; align-items:center; gap:5px; white-space:nowrap; overflow:hidden; min-width:0; flex:1;\">\n            <span id=\"hail-pilot-name\" style=\"font-size:0.78rem; font-weight:900; color:#e9d5ff; overflow:hidden; text-overflow:ellipsis;\">\ud83d\udef8 PILOT</span>\n            <span id=\"hail-pilot-rarity\" style=\"font-size:0.64rem; font-weight:800; padding:1px 5px; border-radius:4px; border:1px solid var(--purple); color:#e9d5ff; flex-shrink:0;\">EPIC</span>\n            <span id=\"hail-pilot-stats\" style=\"font-size:0.68rem; color:#94a3b8; flex-shrink:0;\">\ud83d\udee1\ufe0f18 \u2604\ufe0f20</span>\n          </div>\n          <div style=\"display:flex; gap:5px; align-items:center; flex-shrink:0;\">\n            <button class=\"btn btn-danger\" style=\"padding:4px 9px; font-size:0.72rem;\" onclick=\"window.PolySpaceGalaxy.instance.openTacticalDuel()\">\u2694\ufe0f DUEL</button>\n            <button class=\"btn\" style=\"padding:3px 7px; font-size:0.7rem;\" onclick=\"document.getElementById('pilot-hail-card').style.display='none'\">\u2715</button>\n          </div>\n        </div>\n      </div>\n\n      <!-- Bottom-Center: Compact 1-Row Solar System Launch Bar -->\n      <div class=\"hud-panel\" id=\"system-briefing-card\" style=\"padding:5px 10px; min-width:0; width:auto; max-width:calc(100% - 12px); z-index:40;\">\n        <div style=\"display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:nowrap;\">\n          <div style=\"display:flex; align-items:center; gap:5px; white-space:nowrap; overflow:hidden; min-width:0; flex:1;\">\n            <span id=\"brief-sys-title\" style=\"font-size:0.78rem; font-weight:900; color:var(--gold); overflow:hidden; text-overflow:ellipsis;\">\u2600\ufe0f #1 Alpha Centauri</span>\n            <span id=\"brief-sys-lvl\" style=\"font-size:0.64rem; font-weight:800; padding:1px 5px; border-radius:4px; border:1px solid var(--gold); color:var(--gold); flex-shrink:0;\">Lvl 1</span>\n            <span id=\"brief-sys-desc\" style=\"font-size:0.7rem; color:#00ff88; font-weight:800; flex-shrink:0;\">+17 PGT</span>\n          </div>\n          <div style=\"display:flex; gap:5px; align-items:center; flex-shrink:0;\">\n            <button class=\"btn btn-gold\" id=\"btn-engage-system\" style=\"padding:4px 9px; font-size:0.72rem;\" onclick=\"window.PolySpaceGalaxy.instance.launch3DMission(window.PolySpaceGalaxy.instance.selectedSystemId)\">\u2694\ufe0f LAUNCH</button>\n            <button class=\"btn\" style=\"padding:3px 7px; font-size:0.7rem;\" onclick=\"document.getElementById('system-briefing-card').style.display='none'\">\u2715</button>\n          </div>\n        </div>\n      </div>\n\n      <!-- Bottom-Center: Quantum Leviathan World Boss Raid Bar -->\n      <div class=\"hud-panel\" id=\"boss-raid-card\" style=\"padding:5px 10px; min-width:0; width:auto; max-width:calc(100% - 12px); z-index:40;\">\n        <div style=\"display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;\">\n          <div style=\"display:flex; align-items:center; gap:5px; white-space:nowrap; overflow:hidden; min-width:0; flex:1;\">\n            <span id=\"boss-2d-title\" style=\"font-size:0.78rem; font-weight:900; color:#ff2d78;\">\ud83d\udc7e Quantum Leviathan</span>\n            <span id=\"boss-2d-lvl\" style=\"font-size:0.64rem; font-weight:800; padding:1px 5px; border-radius:4px; border:1px solid #ff0077; color:#ff7597; background:rgba(255,0,119,0.2); flex-shrink:0;\">LVL 1</span>\n            <span id=\"boss-2d-hp\" style=\"font-size:0.68rem; color:#fde047; font-weight:800; font-family:monospace; flex-shrink:0;\">100%</span>\n            <span id=\"boss-2d-crystals\" style=\"font-size:0.66rem; color:#38bdf8; font-weight:700; flex-shrink:0;\">\ud83d\udc8e 0</span>\n          </div>\n          <div style=\"display:flex; gap:4px; align-items:center; flex-shrink:0;\">\n            <button class=\"btn\" id=\"btn-boss-2d-1x\" style=\"padding:4px 8px; font-size:0.7rem; background:linear-gradient(135deg,#ff0055,#bd00ff); border-color:#ff0077; color:#fff;\" onclick=\"window.PolySpaceGalaxy.instance.strikeWorldBoss2D(1)\">\ud83d\udca5 1x (1k\ud83d\udc8e)</button>\n            <button class=\"btn\" id=\"btn-boss-2d-10x\" style=\"padding:4px 8px; font-size:0.7rem; border-color:#ff0077; color:#ff94b4; background:rgba(255,0,119,0.22);\" onclick=\"window.PolySpaceGalaxy.instance.strikeWorldBoss2D(10)\">\ud83d\ude80 10x (10k\ud83d\udc8e)</button>\n            <button class=\"btn\" style=\"padding:3px 7px; font-size:0.7rem;\" onclick=\"document.getElementById('boss-raid-card').style.display='none'\">\u2715</button>\n          </div>\n        </div>\n      </div>\n\n      <!-- Top-Right Compact Buttons: Rank + Trade + Fullscreen Expand -->\n      <div id=\"mobile-trade-btn\" style=\"gap:5px;\">\n        <button class=\"btn\" style=\"border-color:var(--gold); color:#fde047; padding:4px 8px; font-size:0.7rem;\" onclick=\"window.PolySpaceGalaxy.instance.openRankLeaderboard()\">\ud83c\udfc6 Rank</button>\n        <button class=\"btn\" style=\"border-color:var(--green); color:#a7f3d0; padding:4px 8px; font-size:0.7rem;\" onclick=\"window.PolySpaceGalaxy.instance.openPostTradeBeacon()\">\ud83e\udd1d Trade</button>\n        <button id=\"psg-btn-fullscreen\" class=\"btn\" onclick=\"window.PolySpaceGalaxy.instance.toggleFullscreen()\">\u26f6 Expand</button>\n      </div>\n\n      <!-- Right-Side Live Galaxy Comms Chat Panel -->\n      <div id=\"psg-chat-panel\" class=\"hud-panel\" onmousedown=\"event.stopPropagation()\">\n        <div id=\"psg-chat-header\" onclick=\"window.PolySpaceGalaxy.instance.toggleGalaxyChat()\">\n          <span style=\"display:flex; align-items:center; gap:5px; font-weight:900; font-size:0.68rem; color:#00f0ff; letter-spacing:0.4px;\">\n            \ud83d\udcac COMMS\n            <span id=\"psg-chat-online\" style=\"font-size:0.6rem; color:#00ff88; background:rgba(0,255,136,0.12); border:1px solid rgba(0,255,136,0.35); border-radius:99px; padding:0 5px;\">1</span>\n            <span id=\"psg-chat-unread\" style=\"display:none; font-size:0.6rem; color:#000; background:#fbbf24; border-radius:99px; padding:0 5px; font-weight:900;\">0</span>\n          </span>\n          <button type=\"button\" id=\"psg-chat-toggle-btn\" style=\"background:none; border:none; color:#94a3b8; font-size:0.8rem; cursor:pointer; padding:0 2px; line-height:1;\" title=\"Minimize / Expand Chat\">\u2212</button>\n        </div>\n        <div id=\"psg-chat-messages\"></div>\n        <div id=\"psg-chat-input-row\">\n          <button type=\"button\" onclick=\"window.PolySpaceGalaxy.instance.sendGalaxyChat(true)\" style=\"background:rgba(0,240,255,0.12); border:1px solid rgba(0,240,255,0.35); color:#67e8f9; border-radius:5px; padding:3px 5px; font-size:0.68rem; cursor:pointer; flex-shrink:0;\" title=\"Share your current (X, Y) coordinates in chat\">\ud83d\udccd</button>\n          <input id=\"psg-chat-input\" type=\"text\" maxlength=\"140\" placeholder=\"Message galaxy...\" autocomplete=\"off\" onkeydown=\"if(event.key==='Enter'){event.preventDefault();window.PolySpaceGalaxy.instance.sendGalaxyChat(false);}\" />\n          <button type=\"button\" onclick=\"window.PolySpaceGalaxy.instance.sendGalaxyChat(false)\" style=\"background:rgba(0,240,255,0.22); border:1px solid #00f0ff; color:#fff; border-radius:5px; padding:3px 7px; font-size:0.7rem; font-weight:800; cursor:pointer; flex-shrink:0;\">\u27a4</button>\n        </div>\n      </div>\n\n      <!-- Bottom-Left Live Galaxy Activity Feed Strip -->\n      <div id=\"psg-activity-feed\"></div>\n    </div>\n\n    <!-- ==================== 3D DOGFIGHT COCKPIT HUD ==================== -->\n    <div id=\"hud-3d\">\n      <!-- Top Combat Banner -->\n      <div id=\"combat-top-hud\">\n        <div>\n          <div style=\"font-size:0.68rem; color:var(--muted); text-transform:uppercase; font-weight:800;\">ACTIVE SOLAR SYSTEM</div>\n          <div id=\"hud3d-system-name\" style=\"font-size:0.95rem; font-weight:900; color:var(--cyan);\">System #15 \u2022 Vega Prime (Lvl 15)</div>\n        </div>\n        <div style=\"height:28px; width:1px; background:rgba(255,255,255,0.15);\"></div>\n        <div>\n          <div style=\"font-size:0.68rem; color:var(--muted); text-transform:uppercase; font-weight:800;\">PHASE / WAVE</div>\n          <div id=\"hud3d-wave\" style=\"font-size:0.95rem; font-weight:900; color:var(--gold);\">Wave 1 / 3 \u2022 Scout Squadron</div>\n        </div>\n        <div style=\"height:28px; width:1px; background:rgba(255,255,255,0.15);\"></div>\n        <div>\n          <div style=\"font-size:0.68rem; color:var(--muted); text-transform:uppercase; font-weight:800;\">HOSTILES REMAINING</div>\n          <div id=\"hud3d-enemies\" style=\"font-size:0.95rem; font-weight:900; color:#ff4d79;\">5 Ships</div>\n        </div>\n        <div style=\"height:28px; width:1px; background:rgba(255,255,255,0.15);\"></div>\n        <div>\n          <div style=\"font-size:0.68rem; color:var(--muted); text-transform:uppercase; font-weight:800;\">MISSION TIME</div>\n          <div id=\"hud3d-timer\" style=\"font-family:monospace; font-size:1rem; font-weight:900; color:#fff;\">00:00</div>\n        </div>\n        <div style=\"height:28px; width:1px; background:rgba(255,255,255,0.15);\"></div>\n        <div>\n          <div style=\"font-size:0.68rem; color:var(--muted); text-transform:uppercase; font-weight:800;\">LIVE SALVAGE</div>\n          <div id=\"hud3d-salvage\" style=\"font-family:monospace; font-size:0.86rem; font-weight:900; color:#ffd700; white-space:nowrap;\">\ud83e\udea8 0 &bull; \ud83d\udcb0 +0.0 PGT</div>\n        </div>\n        <button class=\"btn btn-danger\" style=\"padding:5px 10px; font-size:0.72rem;\" onclick=\"window.PolySpaceGalaxy.instance.switchMode('galaxy')\">\u2b05\ufe0f Abort to Galaxy</button>\n      </div>\n\n      <!-- Bottom-Left: Shield & Hull Integrity -->\n      <div class=\"hud-panel\" id=\"combat-left-hud\">\n        <div style=\"font-size:0.76rem; font-weight:900; color:var(--cyan); margin-bottom:4px; display:flex; justify-content:space-between;\">\n          <span>\ud83d\udee1\ufe0f QUANTUM SHIELD</span>\n          <span id=\"hud3d-shield-txt\" style=\"font-family:monospace;\">1,500 / 1,500</span>\n        </div>\n        <div class=\"bar-wrap\">\n          <div class=\"bar-fill\" id=\"hud3d-shield-bar\" style=\"width:100%; background:linear-gradient(90deg, #0284c7, #00f0ff); box-shadow:0 0 10px #00f0ff;\"></div>\n        </div>\n\n        <div style=\"font-size:0.76rem; font-weight:900; color:var(--green); margin-bottom:4px; display:flex; justify-content:space-between;\">\n          <span>\ud83d\udd29 HULL ARMOR</span>\n          <span id=\"hud3d-hull-txt\" style=\"font-family:monospace;\">1,000 / 1,000</span>\n        </div>\n        <div class=\"bar-wrap\" style=\"margin-bottom:4px;\">\n          <div class=\"bar-fill\" id=\"hud3d-hull-bar\" style=\"width:100%; background:linear-gradient(90deg, #059669, #00ff88);\"></div>\n        </div>\n        <div class=\"hud3d-regen-hint\" style=\"font-size:0.68rem; color:var(--muted);\">\n          \ud83d\udca1 Shields auto-regenerate when you evade enemy fire for 2.5s.\n        </div>\n      </div>\n\n      <!-- Bottom-Right: Weapons, Homing Missile & Controls Guide -->\n      <div class=\"hud-panel\" id=\"combat-right-hud\">\n        <div style=\"font-size:0.76rem; font-weight:900; color:#ff4d79; margin-bottom:5px; display:flex; justify-content:space-between;\">\n          <span id=\"hud3d-weapon-name\">\u2604\ufe0f TWIN PLASMA TURRETS</span>\n          <span id=\"hud3d-dps-txt\" style=\"font-family:monospace;\">165 DMG</span>\n        </div>\n        <div style=\"font-size:0.73rem; font-weight:900; color:var(--gold); margin-bottom:3px; display:flex; justify-content:space-between; align-items:center;\">\n          <span>\ud83d\ude80 AUTO-LOCK MISSILE [SPACE]</span>\n          <span id=\"hud3d-missile-txt\" style=\"font-family:monospace; color:var(--green);\">READY</span>\n        </div>\n        <div class=\"bar-wrap\" style=\"margin-bottom:6px;\">\n          <div class=\"bar-fill\" id=\"hud3d-missile-bar\" style=\"width:100%; background:linear-gradient(90deg, #f59e0b, #00ff88);\"></div>\n        </div>\n        <div style=\"display:flex; justify-content:space-between; align-items:center; gap:8px;\">\n          <div style=\"font-size:0.67rem; color:var(--muted); line-height:1.35;\">\n            \u2022 <strong>Steer:</strong> Mouse or <strong>WASD / Arrows</strong> (Auto-Fire ON)<br/>\n            \u2022 <strong>Missile:</strong> <strong>Space</strong> / <strong>E</strong> &bull; <strong>Roll:</strong> <strong>Shift</strong> / <strong>Q</strong>\n          </div>\n          <div style=\"display:flex; flex-direction:column; gap:4px; align-items:flex-end;\">\n            <button class=\"btn btn-gold\" id=\"btn-fire-missile\" style=\"padding:4px 9px; font-size:0.68rem; white-space:nowrap;\" onclick=\"window.PolySpaceGalaxy.instance.fireHomingMissile()\">\ud83d\ude80 MISSILE</button>\n            <button class=\"btn\" id=\"btn-barrel-roll\" style=\"padding:4px 9px; font-size:0.68rem; white-space:nowrap; border-color:#00f0ff; color:#00f0ff;\" onclick=\"window.PolySpaceGalaxy.instance.triggerBarrelRoll()\">\ud83c\udf00 ROLL</button>\n          </div>\n        </div>\n      </div>\n\n      <!-- Mobile Touch 3D Combat Controls (Missile + Barrel Roll Evade) -->\n      <div id=\"mobile-3d-controls\" style=\"gap:10px;\">\n        <button id=\"btn-mobile-roll\" class=\"touch-action-btn\" style=\"border-color:#00f0ff; background:rgba(0,240,255,0.16);\" onclick=\"window.PolySpaceGalaxy.instance.triggerBarrelRoll()\">\n          <span style=\"font-size:1.25rem;\">\ud83c\udf00</span>\n          <span id=\"mobile-roll-lbl\" style=\"font-size:0.62rem; color:#00f0ff;\">ROLL</span>\n        </button>\n        <button id=\"btn-mobile-missile\" class=\"touch-action-btn missile-btn\" onclick=\"window.PolySpaceGalaxy.instance.fireHomingMissile()\">\n          <span style=\"font-size:1.3rem;\">\ud83d\ude80</span>\n          <span id=\"mobile-missile-lbl\" style=\"font-size:0.64rem; color:#00ff88;\">READY</span>\n        </button>\n      </div>\n    </div>\n\n    <!-- Mission Victory / Defeat Modal -->\n    <div id=\"mission-modal\">\n      <div class=\"modal-box\">\n        <div id=\"modal-icon\" style=\"font-size:2.8rem; margin-bottom:6px;\">\ud83c\udfc6</div>\n        <h2 id=\"modal-title\" style=\"color:var(--green); font-size:1.45rem; font-weight:900; margin-bottom:8px;\">SOLAR SYSTEM CLEARED!</h2>\n        <p id=\"modal-desc\" style=\"color:var(--muted); font-size:0.88rem; margin-bottom:16px; line-height:1.45;\"></p>\n        <div id=\"modal-loot\" style=\"background:rgba(0,240,255,0.08); border:1px solid rgba(0,240,255,0.3); border-radius:8px; padding:12px; margin-bottom:18px; font-weight:800; color:var(--gold); font-size:0.95rem;\"></div>\n        <div style=\"display:flex; gap:10px; justify-content:center;\">\n          <button class=\"btn\" onclick=\"window.PolySpaceGalaxy.instance.closeModalAndReturn()\">\ud83d\uddfa\ufe0f Return to Milky Way</button>\n          <button class=\"btn btn-gold\" onclick=\"window.PolySpaceGalaxy.instance.retry3DMission()\">\ud83d\udd04 Replay 3D Battle</button>\n        </div>\n      </div>\n    </div>\n\n    <!-- Tactical 3-Round Pre-Decided PvP Ship Duel Modal -->\n    <div class=\"overlay-modal\" id=\"tactical-duel-modal\">\n      <div class=\"duel-box\">\n        <div style=\"display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;\">\n          <div>\n            <div style=\"font-size:0.68rem; color:#ff4d79; font-weight:900; letter-spacing:0.8px;\">ASYNC SHIP-TO-SHIP TACTICAL DUEL</div>\n            <h3 id=\"duel-title\" style=\"font-size:1.1rem; font-weight:900; color:#fff;\">\u2694\ufe0f YOU vs. RIVAL PILOT</h3>\n          </div>\n          <button class=\"btn\" style=\"padding:4px 10px; font-size:0.75rem;\" onclick=\"window.PolySpaceGalaxy.instance.closeTacticalDuel()\">\u2715 Close</button>\n        </div>\n\n        <!-- Phase 1: Pre-Decide 3 Attack + 3 Defense Vectors -->\n        <div id=\"duel-setup-phase\">\n          <div style=\"font-size:0.76rem; color:var(--muted); margin-bottom:12px; line-height:1.4;\">\n            Pre-program your <strong>3 Attack Vectors</strong> and <strong>3 Shield Vectors</strong>. Matching the enemy's attack direction blocks <strong>70%</strong> of incoming damage!\n          </div>\n\n          <div id=\"duel-rounds-selector\" style=\"display:flex; flex-direction:column; gap:8px; margin-bottom:14px;\">\n            <!-- Populated dynamically by renderDuelSelector() -->\n          </div>\n\n          <div style=\"display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; border-top:1px solid rgba(255,255,255,0.1); padding-top:12px;\">\n            <div style=\"display:flex; align-items:center; gap:6px; font-size:0.76rem;\">\n              <span style=\"color:var(--gold); font-weight:800;\">Stake:</span>\n              <select id=\"duel-wager\" style=\"background:rgba(15,23,42,0.95); color:#fff; border:1px solid var(--gold); border-radius:6px; padding:4px 8px; font-weight:700;\">\n                <option value=\"0\">Friendly (0 PGT)</option>\n                <option value=\"25\" selected>25 PGT Pot</option>\n                <option value=\"50\">50 PGT Pot</option>\n                <option value=\"100\">100 PGT Pot</option>\n              </select>\n            </div>\n            <div style=\"display:flex; gap:8px;\">\n              <button class=\"btn\" style=\"font-size:0.75rem;\" onclick=\"window.PolySpaceGalaxy.instance.randomizeDuelMoves()\">\ud83c\udfb2 Randomize</button>\n              <button class=\"btn btn-danger\" style=\"padding:8px 16px; font-size:0.84rem;\" onclick=\"window.PolySpaceGalaxy.instance.startTacticalDuelPlayback()\">\ud83d\udd25 LOCK & WATCH 5s BATTLE</button>\n            </div>\n          </div>\n        </div>\n\n        <!-- Phase 2: 5-Second Animated Battle Playback -->\n        <div id=\"duel-playback-phase\" style=\"display:none;\">\n          <div style=\"display:grid; grid-template-columns:1fr auto 1fr; gap:10px; align-items:center; margin-bottom:8px;\">\n            <div>\n              <div style=\"font-size:0.72rem; font-weight:900; color:var(--cyan); display:flex; justify-content:space-between;\">\n                <span>YOUR FLAGSHIP</span>\n                <span id=\"duel-p1-hp-txt\">1000</span>\n              </div>\n              <div class=\"bar-wrap\" style=\"margin-bottom:0;\">\n                <div class=\"bar-fill\" id=\"duel-p1-hp-bar\" style=\"width:100%; background:linear-gradient(90deg, #0284c7, #00f0ff);\"></div>\n              </div>\n            </div>\n            <div id=\"duel-round-badge\" style=\"font-size:0.74rem; font-weight:900; color:var(--gold); padding:3px 9px; border-radius:6px; background:rgba(255,215,0,0.14); border:1px solid var(--gold);\">ROUND 1 / 3</div>\n            <div>\n              <div style=\"font-size:0.72rem; font-weight:900; color:#ff4d79; display:flex; justify-content:space-between;\">\n                <span id=\"duel-p2-name\">RIVAL</span>\n                <span id=\"duel-p2-hp-txt\">1000</span>\n              </div>\n              <div class=\"bar-wrap\" style=\"margin-bottom:0;\">\n                <div class=\"bar-fill\" id=\"duel-p2-hp-bar\" style=\"width:100%; background:linear-gradient(90deg, #be123c, #ff0055);\"></div>\n              </div>\n            </div>\n          </div>\n\n          <canvas id=\"duel-canvas\" width=\"570\" height=\"250\"></canvas>\n\n          <div id=\"duel-log-box\" style=\"margin-top:10px; font-size:0.74rem; color:#e2e8f0; background:rgba(0,0,0,0.45); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:8px 10px; min-height:54px; line-height:1.45;\"></div>\n\n          <div id=\"duel-result-actions\" style=\"display:none; justify-content:center; gap:10px; margin-top:12px;\">\n            <button class=\"btn btn-gold\" onclick=\"window.PolySpaceGalaxy.instance.openTacticalDuel()\">\ud83d\udd04 Rematch (New Tactics)</button>\n            <button class=\"btn\" onclick=\"window.PolySpaceGalaxy.instance.closeTacticalDuel()\">\ud83d\uddfa\ufe0f Return to Galaxy</button>\n          </div>\n        </div>\n      </div>\n    </div>\n\n    <!-- Space Trade Beacon Modal (Post Open Offer OR 1-Click Accept Map Beacon) -->\n    <div class=\"overlay-modal\" id=\"trade-modal\">\n      <div class=\"trade-box\">\n        <div style=\"display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;\">\n          <div>\n            <div id=\"trade-subtitle\" style=\"font-size:0.68rem; color:var(--green); font-weight:900; letter-spacing:0.8px;\">OPEN MAP TRADE BEACON</div>\n            <h3 id=\"trade-title\" style=\"font-size:1.08rem; font-weight:900; color:#fff;\">\ud83e\udd1d POST TRADE BEACON</h3>\n          </div>\n          <button class=\"btn\" style=\"padding:4px 10px; font-size:0.75rem;\" onclick=\"document.getElementById('trade-modal').style.display='none'\">\u2715 Close</button>\n        </div>\n\n        <!-- Mode A: Post a New Trade Beacon at Your Current (X,Y) -->\n        <div id=\"trade-post-view\">\n          <div style=\"font-size:0.75rem; color:var(--muted); margin-bottom:8px;\">\n            Leave a fixed-price <strong>\ud83e\udd1d Trade Beacon</strong> (escrowed safely until accepted or cancelled). Visible on the map &amp; Bazaar Moon!\n          </div>\n          <div id=\"trade-post-ore-bar\" style=\"display:grid; grid-template-columns:repeat(4,1fr); gap:6px; background:rgba(0,0,0,0.42); border:1px solid rgba(0,240,255,0.25); border-radius:8px; padding:7px; margin-bottom:10px; font-family:monospace; font-size:0.72rem; text-align:center;\"></div>\n          <div style=\"display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;\">\n            <div style=\"background:rgba(0,240,255,0.06); border:1px solid rgba(0,240,255,0.28); border-radius:10px; padding:10px;\">\n              <div style=\"font-size:0.72rem; font-weight:900; color:var(--cyan); margin-bottom:6px;\">\ud83d\udce4 YOU OFFER (ESCROWED)</div>\n              <select id=\"beacon-offer-asset\" onchange=\"window.PolySpaceGalaxy.instance.updateTradeFairPrice()\" style=\"width:100%; background:#060c1a; border:1px solid rgba(0,240,255,0.4); color:#fff; border-radius:6px; padding:5px 6px; margin-bottom:6px; font-size:0.76rem;\">\n                <option value=\"\ud83d\udc8e Quantum Crystals\">\ud83d\udc8e Quantum Crystals</option>\n                <option value=\"\u2699\ufe0f Titanium Alloy\">\u2699\ufe0f Titanium Alloy</option>\n                <option value=\"\ud83e\udea8 Iron Ore\">\ud83e\udea8 Iron Ore</option>\n                <option value=\"\u2604\ufe0f Rare PGT Ore\">\u2604\ufe0f Rare PGT Ore</option>\n              </select>\n              <input type=\"number\" id=\"beacon-offer-amt\" value=\"500\" min=\"2\" oninput=\"window.PolySpaceGalaxy.instance.updateTradeFairPrice()\" style=\"width:100%; background:#060c1a; border:1px solid rgba(0,240,255,0.4); color:#fff; border-radius:6px; padding:5px 8px; font-family:monospace;\" />\n            </div>\n            <div style=\"background:rgba(0,255,136,0.06); border:1px solid rgba(0,255,136,0.28); border-radius:10px; padding:10px;\">\n              <div style=\"font-size:0.72rem; font-weight:900; color:var(--green); margin-bottom:6px;\">\ud83d\udce5 YOU REQUEST</div>\n              <select id=\"beacon-want-asset\" onchange=\"window.PolySpaceGalaxy.instance.updateTradeFairPrice()\" style=\"width:100%; background:#060c1a; border:1px solid rgba(0,255,136,0.4); color:#fff; border-radius:6px; padding:5px 6px; margin-bottom:6px; font-size:0.76rem;\">\n                <option value=\"\u2699\ufe0f Titanium Alloy\" selected>\u2699\ufe0f Titanium Alloy</option>\n                <option value=\"\ud83d\udc8e Quantum Crystals\">\ud83d\udc8e Quantum Crystals</option>\n                <option value=\"\ud83e\udea8 Iron Ore\">\ud83e\udea8 Iron Ore</option>\n                <option value=\"\u2604\ufe0f Rare PGT Ore\">\u2604\ufe0f Rare PGT Ore</option>\n              </select>\n              <input type=\"number\" id=\"beacon-want-amt\" value=\"1667\" min=\"2\" oninput=\"window.PolySpaceGalaxy.instance.updateTradeFairPrice()\" style=\"width:100%; background:#060c1a; border:1px solid rgba(0,255,136,0.4); color:#fff; border-radius:6px; padding:5px 8px; font-family:monospace;\" />\n            </div>\n          </div>\n          <div id=\"trade-fair-price-box\" style=\"display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; background:rgba(255,215,0,0.07); border:1px solid rgba(255,215,0,0.3); border-radius:8px; padding:7px 10px; margin-bottom:12px; font-size:0.73rem;\"></div>\n          <div style=\"display:flex; justify-content:space-between; align-items:center; gap:10px;\">\n            <span style=\"font-size:0.7rem; color:var(--muted);\">\ud83d\udd25 5% resource burn fee \u2022 Auto-refunds if cancelled or expired (24h).</span>\n            <button class=\"btn\" style=\"border-color:var(--green); background:rgba(0,255,136,0.18); color:#fff; padding:8px 16px;\" onclick=\"window.PolySpaceGalaxy.instance.deployTradeBeacon()\">\n              \ud83d\udce1 DROP BEACON ON MAP\n            </button>\n          </div>\n        </div>\n\n        <!-- Mode B: Inspect & 1-Click Accept (or Cancel) an Existing Map Trade Beacon -->\n        <div id=\"trade-accept-view\" style=\"display:none;\">\n          <div id=\"beacon-detail-box\" style=\"background:rgba(0,255,136,0.07); border:1px solid rgba(0,255,136,0.3); border-radius:10px; padding:14px; margin-bottom:14px; font-size:0.84rem; line-height:1.6;\"></div>\n          <div style=\"display:flex; justify-content:space-between; align-items:center; gap:10px;\">\n            <span style=\"font-size:0.7rem; color:var(--muted);\">\ud83d\udd25 Atomic 1-click resource swap (5% burn fee).</span>\n            <button id=\"btn-accept-beacon\" class=\"btn\" style=\"border-color:var(--green); background:rgba(0,255,136,0.2); color:#fff; padding:8px 18px;\" onclick=\"window.PolySpaceGalaxy.instance.acceptSelectedBeacon()\">\n              \u2705 ACCEPT TRADE\n            </button>\n          </div>\n        </div>\n      </div>\n    </div>\n\n    <!-- Ace Pilot Combat Ranking Leaderboard Modal (Weekly & All-Time) -->\n    <div class=\"overlay-modal\" id=\"rank-modal\">\n      <div class=\"trade-box\" style=\"border-color:var(--gold); max-width:620px; width:94%;\">\n        <div style=\"display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;\">\n          <div>\n            <div id=\"rank-modal-subtitle\" style=\"font-size:0.68rem; color:var(--gold); font-weight:900; letter-spacing:0.8px;\">FLEET POWER \u2022 W / L / C / S / T MODULES & MINING OUTPUT</div>\n            <h3 id=\"rank-modal-title\" style=\"font-size:1.08rem; font-weight:900; color:#fff;\">\ud83c\udfc6 TOP FLEET POWER LEADERBOARD</h3>\n          </div>\n          <button class=\"btn\" style=\"padding:4px 10px; font-size:0.75rem;\" onclick=\"document.getElementById('rank-modal').style.display='none'\">\u2715 Close</button>\n        </div>\n\n        <div id=\"rank-my-summary\" style=\"background:rgba(255,215,0,0.08); border:1px solid rgba(255,215,0,0.3); border-radius:8px; padding:8px 12px; margin-bottom:10px; font-size:0.78rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;\"></div>\n\n        <div style=\"display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px;\">\n          <button id=\"tab-rank-power\" class=\"btn active\" style=\"flex:1 1 auto; justify-content:center; font-size:0.74rem;\" onclick=\"window.PolySpaceGalaxy.instance.switchRankTab('power')\">\u26a1 Power</button>\n          <button id=\"tab-rank-mined\" class=\"btn\" style=\"flex:1 1 auto; justify-content:center; font-size:0.74rem;\" onclick=\"window.PolySpaceGalaxy.instance.switchRankTab('mined')\">\ud83d\udc8e PGT Earned</button>\n          <button id=\"tab-rank-minerals\" class=\"btn\" style=\"flex:1 1 auto; justify-content:center; font-size:0.74rem;\" onclick=\"window.PolySpaceGalaxy.instance.switchRankTab('minerals')\">\ud83e\udea8 Minerals</button>\n          <button id=\"tab-rank-weekly\" class=\"btn\" style=\"flex:1 1 auto; justify-content:center; font-size:0.74rem;\" onclick=\"window.PolySpaceGalaxy.instance.switchRankTab('weekly')\">\ud83d\udcc5 Weekly XP</button>\n          <button id=\"tab-rank-alltime\" class=\"btn\" style=\"flex:1 1 auto; justify-content:center; font-size:0.74rem;\" onclick=\"window.PolySpaceGalaxy.instance.switchRankTab('alltime')\">\ud83c\udf0c All-Time XP</button>\n        </div>\n\n        <div id=\"rank-table-wrap\" style=\"max-height:min(360px, 55vh); overflow-y:auto; font-size:0.76rem;\"></div>\n      </div>\n    </div>\n\n    <!-- Fleet Command Hub: Launch & Claim Mining Expeditions Modal -->\n    <!-- Vanguard Relay: Deep-Space Operations & Outpost Hub Modal -->\n    <div class=\"overlay-modal\" id=\"ops-hub-modal\" onclick=\"if(event.target===this) this.style.display='none'\">\n      <div class=\"trade-box\" style=\"border-color:#f59e0b; max-width:540px; max-height:88vh; overflow-y:auto;\">\n        <div style=\"display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-wrap:wrap;\">\n          <div>\n            <div style=\"font-size:0.66rem; color:#fbbf24; font-weight:900; letter-spacing:0.8px;\">VANGUARD RELAY (960, 720) &bull; DAILY OPS</div>\n            <h3 style=\"font-size:1.1rem; font-weight:900; color:#fff; margin:2px 0 0;\">\ud83d\udce1 Deep-Space Operations &amp; Outpost Hub</h3>\n          </div>\n          <button class=\"btn\" style=\"padding:4px 10px; font-size:0.75rem;\" onclick=\"document.getElementById('ops-hub-modal').style.display='none'\">\u2715 Close</button>\n        </div>\n        <div id=\"ops-hub-body\"></div>\n      </div>\n    </div>\n\n    <div class=\"overlay-modal\" id=\"fleet-command-modal\" onclick=\"if(event.target===this) this.style.display='none'\">\n      <div class=\"trade-box\" style=\"border-color:#00ff88; max-width:620px; max-height:88vh; overflow-y:auto;\">\n        <div style=\"display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-wrap:wrap;\">\n          <div>\n            <div style=\"font-size:0.68rem; color:#00ff88; font-weight:900; letter-spacing:0.8px;\">OUTPOST COMMAND HUB \u2022 FLEET DISPATCH (0, 0)</div>\n            <h3 style=\"font-size:1.08rem; font-weight:900; color:#fff; margin-top:2px;\">\ud83d\udef0\ufe0f Mining Fleet Missions &amp; Claims</h3>\n          </div>\n          <button class=\"btn\" style=\"padding:4px 9px; font-size:0.72rem;\" onclick=\"document.getElementById('fleet-command-modal').style.display='none'\">\u2715</button>\n        </div>\n        <div id=\"fleet-command-ore-bar\" style=\"display:flex; justify-content:space-around; flex-wrap:wrap; gap:8px; background:rgba(0,0,0,0.45); border:1px solid rgba(0,255,136,0.22); border-radius:8px; padding:7px 10px; margin-bottom:12px; font-size:0.75rem;\"></div>\n        <div id=\"fleet-command-body\"></div>\n      </div>\n    </div>\n\n    <!-- Aegis Shipyard: Hangar & Defense Upgrade Station Modal -->\n    <div class=\"overlay-modal\" id=\"hangar-station-modal\" onclick=\"if(event.target===this) this.style.display='none'\">\n      <div class=\"trade-box\" style=\"border-color:#00f0ff; max-width:600px; max-height:88vh; overflow-y:auto;\">\n        <div style=\"display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-wrap:wrap;\">\n          <div>\n            <div style=\"font-size:0.68rem; color:#00f0ff; font-weight:900; letter-spacing:0.8px;\">AEGIS SHIPYARD \u2022 ORBITAL DRYDOCK (960, -720)</div>\n            <h3 style=\"font-size:1.08rem; font-weight:900; color:#fff; margin-top:2px;\">\u2699\ufe0f Hangar &amp; Defense Upgrade Station</h3>\n          </div>\n          <div style=\"display:flex; gap:6px; align-items:center;\">\n            <button type=\"button\" class=\"btn\" style=\"padding:4px 9px; font-size:0.72rem; border-color:#00ff88; color:#00ff88; background:rgba(0,255,136,0.12); font-weight:800;\" onclick=\"document.getElementById('hangar-station-modal').style.display='none'; if(window.PolyHangar && window.PolyHangar.openHangarModal) window.PolyHangar.openHangarModal();\">\ud83d\ude80 NFT Hangar</button>\n            <button class=\"btn\" style=\"padding:4px 9px; font-size:0.72rem;\" onclick=\"document.getElementById('hangar-station-modal').style.display='none'\">\u2715</button>\n          </div>\n        </div>\n        <div id=\"hangar-station-ore-bar\" style=\"display:flex; justify-content:space-around; flex-wrap:wrap; gap:8px; background:rgba(0,0,0,0.45); border:1px solid rgba(0,240,255,0.22); border-radius:8px; padding:7px 10px; margin-bottom:12px; font-size:0.75rem;\"></div>\n        <div id=\"hangar-station-grid\"></div>\n      </div>\n    </div>\n\n    <!-- Forge Prime: Planetary Ore Refinery Modal -->\n    <div class=\"overlay-modal\" id=\"refinery-modal\" onclick=\"if(event.target===this) this.style.display='none'\">\n      <div class=\"trade-box\" style=\"border-color:#f59e0b; max-width:520px;\">\n        <div style=\"display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;\">\n          <div>\n            <div style=\"font-size:0.68rem; color:#f59e0b; font-weight:900; letter-spacing:0.8px;\">FORGE PRIME • ORBITAL SMELTER (-950, -720)</div>\n            <h3 style=\"font-size:1.08rem; font-weight:900; color:#fff; margin:2px 0 0;\">\ud83c\udfed PLANETARY ORE REFINERY</h3>\n          </div>\n          <div style=\"display:flex; gap:6px;\">\n            <button class=\"btn\" style=\"padding:4px 9px; font-size:0.72rem; border-color:#38bdf8; color:#7dd3fc;\" onclick=\"document.getElementById('refinery-modal').style.display='none'; window.PolySpaceGalaxy.instance.openMoonMarketModal();\">\ud83c\udf19 Trade Moon</button>\n            <button class=\"btn\" style=\"padding:4px 10px; font-size:0.75rem;\" onclick=\"document.getElementById('refinery-modal').style.display='none'\">\u2715</button>\n          </div>\n        </div>\n        <div id=\"refinery-ore-bar\" style=\"display:grid; grid-template-columns:repeat(4,1fr); gap:6px; background:rgba(0,0,0,0.4); border:1px solid rgba(245,158,11,0.3); border-radius:8px; padding:8px; margin-bottom:12px; font-family:monospace; font-size:0.74rem; text-align:center;\"></div>\n        <div style=\"display:flex; flex-direction:column; gap:8px;\">\n          <div style=\"display:grid; grid-template-columns:1.2fr 0.8fr; gap:8px;\">\n            <button class=\"btn\" style=\"justify-content:center; padding:9px 8px; background:linear-gradient(135deg,#ffd700,#ff8800); border:none; color:#000; font-weight:900;\" onclick=\"window.PolySpaceGalaxy.instance.smeltFromRefineryModal('titanium_10x')\">\u2699\ufe0f 1,500 Iron \u2794 +400 Titanium</button>\n            <button class=\"btn\" style=\"justify-content:center; padding:9px 8px; background:linear-gradient(135deg,#ff9900,#ff4400); border:none; color:#000; font-weight:900;\" onclick=\"window.PolySpaceGalaxy.instance.smeltFromRefineryModal('titanium_100x')\">\u26a1 10x (15k \u2794 +4k)</button>\n          </div>\n          <div style=\"display:grid; grid-template-columns:1.2fr 0.8fr; gap:8px;\">\n            <button class=\"btn\" style=\"justify-content:center; padding:9px 8px; background:linear-gradient(135deg,#00ff88,#00aa44); border:none; color:#000; font-weight:900;\" onclick=\"window.PolySpaceGalaxy.instance.smeltFromRefineryModal('quantum_10x')\">\ud83d\udd25 1,000 Titanium \u2794 +300 Quantum</button>\n            <button class=\"btn\" style=\"justify-content:center; padding:9px 8px; background:linear-gradient(135deg,#00f2fe,#0088ff); border:none; color:#000; font-weight:900;\" onclick=\"window.PolySpaceGalaxy.instance.smeltFromRefineryModal('quantum_100x')\">\u26a1 10x (10k \u2794 +3k)</button>\n          </div>\n          <button class=\"btn\" style=\"justify-content:center; padding:10px; background:linear-gradient(135deg,#ffd700,#ff00ff); border:none; color:#000; font-weight:900;\" onclick=\"window.PolySpaceGalaxy.instance.smeltFromRefineryModal('pgt_ore')\">\ud83d\udc8e 5,000 Quantum \u2794 +2 Rare PGT Ore</button>\n        </div>\n      </div>\n    </div>\n\n    <!-- Bazaar Moon: Galactic Player Trade Exchange Modal -->\n    <div class=\"overlay-modal\" id=\"moon-market-modal\" onclick=\"if(event.target===this) this.style.display='none'\">\n      <div class=\"trade-box\" style=\"border-color:#38bdf8; max-width:580px;\">\n        <div style=\"display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px;\">\n          <div>\n            <div style=\"font-size:0.68rem; color:#38bdf8; font-weight:900; letter-spacing:0.8px;\">BAZAAR MOON • GALAXY-WIDE PLAYER TRADES</div>\n            <h3 style=\"font-size:1.08rem; font-weight:900; color:#fff; margin:2px 0 0;\">\ud83c\udf19 TRADE MOON EXCHANGE</h3>\n          </div>\n          <div style=\"display:flex; gap:6px; align-items:center; flex-shrink:0;\">\n            <button class=\"btn\" style=\"padding:4px 9px; font-size:0.72rem; border-color:#f59e0b; color:#fde047;\" onclick=\"document.getElementById('moon-market-modal').style.display='none'; window.PolySpaceGalaxy.instance.openRefineryModal();\">\ud83c\udfed Refinery Planet</button>\n            <button class=\"btn\" style=\"padding:4px 10px; font-size:0.75rem;\" onclick=\"document.getElementById('moon-market-modal').style.display='none'\">\u2715</button>\n          </div>\n        </div>\n        <div style=\"display:flex; gap:6px; margin-bottom:10px;\">\n          <button class=\"btn\" style=\"flex:1; justify-content:center; padding:5px 10px; font-size:0.74rem; border-color:#00ff88; color:#a7f3d0; background:rgba(0,255,136,0.12);\" onclick=\"document.getElementById('moon-market-modal').style.display='none'; window.PolySpaceGalaxy.instance.openPostTradeBeacon();\">\ud83d\udce1 Post New Trade</button>\n          <button class=\"btn\" style=\"padding:5px 10px; font-size:0.74rem;\" onclick=\"window.PolySpaceGalaxy.instance.openMoonMarketModal()\" title=\"Refresh open trades\">\ud83d\udd04 Refresh</button>\n        </div>\n        <div id=\"moon-market-ore-bar\" style=\"display:grid; grid-template-columns:repeat(4,1fr); gap:6px; background:rgba(0,0,0,0.4); border:1px solid rgba(56,189,248,0.28); border-radius:8px; padding:7px; margin-bottom:10px; font-family:monospace; font-size:0.72rem; text-align:center;\"></div>\n        <div id=\"moon-market-list\" style=\"max-height:300px; overflow-y:auto; display:flex; flex-direction:column; gap:8px; font-size:0.78rem;\"></div>\n      </div>\n    </div>\n  </div>";

// ============================================================================
    // PLAN-023 STANDALONE PROTOTYPE ENGINE
    // Mode 1: 2D Milky Way Spiral Galaxy Map + Click-to-Navigate + Hidden Gifts
    // Mode 2: 3D 6-DOF Physics Space Dogfight + 3D AI Multi-Pass + 360° Mini-Radar
    // ============================================================================

    class Plan023StandaloneDemo {
      constructor() {
        this.canvas = document.getElementById('demo-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.mode = 'galaxy'; // 'galaxy' | 'combat3d'

        // Sandbox Player Upgrades (1..50)
        this.shieldLevel = 15;
        this.turretLevel = 15;
        this.warpLevel = 15;

        // 2D Galaxy Camera & Coordinate Space (-10,000 .. +10,000)
        this.galaxyBound = 10000;
        this.camX = 0;
        this.camY = 0;
        this.camZoom = 1.0;
        this.isPanning = false;
        this.panStartX = 0;
        this.panStartY = 0;
        this.panOriginX = 0;
        this.panOriginY = 0;
        this.followShip2D = true;

        // Player 2D Flagship State — randomized orbital spawn around Outpost Hub so pilots don't stack on top of each other
        const spawnAngle = Math.random() * Math.PI * 2;
        const spawnRadius = 115 + Math.random() * 145;
        this.ship2D = {
          x: Math.round(Math.cos(spawnAngle) * spawnRadius),
          y: Math.round(Math.sin(spawnAngle) * spawnRadius),
          vx: 0,
          vy: 0,
          angle: spawnAngle + Math.PI / 2,
          targetX: null,
          targetY: null,
          trail: []
        };

        this.clearedSystems = new Set();
        this.selectedSystemId = 15;
        this.funLasers2D = [];
        this.funSparks2D = [];
        this.funLaserCd2D = 0;
        this.combatXpAllTime = 0;
        this.combatXpWeekly = 0;
        this.totalKills = 0;
        this.missionKills = 0;
        this.activeMissionSessionId = null;
        this.dailyMissionsCount = 0;
        this.dailyMissionsMax = 20;
        this.duelWins = 0;
        this.duelLosses = 0;
        this.duelDraws = 0;
        this.rankTab = 'power';
        this._lastOwnActivityAt = Date.now();

        this.initGalaxyData();
        this.initEvents();
        this.updateUpgrades();
        this.resize();
        window.addEventListener('resize', () => this.resize());

        this.lastFrameTime = performance.now();
        this.startLoop();
      }

      // --------------------------------------------------------------------------
      // 1. MILKY WAY SPIRAL GALAXY & 50 SOLAR SYSTEMS GENERATOR
      // --------------------------------------------------------------------------
      initGalaxyData() {
        // Generate 1,400 procedural Milky Way spiral arm stars + dust clouds
        this.galaxyStars = [];
        const arms = 4;
        for (let i = 0; i < 1400; i++) {
          const arm = i % arms;
          const distFrac = Math.pow(Math.random(), 0.72); // 0..1 from galactic center
          const radius = 140 + distFrac * 3100;
          const spiralTwist = distFrac * 4.2;
          const baseAngle = (arm * (Math.PI * 2 / arms)) + spiralTwist;
          const scatter = (Math.random() - 0.5) * (0.48 + (1 - distFrac) * 0.45);
          const angle = baseAngle + scatter;

          const colors = ['#38bdf8', '#a855f7', '#f472b6', '#fde047', '#ffffff', '#818cf8'];
          this.galaxyStars.push({
            x: Math.cos(angle) * radius,
            y: Math.sin(angle) * radius,
            size: 0.7 + Math.random() * 1.9,
            color: colors[i % colors.length],
            alpha: 0.25 + Math.random() * 0.65
          });
        }

        // Outer Frontier Deep-Space Stars scattered out to ±10,000
        const outerColors = ['#94a3b8', '#38bdf8', '#a855f7', '#ffffff', '#64748b'];
        for (let i = 0; i < 450; i++) {
          this.galaxyStars.push({
            x: (Math.random() * 2 - 1) * this.galaxyBound,
            y: (Math.random() * 2 - 1) * this.galaxyBound,
            size: 0.9 + Math.random() * 1.8,
            color: outerColors[i % outerColors.length],
            alpha: 0.18 + Math.random() * 0.45
          });
        }

        // Inner Core 6 Original Idle Mining Nodes (Unchanged in center around Outpost Hub)
        this.innerDestinations = [
          { type: 'asteroids', name: '🪨 Asteroids (15m)', x: -120, y: -110, color: '#38bdf8' },
          { type: 'nebula',    name: '🪐 Nebula (2h)',     x: -140, y: 115,  color: '#a855f7' },
          { type: 'void',      name: '🌌 Deep Void (8h)',  x: 0,    y: 155,  color: '#f59e0b' },
          { type: 'sector9',   name: '🛸 Sector 9 (24h)',  x: 130,  y: -110, color: '#ff0055' },
          { type: 'deepspace', name: '🚀 Deep Space (3d)', x: 165,  y: 10,   color: '#00ffff' },
          { type: 'odyssey',   name: '🌌 Odyssey (7d)',    x: 135,  y: 130,  color: '#ffea00' }
        ];

        // 50 Outer Solar Systems distributed along the 4 spiral arms from radius 420 to 3050
        const sysNames = [
          'Alpha Centauri', 'Barnard Star', 'Wolf 359', 'Lalande', 'Sirius Prime',
          'Luyten Gate', 'Ross 154', 'Epsilon Eridani', 'Lacaille', 'Procyon Rim',
          'Cygnus X-1', 'Tau Ceti', 'Groombridge', 'Kapteyn Rift', 'Vega Prime',
          'Altair Forge', 'Fomalhaut', 'Deneb Citadel', 'Pollux Bastion', 'Castor Outpost',
          'Rigel Vortex', 'Betelgeuse Rim', 'Aldebaran', 'Spica Core', 'Antares Nebula',
          'Arcturus Gate', 'Regulus Station', 'Canopus Drift', 'Achernar', 'Bellatrix',
          'Alnilam Trench', 'Alnitak Spire', 'Mintaka', 'Saiph Abyss', 'Polaris Bastion',
          'Mirfak Crown', 'Algol Shadow', 'Hamal Reach', 'Diphda', 'Mirach',
          'Alpheratz', 'Markab Void', 'Scheat', 'Algenib', 'Enif Spire',
          'Sadalmelik', 'Sadalsuud', 'Albireo Core', 'Garnet Horizon', 'Aethelgard Singularity'
        ];

        this.solarSystems = [];
        for (let i = 1; i <= 50; i++) {
          const frac = (i - 1) / 49;
          const armIdx = (i - 1) % 4;
          const r = 420 + frac * 2600;
          const theta = (armIdx * (Math.PI / 2)) + frac * 3.8 + ((i % 2 === 0 ? 1 : -1) * 0.14);
          const sx = Math.round(Math.cos(theta) * r);
          const sy = Math.round(Math.sin(theta) * r);

          let color = '#00ff88';
          if (i > 40) color = '#ff0055';
          else if (i > 30) color = '#c084fc';
          else if (i > 20) color = '#f59e0b';
          else if (i > 10) color = '#38bdf8';

          const rewardPgt = i === 50 ? 50000 : Math.floor(32 * Math.pow(1.14, i - 1));

          this.solarSystems.push({
            id: i,
            name: sysNames[i - 1] || `Sector-${i}`,
            level: i,
            x: sx,
            y: sy,
            color,
            radius: i === 50 ? 36 : (i % 10 === 0 ? 28 : 20),
            rewardPgt,
            hasNft: i === 50
          });
        }

        // Phase 3: Server-authoritative Hidden Coordinate Gifts (materialized ONLY when scanned within <= 260 units)
        this.hiddenGifts = [];
        this.giftScanHeat = 'cold';
        this.giftHint = 'cold';
        this.giftClaimedCount = 0;
        this.giftTotalStandard = 10;
        this.giftRemainingCount = 10;
        this.giftScanRadii = { lock: 260, hot: 1150, warm: 2900 };
        this.lastGiftScan = null;      // { x, y, heat, radius, at }
        this.giftScanHistory = [];     // Up to 3 recent scan rings for visual triangulation
        this._giftScanPulse = null;    // { x, y, maxRadius, heat, startAt, duration }
        this._giftScanOverlayUntil = 0; // Show scanner radius rings only after manual scanner click
        this._lastGiftPingAt = 0;
        this._lastGiftPingX = 0;
        this._lastGiftPingY = 0;
        this._giftScanInFlight = false;
        this._breachNotified = false;
        this.voidBound = 12200; // Secret Deep Void space beyond the NW corner breach of ±10,000

        // Live Pilots (Supabase Realtime Presence) + 1 Calm Sparring Bot
        this.selectedPilot = null;
        this.selectedBeacon = null;
        this.duelMyAttacks = ['RIGHT', 'TOP', 'RIGHT'];
        this.duelMyDefenses = ['LEFT', 'LEFT', 'LEFT'];
        this.duelAnimId = null;
        this.livePresenceChannel = null;
        this._lastPresencePushAt = 0;
        this._lastPresenceX = 0;
        this._lastPresenceY = 0;
        this.pendingIncomingDuel = null;
        this.pendingOutgoingDuel = null;
        this.acceptingDuelId = null;
        this._waitingDuelId = null;
        this._waitingDuelExpiresAt = 0;
        this._waitingDuelOpponent = '';
        this._waitingDuelWager = 0;
        this._waitingDuelTimer = null;
        this._playedDuelIds = new Set();
        this.initOtherPilots();

        // Live Open Map Trade Beacons (loaded from Supabase)
        this.tradeBeacons = [];

        // Weekly Cosmic World Boss: Quantum Leviathan on the 2D Galaxy Map at (3000, 3000)
        this.worldBoss = {
          x: 3000,
          y: 3000,
          radius: 82,
          level: 1,
          hp: 5000000,
          maxHp: 5000000,
          poolPgt: 10000,
          topHunters: [],
          totalWeeklyDmg: 0,
          loaded: false
        };
        this.bossVfx = {
          beams: [],
          shockwaves: [],
          sparks: [],
          popups: [],
          pendingSalvos: [],
          hitFlash: 0,
          recoilX: 0,
          recoilY: 0
        };
        this._isStrikingWorldBoss2D = false;

        // Forge Prime (Ore Refinery Planet) + Orbiting Bazaar Moon (Galaxy-Wide Player Trade Exchange)
        this.tradeHub = {
          x: -1120,
          y: -360,
          planetRadius: 62,
          moonOrbit: 155,
          moonRadius: 30,
          moonSpeed: 0.14
        };

        // Aegis Shipyard (Hangar & Defense Upgrade Station Planet)
        this.hangarStation = {
          x: 360,
          y: -1100,
          planetRadius: 62
        };

        // Vanguard Relay (Deep-Space Operations & Outpost Hub — Poke, Raid & Anomaly Scan)
        this.opsHub = {
          x: 1120,
          y: 360,
          radius: 58
        };

        // Terra Command (Home Planet — Personal PolySpace Stats & 3D Mission Enemy Ship Codex)
        this.homePlanet = {
          x: -360,
          y: 1100,
          planetRadius: 62
        };

        // Vault Citadel (Staking Station — PGT Vault & All 4 PolySpace Ores Staking)
        this.stakingStation = {
          x: 1220,
          y: -1020,
          planetRadius: 60
        };

        // Auto-Generated Weekly Black Hole Rift (rotates every Monday 00:00 UTC)
        this.weeklyBlackHole = this.generateWeeklyBlackHole();

        // 2D Neon Thruster Flight Trail & Toggleable Corner Minimap
        this.ship2DTrail = [];
        this.minimapOpen = (() => {
          try {
            const v = localStorage.getItem('psg_minimap_open');
            return v === null ? (typeof window !== 'undefined' ? window.innerWidth >= 768 : true) : v === '1';
          } catch (e) {
            return true;
          }
        })();

        // 6 Fleet Mining Destination Planets around Outpost Hub (0,0) — all visible on 1 screen,
        // with long missions (3d / 7d) placed ~1.5x further out than short missions (15m)
        this.miningPlanets = [
          { type: 'asteroids', name: 'Asteroids',  icon: '🪨', durationLabel: '15m', x: -145, y: -120, radius: 16, color: '#38bdf8', coreColor: '#bae6fd', darkColor: '#0c4a6e' },
          { type: 'nebula',    name: 'Nebula',     icon: '🪐', durationLabel: '2h',  x: -175, y: 120,  radius: 18, color: '#a855f7', coreColor: '#e9d5ff', darkColor: '#3b0764' },
          { type: 'void',      name: 'Deep Void',  icon: '🌌', durationLabel: '8h',  x: -10,  y: 225,  radius: 20, color: '#f59e0b', coreColor: '#fde68a', darkColor: '#451a03' },
          { type: 'sector9',   name: 'Sector 9',   icon: '🛸', durationLabel: '24h', x: 175,  y: -160, radius: 21, color: '#ff0055', coreColor: '#fda4af', darkColor: '#4c0519' },
          { type: 'deepspace', name: 'Deep Space', icon: '🚀', durationLabel: '3d',  x: 265,  y: 18,   radius: 23, color: '#00ffff', coreColor: '#cffafe', darkColor: '#083344' },
          { type: 'odyssey',   name: 'Odyssey',    icon: '🌠', durationLabel: '7d',  x: 215,  y: 195,  radius: 25, color: '#ffea00', coreColor: '#fef08a', darkColor: '#422006' }
        ];
        this._fleetClaimJitterSeed = Math.random();
      }

      initOtherPilots() {
        // 1 Calm Sparring Bot near the Outpost Hub (idles quietly, hops occasionally, accepts 0 PGT friendly duels)
        this.sparringBot = {
          id: 'bot_sentinel',
          playerId: 'bot_sentinel',
          isBot: true,
          name: '🤖 Sentinel Bot',
          rarity: 'Sparring',
          color: '#38bdf8',
          shield: 12,
          turret: 12,
          x: 215,
          y: -145,
          angle: 2.4,
          speed: 75,
          targetX: 215,
          targetY: -145,
          nextHopAt: performance.now() + 26000,
          nearHub: true,
          trail: []
        };
        this.otherPilots = [this.sparringBot];
      }

      _assetKeyToLabel(key) {
        const map = {
          iron: '🪨 Iron Ore',
          titanium: '⚙️ Titanium Alloy',
          quantum: '💎 Quantum Crystals',
          pgtOre: '☄️ Rare PGT Ore'
        };
        return map[key] || key;
      }

      _assetLabelToKey(val) {
        const v = String(val || '').toLowerCase();
        if (v.includes('iron')) return 'iron';
        if (v.includes('titanium')) return 'titanium';
        if (v.includes('quantum')) return 'quantum';
        if (v.includes('pgt')) return 'pgtOre';
        return 'iron';
      }

      async loadTradeBeaconsFromDB() {
        const { sb, pid } = this._getSupabaseAndPlayerId();
        if (!sb) return;
        try {
          const { data, error } = await sb.rpc('list_polyspace_trade_beacons');
          if (error || !data || !data.success || !Array.isArray(data.beacons)) return;
          this.tradeBeacons = data.beacons.map((b) => ({
            id: b.id,
            sellerId: String(b.seller_id || '').toLowerCase(),
            seller: b.seller_name || 'Pilot',
            isMine: Boolean(pid && String(b.seller_id || '').toLowerCase() === pid),
            x: Number(b.x || 0),
            y: Number(b.y || 0),
            offerKey: b.offer_asset,
            offerAmt: Number(b.offer_amount || 0),
            offerAsset: this._assetKeyToLabel(b.offer_asset),
            wantKey: b.want_asset,
            wantAmt: Number(b.want_amount || 0),
            wantAsset: this._assetKeyToLabel(b.want_asset)
          }));
        } catch (err) {
          console.warn('[PolySpaceGalaxy] loadTradeBeaconsFromDB warning:', err);
        }
      }

      _markOwnActivity() {
        this._lastOwnActivityAt = Date.now();
      }

      _isPilotAfk(pl) {
        if (!pl || pl.isBot) return false;
        return (Date.now() - (pl.lastMovedAt || pl.lastSeenAt || 0)) >= 60000;
      }

      _upsertRemotePilot(p, fromPresence = false) {
        if (!p || !p.player_id) return;
        const { pid } = this._getSupabaseAndPlayerId();
        const key = String(p.player_id).trim().toLowerCase();
        if (!key || key === pid) return;
        this._remotePilotMap = this._remotePilotMap || new Map();
        const prev = this._remotePilotMap.get(key);
        const now = Date.now();
        const payloadTs = Number(p.ts || 0);

        // Never let a stale presence sync snapshot overwrite a fresher pilot_pos broadcast
        if (fromPresence && prev) {
          if (payloadTs && prev.lastPayloadTs && payloadTs <= prev.lastPayloadTs) {
            prev.lastSeenAt = now;
            return;
          }
          if (!payloadTs && (now - (prev.lastBroadcastAt || 0)) < 12000) {
            prev.lastSeenAt = now;
            return;
          }
        }

        const tx = Number(p.x || 0);
        const ty = Number(p.y || 0);
        const moved = !prev || Math.hypot(tx - (prev.targetX ?? prev.x ?? 0), ty - (prev.targetY ?? prev.y ?? 0)) > 2;
        const idleMs = Number(p.idle_ms);
        const hasIdleMs = p.idle_ms !== undefined && p.idle_ms !== null && Number.isFinite(idleMs);
        const reportedMovedAt = hasIdleMs ? Math.max(0, now - Math.max(0, idleMs)) : null;
        let lastMovedAt = prev ? (prev.lastMovedAt || prev.lastSeenAt || now) : now;
        if (reportedMovedAt !== null) {
          lastMovedAt = moved && idleMs >= 60000 ? now : reportedMovedAt;
        } else if (moved) {
          lastMovedAt = now;
        }

        const entry = {
          id: key,
          playerId: key,
          isBot: false,
          name: p.username || (prev && prev.name) || 'Pilot',
          rarity: p.rarity || (prev && prev.rarity) || 'Pilot',
          color: p.rarity === 'Mythic' ? '#ffd700' : (p.rarity === 'Legendary' ? '#c084fc' : '#00ff88'),
          shield: Number(p.shield || (prev && prev.shield) || 1),
          turret: Number(p.turret || (prev && prev.turret) || 1),
          dna: p.dna || (prev && prev.dna) || null,
          x: prev ? prev.x : tx,
          y: prev ? prev.y : ty,
          targetX: tx,
          targetY: ty,
          angle: Number(p.angle ?? (prev ? prev.angle : 0)),
          speed: 360,
          trail: prev ? prev.trail : [],
          lastSeenAt: now,
          lastMovedAt,
          lastPayloadTs: payloadTs || (prev ? prev.lastPayloadTs : now),
          lastBroadcastAt: fromPresence ? (prev ? prev.lastBroadcastAt : 0) : now
        };
        this._remotePilotMap.set(key, entry);
        this._rebuildOtherPilotsList();
      }

      _rebuildOtherPilotsList() {
        const now = Date.now();
        this._remotePilotMap = this._remotePilotMap || new Map();
        const liveList = [this.sparringBot];
        const onlineNames = [];
        for (const [k, pl] of this._remotePilotMap.entries()) {
          if (now - (pl.lastSeenAt || 0) > 18000) {
            this._remotePilotMap.delete(k);
            continue;
          }
          liveList.push(pl);
          onlineNames.push(this._isPilotAfk(pl) ? `${pl.name} (AFK)` : pl.name);
        }
        this.otherPilots = liveList;
        const onlineEl = document.getElementById('psg-chat-online');
        if (onlineEl) {
          const count = 1 + onlineNames.length;
          onlineEl.innerText = `${count}`;
          onlineEl.title = onlineNames.length > 0
            ? `${count} pilots online: You, ${onlineNames.join(', ')}`
            : '1 pilot online in Galaxy';
        }
      }

      _buildMyPilotPayload() {
        const { pid } = this._getSupabaseAndPlayerId();
        const st = (window.appState && window.appState.state) || {};
        const myName = st.username || (pid.length > 10 ? `${pid.slice(0, 6)}…${pid.slice(-4)}` : pid);
        const _psShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
          ? window.polySpace.getEquippedStarshipMultiplier() : null;
        return {
          player_id: pid,
          username: myName,
          x: Math.round(this.ship2D.x),
          y: Math.round(this.ship2D.y),
          angle: Number(this.ship2D.angle.toFixed(2)),
          shield: this.shieldLevel,
          turret: this.turretLevel,
          dna: (_psShip && _psShip.ship && _psShip.ship.dna) || null,
          rarity: (_psShip && _psShip.ship && _psShip.ship.rarity) || 'Pilot',
          idle_ms: Math.max(0, Date.now() - (this._lastOwnActivityAt || Date.now())),
          ts: Date.now()
        };
      }

      connectRealtimeGalaxy() {
        const { sb, pid } = this._getSupabaseAndPlayerId();
        if (!sb || !pid || typeof sb.channel !== 'function') return;
        if (this.livePresenceChannel) return;

        this._remotePilotMap = this._remotePilotMap || new Map();
        this._realtimeSubscribed = false;

        const ch = sb.channel('polyspace-galaxy-live', {
          config: { broadcast: { self: false }, presence: { key: pid } }
        });

        ch.on('presence', { event: 'sync' }, () => {
          const state = ch.presenceState() || {};
          Object.keys(state).forEach((key) => {
            if (key.toLowerCase() === pid) return;
            const entries = state[key];
            if (!entries || !entries.length) return;
            const p = entries[entries.length - 1];
            this._upsertRemotePilot({ ...p, player_id: p.player_id || key }, true);
          });
          this._rebuildOtherPilotsList();
        });

        ch.on('broadcast', { event: 'pilot_pos' }, (msg) => {
          if (msg && msg.payload) {
            this._upsertRemotePilot(msg.payload);
          }
        });

        ch.on('broadcast', { event: 'galaxy_chat' }, (msg) => {
          if (msg && msg.payload) {
            this._onIncomingGalaxyChat(msg.payload);
          }
        });

        ch.on('broadcast', { event: 'galaxy_activity' }, (msg) => {
          if (msg && msg.payload) {
            this._onIncomingGalaxyActivity(msg.payload);
          }
        });

        ch.on('broadcast', { event: 'boss_strike' }, (msg) => {
          const p = msg && msg.payload;
          if (!p || String(p.playerId || '').toLowerCase() === pid) return;
          if (typeof p.boss_current_hp === 'number') {
            this.syncWorldBossState(p);
          }
          this.spawnBossStrikeVfx(
            Number(p.fromX ?? 2750),
            Number(p.fromY ?? 2750),
            Math.max(1, Math.min(10, Number(p.strikes || 1))),
            Number(p.damage || 0),
            Number(p.crits || 0),
            p.username || 'Pilot'
          );
        });

        ch.on('broadcast', { event: 'beacon_updated' }, () => {
          this.loadTradeBeaconsFromDB();
          if (window.polySpace && typeof window.polySpace.syncCloudSpaceState === 'function') {
            window.polySpace.syncCloudSpaceState(true);
          }
          this._lastDisplayedOres = null;
        });
        ch.on('broadcast', { event: 'duel_challenge' }, (msg) => {
          if (msg && msg.payload && String(msg.payload.opponent_id || '').toLowerCase() === pid) {
            this.pollMyDuels();
          }
        });
        ch.on('broadcast', { event: 'duel_resolved' }, (msg) => {
          if (msg && msg.payload && (String(msg.payload.p1Id || '').toLowerCase() === pid || String(msg.payload.p2Id || '').toLowerCase() === pid)) {
            this.pollMyDuels();
          }
        });

        ch.subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            this._realtimeSubscribed = true;
            this._lastPresencePushAt = performance.now();
            this._lastBroadcastPosAt = performance.now();
            this._lastPresenceX = Math.round(this.ship2D.x);
            this._lastPresenceY = Math.round(this.ship2D.y);
            const payload = this._buildMyPilotPayload();
            try { await ch.track(payload); } catch (_) {}
            try { await ch.send({ type: 'broadcast', event: 'pilot_pos', payload }); } catch (_) {}
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            this._realtimeSubscribed = false;
            if (this.livePresenceChannel === ch) {
              try { sb.removeChannel(ch); } catch (_) {}
              this.livePresenceChannel = null;
              clearTimeout(this._rtReconnectTimer);
              this._rtReconnectTimer = setTimeout(() => {
                if (!this.paused) this.connectRealtimeGalaxy();
              }, 4000);
            }
          }
        });
        this.livePresenceChannel = ch;

        if (!this._presenceHeartbeatTimer) {
          this._presenceHeartbeatTimer = setInterval(() => {
            if (!this.paused && this._realtimeSubscribed && this.livePresenceChannel) {
              const payload = this._buildMyPilotPayload();
              this.livePresenceChannel.send({ type: 'broadcast', event: 'pilot_pos', payload }).catch(() => {});
              this._rebuildOtherPilotsList();
            }
          }, 4000);
        }

        if (!this._socialPollTimer) {
          this._socialPollTimer = setInterval(() => {
            if (!this.paused && this.mode === 'galaxy') {
              this.pollMyDuels();
            }
          }, 5000);
        }
        if (!this._beaconPollTimer) {
          this._beaconPollTimer = setInterval(() => {
            if (!this.paused && this.mode === 'galaxy') {
              this.loadTradeBeaconsFromDB();
            }
          }, 20000);
        }
      }

      pushPresenceIfMoved(force = false) {
        if (!this.livePresenceChannel || !this._realtimeSubscribed) return;
        const now = performance.now();
        const sx = Math.round(this.ship2D.x);
        const sy = Math.round(this.ship2D.y);
        const moved = Math.hypot(sx - this._lastPresenceX, sy - this._lastPresenceY);
        if (!force && moved < 6) return;

        // Fast broadcast every 450ms for smooth real-time movement
        if (force || now - (this._lastBroadcastPosAt || 0) >= 450) {
          this._lastBroadcastPosAt = now;
          this._lastPresenceX = sx;
          this._lastPresenceY = sy;
          const payload = this._buildMyPilotPayload();
          this.livePresenceChannel.send({ type: 'broadcast', event: 'pilot_pos', payload }).catch(() => {});
          // Also refresh Presence track every 3.5s
          if (force || now - (this._lastPresencePushAt || 0) >= 3500) {
            this._lastPresencePushAt = now;
            this.livePresenceChannel.track(payload).catch(() => {});
          }
        }
      }

      async pollMyDuels() {
        const { sb, pid } = this._getSupabaseAndPlayerId();
        if (!(await this._hasAuthenticatedSession(sb, pid))) return;
        try {
          const { data, error } = await sb.rpc('get_my_polyspace_duels', { p_player_id: pid });
          if (error || !data || !data.success) return;

          if (data.stats) {
            this.duelWins = Number(data.stats.wins || 0);
            this.duelLosses = Number(data.stats.losses || 0);
            this.duelDraws = Number(data.stats.draws || 0);
          }

          // 1. Incoming 60s challenge banner
          const inc = Array.isArray(data.incoming) && data.incoming.length > 0 ? data.incoming[0] : null;
          if (inc && inc.id !== this._lastIncomingDuelId) {
            this._lastIncomingDuelId = inc.id;
            if (window.sfx && window.sfx.playPowerUp) window.sfx.playPowerUp();
            this.showToast(`⚔️ DUEL CHALLENGE from ${inc.challenger_name} (${Number(inc.wager_pgt || 0)} PGT)!`);
          } else if (!inc) {
            this._lastIncomingDuelId = null;
          }
          this.pendingIncomingDuel = inc;
          this.renderIncomingDuelBanner();

          // 2. Outgoing pending status
          const out = Array.isArray(data.outgoing) && data.outgoing.length > 0 ? data.outgoing[0] : null;
          this.pendingOutgoingDuel = out;
          if (out && out.id) {
            this._waitingDuelId = out.id;
            this._waitingDuelOpponent = out.opponent_name || this._waitingDuelOpponent || 'Opponent';
            this._waitingDuelWager = Number(out.wager_pgt || 0);
            if (out.expires_at) {
              this._waitingDuelExpiresAt = new Date(out.expires_at).getTime();
            }
            this._startWaitingDuelTimer();
          } else if (this._waitingDuelId && (!Array.isArray(data.recent) || !data.recent.some(d => d.id === this._waitingDuelId))) {
            this._stopWaitingDuelTimer();
          }

          // 3. Recently completed duel -> trigger synchronized 5s playback if not yet played
          if (Array.isArray(data.recent)) {
            for (const d of data.recent) {
              if (d.status === 'completed' && d.battle_log && !this._playedDuelIds.has(d.id)) {
                this._playedDuelIds.add(d.id);
                if (this._waitingDuelId === d.id) {
                  this._waitingDuelId = null;
                  this._stopWaitingDuelTimer();
                }
                this.playServerDuelLog(d.battle_log);
                if (window.appState && typeof window.appState.syncUI === 'function') window.appState.syncUI();
                break;
              } else if ((d.status === 'declined' || d.status === 'expired') && this._waitingDuelId === d.id) {
                this._waitingDuelId = null;
                this._stopWaitingDuelTimer();
                this.showToast(d.status === 'expired' ? '⏱️ Duel challenge expired (60s) — wager refunded!' : '❌ Opponent declined the duel — wager refunded!');
                this.closeTacticalDuel();
                if (window.polySpace && typeof window.polySpace.syncCloudSpaceState === 'function') window.polySpace.syncCloudSpaceState(true);
              }
            }
          }
        } catch (err) {
          console.warn('[PolySpaceGalaxy] pollMyDuels warning:', err);
        }
      }

      renderIncomingDuelBanner() {
        let el = document.getElementById('psg-incoming-duel-banner');
        const inc = this.pendingIncomingDuel;
        if (!inc) {
          if (el) el.style.display = 'none';
          return;
        }
        if (!el) {
          el = document.createElement('div');
          el.id = 'psg-incoming-duel-banner';
          el.style.cssText = 'position:fixed; top:56px; left:50%; transform:translateX(-50%); z-index:100000025; background:rgba(12,18,38,0.97); border:2px solid #ff0055; border-radius:10px; padding:8px 14px; display:flex; align-items:center; gap:10px; color:#fff; font-size:0.8rem; font-weight:800; box-shadow:0 0 28px rgba(255,0,85,0.55); max-width:94vw; flex-wrap:wrap; justify-content:center;';
          document.body.appendChild(el);
        }
        const remSec = Math.max(0, Math.ceil((new Date(inc.expires_at).getTime() - Date.now()) / 1000));
        if (remSec <= 0) {
          el.style.display = 'none';
          el.dataset.duelId = '';
          return;
        }
        el.style.display = 'flex';
        if (el.dataset.duelId !== String(inc.id)) {
          el.dataset.duelId = String(inc.id);
          el.onmousedown = (e) => e.stopPropagation();
          const safeName = this._escapeHtml(inc.challenger_name);
          el.innerHTML = `
            <span>⚔️ <strong style="color:#ff4d79;">${safeName}</strong> challenges you (${Number(inc.wager_pgt || 0)} PGT • 5% fee)</span>
            <button type="button" style="background:linear-gradient(135deg,#00ff88,#059669); color:#000; border:none; border-radius:6px; padding:4px 10px; font-weight:900; cursor:pointer;" onclick="event.stopPropagation(); window.PolySpaceGalaxy.instance.openAcceptIncomingDuel()">✅ Accept (<span id="psg-duel-rem-sec">${remSec}</span>s)</button>
            <button type="button" style="background:rgba(255,0,85,0.25); color:#ff94b4; border:1px solid #ff0055; border-radius:6px; padding:4px 8px; font-weight:800; cursor:pointer;" onclick="event.stopPropagation(); window.PolySpaceGalaxy.instance.declineIncomingDuel()">✕</button>
          `;
        } else {
          const secEl = document.getElementById('psg-duel-rem-sec');
          if (secEl && secEl.textContent !== String(remSec)) {
            secEl.textContent = String(remSec);
          }
        }
      }

      openAcceptIncomingDuel() {
        const inc = this.pendingIncomingDuel;
        if (!inc) return;
        this.acceptingDuelId = inc.id;
        this.selectedPilot = {
          id: inc.challenger_id,
          playerId: inc.challenger_id,
          isBot: false,
          name: inc.challenger_name,
          rarity: 'Live Pilot',
          shield: 15,
          turret: 15
        };
        const banner = document.getElementById('psg-incoming-duel-banner');
        if (banner) banner.style.display = 'none';
        document.getElementById('duel-title').innerText = `⚔️ ACCEPT DUEL vs. ${inc.challenger_name.toUpperCase()} (${Number(inc.wager_pgt || 0)} PGT)`;
        const wagerSel = document.getElementById('duel-wager');
        if (wagerSel) {
          wagerSel.value = String(Number(inc.wager_pgt || 0));
          wagerSel.disabled = true;
        }
        document.getElementById('duel-setup-phase').style.display = 'block';
        document.getElementById('duel-playback-phase').style.display = 'none';
        document.getElementById('tactical-duel-modal').style.display = 'flex';
        this.renderDuelSelector();
      }

      _startWaitingDuelTimer() {
        if (this._waitingDuelTimer) {
          clearInterval(this._waitingDuelTimer);
          this._waitingDuelTimer = null;
        }
        this._updateWaitingDuelCountdown();
        this._waitingDuelTimer = setInterval(() => {
          this._updateWaitingDuelCountdown();
        }, 250);
      }

      _stopWaitingDuelTimer() {
        if (this._waitingDuelTimer) {
          clearInterval(this._waitingDuelTimer);
          this._waitingDuelTimer = null;
        }
        const badge = document.getElementById('psg-outgoing-duel-badge');
        if (badge) badge.style.display = 'none';
      }

      _updateWaitingDuelCountdown() {
        if (!this._waitingDuelId || !this._waitingDuelExpiresAt) {
          this._stopWaitingDuelTimer();
          return;
        }
        const remMs = Math.max(0, this._waitingDuelExpiresAt - Date.now());
        const remSec = Math.ceil(remMs / 1000);
        const pct = Math.max(0, Math.min(100, (remMs / 60000) * 100));
        const secEl = document.getElementById('duel-wait-rem-sec');
        if (secEl) secEl.textContent = String(remSec);
        const barEl = document.getElementById('duel-wait-bar');
        if (barEl) {
          barEl.style.width = `${pct}%`;
          barEl.style.background = remSec <= 15
            ? 'linear-gradient(90deg, #ef4444, #f97316)'
            : 'linear-gradient(90deg, #00f0ff, #38bdf8)';
        }

        // If user closed the modal while waiting, show a tiny floating countdown pill so they don't lose track
        const modal = document.getElementById('tactical-duel-modal');
        const modalOpen = modal && modal.style.display !== 'none';
        let badge = document.getElementById('psg-outgoing-duel-badge');
        if (!modalOpen && remSec > 0) {
          if (!badge) {
            badge = document.createElement('div');
            badge.id = 'psg-outgoing-duel-badge';
            badge.style.cssText = 'position:fixed; top:56px; left:50%; transform:translateX(-50%); z-index:100000024; background:rgba(12,18,38,0.96); border:1.5px solid #00f0ff; border-radius:10px; padding:7px 12px; display:flex; align-items:center; gap:9px; color:#fff; font-size:0.78rem; font-weight:800; box-shadow:0 0 20px rgba(0,240,255,0.35); max-width:94vw; flex-wrap:wrap; justify-content:center;';
            document.body.appendChild(badge);
          }
          badge.style.display = 'flex';
          const safeName = this._escapeHtml(this._waitingDuelOpponent || 'Opponent');
          badge.innerHTML = `
            <span>⏳ Waiting for <strong style="color:#00f0ff;">${safeName}</strong> (<span style="color:${remSec <= 15 ? '#ff4d79' : '#ffd700'}; font-variant-numeric:tabular-nums;">${remSec}s</span>)</span>
            <button type="button" style="background:rgba(255,0,85,0.22); color:#ff94b4; border:1px solid #ff0055; border-radius:6px; padding:3px 8px; font-weight:800; font-size:0.72rem; cursor:pointer;" onclick="event.stopPropagation(); window.PolySpaceGalaxy.instance.cancelOutgoingDuel()">Cancel &amp; Refund</button>
          `;
        } else if (badge) {
          badge.style.display = 'none';
        }

        if (remMs <= 0) {
          if (this._waitingDuelTimer) {
            clearInterval(this._waitingDuelTimer);
            this._waitingDuelTimer = null;
          }
          // Immediately trigger server expiry check & wager refund
          this.pollMyDuels();
        }
      }

      async cancelOutgoingDuel() {
        const duelId = this._waitingDuelId;
        if (!duelId) return;
        const { sb, pid } = this._getSupabaseAndPlayerId();
        if (!sb || !pid) return;
        try {
          const { data, error } = await sb.rpc('cancel_or_decline_polyspace_duel', {
            p_player_id: pid,
            p_duel_id: duelId
          });
          if (error || !data || !data.success) {
            this.showToast(`⚠️ ${(data && data.error) || (error && error.message) || 'Could not cancel duel.'}`);
            this.pollMyDuels();
            return;
          }
          this._waitingDuelId = null;
          this._waitingDuelExpiresAt = 0;
          this._stopWaitingDuelTimer();
          this.pendingOutgoingDuel = null;
          const refunded = Number(data.refunded_pgt || 0);
          if (this.livePresenceChannel) {
            this.livePresenceChannel.send({ type: 'broadcast', event: 'duel_resolved', payload: { p1Id: pid } });
          }
          this.closeTacticalDuel();
          this.showToast(refunded > 0
            ? `↩️ Duel cancelled — ${refunded.toLocaleString()} PGT refunded!`
            : '↩️ Duel cancelled.');
          if (typeof this.loadGalaxyProfileFromDB === 'function') this.loadGalaxyProfileFromDB();
          if (window.appState && typeof window.appState.syncUI === 'function') window.appState.syncUI();
          if (window.polySpace && typeof window.polySpace.syncCloudSpaceState === 'function') window.polySpace.syncCloudSpaceState(true);
        } catch (err) {
          console.warn('[PolySpaceGalaxy] cancelOutgoingDuel warning:', err);
          this.showToast('⚠️ Failed to cancel duel — please retry.');
        }
      }

      async declineIncomingDuel() {
        const inc = this.pendingIncomingDuel;
        if (!inc) return;
        const { sb, pid } = this._getSupabaseAndPlayerId();
        this.pendingIncomingDuel = null;
        this.renderIncomingDuelBanner();
        if (!sb || !pid) return;
        await sb.rpc('cancel_or_decline_polyspace_duel', { p_player_id: pid, p_duel_id: inc.id });
        if (this.livePresenceChannel) {
          this.livePresenceChannel.send({ type: 'broadcast', event: 'duel_resolved', payload: { p1Id: inc.challenger_id, p2Id: pid } });
        }
        this.showToast('❌ Duel declined.');
      }

      playServerDuelLog(log) {
        if (!log || !Array.isArray(log.rounds)) return;
        const { pid } = this._getSupabaseAndPlayerId();
        const iAmP1 = String(log.p1Id || '').toLowerCase() === pid;
        const myMaxHp = Math.max(1, Number((iAmP1 ? log.p1MaxHp : log.p2MaxHp) || 1000));
        const rivalMaxHp = Math.max(1, Number((iAmP1 ? log.p2MaxHp : log.p1MaxHp) || 1000));
        const rivalName = (iAmP1 ? log.p2Name : log.p1Name) || 'RIVAL';

        let curP1 = myMaxHp;
        let curP2 = rivalMaxHp;
        const rounds = log.rounds.map((r) => {
          const startP1 = curP1;
          const startP2 = curP2;
          const endP1 = iAmP1 ? r.p1HpAfter : r.p2HpAfter;
          const endP2 = iAmP1 ? r.p2HpAfter : r.p1HpAfter;
          curP1 = endP1;
          curP2 = endP2;
          return {
            num: r.round,
            p1Atk: iAmP1 ? r.p1Atk : r.p2Atk,
            p1Def: iAmP1 ? r.p1Def : r.p2Def,
            p2Atk: iAmP1 ? r.p2Atk : r.p1Atk,
            p2Def: iAmP1 ? r.p2Def : r.p1Def,
            p1BlockedByP2: iAmP1 ? r.p2Blocked : r.p1Blocked,
            p2BlockedByP1: iAmP1 ? r.p1Blocked : r.p2Blocked,
            dmgToP2: iAmP1 ? r.p1Dmg : r.p2Dmg,
            dmgToP1: iAmP1 ? r.p2Dmg : r.p1Dmg,
            startP1, startP2, endP1, endP2
          };
        });

        const winner = !log.winnerId ? 'draw' : (String(log.winnerId).toLowerCase() === pid ? 'p1' : 'p2');
        document.getElementById('duel-title').innerText = `⚔️ YOU vs. ${String(rivalName || 'RIVAL').toUpperCase()}`;
        document.getElementById('duel-setup-phase').style.display = 'none';
        document.getElementById('duel-playback-phase').style.display = 'block';
        document.getElementById('duel-result-actions').style.display = 'none';
        document.getElementById('duel-p2-name').innerText = String(rivalName || 'RIVAL').toUpperCase();
        document.getElementById('duel-log-box').innerHTML = `⚡ Server-verified 3-round battle (Pot: ${Number(log.wager || 0) * 2} PGT • 5% fee: ${Number(log.fee || 0)} PGT)...`;
        document.getElementById('tactical-duel-modal').style.display = 'flex';

        const estRivalLvl = Math.max(1, Math.round((rivalMaxHp - 200) / 40));
        this.duelSim = {
          rival: { name: rivalName || 'RIVAL', color: '#ff2d78', shield: estRivalLvl, turret: estRivalLvl },
          rounds, myMaxHp, rivalMaxHp,
          wager: Number(log.wager || 0),
          fee: Number(log.fee || 0),
          payout: Number(log.payout || 0),
          winner,
          startTime: performance.now(),
          roundDuration: 3200, // 3 rounds × 3.2s = ~9.6s clear tactical playback
          lastLoggedRound: -1,
          finished: false
        };
        if (this.duelAnimId) {
          cancelAnimationFrame(this.duelAnimId);
          this.duelAnimId = null;
        }
        const tick = (now) => {
          this.animateDuelFrame(now);
          if (this.duelSim && !this.duelSim.finished) {
            this.duelAnimId = requestAnimationFrame(tick);
          }
        };
        this.duelAnimId = requestAnimationFrame(tick);
      }

      // --------------------------------------------------------------------------
      // 2. INPUT & SANDBOX CONTROLS
      // --------------------------------------------------------------------------
      updateUpgrades() {
        const ps = (window.polySpace && window.polySpace.state) ? window.polySpace.state : {};
        this.shieldLevel = Math.max(1, parseInt(ps.shieldLevel, 10) || 1);
        this.turretLevel = Math.max(1, parseInt(ps.turretLevel, 10) || 1);
        this.warpLevel = Math.max(1, parseInt(ps.warpLevel, 10) || 1);

        const avg = Math.round((this.shieldLevel + this.turretLevel + this.warpLevel) / 3);
        const tierBadge = document.getElementById('ship-tier-badge');
        if (tierBadge) {
          const tier = avg >= 40 ? 'Tier 5 Singularity Titan' : avg >= 30 ? 'Tier 4 Dreadnought' : avg >= 20 ? 'Tier 3 Battlecruiser' : avg >= 10 ? 'Tier 2 Frigate' : 'Tier 1 Scout';
          tierBadge.innerText = `${tier} (Avg Lvl ${avg})`;
        }

        // If currently inside 3D battle, live-scale player ship stats immediately!
        if (this.mode === 'combat3d' && this.player3D) {
          const newMaxShield = 400 + this.shieldLevel * 120;
          this.player3D.maxShield = newMaxShield;
          this.player3D.shield = Math.min(newMaxShield, this.player3D.shield + 200);
          this.update3DHUD();
        }
      }

      maxAllUpgrades() {
        document.getElementById('slider-shield').value = 50;
        document.getElementById('slider-turret').value = 50;
        document.getElementById('slider-warp').value = 50;
        this.updateUpgrades();
        this.showToast('⚡ All Ship Upgrades set to MAX LEVEL 50! Ready for System #50!');
      }

      showToast(msg) {
        const el = document.getElementById('psg-toast-banner');
        if (!el) return;
        el.innerText = msg;
        el.style.display = 'block';
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 3600);
      }

      resize() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        this.width = rect.width || window.innerWidth;
        this.height = rect.height || (window.innerHeight - 62);
        this.canvas.width = this.width * dpr;
        this.canvas.height = this.height * dpr;
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      initEvents() {
        this.keys = {};
        this.mouseX = 0;
        this.mouseY = 0;
        this.mouseDown = false;
        this.useKeyboardSteer = false;

        window.addEventListener('keydown', (e) => {
          const tag = (e.target && e.target.tagName) || '';
          const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
          if (isTyping || this.paused) return;

          this.keys[e.code] = true;
          this._markOwnActivity();
          if (this.mode === 'combat3d' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
            this.useKeyboardSteer = true;
            e.preventDefault();
          }
          if (this.mode === 'galaxy' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
            e.preventDefault();
          }
          if (e.code === 'Space') {
            if (this.mode === 'combat3d') {
              e.preventDefault();
              if (!e.repeat) this.fireHomingMissile();
            } else if (this.mode === 'galaxy') {
              e.preventDefault();
              if (!e.repeat && this.funLaserCd2D <= 0) this.fireFunLaser2D();
            }
          }
          if (e.code === 'KeyE' && this.mode === 'combat3d' && !e.repeat) {
            this.fireHomingMissile();
          }
          if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyQ') && this.mode === 'combat3d' && !e.repeat) {
            e.preventDefault();
            this.triggerBarrelRoll();
          }
        });
        window.addEventListener('keyup', (e) => {
          this.keys[e.code] = false;
        });
        window.addEventListener('blur', () => {
          this.keys = {};
        });

        // Canvas Mouse Events for both 2D Galaxy and 3D Dogfight
        this.canvas.addEventListener('mousedown', (e) => {
          this._markOwnActivity();
          const rect = this.canvas.getBoundingClientRect();
          const mx = e.clientX - rect.left;
          const my = e.clientY - rect.top;

          if (this.mode === 'galaxy') {
            if (e.button === 2 || e.shiftKey) {
              this.isPanning = true;
              this.followShip2D = false;
              this.panStartX = mx;
              this.panStartY = my;
              this.panOriginX = this.camX;
              this.panOriginY = this.camY;
              return;
            }
            this.panMoved = false;
            this.isPanning = true;
            this.panStartX = mx;
            this.panStartY = my;
            this.panOriginX = this.camX;
            this.panOriginY = this.camY;
          } else if (this.mode === 'combat3d') {
            if (e.button === 0) this.mouseDown = true;
            if (e.button === 2) this.fireHomingMissile();
          }
        });

        window.addEventListener('mousemove', (e) => {
          const rect = this.canvas.getBoundingClientRect();
          const mx = e.clientX - rect.left;
          const my = e.clientY - rect.top;
          if (this.useKeyboardSteer && Math.hypot(mx - this.mouseX, my - this.mouseY) > 4) {
            this.useKeyboardSteer = false;
          }
          this.mouseX = mx;
          this.mouseY = my;

          if (this.mode === 'galaxy' && this.isPanning) {
            const dx = mx - this.panStartX;
            const dy = my - this.panStartY;
            if (Math.hypot(dx, dy) > 6) {
              this.panMoved = true;
              this.followShip2D = false;
              const B = this.galaxyBound;
              const VB = this.voidBound || 12200;
              this.camX = Math.max(-VB, Math.min(B, this.panOriginX - dx / this.camZoom));
              this.camY = Math.max(-VB, Math.min(B, this.panOriginY - dy / this.camZoom));
            }
          } else if (this.mode === 'galaxy' && this._isFullscreen && !this.paused && this.worldBoss) {
            if (mx >= 0 && my >= 0 && mx <= rect.width && my <= rect.height) {
              const world = this.screenToWorld(mx, my);
              this.updateBossHoverTooltip(world.x, world.y, this.camZoom, e.clientX, e.clientY);
            } else {
              this.hideBossHoverTooltip();
            }
          }
        });

        window.addEventListener('mouseup', (e) => {
          if (this.mode === 'galaxy' && this.isPanning) {
            this.isPanning = false;
            if (!this.panMoved && e.button === 0) {
              const rect = this.canvas.getBoundingClientRect();
              const mx = e.clientX - rect.left;
              const my = e.clientY - rect.top;
              this.handleGalaxyClick(mx, my);
            }
          }
          if (e.button === 0) this.mouseDown = false;
        });

        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

        this.canvas.addEventListener('wheel', (e) => {
          if (this.mode !== 'galaxy') return;
          e.preventDefault();
          this._introZoomTarget = null;
          const factor = e.deltaY < 0 ? 1.16 : 0.86;
          this.camZoom = Math.max(0.06, Math.min(3.0, this.camZoom * factor));
          this._updateFullscreenZoomUI();
        }, { passive: false });

        // ==================== MOBILE TOUCH CONTROLS ====================
        this.isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
        this.autoFire3D = this.isTouchDevice;
        this.touchFiring = false;
        this.touchStick = { active: false, id: null, originX: 0, originY: 0, curX: 0, curY: 0, nx: 0, ny: 0 };
        this.touchPinch = { active: false, startDist: 0, startZoom: 1 };
        this.touchPanId = null;

        // Wire Mobile Hold-to-Fire Button
        const fireBtn = document.getElementById('btn-mobile-fire');
        if (fireBtn) {
          const startFire = (e) => { e.preventDefault(); this.touchFiring = true; fireBtn.classList.add('pressed'); };
          const endFire = (e) => { e.preventDefault(); this.touchFiring = false; fireBtn.classList.remove('pressed'); };
          fireBtn.addEventListener('touchstart', startFire, { passive: false });
          fireBtn.addEventListener('touchend', endFire, { passive: false });
          fireBtn.addEventListener('touchcancel', endFire, { passive: false });
          fireBtn.addEventListener('mousedown', startFire);
          window.addEventListener('mouseup', () => { this.touchFiring = false; fireBtn.classList.remove('pressed'); });
        }

        this.canvas.addEventListener('touchstart', (e) => {
          e.preventDefault();
          this._markOwnActivity();
          const rect = this.canvas.getBoundingClientRect();
          if (this.mode === 'galaxy') {
            if (e.touches.length === 2) {
              const t0 = e.touches[0], t1 = e.touches[1];
              this.touchPinch.active = true;
              this.touchPinch.startDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
              this.touchPinch.startZoom = this.camZoom;
              this.isPanning = false;
              return;
            }
            if (e.touches.length === 1) {
              const t = e.touches[0];
              this.touchPanId = t.identifier;
              this.panMoved = false;
              this.isPanning = true;
              this.panStartX = t.clientX - rect.left;
              this.panStartY = t.clientY - rect.top;
              this.panOriginX = this.camX;
              this.panOriginY = this.camY;
            }
          } else if (this.mode === 'combat3d') {
            // Spawn Floating Virtual Flight Stick wherever thumb lands on canvas
            for (const t of e.changedTouches) {
              if (!this.touchStick.active) {
                const tx = t.clientX - rect.left;
                const ty = t.clientY - rect.top;
                this.touchStick = { active: true, id: t.identifier, originX: tx, originY: ty, curX: tx, curY: ty, nx: 0, ny: 0 };
              }
            }
          }
        }, { passive: false });

        this.canvas.addEventListener('touchmove', (e) => {
          e.preventDefault();
          const rect = this.canvas.getBoundingClientRect();
          if (this.mode === 'galaxy') {
            if (e.touches.length === 2 && this.touchPinch.active) {
              const t0 = e.touches[0], t1 = e.touches[1];
              const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) || 1;
              const scale = dist / this.touchPinch.startDist;
              this.camZoom = Math.max(0.06, Math.min(3.0, this.touchPinch.startZoom * scale));
              this._updateFullscreenZoomUI();
              return;
            }
            if (this.isPanning && e.touches.length === 1) {
              const t = e.touches[0];
              const mx = t.clientX - rect.left;
              const my = t.clientY - rect.top;
              const dx = mx - this.panStartX;
              const dy = my - this.panStartY;
              if (Math.hypot(dx, dy) > 8) {
                this.panMoved = true;
                this.followShip2D = false;
                const B = this.galaxyBound;
                const VB = this.voidBound || 12200;
                this.camX = Math.max(-VB, Math.min(B, this.panOriginX - dx / this.camZoom));
                this.camY = Math.max(-VB, Math.min(B, this.panOriginY - dy / this.camZoom));
              }
            }
          } else if (this.mode === 'combat3d' && this.touchStick.active) {
            for (const t of e.touches) {
              if (t.identifier === this.touchStick.id) {
                const tx = t.clientX - rect.left;
                const ty = t.clientY - rect.top;
                const maxR = 62;
                const dx = tx - this.touchStick.originX;
                const dy = ty - this.touchStick.originY;
                const d = Math.hypot(dx, dy) || 1;
                const clamped = Math.min(maxR, d);
                this.touchStick.curX = this.touchStick.originX + (dx / d) * clamped;
                this.touchStick.curY = this.touchStick.originY + (dy / d) * clamped;
                this.touchStick.nx = (this.touchStick.curX - this.touchStick.originX) / maxR;
                this.touchStick.ny = (this.touchStick.curY - this.touchStick.originY) / maxR;
              }
            }
          }
        }, { passive: false });

        const endTouch = (e) => {
          const rect = this.canvas.getBoundingClientRect();
          if (this.mode === 'galaxy') {
            if (e.touches.length < 2) this.touchPinch.active = false;
            if (this.isPanning && e.touches.length === 0) {
              this.isPanning = false;
              if (!this.panMoved && e.changedTouches.length > 0) {
                const t = e.changedTouches[0];
                this.handleGalaxyClick(t.clientX - rect.left, t.clientY - rect.top);
              }
            }
          } else if (this.mode === 'combat3d') {
            for (const t of e.changedTouches) {
              if (this.touchStick.active && t.identifier === this.touchStick.id) {
                this.touchStick = { active: false, id: null, originX: 0, originY: 0, curX: 0, curY: 0, nx: 0, ny: 0 };
              }
            }
          }
        };
        this.canvas.addEventListener('touchend', endTouch, { passive: false });
        this.canvas.addEventListener('touchcancel', endTouch, { passive: false });
      }

      adjustZoom(factor) {
        this.camZoom = Math.max(0.06, Math.min(3.0, this.camZoom * factor));
        this._updateFullscreenZoomUI();
      }

      _updateFullscreenZoomUI() {
        const disp = document.getElementById('psg-fs-zoom-display');
        if (disp) {
          const z = this.camZoom || 1.0;
          disp.innerText = `${z < 1.0 ? z.toFixed(2) : z.toFixed(1)}x`;
        }
      }

      // --------------------------------------------------------------------------
      // 2B. LIVE GALAXY COMMS CHAT PANEL (SUPABASE REALTIME BROADCAST)
      // --------------------------------------------------------------------------
      initGalaxyChatUI() {
        this.galaxyChatMessages = this.galaxyChatMessages || [];
        this._galaxyChatIds = this._galaxyChatIds || new Set();
        this._galaxyChatUnread = 0;
        this._lastGalaxyChatSentAt = 0;
        this._setGalaxyChatCollapsed(!this._isFullscreen || window.innerWidth <= 720);
        if (this.galaxyChatMessages.length === 0) {
          this._onIncomingGalaxyChat({
            id: 'sys-welcome',
            system: true,
            text: '📡 Live Galaxy Comms online. Tap 📍 to share your coordinates!'
          });
        }
      }

      _setGalaxyChatCollapsed(collapsed) {
        this._galaxyChatCollapsed = Boolean(collapsed);
        const panel = document.getElementById('psg-chat-panel');
        const toggleBtn = document.getElementById('psg-chat-toggle-btn');
        const unreadEl = document.getElementById('psg-chat-unread');
        if (panel) panel.classList.toggle('collapsed', this._galaxyChatCollapsed);
        if (toggleBtn) toggleBtn.innerText = this._galaxyChatCollapsed ? '+' : '−';
        if (!this._galaxyChatCollapsed) {
          this._galaxyChatUnread = 0;
          if (unreadEl) unreadEl.style.display = 'none';
          const box = document.getElementById('psg-chat-messages');
          if (box) box.scrollTop = box.scrollHeight;
        }
      }

      toggleGalaxyChat() {
        this._setGalaxyChatCollapsed(!this._galaxyChatCollapsed);
      }

      flyToChatCoords(x, y) {
        const nx = Number(x);
        const ny = Number(y);
        if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
        const clamped = this.clampGalaxyPos(Math.round(nx), Math.round(ny), this.ship2D.x, this.ship2D.y);
        this.ship2D.targetX = clamped.x;
        this.ship2D.targetY = clamped.y;
        this.followShip2D = true;
        this.showToast(`🧭 Autopilot locked to (${clamped.x}, ${clamped.y})!`);
      }

      _getBookmarksStorageKey() {
        const pid = (typeof window !== 'undefined' && window.appState && window.appState.state && (window.appState.state.playerId || window.appState.state.walletAddress)) || 'guest';
        return `psg_galaxy_bookmarks_${String(pid).toLowerCase()}`;
      }

      _loadBookmarks() {
        try {
          const raw = localStorage.getItem(this._getBookmarksStorageKey());
          const parsed = raw ? JSON.parse(raw) : [];
          return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
        } catch (e) {
          return [];
        }
      }

      _saveBookmarks(list) {
        try {
          localStorage.setItem(this._getBookmarksStorageKey(), JSON.stringify((list || []).slice(0, 12)));
        } catch (e) {}
      }

      _escBookmarkHtml(str) {
        return String(str || '').replace(/[&<>"']/g, (ch) => ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        }[ch] || ch));
      }

      closeBookmarksModal() {
        const modal = document.getElementById('psg-bookmarks-modal');
        if (modal) modal.style.display = 'none';
      }

      saveCurrentBookmark() {
        const inp = document.getElementById('psg-bm-name-input');
        const curX = Math.round(Number(this.ship2D?.x || 0));
        const curY = Math.round(Number(this.ship2D?.y || 0));
        const rawName = inp ? String(inp.value || '').trim() : '';
        const name = (rawName || `Sector (${curX}, ${curY})`).slice(0, 28);
        const list = this._loadBookmarks();
        if (list.length >= 12) {
          this.showToast('📌 Bookmark limit reached (12 max). Remove one first.');
          return;
        }
        list.unshift({
          id: `bm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name,
          x: curX,
          y: curY,
          createdAt: Date.now()
        });
        this._saveBookmarks(list);
        this.showToast(`📌 Saved bookmark "${name}" (${curX}, ${curY})`);
        this.openBookmarksModal();
      }

      deleteBookmark(bmId) {
        const next = this._loadBookmarks().filter(b => b.id !== bmId);
        this._saveBookmarks(next);
        this.openBookmarksModal();
      }

      flyToBookmark(x, y, label = '') {
        this.closeBookmarksModal();
        this.flyToChatCoords(x, y);
        if (label) {
          this.showToast(`🧭 Autopilot locked to ${label} (${Math.round(x)}, ${Math.round(y)})!`);
        }
      }

      openBookmarksModal() {
        let modal = document.getElementById('psg-bookmarks-modal');
        if (!modal) {
          modal = document.createElement('div');
          modal.id = 'psg-bookmarks-modal';
          modal.style.cssText = 'display:none; position:fixed; inset:0; width:100vw; height:100vh; height:100dvh; background:rgba(2,6,18,0.86); backdrop-filter:blur(6px); z-index:100000035; align-items:center; justify-content:center; padding:12px; color:#f8fafc;';
          modal.onclick = (ev) => {
            if (ev.target === modal) this.closeBookmarksModal();
          };
          document.body.appendChild(modal);
        }
        const host = document.fullscreenElement || document.body;
        if (host && modal.parentElement !== host) {
          host.appendChild(modal);
        }

        const curX = Math.round(Number(this.ship2D?.x || 0));
        const curY = Math.round(Number(this.ship2D?.y || 0));

        // Suggest nearest named star system for convenience
        let defaultLabel = `Sector (${curX}, ${curY})`;
        if (Array.isArray(this.systems) && this.systems.length > 0) {
          let bestSys = null;
          let bestD = Infinity;
          for (const s of this.systems) {
            const d = Math.hypot((s.x || 0) - curX, (s.y || 0) - curY);
            if (d < bestD) { bestD = d; bestSys = s; }
          }
          if (bestSys && bestD <= 450 && bestSys.name) {
            defaultLabel = String(bestSys.name).slice(0, 28);
          }
        }

        const curWeek = this._getUtcIsoWeekKey();
        if (!this.weeklyBlackHole || this.weeklyBlackHole.weekKey !== curWeek) {
          this.weeklyBlackHole = this.generateWeeklyBlackHole();
        }
        const bh = this.weeklyBlackHole;
        const presets = [
          { icon: '🌍', name: 'Terra Command', sub: 'Home Base & Codex', x: 0, y: 0, color: '#34d399' },
          { icon: '🏦', name: 'Vault Citadel', sub: 'PGT & Ore Staking', x: Math.round(this.stakingStation?.x ?? 1220), y: Math.round(this.stakingStation?.y ?? -1020), color: '#fde047' },
          { icon: '🌀', name: bh?.name || 'Weekly Black Hole Rift', sub: 'Weekly Rift Event', x: Math.round(bh?.x ?? -4800), y: Math.round(bh?.y ?? 4800), color: '#c084fc' }
        ];

        const presetsHtml = presets.map(p => {
          const dist = Math.round(Math.hypot(p.x - curX, p.y - curY));
          return `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 10px; background:rgba(15,23,42,0.75); border:1px solid rgba(255,255,255,0.1); border-radius:8px;">
              <div style="min-width:0;">
                <div style="font-size:0.8rem; font-weight:800; color:${p.color}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p.icon} ${this._escBookmarkHtml(p.name)}</div>
                <div style="font-size:0.68rem; color:#94a3b8; font-family:monospace;">(${p.x}, ${p.y}) • ${dist.toLocaleString()}u away • ${p.sub}</div>
              </div>
              <button type="button" onclick="window.PolySpaceGalaxy.instance.flyToBookmark(${p.x}, ${p.y}, '${this._escBookmarkHtml(p.name).replace(/'/g, '')}')" style="background:rgba(0,240,255,0.16); border:1px solid #00f0ff; color:#fff; border-radius:6px; padding:5px 10px; font-size:0.72rem; font-weight:800; cursor:pointer; flex-shrink:0;">🧭 Fly</button>
            </div>
          `;
        }).join('');

        const saved = this._loadBookmarks();
        const savedHtml = saved.length === 0
          ? '<div style="text-align:center; padding:12px; font-size:0.74rem; color:#64748b; border:1px dashed rgba(255,255,255,0.12); border-radius:8px;">No custom bookmarks yet. Save your current coordinates above!</div>'
          : saved.map(bm => {
              const bx = Math.round(Number(bm.x || 0));
              const by = Math.round(Number(bm.y || 0));
              const dist = Math.round(Math.hypot(bx - curX, by - curY));
              const safeName = this._escBookmarkHtml(bm.name || 'Saved Sector');
              const safeId = this._escBookmarkHtml(bm.id);
              return `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 10px; background:rgba(15,23,42,0.85); border:1px solid rgba(192,132,252,0.28); border-radius:8px;">
                  <div style="min-width:0; flex:1;">
                    <div style="font-size:0.8rem; font-weight:800; color:#e9d5ff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">📌 ${safeName}</div>
                    <div style="font-size:0.68rem; color:#94a3b8; font-family:monospace;">(${bx}, ${by}) • ${dist.toLocaleString()}u away</div>
                  </div>
                  <div style="display:flex; gap:5px; flex-shrink:0;">
                    <button type="button" onclick="window.PolySpaceGalaxy.instance.flyToBookmark(${bx}, ${by})" style="background:rgba(0,240,255,0.16); border:1px solid #00f0ff; color:#fff; border-radius:6px; padding:4px 9px; font-size:0.72rem; font-weight:800; cursor:pointer;">🧭 Fly</button>
                    <button type="button" onclick="window.PolySpaceGalaxy.instance.deleteBookmark('${safeId}')" style="background:rgba(255,0,85,0.15); border:1px solid rgba(255,0,85,0.45); color:#fda4af; border-radius:6px; padding:4px 8px; font-size:0.72rem; font-weight:800; cursor:pointer;" title="Delete Bookmark">✕</button>
                  </div>
                </div>
              `;
            }).join('');

        modal.innerHTML = `
          <div style="background:linear-gradient(155deg,#0a1228,#040814); border:2px solid #c084fc; border-radius:14px; width:100%; max-width:460px; max-height:88vh; overflow-y:auto; padding:16px 18px; box-shadow:0 0 38px rgba(192,132,252,0.3);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <div>
                <div style="font-size:0.66rem; color:#d8b4fe; font-weight:900; letter-spacing:0.8px;">GALAXY NAVIGATION</div>
                <h3 style="margin:2px 0 0; font-size:1.05rem; font-weight:900; color:#fff;">📌 Coordinate Bookmarks</h3>
              </div>
              <button type="button" onclick="window.PolySpaceGalaxy.instance.closeBookmarksModal()" style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); color:#cbd5e1; border-radius:7px; padding:4px 9px; font-size:0.8rem; font-weight:800; cursor:pointer;">✕</button>
            </div>

            <div style="background:rgba(0,240,255,0.07); border:1px solid rgba(0,240,255,0.28); border-radius:9px; padding:9px 10px; margin-bottom:12px;">
              <div style="font-size:0.7rem; color:#67e8f9; font-weight:800; margin-bottom:6px;">📍 Save Current Position: <span style="font-family:monospace; color:#00ff88;">(${curX}, ${curY})</span></div>
              <div style="display:flex; gap:6px;">
                <input id="psg-bm-name-input" type="text" maxlength="28" value="${this._escBookmarkHtml(defaultLabel)}" placeholder="Bookmark name..." style="flex:1; min-width:0; background:rgba(2,6,18,0.9); border:1px solid rgba(192,132,252,0.45); color:#fff; border-radius:6px; padding:6px 9px; font-size:0.76rem; outline:none;" onkeydown="if(event.key==='Enter'){event.preventDefault();window.PolySpaceGalaxy.instance.saveCurrentBookmark();}" />
                <button type="button" onclick="window.PolySpaceGalaxy.instance.saveCurrentBookmark()" style="background:linear-gradient(135deg,#a855f7,#6366f1); border:none; color:#fff; border-radius:6px; padding:6px 12px; font-size:0.75rem; font-weight:900; cursor:pointer; flex-shrink:0;">+ Save</button>
              </div>
            </div>

            <div style="font-size:0.68rem; color:#94a3b8; font-weight:900; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:6px;">Pinned Landmarks</div>
            <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:12px;">${presetsHtml}</div>

            <div style="font-size:0.68rem; color:#94a3b8; font-weight:900; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:6px;">Saved Sectors (${saved.length}/12)</div>
            <div style="display:flex; flex-direction:column; gap:6px;">${savedHtml}</div>
          </div>
        `;
        modal.style.display = 'flex';
      }

      _onIncomingGalaxyChat(payload) {
        if (!payload || !payload.text) return;
        this.galaxyChatMessages = this.galaxyChatMessages || [];
        this._galaxyChatIds = this._galaxyChatIds || new Set();
        const msgId = String(payload.id || `${payload.ts || Date.now()}-${Math.random()}`);
        if (this._galaxyChatIds.has(msgId)) return;
        this._galaxyChatIds.add(msgId);
        this.galaxyChatMessages.push({
          id: msgId,
          system: !!payload.system,
          color: payload.color || null,
          username: String(payload.username || 'Pilot').slice(0, 24),
          rarity: String(payload.rarity || 'Pilot'),
          text: String(payload.text).slice(0, 140),
          x: (payload.x !== null && payload.x !== undefined && Number.isFinite(Number(payload.x))) ? Math.round(Number(payload.x)) : null,
          y: (payload.y !== null && payload.y !== undefined && Number.isFinite(Number(payload.y))) ? Math.round(Number(payload.y)) : null,
          ts: payload.ts || Date.now()
        });
        if (this.galaxyChatMessages.length > 40) {
          this.galaxyChatMessages.shift();
        }
        if (this._galaxyChatCollapsed && !payload.system) {
          this._galaxyChatUnread = (this._galaxyChatUnread || 0) + 1;
          const unreadEl = document.getElementById('psg-chat-unread');
          if (unreadEl) {
            unreadEl.innerText = this._galaxyChatUnread > 9 ? '9+' : String(this._galaxyChatUnread);
            unreadEl.style.display = 'inline-block';
          }
        }
        this._renderGalaxyChatMessages();
      }

      _renderGalaxyChatMessages() {
        const box = document.getElementById('psg-chat-messages');
        if (!box) return;
        box.innerHTML = (this.galaxyChatMessages || []).map((m) => {
          const coordBtn = (m.x !== null && m.y !== null)
            ? `<button type="button" class="psg-chat-coord" onclick="window.PolySpaceGalaxy.instance.flyToChatCoords(${m.x}, ${m.y})" title="Click to fly to (${m.x}, ${m.y})">📍${m.x},${m.y}</button>`
            : '';
          if (m.system) {
            const sysColor = m.color || '#67e8f9';
            return `<div class="psg-chat-msg" style="color:${sysColor}; font-size:0.66rem; opacity:0.92;">${this._escapeHtml(m.text)}${coordBtn}</div>`;
          }
          const nameColor = m.rarity === 'Mythic' ? '#ffd700' : (m.rarity === 'Legendary' ? '#c084fc' : '#38bdf8');
          return `<div class="psg-chat-msg"><span style="color:${nameColor}; font-weight:800;">${this._escapeHtml(m.username)}:</span> <span>${this._escapeHtml(m.text)}</span>${coordBtn}</div>`;
        }).join('');
        box.scrollTop = box.scrollHeight;
      }

      broadcastGalaxyActivity(type, text, coords = null, color = '#00f0ff') {
        if (!text) return;
        const { pid } = this._getSupabaseAndPlayerId();
        const now = Date.now();
        const payload = {
          id: `act-${(pid || 'anon').slice(0, 6)}-${now}-${Math.floor(Math.random() * 9999)}`,
          type: String(type || 'event'),
          text: String(text).slice(0, 140),
          x: (coords && Number.isFinite(Number(coords.x))) ? Math.round(Number(coords.x)) : null,
          y: (coords && Number.isFinite(Number(coords.y))) ? Math.round(Number(coords.y)) : null,
          color: color || '#00f0ff',
          ts: now
        };
        this._onIncomingGalaxyActivity(payload);
        if (this.livePresenceChannel && typeof this.livePresenceChannel.send === 'function') {
          this.livePresenceChannel.send({
            type: 'broadcast',
            event: 'galaxy_activity',
            payload
          }).catch(() => {});
        }
      }

      _onIncomingGalaxyActivity(payload) {
        if (!payload || !payload.text) return;
        this._activityFeedIds = this._activityFeedIds || new Set();
        const actId = String(payload.id || `${payload.ts || Date.now()}-${Math.random()}`);
        if (this._activityFeedIds.has(actId)) return;
        this._activityFeedIds.add(actId);
        if (this._activityFeedIds.size > 80) {
          const firstKey = this._activityFeedIds.values().next().value;
          if (firstKey) this._activityFeedIds.delete(firstKey);
        }

        const accent = payload.color || '#00f0ff';
        const feedEl = document.getElementById('psg-activity-feed');
        if (feedEl) {
          const item = document.createElement('div');
          item.className = 'psg-feed-item';
          item.style.borderLeftColor = accent;
          const hasCoords = payload.x !== null && payload.x !== undefined && payload.y !== null && payload.y !== undefined;
          const coordHtml = hasCoords
            ? `<button type="button" class="psg-chat-coord" style="flex-shrink:0;" onclick="event.stopPropagation(); window.PolySpaceGalaxy.instance.flyToChatCoords(${Math.round(payload.x)}, ${Math.round(payload.y)})" title="Autopilot to (${Math.round(payload.x)}, ${Math.round(payload.y)})">📍</button>`
            : '';
          item.innerHTML = `<span style="color:${accent}; font-size:0.62rem; font-weight:900; letter-spacing:0.4px; flex-shrink:0;">LIVE</span><span style="flex:1; min-width:0;">${this._escapeHtml(payload.text)}</span>${coordHtml}`;
          feedEl.appendChild(item);
          while (feedEl.children.length > 3) {
            feedEl.removeChild(feedEl.firstChild);
          }
          setTimeout(() => { item.style.opacity = '0'; }, 9200);
          setTimeout(() => { if (item.parentElement) item.parentElement.removeChild(item); }, 9800);
        }

        // Also mirror into Galaxy Comms as a compact live system event
        this._onIncomingGalaxyChat({
          id: `chat-${actId}`,
          system: true,
          color: accent,
          text: `📡 [LIVE] ${payload.text}`,
          x: payload.x,
          y: payload.y,
          ts: payload.ts || Date.now()
        });
      }

      async loadGalaxyChatHistory() {
        const { sb } = this._getSupabaseAndPlayerId();
        if (!sb) return;
        try {
          const { data, error } = await sb.rpc('get_polyspace_galaxy_chat', { p_limit: 30 });
          if (error || !data || !Array.isArray(data.messages)) return;
          if (data.messages.length > 0) {
            // Remove welcome placeholder if real persisted messages exist
            this.galaxyChatMessages = (this.galaxyChatMessages || []).filter(m => m.id !== 'sys-welcome');
            const prevCollapsed = this._galaxyChatCollapsed;
            this._galaxyChatCollapsed = false; // don't trigger unread badge for initial history load
            for (const m of data.messages) {
              this._onIncomingGalaxyChat(m);
            }
            this._galaxyChatCollapsed = prevCollapsed;
          }
        } catch (err) {
          console.warn('[PolySpaceGalaxy] loadGalaxyChatHistory warning:', err);
        }
      }

      async sendGalaxyChat(pinCoords = false) {
        const input = document.getElementById('psg-chat-input');
        const rawText = input ? input.value.trim() : '';
        const text = rawText || (pinCoords ? 'Meet me at my coordinates!' : '');
        if (!text) return;

        const now = Date.now();
        if (now - (this._lastGalaxyChatSentAt || 0) < 1800) {
          this.showToast('⏳ Slow down pilot — wait 2s between messages.');
          return;
        }
        const { sb, pid } = this._getSupabaseAndPlayerId();
        if (!sb || !pid) {
          this.showToast('⚠️ Sign in to chat in Galaxy Comms!');
          return;
        }
        this._lastGalaxyChatSentAt = now;
        if (input) input.value = '';

        const st = (window.appState && window.appState.state) || window.PolyState || {};
        const myName = st.username || (pid.length > 10 ? `${pid.slice(0, 6)}…${pid.slice(-4)}` : pid);
        const _psShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
          ? window.polySpace.getEquippedStarshipMultiplier() : null;
        const myRarity = (_psShip && _psShip.ship && _psShip.ship.rarity) || 'Pilot';
        const px = pinCoords ? Math.round(this.ship2D.x) : null;
        const py = pinCoords ? Math.round(this.ship2D.y) : null;

        let payload = null;
        try {
          const { data, error } = await sb.rpc('post_polyspace_galaxy_chat', {
            p_player_id: pid,
            p_message: text.slice(0, 140),
            p_x: px,
            p_y: py,
            p_rarity: myRarity
          });
          if (!error && data && data.ok && data.msg) {
            payload = data.msg;
          } else if (data && data.error) {
            this.showToast(`⚠️ ${data.error}`);
            return;
          }
        } catch (err) {
          console.warn('[PolySpaceGalaxy] post_polyspace_galaxy_chat fallback:', err);
        }

        if (!payload) {
          payload = {
            id: `${pid.slice(0, 8)}-${now}-${Math.floor(Math.random() * 9999)}`,
            playerId: pid,
            username: myName,
            rarity: myRarity,
            text: text.slice(0, 140),
            x: px,
            y: py,
            ts: now
          };
        }

        this._onIncomingGalaxyChat(payload);
        if (this.livePresenceChannel && typeof this.livePresenceChannel.send === 'function') {
          try {
            await this.livePresenceChannel.send({
              type: 'broadcast',
              event: 'galaxy_chat',
              payload
            });
          } catch (err) {
            console.warn('[PolySpaceGalaxy] galaxy_chat send warning:', err);
          }
        }
      }

      toggleAutoFire() {
        this.autoFire3D = !this.autoFire3D;
        const btn = document.getElementById('btn-mobile-autofire');
        if (btn) {
          btn.innerText = this.autoFire3D ? '⚡ AUTO-FIRE: ON' : '⚡ AUTO-FIRE: OFF';
          btn.classList.toggle('off', !this.autoFire3D);
        }
      }

      // --------------------------------------------------------------------------
      // 3. 2D MILKY WAY NAVIGATION LOGIC
      // --------------------------------------------------------------------------
      screenToWorld(sx, sy) {
        return {
          x: (sx - this.width / 2) / this.camZoom + this.camX,
          y: (sy - this.height / 2) / this.camZoom + this.camY
        };
      }

      worldToScreen(wx, wy) {
        return {
          x: (wx - this.camX) * this.camZoom + this.width / 2,
          y: (wy - this.camY) * this.camZoom + this.height / 2
        };
      }

      handleGalaxyClick(sx, sy) {
        if (this._handleMinimapClick(sx, sy)) return;
        const world = this.screenToWorld(sx, sy);

        // Check if clicked on an unlocked/revealed or discovered Hidden Gift (Server-Verified Claim)
        for (const g of this.hiddenGifts) {
          const distToShip = Math.hypot(this.ship2D.x - g.x, this.ship2D.y - g.y);
          const distClick = Math.hypot(world.x - g.x, world.y - g.y);
          if (distClick <= Math.max(48, 65 / this.camZoom)) {
            if (g.claimed) {
              const gName = g.name || g.title || 'Galactic Cache';
              const gReward = Math.round(Number(g.reward_pgt || (g.isEasterEgg || g.is_easter_egg ? 1000 : 100)));
              this.showToast(`✅ Discovered: ${gName} (+${gReward.toLocaleString()} PGT) at (${g.x}, ${g.y})`);
              return;
            }
            if (distToShip <= 320) {
              this.claimGalacticGift(g);
            } else {
              this.ship2D.targetX = g.x;
              this.ship2D.targetY = g.y;
              this.followShip2D = true;
              this.showToast(`🛸 Flying closer to ${g.name || g.title || 'Hidden Cache'} (${Math.round(distToShip)}u away)...`);
            }
            return;
          }
        }

        // Check if clicked on an Open Map Trade Beacon
        if (this.tradeBeacons) {
          for (const tb of this.tradeBeacons) {
            const d = Math.hypot(world.x - tb.x, world.y - tb.y);
            if (d <= Math.max(44, 28 / this.camZoom)) {
              this.ship2D.targetX = tb.x;
              this.ship2D.targetY = tb.y;
              this.followShip2D = true;
              this.openInspectTradeBeacon(tb);
              return;
            }
          }
        }

        // Check if clicked on the floating harvestable PGT Token near Outpost Hub (0, 0) (highest priority)
        if (window.polySpace && window.polySpace._radarPgtCoinSpawned && window.polySpace._radarPgtTokenNormalized) {
          const { angle, dist } = window.polySpace._radarPgtTokenNormalized;
          const tokX = Math.cos(angle) * dist;
          const tokY = Math.sin(angle) * dist + Math.sin(Date.now() / 320) * 3.5;
          if (Math.hypot(world.x - tokX, world.y - tokY) <= Math.max(26, 26 / this.camZoom)) {
            if (typeof window.polySpace.handleRadarCoinClick === 'function') {
              window.polySpace.handleRadarCoinClick();
            } else if (typeof window.polySpace.claimRadarPgtHarvest === 'function') {
              window.polySpace.claimRadarPgtHarvest(false);
            }
            return;
          }
        }

        // Check if clicked on our own Flagship (opens full PolySpace Stats modal; alternates cleanly if parked over an object)
        const dOwnShip = Math.hypot(world.x - this.ship2D.x, world.y - this.ship2D.y);
        if (dOwnShip <= Math.max(30, 24 / this.camZoom)) {
          const hasObjUnder = this._hasInteractiveObjectAt(world.x, world.y);
          if (hasObjUnder) {
            this._ownShipOverlapPreferObject = !this._ownShipOverlapPreferObject;
          } else {
            this._ownShipOverlapPreferObject = false;
          }
          if (!hasObjUnder || !this._ownShipOverlapPreferObject) {
            this.openMyShipStatsModal();
            return;
          }
        }

        // Check if clicked near another Player Ship (for Trade or Tactical Duel)
        let clickedPilot = null;
        if (this.otherPilots) {
          for (const pl of this.otherPilots) {
            const d = Math.hypot(world.x - pl.x, world.y - pl.y);
            if (d <= Math.max(42, 26 / this.camZoom)) {
              clickedPilot = pl;
              break;
            }
          }
        }
        if (clickedPilot) {
          const hasObjUnder = this._hasInteractiveObjectAt(world.x, world.y);
          if (hasObjUnder) {
            this._overlapClickPreferObject = !this._overlapClickPreferObject;
          } else {
            this._overlapClickPreferObject = false;
          }
          if (!hasObjUnder || !this._overlapClickPreferObject) {
            this.ship2D.targetX = Math.round(clickedPilot.x);
            this.ship2D.targetY = Math.round(clickedPilot.y);
            this.followShip2D = true;
            this.showPilotHailCard(clickedPilot);
            return;
          }
        }

        // Check if clicked on Bazaar Moon (All Player Trades) or Forge Prime (Ore Refinery Planet)
        if (this.tradeHub) {
          const moon = this.getTradeMoonPos();
          if (Math.hypot(world.x - moon.x, world.y - moon.y) <= Math.max(this.tradeHub.moonRadius + 18, 42 / this.camZoom)) {
            this.openMoonMarketModal();
            return;
          }
          if (Math.hypot(world.x - this.tradeHub.x, world.y - this.tradeHub.y) <= Math.max(this.tradeHub.planetRadius + 18, 48 / this.camZoom)) {
            this.openRefineryModal();
            return;
          }
        }

        // Check if clicked on Aegis Shipyard (Hangar & Defense Upgrade Station Planet)
        if (this.hangarStation) {
          if (Math.hypot(world.x - this.hangarStation.x, world.y - this.hangarStation.y) <= Math.max(this.hangarStation.planetRadius + 18, 48 / this.camZoom)) {
            this.openHangarStationModal();
            return;
          }
        }

        // Check if clicked on Vanguard Relay (Deep-Space Operations & Outpost Hub)
        if (this.opsHub) {
          if (Math.hypot(world.x - this.opsHub.x, world.y - this.opsHub.y) <= Math.max(this.opsHub.radius + 18, 48 / this.camZoom)) {
            this.openOpsHubModal();
            return;
          }
        }

        // Check if clicked on Terra Command (Home Planet — Stats & Enemy Ship Codex)
        if (this.homePlanet) {
          if (Math.hypot(world.x - this.homePlanet.x, world.y - this.homePlanet.y) <= Math.max(this.homePlanet.planetRadius + 18, 48 / this.camZoom)) {
            this.openMyShipStatsModal('stats');
            return;
          }
        }

        // Check if clicked on Vault Citadel (Staking Station — PGT & Ore Staking)
        if (this.stakingStation) {
          if (Math.hypot(world.x - this.stakingStation.x, world.y - this.stakingStation.y) <= Math.max(this.stakingStation.planetRadius + 18, 48 / this.camZoom)) {
            this.openStakingStationModal();
            return;
          }
        }

        // Check if clicked on the Weekly Black Hole Rift
        if (this.weeklyBlackHole) {
          const bh = this.weeklyBlackHole;
          if (Math.hypot(world.x - bh.x, world.y - bh.y) <= Math.max(bh.radius + 24, 54 / this.camZoom)) {
            const dShip = Math.hypot(this.ship2D.x - bh.x, this.ship2D.y - bh.y);
            if (dShip > bh.radius + 170) {
              const ang = Math.atan2(this.ship2D.y - bh.y, this.ship2D.x - bh.x);
              this.ship2D.targetX = Math.round(bh.x + Math.cos(ang) * (bh.radius + 135));
              this.ship2D.targetY = Math.round(bh.y + Math.sin(ang) * (bh.radius + 135));
              this.followShip2D = true;
            }
            this.openWeeklyBlackHoleModal();
            return;
          }
        }

        // Check if clicked on an orbiting Fleet Claim Pod, a Mining Destination Planet, or the (0,0) Fleet Command Hub
        if (this.handleMiningFleetClick(world.x, world.y)) {
          return;
        }

        // Check if clicked on the Quantum Leviathan World Boss at (3000, 3000)
        if (this.worldBoss) {
          const wb = this.worldBoss;
          const bRad = this._getBossRadius();
          const dBoss = Math.hypot(world.x - wb.x, world.y - wb.y);
          if (dBoss <= Math.max(bRad + 26, 56 / this.camZoom)) {
            const dShip = Math.hypot(this.ship2D.x - wb.x, this.ship2D.y - wb.y);
            const orbitDist = bRad + 145;
            if (dShip > orbitDist + 40) {
              const ang = Math.atan2(this.ship2D.y - wb.y, this.ship2D.x - wb.x);
              this.ship2D.targetX = Math.round(wb.x + Math.cos(ang) * orbitDist);
              this.ship2D.targetY = Math.round(wb.y + Math.sin(ang) * orbitDist);
              this.followShip2D = true;
            }
            this.showWorldBossCard();
            return;
          }
        }

        // Check if clicked near one of the 50 Solar Systems
        let clickedSys = null;
        for (const sys of this.solarSystems) {
          const d = Math.hypot(world.x - sys.x, world.y - sys.y);
          if (d <= Math.max(sys.radius + 14, 28 / this.camZoom)) {
            clickedSys = sys;
            break;
          }
        }

        if (clickedSys) {
          this.ship2D.targetX = clickedSys.x;
          this.ship2D.targetY = clickedSys.y;
          this.selectedSystemId = clickedSys.id;
          this.followShip2D = true;
          this.showSystemBriefing(clickedSys);
        } else {
          const clamped = this.clampGalaxyPos(Math.round(world.x), Math.round(world.y), this.ship2D.x, this.ship2D.y);
          this.ship2D.targetX = clamped.x;
          this.ship2D.targetY = clamped.y;
          this.followShip2D = true;
        }
      }

      _hasInteractiveObjectAt(wx, wy) {
        const z = this.camZoom || 1;
        if (this.tradeHub) {
          const moon = this.getTradeMoonPos();
          if (Math.hypot(wx - moon.x, wy - moon.y) <= Math.max(this.tradeHub.moonRadius + 18, 42 / z)) return true;
          if (Math.hypot(wx - this.tradeHub.x, wy - this.tradeHub.y) <= Math.max(this.tradeHub.planetRadius + 18, 48 / z)) return true;
        }
        if (this.hangarStation && Math.hypot(wx - this.hangarStation.x, wy - this.hangarStation.y) <= Math.max(this.hangarStation.planetRadius + 18, 48 / z)) return true;
        if (this.opsHub && Math.hypot(wx - this.opsHub.x, wy - this.opsHub.y) <= Math.max(this.opsHub.radius + 18, 48 / z)) return true;
        if (this.homePlanet && Math.hypot(wx - this.homePlanet.x, wy - this.homePlanet.y) <= Math.max(this.homePlanet.planetRadius + 18, 48 / z)) return true;
        if (this.stakingStation && Math.hypot(wx - this.stakingStation.x, wy - this.stakingStation.y) <= Math.max(this.stakingStation.planetRadius + 18, 48 / z)) return true;
        if (this.weeklyBlackHole && Math.hypot(wx - this.weeklyBlackHole.x, wy - this.weeklyBlackHole.y) <= Math.max(this.weeklyBlackHole.radius + 24, 54 / z)) return true;
        if (Math.hypot(wx, wy) <= Math.max(58, 44 / z)) return true;
        if (this.miningPlanets) {
          for (const p of this.miningPlanets) {
            if (Math.hypot(wx - p.x, wy - p.y) <= Math.max(p.radius + 18, 28 / z)) return true;
          }
        }
        if (this.worldBoss && Math.hypot(wx - this.worldBoss.x, wy - this.worldBoss.y) <= Math.max(this._getBossRadius() + 26, 56 / z)) return true;
        if (this.solarSystems) {
          for (const sys of this.solarSystems) {
            if (Math.hypot(wx - sys.x, wy - sys.y) <= Math.max(sys.radius + 14, 28 / z)) return true;
          }
        }
        return false;
      }

      showSystemBriefing(sys) {
        const hail = document.getElementById('pilot-hail-card');
        if (hail) hail.style.display = 'none';
        const bossCard = document.getElementById('boss-raid-card');
        if (bossCard) bossCard.style.display = 'none';
        const card = document.getElementById('system-briefing-card');
        if (!card) return;
        card.style.display = 'block';
        document.getElementById('brief-sys-title').innerText = `${sys.id === 50 ? '👑' : '☀️'} #${sys.id} ${sys.name}`;
        const avgGear = (this.shieldLevel + this.turretLevel) / 2;
        const reqAvg = Math.max(1, sys.level - 5);
        const avgLabel = Number.isInteger(avgGear) ? String(avgGear) : avgGear.toFixed(1);
        const isLocked = avgGear < reqAvg;
        const isHard = !isLocked && sys.level > avgGear + 2;
        const lvlEl = document.getElementById('brief-sys-lvl');
        if (isLocked) {
          lvlEl.innerText = `🔒 Req Avg ${reqAvg}`;
          lvlEl.title = `Requires Avg Level ${reqAvg} Quantum Shield & Plasma Turrets (Yours: ${avgLabel})`;
          lvlEl.style.color = '#ff4d79';
          lvlEl.style.borderColor = '#ff0055';
        } else {
          lvlEl.innerText = `Lvl ${sys.level}${isHard ? ' ⚠️' : ''}`;
          lvlEl.title = `Your Avg Combat Gear: Lvl ${avgLabel} (Can engage up to +5 levels above avg)`;
          lvlEl.style.color = isHard ? '#f59e0b' : '#00ff88';
          lvlEl.style.borderColor = isHard ? '#f59e0b' : '#00ff88';
        }

        const engageBtn = document.getElementById('btn-engage-system');
        if (engageBtn) {
          engageBtn.style.opacity = isLocked ? '0.6' : '1';
          engageBtn.innerText = isLocked ? `🔒 AVG ${reqAvg}` : '⚔️ LAUNCH';
          engageBtn.title = isLocked
            ? `Upgrade Quantum Shield & Plasma Turrets to Avg Level ${reqAvg} (yours: ${avgLabel})`
            : `Launch 3D Battle in System #${sys.id}`;
        }

        const alreadyCleared = this.clearedSystems.has(sys.id);
        const killRate = sys.level >= 26 ? 2 : 1;
        document.getElementById('brief-sys-desc').innerText = alreadyCleared
          ? `✅ +${killRate} PGT/kill`
          : `+${sys.rewardPgt.toLocaleString()} PGT${sys.hasNft ? ' + 👑 NFT' : ''}`;
      }

      flyToSystem(id) {
        const sys = this.solarSystems.find(s => s.id === id);
        if (!sys) return;
        if (this.mode !== 'galaxy') this.switchMode('galaxy');
        this.selectedSystemId = sys.id;
        this.ship2D.targetX = sys.x;
        this.ship2D.targetY = sys.y;
        this.followShip2D = true;
        this.showSystemBriefing(sys);
        this.showToast(`🧭 Autopilot engaged to System #${sys.id}: ${sys.name} (X: ${sys.x}, Y: ${sys.y})`);
      }

      // --------------------------------------------------------------------------
      // 3B. PHASE 3: HIDDEN COORDINATE GIFTS + NW CORNER BREACH EASTER EGG
      // --------------------------------------------------------------------------
      clampGalaxyPos(nx, ny, curX, curY) {
        const B = this.galaxyBound || 10000;
        const VB = this.voidBound || 12200;
        const cx = typeof curX === 'number' ? curX : this.ship2D.x;
        const cy = typeof curY === 'number' ? curY : this.ship2D.y;
        // Secret Northwest Corner Breach: ships inside the NW corner (x <= -9720 && y <= -9720)
        // or already outside the ±10,000 rim can slip into Deep Void Space (-12,200 .. -9,600)
        const alreadyInVoid = cx < -B || cy < -B;
        const atNwBreach = (cx <= -9720 && cy <= -9720) && (nx <= -9650 && ny <= -9650);
        if (alreadyInVoid || atNwBreach) {
          // Inside Deep Void Space: allow movement in the NW void quadrant and re-entry through the breach
          const clampedX = Math.max(-VB, Math.min(B, nx));
          const clampedY = Math.max(-VB, Math.min(B, ny));
          // Prevent clipping back across the solid rim far from the NW corner
          if ((clampedX < -B || clampedY < -B) && !(clampedX <= -9600 && clampedY <= -9600)) {
            return {
              x: Math.max(-B, Math.min(B, clampedX)),
              y: Math.max(-B, Math.min(B, clampedY))
            };
          }
          return { x: clampedX, y: clampedY };
        }
        return {
          x: Math.max(-B, Math.min(B, nx)),
          y: Math.max(-B, Math.min(B, ny))
        };
      }

      _normalizeGiftEntry(item, claimedOverride = null) {
        if (!item || !item.id) return null;
        const isEgg = !!(item.is_easter_egg || item.isEasterEgg);
        const label = item.name || item.title || 'Galactic Cache';
        const claimed = claimedOverride !== null ? Boolean(claimedOverride) : Boolean(item.claimed);
        return {
          id: item.id,
          x: Number(item.x),
          y: Number(item.y),
          name: label,
          title: label,
          reward_pgt: Number(item.reward_pgt || (isEgg ? 1000 : 100)),
          is_easter_egg: isEgg,
          isEasterEgg: isEgg,
          claimed,
          claimed_at: item.claimed_at || null
        };
      }

      _mergeClaimedGifts(claimedList) {
        if (!Array.isArray(claimedList) || claimedList.length === 0) return;
        for (const raw of claimedList) {
          const normalized = this._normalizeGiftEntry(raw, true);
          if (!normalized) continue;
          const existing = this.hiddenGifts.find(g => g.id === normalized.id);
          if (existing) {
            existing.x = normalized.x;
            existing.y = normalized.y;
            existing.name = normalized.name;
            existing.title = normalized.title;
            existing.reward_pgt = normalized.reward_pgt;
            existing.is_easter_egg = normalized.is_easter_egg;
            existing.isEasterEgg = normalized.isEasterEgg;
            existing.claimed = true;
            existing.claimed_at = normalized.claimed_at || existing.claimed_at;
          } else {
            this.hiddenGifts.push(normalized);
          }
        }
        const stdClaimed = this.hiddenGifts.filter(g => g.claimed && !g.isEasterEgg && !g.is_easter_egg).length;
        if (stdClaimed > (this.giftClaimedCount ?? 0)) {
          this.giftClaimedCount = stdClaimed;
        }
        const total = this.giftTotalStandard ?? 10;
        this.giftRemainingCount = Math.max(0, total - (this.giftClaimedCount ?? 0));
      }

      _getGiftScanTheme(heat) {
        const radii = this.giftScanRadii || { lock: 260, hot: 1150, warm: 2900 };
        if (heat === 'locked') {
          return {
            stroke: '#fbbf24',
            strokeRgb: '251, 191, 36',
            fill: 'rgba(251, 191, 36, 0.08)',
            radius: radii.lock || 260,
            label: `🎁 SIGNAL LOCKED — ${radii.lock || 260}u`
          };
        }
        if (heat === 'hot') {
          return {
            stroke: '#ff4d79',
            strokeRgb: '255, 77, 121',
            fill: 'rgba(255, 77, 121, 0.065)',
            radius: radii.hot || 1150,
            label: `🔥 HOT SIGNAL — CACHE WITHIN ${(radii.hot || 1150).toLocaleString()}u`
          };
        }
        if (heat === 'warm') {
          return {
            stroke: '#f59e0b',
            strokeRgb: '245, 158, 11',
            fill: 'rgba(245, 158, 11, 0.045)',
            radius: radii.warm || 2900,
            label: `📡 WARM SIGNAL — CACHE WITHIN ${(radii.warm || 2900).toLocaleString()}u`
          };
        }
        return {
          stroke: '#38bdf8',
          strokeRgb: '56, 189, 248',
          fill: 'rgba(56, 189, 248, 0.018)',
          radius: radii.warm || 2900,
          label: `❄️ COLD — NO CACHE WITHIN ${(radii.warm || 2900).toLocaleString()}u`
        };
      }

      drawGiftScannerOverlay2D(ctx, zoom) {
        const z = Math.max(0.04, zoom || this.camZoom || 1);
        const now = Date.now();
        const remaining = (this._giftScanOverlayUntil || 0) - now;
        if (remaining <= 0 && !this._giftScanPulse) {
          if (this.giftScanHistory && this.giftScanHistory.length > 0) {
            this.giftScanHistory = [];
          }
          if (this.lastGiftScan) {
            this.lastGiftScan = null;
          }
          return;
        }
        const fade = remaining > 0 ? Math.min(1, remaining / 3000) : 0;
        const radii = this.giftScanRadii || { lock: 260, hot: 1150, warm: 2900 };
        const history = Array.isArray(this.giftScanHistory) ? this.giftScanHistory : [];

        // 1. Historical & Active Deep-Space Scanner Ping Rings (visual triangulation!)
        if (fade > 0) {
          for (let i = 0; i < history.length; i++) {
            const entry = history[i];
            if (!entry || !entry.radius) continue;
            const isLatest = i === history.length - 1;
            const theme = this._getGiftScanTheme(entry.heat);
            const alpha = (isLatest ? 0.82 : (i === history.length - 2 ? 0.34 : 0.20));

            ctx.save();
            ctx.globalAlpha = fade;
            if (isLatest) {
              ctx.fillStyle = theme.fill;
              ctx.beginPath();
              ctx.arc(entry.x, entry.y, entry.radius, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.strokeStyle = `rgba(${theme.strokeRgb}, ${alpha})`;
            ctx.lineWidth = (isLatest ? 2.2 : 1.4) / z;
            const dashUnit = Math.max(10, 14 / z);
            ctx.setLineDash(isLatest ? [dashUnit, dashUnit * 0.65] : [dashUnit * 0.7, dashUnit * 0.9]);
            if (isLatest) {
              ctx.lineDashOffset = -(now * 0.025) / z;
            }
            ctx.beginPath();
            ctx.arc(entry.x, entry.y, entry.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Origin crosshair marker so triangulation center is always clear
            const crossSz = Math.max(8, 10 / z);
            ctx.strokeStyle = `rgba(${theme.strokeRgb}, ${isLatest ? 0.7 : 0.35})`;
            ctx.lineWidth = 1.3 / z;
            ctx.beginPath();
            ctx.moveTo(entry.x - crossSz, entry.y); ctx.lineTo(entry.x + crossSz, entry.y);
            ctx.moveTo(entry.x, entry.y - crossSz); ctx.lineTo(entry.x, entry.y + crossSz);
            ctx.stroke();

            if (isLatest) {
              // Subtle inner 260u lock-range reference if signal is hot
              if (entry.heat === 'hot' && radii.lock < entry.radius) {
                ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
                ctx.lineWidth = 1.1 / z;
                ctx.setLineDash([5 / z, 7 / z]);
                ctx.beginPath();
                ctx.arc(entry.x, entry.y, radii.lock, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
              }

              // Zoom-adaptive pill label anchored cleanly above the top edge of the ring
              const fontSize = Math.max(10, Math.round(11 / z));
              const labelY = entry.y - entry.radius - Math.max(14, 14 / z);
              ctx.font = `800 ${fontSize}px sans-serif`;
              const textW = ctx.measureText(theme.label).width;
              const padX = Math.max(8, 8 / z);
              const padY = Math.max(4, 4 / z);
              const boxW = textW + padX * 2;
              const boxH = fontSize + padY * 2;

              ctx.fillStyle = 'rgba(6, 12, 28, 0.88)';
              ctx.strokeStyle = `rgba(${theme.strokeRgb}, 0.75)`;
              ctx.lineWidth = 1.2 / z;
              ctx.beginPath();
              if (ctx.roundRect) ctx.roundRect(entry.x - boxW / 2, labelY - boxH / 2, boxW, boxH, Math.max(5, 5 / z));
              else ctx.rect(entry.x - boxW / 2, labelY - boxH / 2, boxW, boxH);
              ctx.fill();
              ctx.stroke();

              ctx.fillStyle = theme.stroke;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(theme.label, entry.x, labelY + 0.5 / z);
            }
            ctx.restore();
          }
        }

        // 2. Expanding Sonar Pulse Animation on Manual Ping
        if (this._giftScanPulse) {
          const elapsed = now - this._giftScanPulse.startAt;
          const dur = this._giftScanPulse.duration || 1100;
          if (elapsed >= dur) {
            this._giftScanPulse = null;
          } else {
            const p = Math.max(0, Math.min(1, elapsed / dur));
            const eased = 1 - Math.pow(1 - p, 3);
            const pulseR = Math.max(20, this._giftScanPulse.maxRadius * eased);
            const theme = this._getGiftScanTheme(this._giftScanPulse.heat);
            ctx.save();
            ctx.strokeStyle = `rgba(${theme.strokeRgb}, ${(1 - p) * 0.75})`;
            ctx.lineWidth = Math.max(1.5, (3.2 * (1 - p)) / z);
            ctx.beginPath();
            ctx.arc(this._giftScanPulse.x, this._giftScanPulse.y, pulseR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        // 3. Live Ship Discovery / Lock-On Radius Ring (only visible while scanner overlay is active)
        if (fade > 0 && this.ship2D) {
          const curTheme = this._getGiftScanTheme(this.giftHint || this.giftScanHeat || 'cold');
          const shipRingAlpha = (this.giftHint === 'hot' || this.giftHint === 'locked') ? 0.42 : (this.giftHint === 'warm' ? 0.28 : 0.18);
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.strokeStyle = `rgba(${curTheme.strokeRgb}, ${shipRingAlpha})`;
          ctx.lineWidth = 1.3 / z;
          ctx.setLineDash([4 / z, 5 / z]);
          ctx.beginPath();
          ctx.arc(this.ship2D.x, this.ship2D.y, radii.lock || 260, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      drawHiddenGifts2D(ctx, zoom) {
        if (!Array.isArray(this.hiddenGifts) || this.hiddenGifts.length === 0) return;
        const z = Math.max(0.04, zoom || this.camZoom || 1);
        const now = Date.now();
        const scale = Math.max(0.85, 1.05 / Math.sqrt(z));

        for (const g of this.hiddenGifts) {
          if (!g || !Number.isFinite(Number(g.x)) || !Number.isFinite(Number(g.y))) continue;
          const isEgg = !!(g.isEasterEgg || g.is_easter_egg);
          const label = g.name || g.title || 'Galactic Cache';

          ctx.save();
          if (g.claimed) {
            // Discovered / Claimed Cache: always visible across the entire map!
            const r = (isEgg ? 16 : 13) * scale;
            ctx.fillStyle = isEgg ? 'rgba(168, 85, 247, 0.22)' : 'rgba(16, 185, 129, 0.20)';
            ctx.strokeStyle = isEgg ? '#c084fc' : '#34d399';
            ctx.lineWidth = 1.8 / z;
            ctx.beginPath();
            ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.font = `${Math.round(12 * scale)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(isEgg ? '👑' : '✅', g.x, g.y + 0.5);

            if (z >= 0.14) {
              const fontSize = Math.max(9, Math.round(10 * scale));
              ctx.font = `700 ${fontSize}px sans-serif`;
              ctx.fillStyle = isEgg ? '#e9d5ff' : '#6ee7b7';
              ctx.textBaseline = 'alphabetic';
              const rewardTag = z >= 0.28 && g.reward_pgt ? ` (+${Math.round(g.reward_pgt)} PGT)` : '';
              ctx.fillText(`✅ ${label}${rewardTag}`, g.x, g.y - r - 6 * scale);
            }
          } else {
            // Revealed Unclaimed Cache (within lock range during session)
            const pulse = Math.sin(now / 180) * 3;
            const r = ((isEgg ? 22 : 17) + pulse) * scale;
            ctx.strokeStyle = isEgg ? '#c084fc' : '#ffd700';
            ctx.fillStyle = isEgg ? 'rgba(192, 132, 252, 0.32)' : 'rgba(255, 215, 0, 0.28)';
            ctx.lineWidth = (isEgg ? 2.8 : 2.2) / z;
            ctx.beginPath();
            ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.font = `${Math.round(15 * scale)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(isEgg ? '👑' : '🎁', g.x, g.y + 1);

            ctx.font = `bold ${Math.max(10, Math.round(11 * scale))}px sans-serif`;
            ctx.fillStyle = isEgg ? '#fde047' : '#ffd700';
            ctx.textBaseline = 'alphabetic';
            ctx.fillText(`${isEgg ? '👑' : '🎁'} ${label} — CLICK TO CLAIM!`, g.x, g.y - r - 7 * scale);
          }
          ctx.restore();
        }
      }

      _updateGiftScanBadge(heat, claimedCount, totalStandard) {
        const badge = document.getElementById('gift-scan-badge');
        const btn = document.getElementById('btn-gift-scan');
        if (!badge) return;
        const claimed = typeof claimedCount === 'number' ? claimedCount : (this.giftClaimedCount ?? 0);
        const total = typeof totalStandard === 'number' ? totalStandard : (this.giftTotalStandard ?? 10);
        const progress = `${claimed}/${total}`;
        const radii = this.giftScanRadii || { lock: 260, hot: 1150, warm: 2900 };
        if (heat === 'locked') {
          badge.style.display = 'inline-flex';
          badge.style.color = '#fbbf24';
          badge.innerText = `🎁 FOUND!`;
        } else if (heat === 'hot') {
          badge.style.display = 'inline-flex';
          badge.style.color = '#ff4d79';
          badge.innerText = `🔥 HOT ${progress}`;
        } else if (heat === 'warm') {
          badge.style.display = 'inline-flex';
          badge.style.color = '#f59e0b';
          badge.innerText = `WARM ${progress}`;
        } else {
          badge.style.display = 'inline-flex';
          badge.style.color = '#67e8f9';
          badge.innerText = `❄️ ${progress}`;
        }
        if (btn) {
          const statusLine = heat === 'locked'
            ? `Current: 🎁 SIGNAL LOCKED within ${radii.lock}u`
            : (heat === 'hot'
              ? `Current: 🔥 HOT within ${radii.hot.toLocaleString()}u`
              : (heat === 'warm'
                ? `Current: 📡 WARM within ${radii.warm.toLocaleString()}u`
                : `Current: ❄️ COLD (clear within ${radii.warm.toLocaleString()}u)`));
          btn.title = `Deep-Space Cache Scanner (${progress} Discovered)\n${statusLine}\n• ❄️ COLD: >${radii.warm.toLocaleString()}u away\n• 📡 WARM: within ${radii.warm.toLocaleString()}u ring\n• 🔥 HOT: within ${radii.hot.toLocaleString()}u ring\n• 🎁 LOCKED: within ${radii.lock}u ring (reveals on map!)\nDiscovered caches remain visible with ✅ on map & radar.`;
        }
      }

      async scanForGalacticGifts(isManual = false) {
        if (this._giftScanInFlight) return;
        const { sb, pid } = this._getSupabaseAndPlayerId();
        if (!sb || !pid) {
          if (isManual) this.showToast('⚠️ Sign in to scan for Galactic Caches!');
          return;
        }
        const now = Date.now();
        if (isManual && now - this._lastGiftPingAt < 1600) {
          if (Array.isArray(this.giftScanHistory) && this.giftScanHistory.length > 0) {
            this._giftScanOverlayUntil = now + 25000;
          }
          const wait = Math.ceil((1600 - (now - this._lastGiftPingAt)) / 1000);
          this.showToast(`📡 Deep-Space Scanner recharging (${wait}s)...`);
          return;
        }

        if (!(await this._hasAuthenticatedSession(sb, pid))) {
          if (isManual) this.showToast('⚠️ Connect your account to scan for Galactic Caches.');
          return;
        }

        const pingX = Math.round(this.ship2D.x);
        const pingY = Math.round(this.ship2D.y);
        this._giftScanInFlight = true;
        this._lastGiftPingAt = Date.now();
        this._lastGiftPingX = pingX;
        this._lastGiftPingY = pingY;

        const badge = document.getElementById('gift-scan-badge');
        const prevBadgeText = badge ? badge.innerText : '';
        if (badge && isManual) badge.innerText = 'SCAN...';

        try {
          const { data, error } = await sb.rpc('ping_galactic_coordinates', {
            p_player_id: pid,
            p_x: pingX,
            p_y: pingY
          });
          if (error) {
            if (badge && isManual) badge.innerText = prevBadgeText || '❄️ 0/10';
            if (isManual) this.showToast('⚠️ Scanner offline: ' + (error.message || 'RPC error'));
            return;
          }
          if (!data || data.success === false) {
            if (badge && isManual) badge.innerText = prevBadgeText || '❄️ 0/10';
            if (isManual) this.showToast('⚠️ ' + (data?.error || 'Scanner error'));
            return;
          }
          if (data.rate_limited) {
            if (badge && isManual) badge.innerText = prevBadgeText || '❄️ 0/10';
            if (isManual) this.showToast('📡 Scanner cooling down — try again in 2s.');
            return;
          }

          if (typeof data.lock_radius === 'number' || typeof data.hot_radius === 'number' || typeof data.warm_radius === 'number') {
            this.giftScanRadii = {
              lock: Number(data.lock_radius || 260),
              hot: Number(data.hot_radius || 1150),
              warm: Number(data.warm_radius || 2900)
            };
          }

          if (Array.isArray(data.claimed_gifts)) {
            this._mergeClaimedGifts(data.claimed_gifts);
          }

          const claimedCount = typeof data.claimed_count === 'number' ? data.claimed_count : (this.giftClaimedCount ?? 0);
          const totalStandard = typeof data.total_standard === 'number' ? data.total_standard : (this.giftTotalStandard ?? 10);
          this.giftClaimedCount = claimedCount;
          this.giftTotalStandard = totalStandard;
          this.giftRemainingCount = Math.max(0, totalStandard - claimedCount);
          const heat = data.heat || 'cold';
          this.giftScanHeat = heat;
          this.giftHint = heat;

          if (isManual) {
            const theme = this._getGiftScanTheme(heat);
            const scanEntry = {
              x: pingX,
              y: pingY,
              heat,
              radius: theme.radius,
              at: Date.now()
            };
            this.lastGiftScan = scanEntry;
            this._giftScanOverlayUntil = Date.now() + 25000;
            this._giftScanPulse = {
              x: pingX,
              y: pingY,
              maxRadius: theme.radius,
              heat,
              startAt: Date.now(),
              duration: 1100
            };
            if (!Array.isArray(this.giftScanHistory)) this.giftScanHistory = [];
            const prevEntry = this.giftScanHistory[this.giftScanHistory.length - 1];
            if (prevEntry && Math.hypot(prevEntry.x - pingX, prevEntry.y - pingY) < 40) {
              this.giftScanHistory[this.giftScanHistory.length - 1] = scanEntry;
            } else {
              this.giftScanHistory.push(scanEntry);
              if (this.giftScanHistory.length > 3) this.giftScanHistory.shift();
            }
          }

          let newlyRevealed = null;
          if (data.locked_gift && data.locked_gift.id) {
            const normalized = this._normalizeGiftEntry(data.locked_gift, false);
            if (normalized) {
              const existing = this.hiddenGifts.find(g => g.id === normalized.id);
              if (existing) {
                existing.name = normalized.name;
                existing.title = normalized.title;
                existing.is_easter_egg = normalized.is_easter_egg;
                existing.isEasterEgg = normalized.isEasterEgg;
              } else {
                newlyRevealed = normalized;
                this.hiddenGifts.push(newlyRevealed);
              }
            }
          }

          this._updateGiftScanBadge(heat, claimedCount, totalStandard);

          if (newlyRevealed) {
            if (newlyRevealed.is_easter_egg) {
              this.showToast(`👑 ANOMALY LOCKED! ${newlyRevealed.title} detected — click the 👑 cache to claim +1,000 PGT!`);
            } else {
              this.showToast(`🎁 SIGNAL LOCKED! ${newlyRevealed.title} revealed on map — click the 🎁 to claim!`);
            }
          } else if (isManual) {
            const radii = this.giftScanRadii || { lock: 260, hot: 1150, warm: 2900 };
            if (heat === 'locked') {
              this.showToast(`🎁 Hidden Cache locked within ${radii.lock}u! Click the glowing 🎁 on the map to claim.`);
            } else if (heat === 'hot') {
              this.showToast(`🔥 HOT SIGNAL! Search inside the red ${radii.hot.toLocaleString()}u circle around (${pingX}, ${pingY})!`);
            } else if (heat === 'warm') {
              this.showToast(`📡 WARM SIGNAL! Search inside the amber ${radii.warm.toLocaleString()}u circle around (${pingX}, ${pingY})!`);
            } else {
              this.showToast(`❄️ Cold sector — no cache inside the ${radii.warm.toLocaleString()}u ring (${this.giftRemainingCount} of ${totalStandard} remaining).`);
            }
          }
        } catch (err) {
          console.warn('[PolySpaceGalaxy] scanForGalacticGifts error:', err);
          if (badge && isManual) badge.innerText = prevBadgeText || '❄️ 0/10';
          if (isManual) this.showToast('⚠️ Scanner interference — please retry.');
        } finally {
          this._giftScanInFlight = false;
        }
      }

      async claimGalacticGift(g) {
        if (!g || g.claimed || this._giftClaimInFlight) return;
        const { sb, pid } = this._getSupabaseAndPlayerId();
        if (!sb || !pid) {
          this.showToast('⚠️ Sign in to claim Galactic Caches!');
          return;
        }
        this._giftClaimInFlight = true;
        try {
          const { data, error } = await sb.rpc('claim_polyspace_coordinate_gift', {
            p_player_id: pid,
            p_gift_id: g.id,
            p_x: Math.round(this.ship2D.x),
            p_y: Math.round(this.ship2D.y)
          });
          if (error) {
            this.showToast('⚠️ Claim failed: ' + (error.message || 'Server error'));
            return;
          }
          if (!data || (!data.success && !data.ok)) {
            const msg = data?.error || 'Unable to claim cache.';
            if (msg.toLowerCase().includes('already claimed')) g.claimed = true;
            this.showToast(`⚠️ ${msg}`);
            return;
          }
          g.claimed = true;
          const reward = Number(data.reward_pgt || g.reward_pgt || 0);
          const giftName = data.gift_name || g.name || g.title || 'HIDDEN CACHE';
          g.reward_pgt = reward;
          g.name = giftName;
          g.title = giftName;
          g.claimed_at = new Date().toISOString();
          this.giftScanHistory = [];
          this.lastGiftScan = null;
          this._giftScanOverlayUntil = 0;
          if (!g.is_easter_egg && !g.isEasterEgg) {
            this.giftClaimedCount = (this.giftClaimedCount ?? 0) + 1;
            const total = this.giftTotalStandard ?? 10;
            this.giftRemainingCount = Math.max(0, total - this.giftClaimedCount);
            this._updateGiftScanBadge('cold', this.giftClaimedCount, total);
          }
          setTimeout(() => { if (!this.paused) this.scanForGalacticGifts(false); }, 1700);
          if (typeof data.new_balance === 'number') {
            if (window.appState && window.appState.state) {
              window.appState.state.balance_pgt = data.new_balance;
              window.appState.state.balancePgt = data.new_balance;
            }
            if (window.PolyState) {
              window.PolyState.balancePgt = data.new_balance;
              window.PolyState.balance_pgt = data.new_balance;
            }
            if (typeof window.updateHeaderBalance === 'function') window.updateHeaderBalance();
          }
          if (typeof this._updateGalaxyPgtHud === 'function') {
            this._updateGalaxyPgtHud();
          }
          const stName = ((window.appState && window.appState.state && window.appState.state.username) || (pid ? pid.slice(0, 8) : 'Pilot'));
          if (g.is_easter_egg || data.is_easter_egg) {
            this.showToast(`👑 BEYOND-THE-RIM VAULT UNLOCKED! +${reward.toLocaleString()} PGT credited!`, 6000);
            this.broadcastGalaxyActivity('gift', `👑 ${stName} unlocked a Beyond-the-Rim Vault (+${reward.toLocaleString()} PGT)!`, { x: g.x, y: g.y }, '#ffd700');
          } else {
            this.showToast(`🎁 ${giftName} CLAIMED! +${reward.toLocaleString()} PGT credited!`, 4500);
            this.broadcastGalaxyActivity('gift', `🎁 ${stName} found ${giftName} (+${reward.toLocaleString()} PGT)`, { x: g.x, y: g.y }, '#fde047');
          }
        } catch (err) {
          console.warn('[PolySpaceGalaxy] claimGalacticGift error:', err);
          this.showToast('⚠️ Claim request failed — please retry.');
        } finally {
          this._giftClaimInFlight = false;
        }
      }

      flyToGiftHint() {
        this.scanForGalacticGifts(true);
      }

      flyToInputCoords() {
        const gx = parseInt(document.getElementById('input-gx').value, 10);
        const gy = parseInt(document.getElementById('input-gy').value, 10);
        const B = this.galaxyBound;
        if (isNaN(gx) || isNaN(gy)) {
          this.showToast(`⚠️ Enter X and Y coordinates (-${B} to +${B}) first!`);
          return;
        }
        const clamped = this.clampGalaxyPos(gx, gy, this.ship2D.x, this.ship2D.y);
        this.ship2D.targetX = clamped.x;
        this.ship2D.targetY = clamped.y;
        this.followShip2D = true;
        this.showToast(`🚀 Autopilot engaged to X: ${this.ship2D.targetX}, Y: ${this.ship2D.targetY}`);
      }

      shareLocation() {
        const x = Math.round(this.ship2D.x);
        const y = Math.round(this.ship2D.y);
        const shareStr = `🛸 Meet me in PolySpace Milky Way at coordinates [X: ${x >= 0 ? '+' + x : x}, Y: ${y >= 0 ? '+' + y : y}]! https://polygongaming.io/?tab=space&gx=${x}&gy=${y}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareStr).catch(() => {});
        }
        this.showToast(`📋 Copied to clipboard: "${shareStr}"`);
      }

      toggleShortcutsDrawer(autoCloseMs = 2800) {
        const dock = document.getElementById('psg-left-shortcuts');
        if (!dock) return;
        if (this._shortcutsDrawerTimer) {
          clearTimeout(this._shortcutsDrawerTimer);
          this._shortcutsDrawerTimer = null;
        }
        const willOpen = !dock.classList.contains('psg-drawer-open');
        if (willOpen) {
          dock.classList.add('psg-drawer-open');
          this._shortcutsDrawerTimer = setTimeout(() => {
            this.closeShortcutsDrawer();
          }, Math.max(1000, Number(autoCloseMs) || 2800));
        } else {
          dock.classList.remove('psg-drawer-open');
        }
      }

      closeShortcutsDrawer() {
        if (this._shortcutsDrawerTimer) {
          clearTimeout(this._shortcutsDrawerTimer);
          this._shortcutsDrawerTimer = null;
        }
        const dock = document.getElementById('psg-left-shortcuts');
        if (dock) dock.classList.remove('psg-drawer-open');
      }

      centerOnShip() {
        this.followShip2D = true;
      }

      flyToNearestPilot() {
        if (!this.otherPilots || this.otherPilots.length === 0) return;
        if (this.mode !== 'galaxy') this.switchMode('galaxy');
        let best = this.otherPilots[0];
        let bestD = Infinity;
        for (const pl of this.otherPilots) {
          const d = Math.hypot(pl.x - this.ship2D.x, pl.y - this.ship2D.y);
          if (d < bestD) { bestD = d; best = pl; }
        }
        this.ship2D.targetX = Math.round(best.x);
        this.ship2D.targetY = Math.round(best.y);
        this.followShip2D = true;
        this.showPilotHailCard(best);
        this.showToast(`📡 Hailing pilot ${best.name} (${Math.round(bestD)}u away)...`);
      }

      showPilotHailCard(pilot) {
        this.selectedPilot = pilot;
        const sysCard = document.getElementById('system-briefing-card');
        if (sysCard) sysCard.style.display = 'none';
        const bossCard = document.getElementById('boss-raid-card');
        if (bossCard) bossCard.style.display = 'none';
        const card = document.getElementById('pilot-hail-card');
        if (!card) return;
        card.style.display = 'block';
        document.getElementById('hail-pilot-name').innerText = this._isPilotAfk(pilot)
          ? `💤 ${pilot.name} (AFK)`
          : `🛸 ${pilot.name}`;
        const rar = document.getElementById('hail-pilot-rarity');
        rar.innerText = pilot.rarity.toUpperCase();
        rar.style.color = pilot.color;
        rar.style.borderColor = pilot.color;
        document.getElementById('hail-pilot-stats').innerText = `🛡️${pilot.shield} ☄️${pilot.turret}`;
      }

      openMyShipStatsModal(tab = 'stats') {
        this._homePlanetTab = tab || this._homePlanetTab || 'stats';
        let modal = document.getElementById('my-ship-stats-modal');
        if (!modal) {
          modal = document.createElement('div');
          modal.id = 'my-ship-stats-modal';
          modal.style.cssText = 'position:fixed; inset:0; background:rgba(2,6,18,0.82); backdrop-filter:blur(6px); z-index:100000025; display:none; align-items:center; justify-content:center; padding:12px;';
          modal.addEventListener('click', (e) => {
            if (e.target === modal) this.closeMyShipStatsModal();
          });
          modal.innerHTML = `
            <div style="width:min(540px, 95vw); max-height:90vh; overflow-y:auto; background:linear-gradient(160deg, rgba(10,18,40,0.98), rgba(4,9,24,0.98)); border:1px solid rgba(52,211,153,0.45); border-radius:14px; padding:16px; color:#f8fafc; box-shadow:0 0 36px rgba(16,185,129,0.22);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px;">
                <div>
                  <div style="font-size:0.66rem; font-weight:900; color:#34d399; letter-spacing:1px; text-transform:uppercase;">🌍 TERRA COMMAND • HOME PLANET</div>
                  <h3 id="my-ship-stats-title" style="margin:2px 0 0 0; font-size:1.05rem; color:#fff;">🛸 Pilot Flagship Stats</h3>
                </div>
                <button type="button" onclick="window.PolySpaceGalaxy.instance.closeMyShipStatsModal()" style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:8px; padding:4px 10px; font-weight:800; cursor:pointer;">✕</button>
              </div>
              <div id="home-planet-tabs" style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:12px;"></div>
              <div id="my-ship-stats-body"></div>
            </div>
          `;
          document.body.appendChild(modal);
        }

        const activeTab = this._homePlanetTab;
        const tabsEl = document.getElementById('home-planet-tabs');
        if (tabsEl) {
          const isStats = activeTab === 'stats';
          tabsEl.innerHTML = `
            <button type="button" onclick="window.PolySpaceGalaxy.instance.openMyShipStatsModal('stats')" style="padding:7px 10px; border-radius:8px; font-size:0.76rem; font-weight:800; cursor:pointer; border:1px solid ${isStats ? '#34d399' : 'rgba(255,255,255,0.14)'}; background:${isStats ? 'rgba(16,185,129,0.22)' : 'rgba(15,23,42,0.7)'}; color:${isStats ? '#34d399' : '#94a3b8'};">📊 My Stats</button>
            <button type="button" onclick="window.PolySpaceGalaxy.instance.openMyShipStatsModal('codex')" style="padding:7px 10px; border-radius:8px; font-size:0.76rem; font-weight:800; cursor:pointer; border:1px solid ${!isStats ? '#c084fc' : 'rgba(255,255,255,0.14)'}; background:${!isStats ? 'rgba(192,132,252,0.22)' : 'rgba(15,23,42,0.7)'}; color:${!isStats ? '#c084fc' : '#94a3b8'};">👾 Enemy Ship Codex</button>
          `;
        }

        this.updateUpgrades();
        const ps = (window.polySpace && window.polySpace.state) ? window.polySpace.state : {};
        const st = (window.appState && window.appState.state) || {};
        const username = st.username || 'Pilot';
        const rarity = this.getShipRarityBonuses ? this.getShipRarityBonuses() : { label: 'Pilot', color: '#94a3b8', pct: 0 };
        const equippedShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
          ? window.polySpace.getEquippedStarshipMultiplier() : null;
        const shipName = (equippedShip && equippedShip.ship && (equippedShip.ship.name || `Starship #${equippedShip.ship.tokenId || ''}`)) || 'Standard Starfighter';
        const titleEl = document.getElementById('my-ship-stats-title');
        if (titleEl) titleEl.innerText = `🛸 ${username} • ${shipName}`;

        const bodyEl = document.getElementById('my-ship-stats-body');
        if (bodyEl && activeTab === 'codex') {
          const clearedCount = this.clearedSystems ? this.clearedSystems.size : 0;
          const totalKills = Number(this.totalKills || 0);
          const hasCombat = totalKills > 0 || clearedCount > 0;
          const hasClearedTheme = (themeKey) => {
            if (!this.clearedSystems || this.clearedSystems.size === 0) return false;
            for (const sid of this.clearedSystems) {
              if (sid === 50 && themeKey === 'final') return true;
              const mod = (sid - 1) % 4;
              if (themeKey === 'belt' && mod === 0) return true;
              if (themeKey === 'nebula' && mod === 1) return true;
              if (themeKey === 'corona' && mod === 2) return true;
              if (themeKey === 'rift' && mod === 3) return true;
            }
            return false;
          };

          const codexKills = this._getCodexKillsMap();
          const combatShips = [
            { key: 'scout_interceptor', icon: '🚀', name: 'Scout Interceptor', tag: 'Wave 1 • All Sectors', color: '#ff0055', stats: 'HP 1.0× · DMG 1.0× · Fast', desc: 'Agile frontline fighter that conducts sweeping laser attack passes.', seen: hasCombat || (codexKills.scout_interceptor || 0) > 0, kills: codexKills.scout_interceptor || 0, mesh: { isBoss: false, isSingularityBoss: false, bossType: null, archetype: 'fighter', color: '#ff0055', radius: 66 } },
            { key: 'heavy_raider', icon: '⚔️', name: 'Heavy Raider', tag: 'Wave 2 • All Sectors', color: '#f59e0b', stats: 'HP 1.25× · DMG 1.1× · Medium', desc: 'Reinforced assault hull with heavier armor and sustained burst fire.', seen: hasCombat || (codexKills.heavy_raider || 0) > 0, kills: codexKills.heavy_raider || 0, mesh: { isBoss: false, isSingularityBoss: false, bossType: null, archetype: 'fighter', color: '#f59e0b', radius: 68 } },
            { key: 'swarm', icon: '⚡', name: 'Swarm Drone / Nebula Swarm', tag: 'Waves 1–2 • Ion Nebula & All', color: '#34d399', stats: 'HP 0.56× · DMG 0.72× · Very Fast', desc: 'High-speed flanking pack; Ion Nebula sectors unleash 7–16 ship swarms.', seen: hasCombat || (codexKills.swarm || 0) > 0, kills: codexKills.swarm || 0, mesh: { isBoss: false, isSingularityBoss: false, bossType: null, archetype: 'swarm', color: '#34d399', radius: 58 } },
            { key: 'sniper', icon: '🎯', name: 'Sniper Frigate', tag: 'Waves 1–2 • Solar Corona & All', color: '#f43f5e', stats: 'HP 0.95× · DMG 1.45× · Long Range', desc: 'Holds distance to charge a high-damage railgun beam. Strafe when locked!', seen: hasCombat || (codexKills.sniper || 0) > 0, kills: codexKills.sniper || 0, mesh: { isBoss: false, isSingularityBoss: false, bossType: null, archetype: 'sniper', color: '#f43f5e', radius: 66 } },
            { key: 'shielded', icon: '🛡️', name: 'Shield Cruiser', tag: 'Waves 1–2 • Deep Void & All', color: '#38bdf8', stats: 'HP 1.05× · Shield +65% · Medium', desc: 'Protected by an energy barrier that must be depleted before hull damage.', seen: hasCombat || (codexKills.shielded || 0) > 0, kills: codexKills.shielded || 0, mesh: { isBoss: false, isSingularityBoss: false, bossType: null, archetype: 'shielded', color: '#38bdf8', radius: 68, hasShield: true } },
            { key: 'missile', icon: '🚀', name: 'Missile Gunship', tag: 'Waves 1–2 • All Sectors', color: '#f97316', stats: 'HP 1.15× · DMG 1.15× · Ordnance', desc: 'Fires tracking plasma missiles; shoot them down or boost laterally.', seen: hasCombat || (codexKills.missile || 0) > 0, kills: codexKills.missile || 0, mesh: { isBoss: false, isSingularityBoss: false, bossType: null, archetype: 'missile', color: '#f97316', radius: 68 } }
          ];

          const bossShips = [
            { key: 'boss_carrier', icon: '👑', name: 'Carrier Mothership', tag: 'Wave 3 Boss • Asteroid Belt', color: '#f59e0b', stats: 'HP 4.2× · Shield 0.9× · Spawner', desc: 'Heavily armored twin-bay mothership that deploys Swarm Drone escorts.', seen: hasClearedTheme('belt') || clearedCount >= 1 || (codexKills.boss_carrier || 0) > 0, kills: codexKills.boss_carrier || 0, mesh: { isBoss: true, isSingularityBoss: false, bossType: 'carrier', archetype: 'boss', color: '#f59e0b', radius: 58, hasShield: true } },
            { key: 'boss_twins', icon: '⚡', name: 'Twin Phantom Aces (Alpha & Omega)', tag: 'Wave 3 Bosses • Ion Nebula', color: '#e879f9', stats: '2× Bosses · HP 2.7× ea · Fast', desc: 'Dual forward-swept interceptors that flank simultaneously at high speed.', seen: hasClearedTheme('nebula') || clearedCount >= 2 || (codexKills.boss_twins || 0) > 0, kills: codexKills.boss_twins || 0, mesh: { isBoss: true, isSingularityBoss: false, bossType: 'twins', archetype: 'boss', color: '#e879f9', radius: 60 } },
            { key: 'boss_siege', icon: '☀️', name: 'Solar Siege Dreadnought', tag: 'Wave 3 Boss • Solar Corona', color: '#fb923c', stats: 'HP 4.4× · DMG 1.45× · Nova', desc: 'Artillery flagship unleashing frequent Plasma Novas and heavy volleys.', seen: hasClearedTheme('corona') || clearedCount >= 3 || (codexKills.boss_siege || 0) > 0, kills: codexKills.boss_siege || 0, mesh: { isBoss: true, isSingularityBoss: false, bossType: 'siege', archetype: 'boss', color: '#fb923c', radius: 62 } },
            { key: 'boss_juggernaut', icon: '💠', name: 'Void Juggernaut', tag: 'Wave 3 Boss • Deep Void Rift', color: '#00f0ff', stats: 'HP 3.5× · Shield 2.2× · Regen', desc: 'Octahedral fortress with massive regenerating energy shields.', seen: hasClearedTheme('rift') || clearedCount >= 4 || (codexKills.boss_juggernaut || 0) > 0, kills: codexKills.boss_juggernaut || 0, mesh: { isBoss: true, isSingularityBoss: false, bossType: 'juggernaut', archetype: 'boss', color: '#00f0ff', radius: 66, hasShield: true } },
            { key: 'boss_singularity', icon: '👑', name: 'Singularity Leviathan Mothership', tag: 'System #50 Final Boss', color: '#ffd700', stats: 'HP 5.4× · Shield 1.6× · Phase 2', desc: 'Colossal Imperial flagship with Phase 2 overdrive, drone bays & 50,000 PGT bounty.', seen: hasClearedTheme('final') || (codexKills.boss_singularity || 0) > 0, kills: codexKills.boss_singularity || 0, mesh: { isBoss: true, isSingularityBoss: true, bossType: 'carrier', archetype: 'boss', color: '#ffd700', radius: 50, hasShield: true } }
          ];

          const allShips = [...combatShips, ...bossShips];
          this._codexShips = allShips;
          if (this._codexSelectedIdx === undefined || this._codexSelectedIdx < 0 || this._codexSelectedIdx >= allShips.length) {
            this._codexSelectedIdx = 0;
          }
          const selShip = allShips[this._codexSelectedIdx];

          const renderCard = (s, idx) => {
            const isSel = idx === this._codexSelectedIdx;
            return `
              <div onclick="window.PolySpaceGalaxy.instance.selectCodexShip(${idx})" style="background:${isSel ? 'rgba(30,41,59,0.96)' : 'rgba(15,23,42,0.82)'}; border:1px solid ${isSel ? s.color : (s.seen ? s.color + '44' : 'rgba(255,255,255,0.08)')}; box-shadow:${isSel ? `0 0 14px ${s.color}33` : 'none'}; border-radius:9px; padding:7px 10px; display:flex; flex-direction:column; gap:2px; cursor:pointer; transition:border-color 0.15s;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                  <span style="font-size:0.78rem; font-weight:800; color:${s.color};">${s.icon} ${s.name}</span>
                  <div style="display:flex; align-items:center; gap:4px;">
                    ${s.kills > 0 ? `<span style="font-size:0.6rem; font-weight:800; padding:2px 6px; border-radius:999px; background:rgba(255,77,121,0.16); color:#ff4d79;">💥 ${s.kills.toLocaleString()}</span>` : ''}
                    <span style="font-size:0.6rem; font-weight:800; padding:2px 6px; border-radius:999px; background:${s.seen ? 'rgba(16,185,129,0.16)' : 'rgba(148,163,184,0.14)'}; color:${s.seen ? '#34d399' : '#94a3b8'};">${s.seen ? '✓ Encountered' : 'Uncharted'}</span>
                  </div>
                </div>
                <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:4px; font-size:0.65rem; color:#94a3b8;">
                  <span>${s.tag}</span>
                  <span style="color:#cbd5e1; font-family:monospace;">${s.stats}</span>
                </div>
              </div>
            `;
          };

          const totalSeen = allShips.filter(x => x.seen).length;
          bodyEl.innerHTML = `
            <div style="position:relative; background:radial-gradient(circle at 50% 45%, rgba(16,32,68,0.95), rgba(3,7,18,0.98)); border:1px solid ${selShip.color}66; border-radius:12px; overflow:hidden; margin-bottom:10px;">
              <canvas id="codex-3d-canvas" width="500" height="210" style="display:block; width:100%; height:200px; cursor:grab; touch-action:none;"></canvas>
              <div style="position:absolute; top:8px; left:10px; font-size:0.64rem; font-weight:800; color:#94a3b8; background:rgba(2,6,18,0.7); padding:3px 7px; border-radius:6px; pointer-events:none;">🔄 Drag to Rotate 3D</div>
              <div style="position:absolute; top:8px; right:10px; font-size:0.64rem; font-weight:800; color:#34d399; background:rgba(2,6,18,0.7); padding:3px 7px; border-radius:6px; pointer-events:none;">📖 ${totalSeen} / ${allShips.length} Logged</div>
              <div id="codex-3d-caption" style="padding:8px 11px; background:rgba(2,6,18,0.78); border-top:1px solid rgba(255,255,255,0.08);">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:2px;">
                  <strong style="font-size:0.86rem; color:${selShip.color};">${selShip.icon} ${selShip.name}${selShip.kills > 0 ? ` <span style="color:#ff4d79; font-size:0.72rem;">(💥 ${selShip.kills.toLocaleString()} kills)</span>` : ''}</strong>
                  <span style="font-size:0.66rem; font-family:monospace; color:#cbd5e1;">${selShip.stats}</span>
                </div>
                <div style="font-size:0.71rem; color:#cbd5e1; line-height:1.35;">${selShip.desc}</div>
              </div>
            </div>
            <div style="font-size:0.67rem; font-weight:900; color:#38bdf8; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:5px;">🚀 Combat Vessels (Waves 1–2) — Click to Inspect 3D</div>
            <div style="display:flex; flex-direction:column; gap:5px; margin-bottom:10px;">
              ${combatShips.map((s, i) => renderCard(s, i)).join('')}
            </div>
            <div style="font-size:0.67rem; font-weight:900; color:#ffd700; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:5px;">👑 Sector Bosses (Wave 3) — Click to Inspect 3D</div>
            <div style="display:flex; flex-direction:column; gap:5px;">
              ${bossShips.map((s, i) => renderCard(s, combatShips.length + i)).join('')}
            </div>
          `;
          modal.style.display = 'flex';
          this._startCodex3D(selShip);
          return;
        }

        this._stopCodex3D();

        if (window.polySpace && typeof window.polySpace.calculateFleetPower === 'function') {
          window.polySpace.calculateFleetPower();
        }
        const fleetPower = Math.round(Number(ps.fleetPower || 0));
        const maxSlots = Math.min(5, 3 + Math.floor((this.warpLevel || 1) / 10));
        const activeExps = Array.isArray(ps.expeditions) ? ps.expeditions.length : 0;
        const clearedCount = this.clearedSystems ? this.clearedSystems.size : 0;
        const aceRank = typeof this.getPilotRank === 'function'
          ? this.getPilotRank(this.combatXpAllTime || 0)
          : { title: 'Pilot', color: '#38bdf8' };

        const w = Number(this.duelWins || 0);
        const l = Number(this.duelLosses || 0);
        const d = Number(this.duelDraws || 0);
        const duelTotal = w + l + d;
        const winPct = duelTotal > 0 ? Math.round((w / duelTotal) * 100) : 0;

        const iron = Math.floor(Number(ps.iron || 0));
        const tit = Math.floor(Number(ps.titanium || 0));
        const quant = Math.floor(Number(ps.quantum || 0));
        const pgtOre = Math.floor(Number(ps.pgtOre || 0));
        const balPgt = Number(st.balancePgt || 0);

        if (bodyEl) {
          bodyEl.innerHTML = `
            <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px; background:rgba(0,240,255,0.07); border:1px solid rgba(0,240,255,0.22); border-radius:9px; padding:8px 10px; margin-bottom:10px; font-size:0.74rem;">
              <span><strong style="color:${rarity.color};">✨ ${this._escapeHtml(rarity.label)}</strong>${rarity.pct > 0 ? ` (+${rarity.pct}% 3D Stats)` : ''}</span>
              <span>Rank: <strong style="color:${aceRank.color || '#ffd700'};">${this._escapeHtml(aceRank.title || 'Pilot')}</strong></span>
              <span>⚡ Fleet Power: <strong style="color:#00ff88;">${fleetPower.toLocaleString()}</strong></span>
            </div>

            <div style="font-size:0.68rem; font-weight:900; color:#38bdf8; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:5px;">🛠️ Ship Modules &amp; Fleet</div>
            <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:6px; margin-bottom:10px; text-align:center;">
              <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
                <div style="font-size:0.64rem; color:#94a3b8;">🛡️ Shield</div>
                <strong style="font-size:0.9rem; color:#38bdf8;">Lv.${this.shieldLevel}</strong>
              </div>
              <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
                <div style="font-size:0.64rem; color:#94a3b8;">☄️ Turrets</div>
                <strong style="font-size:0.9rem; color:#f97316;">Lv.${this.turretLevel}</strong>
              </div>
              <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
                <div style="font-size:0.64rem; color:#94a3b8;">⚡ Warp</div>
                <strong style="font-size:0.9rem; color:#c084fc;">Lv.${this.warpLevel}</strong>
              </div>
              <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
                <div style="font-size:0.64rem; color:#94a3b8;">🚀 Fleet</div>
                <strong style="font-size:0.9rem; color:#00ff88;">${activeExps}/${maxSlots}</strong>
              </div>
            </div>

            <div style="font-size:0.68rem; font-weight:900; color:#c084fc; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:5px;">⚔️ 3D Combat &amp; PvP Duels</div>
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; margin-bottom:8px; text-align:center;">
              <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
                <div style="font-size:0.64rem; color:#94a3b8;">🌌 Cleared</div>
                <strong style="font-size:0.88rem; color:#ffd700;">${clearedCount} / 50</strong>
              </div>
              <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
                <div style="font-size:0.64rem; color:#94a3b8;">🎯 Daily 3D</div>
                <strong style="font-size:0.88rem; color:#38bdf8;">${this.dailyMissionsCount || 0} / ${this.dailyMissionsMax || 20}</strong>
              </div>
              <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:7px 4px;">
                <div style="font-size:0.64rem; color:#94a3b8;">💥 Total Kills</div>
                <strong style="font-size:0.88rem; color:#ff4d79;">${Number(this.totalKills || 0).toLocaleString()}</strong>
              </div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; background:rgba(15,23,42,0.75); border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:7px 10px; margin-bottom:10px; font-size:0.74rem;">
              <span>⭐ XP: <strong style="color:#ffd700;">${Number(this.combatXpWeekly || 0).toLocaleString()}</strong> wk / <strong>${Number(this.combatXpAllTime || 0).toLocaleString()}</strong> all</span>
              <span>⚔️ Duels: <strong style="color:#00ff88;">${w}W</strong> · <strong style="color:#ff4d79;">${l}L</strong> · <strong style="color:#ffd700;">${d}D</strong>${duelTotal > 0 ? ` <span style="color:#38bdf8;">(${winPct}%)</span>` : ''}</span>
            </div>

            <div style="font-size:0.68rem; font-weight:900; color:#fbbf24; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:5px;">📦 Cargo &amp; Resources</div>
            <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:5px; margin-bottom:12px; text-align:center; font-size:0.72rem;">
              <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.08); border-radius:7px; padding:6px 2px;">
                <div style="font-size:0.62rem; color:#94a3b8;">🪨 Iron</div>
                <strong>${iron.toLocaleString()}</strong>
              </div>
              <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.08); border-radius:7px; padding:6px 2px;">
                <div style="font-size:0.62rem; color:#94a3b8;">⚙️ Tit.</div>
                <strong style="color:#38bdf8;">${tit.toLocaleString()}</strong>
              </div>
              <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.08); border-radius:7px; padding:6px 2px;">
                <div style="font-size:0.62rem; color:#94a3b8;">💎 Quant.</div>
                <strong style="color:#c084fc;">${quant.toLocaleString()}</strong>
              </div>
              <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.08); border-radius:7px; padding:6px 2px;">
                <div style="font-size:0.62rem; color:#94a3b8;">☄️ Ore</div>
                <strong style="color:#fbbf24;">${pgtOre.toLocaleString()}</strong>
              </div>
              <div style="background:rgba(15,23,42,0.8); border:1px solid rgba(255,255,255,0.08); border-radius:7px; padding:6px 2px;">
                <div style="font-size:0.62rem; color:#94a3b8;">💰 PGT</div>
                <strong style="color:#00ff88;">${Math.floor(balPgt).toLocaleString()}</strong>
              </div>
            </div>

            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px;">
              <button type="button" onclick="window.PolySpaceGalaxy.instance.closeMyShipStatsModal(); window.PolySpaceGalaxy.instance.openHangarStationModal();" style="background:rgba(56,189,248,0.16); border:1px solid #38bdf8; color:#38bdf8; border-radius:8px; padding:7px; font-size:0.74rem; font-weight:800; cursor:pointer;">🛠️ Shipyard</button>
              <button type="button" onclick="window.PolySpaceGalaxy.instance.closeMyShipStatsModal(); window.PolySpaceGalaxy.instance.openFleetCommandModal();" style="background:rgba(0,255,136,0.16); border:1px solid #00ff88; color:#00ff88; border-radius:8px; padding:7px; font-size:0.74rem; font-weight:800; cursor:pointer;">🚀 Fleet</button>
              <button type="button" onclick="window.PolySpaceGalaxy.instance.closeMyShipStatsModal(); window.PolySpaceGalaxy.instance.openRankLeaderboard();" style="background:rgba(255,215,0,0.16); border:1px solid #ffd700; color:#ffd700; border-radius:8px; padding:7px; font-size:0.74rem; font-weight:800; cursor:pointer;">🏆 Ranks</button>
            </div>
          `;
        }
        modal.style.display = 'flex';
      }

      selectCodexShip(idx) {
        this._codexSelectedIdx = idx;
        this.openMyShipStatsModal('codex');
      }

      _stopCodex3D() {
        if (this._codex3dRaf) {
          cancelAnimationFrame(this._codex3dRaf);
          this._codex3dRaf = null;
        }
      }

      _startCodex3D(ship) {
        this._stopCodex3D();
        const canvas = document.getElementById('codex-3d-canvas');
        if (!canvas || !ship || !ship.mesh) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        if (this._codexYaw === undefined) this._codexYaw = 0.68;
        if (this._codexPitch === undefined) this._codexPitch = 0.28;
        let dragging = false;
        let lastX = 0;
        let lastY = 0;

        const onDown = (clientX, clientY) => {
          dragging = true;
          lastX = clientX;
          lastY = clientY;
          canvas.style.cursor = 'grabbing';
        };
        const onMove = (clientX, clientY) => {
          if (!dragging) return;
          const dx = clientX - lastX;
          const dy = clientY - lastY;
          lastX = clientX;
          lastY = clientY;
          this._codexYaw += dx * 0.012;
          this._codexPitch = Math.max(-1.15, Math.min(1.15, this._codexPitch + dy * 0.01));
        };
        const onUp = () => {
          dragging = false;
          canvas.style.cursor = 'grab';
        };

        canvas.onpointerdown = (ev) => {
          try { canvas.setPointerCapture(ev.pointerId); } catch (_) {}
          onDown(ev.clientX, ev.clientY);
        };
        canvas.onpointermove = (ev) => onMove(ev.clientX, ev.clientY);
        canvas.onpointerup = onUp;
        canvas.onpointercancel = onUp;

        const mockEnemy = {
          pos: { x: 0, y: 0, z: 0 },
          vel: { x: 0, y: 0, z: 1 },
          radius: ship.mesh.radius || 64,
          color: ship.mesh.color || ship.color,
          archetype: ship.mesh.archetype || 'fighter',
          bossType: ship.mesh.bossType || null,
          isBoss: !!ship.mesh.isBoss,
          isSingularityBoss: !!ship.mesh.isSingularityBoss
        };

        const renderFrame = (nowMs) => {
          const modal = document.getElementById('my-ship-stats-modal');
          if (!modal || modal.style.display === 'none' || !document.body.contains(canvas)) {
            this._codex3dRaf = null;
            return;
          }

          if (!dragging) this._codexYaw += 0.0085;

          const w = canvas.width;
          const h = canvas.height;
          const cx = w / 2;
          const cy = h / 2 - 4;
          ctx.clearRect(0, 0, w, h);

          // Hologram floor glow ring
          ctx.save();
          const glow = ctx.createRadialGradient(cx, cy + 56, 8, cx, cy + 56, 130);
          glow.addColorStop(0, `${ship.color}38`);
          glow.addColorStop(0.6, `${ship.color}12`);
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.ellipse(cx, cy + 56, 135, 32, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = `${ship.color}44`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(cx, cy + 56, 108, 22, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(cx, cy + 56, 66, 13, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // True 3D camera orbit transform around origin
          const cyaw = Math.cos(this._codexYaw);
          const syaw = Math.sin(this._codexYaw);
          const cpitch = Math.cos(this._codexPitch);
          const spitch = Math.sin(this._codexPitch);
          const camDist = 275;

          const toCamLocal = (p) => {
            // Yaw around Y
            const x1 = p.x * cyaw - p.z * syaw;
            const z1 = p.x * syaw + p.z * cyaw;
            // Pitch around X
            const y2 = p.y * cpitch - z1 * spitch;
            const z2 = p.y * spitch + z1 * cpitch;
            return { x: x1, y: y2, z: z2 + camDist };
          };

          this.renderEnemyMesh3D(ctx, mockEnemy, toCamLocal, 340, cx, cy, nowMs);

          // Optional translucent energy shield shell for shielded vessels
          if (ship.mesh.hasShield) {
            ctx.save();
            const pulse = 0.22 + 0.08 * Math.sin(nowMs / 320);
            ctx.strokeStyle = ship.mesh.isSingularityBoss ? `rgba(255, 215, 0, ${pulse + 0.12})` : `rgba(56, 189, 248, ${pulse + 0.14})`;
            ctx.fillStyle = ship.mesh.isSingularityBoss ? `rgba(255, 215, 0, ${pulse * 0.25})` : `rgba(56, 189, 248, ${pulse * 0.28})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(cx, cy, 86, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          this._codex3dRaf = requestAnimationFrame(renderFrame);
        };

        this._codex3dRaf = requestAnimationFrame(renderFrame);
      }

      closeMyShipStatsModal() {
        this._stopCodex3D();
        const modal = document.getElementById('my-ship-stats-modal');
        if (modal) modal.style.display = 'none';
      }

      // --------------------------------------------------------------------------
      // 3C. QUANTUM LEVIATHAN WORLD BOSS ON THE 2D GALAXY MAP (3000, 3000)
      // --------------------------------------------------------------------------
      _getBossRadius() {
        const lvl = Math.max(1, (this.worldBoss && this.worldBoss.level) || 1);
        return Math.round(82 * (1 + Math.min(1.5, (lvl - 1) * 0.14)));
      }

      async loadWorldBossFromDB() {
        const { sb } = this._getSupabaseAndPlayerId();
        if (!sb) return;
        try {
          const [{ data: gs }, { data: hunters }] = await Promise.all([
            sb.from('global_settings')
              .select('boss_level, boss_current_hp, boss_max_hp, game_payout_settings')
              .eq('id', 1)
              .single(),
            sb.from('users')
              .select('player_id, username, boss_weekly_damage')
              .gt('boss_weekly_damage', 0)
              .order('boss_weekly_damage', { ascending: false })
              .limit(10)
          ]);
          if (gs) {
            const bossLvl = Math.max(1, parseInt(gs.boss_level || 1, 10));
            const curHp = gs.boss_current_hp !== undefined && gs.boss_current_hp !== null ? Number(gs.boss_current_hp) : 5000000;
            const maxHp = Math.max(1, Number(gs.boss_max_hp || 5000000));
            const dynamicScaledPool = Math.round(10000 * Math.pow(1.20, bossLvl - 1));
            const configuredPool = (gs.game_payout_settings && gs.game_payout_settings.boss && gs.game_payout_settings.boss.weekly_pool_pgt !== undefined)
              ? Number(gs.game_payout_settings.boss.weekly_pool_pgt)
              : null;
            let bossPool = dynamicScaledPool;
            if (configuredPool === 0) bossPool = 0;
            else if (configuredPool !== null && configuredPool > dynamicScaledPool) bossPool = configuredPool;
            this.syncWorldBossState({
              boss_level: bossLvl,
              boss_current_hp: curHp,
              boss_max_hp: maxHp,
              weekly_pool_pgt: bossPool
            });
          }
          if (Array.isArray(hunters) && this.worldBoss) {
            const totalDmg = hunters.reduce((acc, h) => acc + Number(h.boss_weekly_damage || 0), 0);
            this.worldBoss.totalWeeklyDmg = totalDmg;
            this.worldBoss.topHunters = hunters.slice(0, 5).map((h) => {
              const dmg = Number(h.boss_weekly_damage || 0);
              const pidStr = String(h.player_id || '');
              const uname = (h.username && String(h.username).trim()) || (pidStr.length > 10 ? `${pidStr.slice(0, 6)}…${pidStr.slice(-4)}` : (pidStr || 'Pilot'));
              return {
                name: uname,
                dmg,
                sharePct: totalDmg > 0 ? (dmg / totalDmg) * 100 : 0
              };
            });
          }
        } catch (err) {
          console.warn('[PolySpaceGalaxy] loadWorldBossFromDB warning:', err);
        }
      }

      updateBossHoverTooltip(wx, wy, zoom, clientX, clientY) {
        const wb = this.worldBoss;
        const tip = document.getElementById('boss-hover-tooltip');
        if (!wb || !tip) return false;
        const bRad = this._getBossRadius();
        const hitR = Math.max(bRad * 1.45, 72 / Math.max(0.2, zoom || 1));
        const isOver = Math.hypot(wx - wb.x, wy - wb.y) <= hitR;
        if (!isOver) {
          if (tip.style.display !== 'none') tip.style.display = 'none';
          return false;
        }
        const isSlain = wb.hp <= 0;
        const medals = ['🥇', '🥈', '🥉', '4.', '5.'];
        const rowsHtml = (wb.topHunters && wb.topHunters.length > 0)
          ? wb.topHunters.map((h, i) => {
              const share = h.sharePct > 0 ? ` <span style="color:#94a3b8;">(${h.sharePct.toFixed(1)}%)</span>` : '';
              return `<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:2px 0; border-bottom:1px solid rgba(255,255,255,0.06);">
                <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:${i === 0 ? '#ffd700' : '#e2e8f0'}; font-weight:${i < 3 ? '800' : '600'};">${medals[i]} ${this._escapeHtml(h.name)}</span>
                <span style="font-family:monospace; color:#ff7597; white-space:nowrap;">${Math.round(h.dmg).toLocaleString()}${share}</span>
              </div>`;
            }).join('')
          : `<div style="color:#94a3b8; font-style:italic; padding:3px 0;">No hunters yet this week — strike first!</div>`;

        tip.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">
            <strong style="color:#ff2d78; font-size:0.78rem;">👾 QUANTUM LEVIATHAN • LVL ${wb.level}</strong>
            <span style="font-size:0.66rem; font-weight:800; color:${isSlain ? '#00ff88' : '#fde047'};">${isSlain ? '💀 SLAIN' : `${((wb.hp / Math.max(1, wb.maxHp)) * 100).toFixed(1)}% HP`}</span>
          </div>
          <div style="font-size:0.66rem; color:#fde047; margin-bottom:6px;">🏆 Weekly Pool: <strong>${wb.poolPgt.toLocaleString()} PGT</strong></div>
          <div style="font-size:0.64rem; text-transform:uppercase; letter-spacing:0.6px; color:#94a3b8; font-weight:800; margin-bottom:3px;">🎯 Top 5 Hunters (This Week)</div>
          ${rowsHtml}
          <div style="margin-top:5px; font-size:0.62rem; color:#67e8f9; text-align:center;">Click boss to open Strike Bar</div>
        `;
        tip.style.display = 'block';
        const tw = tip.offsetWidth || 245;
        const th = tip.offsetHeight || 160;
        const left = Math.min(window.innerWidth - tw - 12, Math.max(10, clientX + 16));
        const top = Math.min(window.innerHeight - th - 12, Math.max(10, clientY - 12));
        tip.style.left = `${left}px`;
        tip.style.top = `${top}px`;
        return true;
      }

      hideBossHoverTooltip() {
        const tip = document.getElementById('boss-hover-tooltip');
        if (tip && tip.style.display !== 'none') tip.style.display = 'none';
      }

      syncWorldBossState(data) {
        if (!data || !this.worldBoss) return;
        if (data.boss_level !== undefined && data.boss_level !== null) {
          this.worldBoss.level = Math.max(1, parseInt(data.boss_level, 10) || 1);
        }
        if (data.boss_current_hp !== undefined && data.boss_current_hp !== null) {
          this.worldBoss.hp = Math.max(0, Number(data.boss_current_hp) || 0);
        }
        if (data.boss_max_hp !== undefined && data.boss_max_hp !== null) {
          this.worldBoss.maxHp = Math.max(1, Number(data.boss_max_hp) || 5000000);
        }
        if (data.weekly_pool_pgt !== undefined && data.weekly_pool_pgt !== null) {
          this.worldBoss.poolPgt = Math.max(0, Number(data.weekly_pool_pgt) || 0);
        }
        this.worldBoss.loaded = true;
        this._refreshWorldBossCardUI();
      }

      _getAvailableQuantumCrystals() {
        if (window.polySpace && window.polySpace.state && window.polySpace.state.quantum !== undefined) {
          return Math.floor(Number(window.polySpace.state.quantum) || 0);
        }
        const st = (window.appState && window.appState.state && window.appState.state.spaceState) || {};
        return Math.floor(Number(st.quantum) || 0);
      }

      _refreshWorldBossCardUI() {
        const wb = this.worldBoss;
        if (!wb) return;
        const lvlEl = document.getElementById('boss-2d-lvl');
        const hpEl = document.getElementById('boss-2d-hp');
        const crysEl = document.getElementById('boss-2d-crystals');
        const pct = Math.min(100, Math.max(0, (wb.hp / Math.max(1, wb.maxHp)) * 100));
        if (lvlEl) lvlEl.innerText = `LVL ${wb.level}`;
        if (hpEl) {
          hpEl.innerText = wb.hp <= 0 ? '💀 SLAIN' : `${pct.toFixed(1)}% HP`;
          hpEl.style.color = wb.hp <= 0 ? '#00ff88' : '#fde047';
        }
        if (crysEl) {
          crysEl.innerText = `💎 ${this._getAvailableQuantumCrystals().toLocaleString()}`;
        }
      }

      showWorldBossCard() {
        const hail = document.getElementById('pilot-hail-card');
        if (hail) hail.style.display = 'none';
        const sysCard = document.getElementById('system-briefing-card');
        if (sysCard) sysCard.style.display = 'none';
        const card = document.getElementById('boss-raid-card');
        if (!card) return;
        card.style.display = 'block';
        this._refreshWorldBossCardUI();
        if (!this.worldBoss.loaded) this.loadWorldBossFromDB();
      }

      flyToWorldBoss() {
        if (this.mode !== 'galaxy') this.switchMode('galaxy');
        const wb = this.worldBoss;
        const orbitDist = this._getBossRadius() + 145;
        const ang = Math.atan2(this.ship2D.y - wb.y, this.ship2D.x - wb.x);
        this.ship2D.targetX = Math.round(wb.x + Math.cos(ang) * orbitDist);
        this.ship2D.targetY = Math.round(wb.y + Math.sin(ang) * orbitDist);
        this.followShip2D = true;
        this.showWorldBossCard();
        this.showToast(`👾 Autopilot locked onto Quantum Leviathan (${wb.x}, ${wb.y})!`);
      }

      spawnBossStrikeVfx(fromX, fromY, strikes = 1, damage = 0, crits = 0, attackerName = '') {
        const wb = this.worldBoss;
        const vfx = this.bossVfx;
        if (!wb || !vfx) return;
        const shotCount = Math.max(1, Math.min(10, strikes));
        const isCrit = crits > 0;
        const fireOneBeam = (idx) => {
          const jitterX = (Math.random() - 0.5) * 46;
          const jitterY = (Math.random() - 0.5) * 46;
          const tx = wb.x + jitterX;
          const ty = wb.y + jitterY;
          vfx.beams.push({
            x1: fromX,
            y1: fromY,
            x2: tx,
            y2: ty,
            life: 0.42,
            maxLife: 0.42,
            color: isCrit ? '#ffd700' : (shotCount > 1 ? '#c084fc' : '#00f0ff'),
            width: isCrit ? 6 : 4
          });
          vfx.shockwaves.push({
            x: tx,
            y: ty,
            r: 14,
            maxR: isCrit ? 155 : 105,
            life: 0.55,
            maxLife: 0.55,
            color: isCrit ? '#ffd700' : '#ff0077'
          });
          const sparkCount = shotCount > 1 ? 10 : 26;
          for (let i = 0; i < sparkCount; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 90 + Math.random() * 240;
            vfx.sparks.push({
              x: tx,
              y: ty,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd,
              life: 0.45 + Math.random() * 0.35,
              maxLife: 0.8,
              size: 2 + Math.random() * 3,
              color: i % 3 === 0 ? '#ffd700' : (i % 2 === 0 ? '#ff2d78' : '#00f0ff')
            });
          }
          const pushAng = Math.atan2(wb.y - fromY, wb.x - fromX);
          vfx.recoilX = Math.cos(pushAng) * (isCrit ? 16 : 9);
          vfx.recoilY = Math.sin(pushAng) * (isCrit ? 16 : 9);
          vfx.hitFlash = 1.0;
          if (idx === 0 && damage > 0) {
            const label = isCrit
              ? `🔥 CRIT -${Math.round(damage).toLocaleString()} DMG!`
              : `-${Math.round(damage).toLocaleString()} DMG`;
            vfx.popups.push({
              x: wb.x + (Math.random() - 0.5) * 40,
              y: wb.y - wb.radius - 18,
              text: attackerName ? `${attackerName}: ${label}` : label,
              color: isCrit ? '#ffd700' : '#ff7597',
              life: 1.8,
              maxLife: 1.8,
              big: isCrit || shotCount > 1
            });
          }
        };

        fireOneBeam(0);
        for (let s = 1; s < shotCount; s++) {
          vfx.pendingSalvos.push({
            delay: s * 0.055,
            fn: () => fireOneBeam(s)
          });
        }
      }

      async strikeWorldBoss2D(strikeCount = 1) {
        if (this._isStrikingWorldBoss2D) return;
        const strikes = Math.max(1, parseInt(strikeCount, 10) || 1);
        const totalCost = strikes * 1000;
        const wb = this.worldBoss;

        // Fly into firing range if too far from Quantum Leviathan
        const dist = Math.hypot(this.ship2D.x - wb.x, this.ship2D.y - wb.y);
        if (dist > 680) {
          this.flyToWorldBoss();
          this.showToast(`🚀 Flying into firing range of Quantum Leviathan (${Math.round(dist)}u away)...`);
          return;
        }

        const { sb, pid } = this._getSupabaseAndPlayerId();
        if (!sb || !pid) {
          this.showToast('⚠️ Sign in to strike the Quantum Leviathan!');
          return;
        }

        if (window.polySpace && typeof window.polySpace.syncCloudSpaceState === 'function') {
          await window.polySpace.syncCloudSpaceState(true);
          if (typeof window.polySpace.loadSpaceState === 'function') window.polySpace.loadSpaceState();
        }
        const avail = this._getAvailableQuantumCrystals();
        this._refreshWorldBossCardUI();
        if (avail < totalCost) {
          this.showToast(`⚠️ Need ${totalCost.toLocaleString()} 💎 Quantum Crystals (yours: ${avail.toLocaleString()})`);
          if (window.sfx && window.sfx.playError) window.sfx.playError();
          return;
        }

        this._isStrikingWorldBoss2D = true;
        const b1 = document.getElementById('btn-boss-2d-1x');
        const b10 = document.getElementById('btn-boss-2d-10x');
        if (b1) { b1.disabled = true; b1.style.opacity = '0.55'; }
        if (b10) { b10.disabled = true; b10.style.opacity = '0.55'; }
        const unlock = () => {
          this._isStrikingWorldBoss2D = false;
          if (b1) { b1.disabled = false; b1.style.opacity = '1'; }
          if (b10) { b10.disabled = false; b10.style.opacity = '1'; }
        };

        if (window.sfx && window.sfx.playLaser) window.sfx.playLaser();

        try {
          const { data: res, error } = await sb.rpc('strike_world_boss', {
            p_player_id: pid,
            p_crystals_cost: totalCost
          });
          if (error || !res || !res.success) {
            const errMsg = (res && res.message) || (error && error.message) || 'Strike rejected.';
            this.showToast(`⚠️ ${errMsg}`);
            if (window.sfx && window.sfx.playError) window.sfx.playError();
            unlock();
            return;
          }

          const sDmg = Number(res.strike_damage || 0);
          const sCrits = Number(res.critical_hits || 0);
          this.syncWorldBossState(res);
          this.spawnBossStrikeVfx(this.ship2D.x, this.ship2D.y, strikes, sDmg, sCrits, '');

          if (window.sfx) {
            if (sCrits > 0 && window.sfx.playPowerUp) window.sfx.playPowerUp();
            else if (window.sfx.playSuccess) window.sfx.playSuccess();
          }

          const critText = sCrits > 0 ? ` (🔥 ${sCrits} CRIT!)` : '';
          this.showToast(`💥 ${strikes > 1 ? `BARRAGE (${strikes}x)` : 'STRIKE'}! Dealt ${sDmg.toLocaleString()} DMG to Quantum Leviathan${critText}`);

          // Sync Space tile state & UI
          if (window.polySpace && window.polySpace.state) {
            if (res.remaining_quantum !== undefined) window.polySpace.state.quantum = Number(res.remaining_quantum);
            if (res.player_weekly_damage !== undefined) window.polySpace.state.bossDamageWeekly = Number(res.player_weekly_damage);
            if (res.player_attacks_count !== undefined) window.polySpace.state.bossAttacksCount = Number(res.player_attacks_count);
            if (window.appState && window.appState.state && window.appState.state.spaceState) {
              window.appState.state.spaceState.quantum = window.polySpace.state.quantum;
              if (typeof window.appState.save === 'function') window.appState.save();
            }
            try { localStorage.setItem('polyspace_state', JSON.stringify(window.polySpace.state)); } catch (_) {}
            if (typeof window.polySpace.updateUI === 'function') window.polySpace.updateUI();
            if (typeof window.polySpace.renderWorldBossStats === 'function') window.polySpace.renderWorldBossStats(res);
            if (typeof window.polySpace.loadWorldBossLeaderboard === 'function') window.polySpace.loadWorldBossLeaderboard();
          }
          this._refreshWorldBossCardUI();
          this.loadWorldBossFromDB();

          // Broadcast live strike VFX & activity feed to other online pilots on the 2D map
          const _bossPilotName = ((window.appState && window.appState.state && window.appState.state.username) || pid.slice(0, 8));
          const _bossSlain = Boolean(res.boss_slain || res.slain || (typeof res.boss_current_hp === 'number' && res.boss_current_hp <= 0));
          if (_bossSlain) {
            this.broadcastGalaxyActivity('boss_slain', `🏆 ${_bossPilotName} SLAIN Quantum Leviathan LVL ${res.boss_level || 1}!`, { x: 3000, y: 3000 }, '#ff2d78');
          } else if (strikes >= 5 || sDmg >= 50000) {
            this.broadcastGalaxyActivity('boss_strike', `👾 ${_bossPilotName} struck Quantum Leviathan for ${sDmg.toLocaleString()} DMG${sCrits > 0 ? ` (${sCrits} CRIT!)` : ''}`, { x: 3000, y: 3000 }, '#ff4d79');
          }
          if (this.livePresenceChannel && typeof this.livePresenceChannel.send === 'function') {
            const st = (window.appState && window.appState.state) || {};
            this.livePresenceChannel.send({
              type: 'broadcast',
              event: 'boss_strike',
              payload: {
                playerId: pid,
                username: st.username || pid.slice(0, 8),
                fromX: Math.round(this.ship2D.x),
                fromY: Math.round(this.ship2D.y),
                strikes,
                damage: sDmg,
                crits: sCrits,
                boss_level: res.boss_level,
                boss_current_hp: res.boss_current_hp,
                boss_max_hp: res.boss_max_hp,
                weekly_pool_pgt: res.weekly_pool_pgt
              }
            }).catch(() => {});
          }
        } catch (err) {
          console.warn('[PolySpaceGalaxy] strikeWorldBoss2D error:', err);
          this.showToast('⚠️ Network error striking Quantum Leviathan.');
        } finally {
          unlock();
        }
      }

      updateBossVfx(dt) {
        const vfx = this.bossVfx;
        if (!vfx) return;
        if (vfx.hitFlash > 0) vfx.hitFlash = Math.max(0, vfx.hitFlash - dt * 3.4);
        vfx.recoilX *= Math.max(0, 1 - dt * 8);
        vfx.recoilY *= Math.max(0, 1 - dt * 8);
        for (let i = vfx.pendingSalvos.length - 1; i >= 0; i--) {
          vfx.pendingSalvos[i].delay -= dt;
          if (vfx.pendingSalvos[i].delay <= 0) {
            const fn = vfx.pendingSalvos[i].fn;
            vfx.pendingSalvos.splice(i, 1);
            fn();
          }
        }
        for (let i = vfx.beams.length - 1; i >= 0; i--) {
          vfx.beams[i].life -= dt;
          if (vfx.beams[i].life <= 0) vfx.beams.splice(i, 1);
        }
        for (let i = vfx.shockwaves.length - 1; i >= 0; i--) {
          const sw = vfx.shockwaves[i];
          sw.life -= dt;
          sw.r = sw.maxR * (1 - sw.life / sw.maxLife);
          if (sw.life <= 0) vfx.shockwaves.splice(i, 1);
        }
        for (let i = vfx.sparks.length - 1; i >= 0; i--) {
          const sp = vfx.sparks[i];
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx *= 0.94;
          sp.vy *= 0.94;
          sp.life -= dt;
          if (sp.life <= 0) vfx.sparks.splice(i, 1);
        }
        for (let i = vfx.popups.length - 1; i >= 0; i--) {
          const pp = vfx.popups[i];
          pp.y -= 38 * dt;
          pp.life -= dt;
          if (pp.life <= 0) vfx.popups.splice(i, 1);
        }
      }

      drawWorldBoss2D(ctx, zoom = 1) {
        const wb = this.worldBoss;
        const vfx = this.bossVfx;
        if (!wb) return;
        const t = performance.now() / 1000;
        const bRad = this._getBossRadius();
        const bx = wb.x + (vfx ? vfx.recoilX : 0);
        const by = wb.y + (vfx ? vfx.recoilY : 0);
        const isSlain = wb.hp <= 0;
        const breath = isSlain ? 0.96 : (1 + Math.sin(t * 2.3) * 0.035);
        const flash = vfx ? vfx.hitFlash : 0;

        ctx.save();

        // 1. Void Singularity Aura (dimmed cold ember haze when slain)
        const auraR = bRad * (isSlain ? 1.65 : 2.15);
        const aura = ctx.createRadialGradient(bx, by, bRad * 0.2, bx, by, auraR);
        if (isSlain) {
          aura.addColorStop(0, flash > 0.1 ? `rgba(255, 255, 255, ${0.3 * flash})` : 'rgba(71, 85, 105, 0.24)');
          aura.addColorStop(0.55, 'rgba(30, 41, 59, 0.12)');
          aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          aura.addColorStop(0, flash > 0.1 ? `rgba(255, 255, 255, ${0.35 * flash})` : 'rgba(255, 0, 119, 0.34)');
          aura.addColorStop(0.55, 'rgba(189, 0, 255, 0.16)');
          aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(bx, by, auraR, 0, Math.PI * 2);
        ctx.fill();

        // 2. Cosmic Containment Rings (broken & halted when slain)
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(isSlain ? 0.35 : t * 0.45);
        ctx.strokeStyle = isSlain ? 'rgba(100, 116, 139, 0.35)' : 'rgba(255, 0, 119, 0.55)';
        ctx.lineWidth = 2.2 / Math.sqrt(Math.max(0.2, zoom));
        ctx.setLineDash(isSlain ? [10, 24] : [16, 12]);
        ctx.beginPath();
        ctx.arc(0, 0, bRad * 1.38, 0, Math.PI * 2);
        ctx.stroke();
        if (!isSlain) {
          ctx.rotate(-t * 1.05);
          ctx.strokeStyle = 'rgba(189, 0, 255, 0.45)';
          ctx.setLineDash([8, 14]);
          ctx.beginPath();
          ctx.arc(0, 0, bRad * 1.18, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.restore();

        // 3. 8 Plasma Tentacles (limp & darkened when slain, undulating when alive)
        ctx.save();
        ctx.translate(bx, by);
        if (isSlain) ctx.rotate(0.16);
        ctx.scale(breath, breath);
        const tentWidth = Math.max(5.5, bRad * 0.068);
        for (let i = 0; i < 8; i++) {
          const baseAng = (Math.PI * 2 * i) / 8 + (isSlain ? 0 : Math.sin(t * 0.6 + i) * 0.08);
          const wave1 = isSlain ? (i % 2 === 0 ? 10 : -10) : Math.sin(t * 3.1 + i * 1.3) * (bRad * 0.19);
          const wave2 = isSlain ? (i % 2 === 0 ? 18 : -14) : Math.cos(t * 2.6 + i * 1.7) * (bRad * 0.25);
          const r1 = bRad * 0.58;
          const r2 = bRad * (isSlain ? 0.92 : 1.02);
          const r3 = bRad * (isSlain ? 1.18 : 1.38);
          const x1 = Math.cos(baseAng) * r1;
          const y1 = Math.sin(baseAng) * r1;
          const cx1 = Math.cos(baseAng) * r2 - Math.sin(baseAng) * wave1;
          const cy1 = Math.sin(baseAng) * r2 + Math.cos(baseAng) * wave1 + (isSlain ? 12 : 0);
          const x2 = Math.cos(baseAng) * r3 - Math.sin(baseAng) * wave2;
          const y2 = Math.sin(baseAng) * r3 + Math.cos(baseAng) * wave2 + (isSlain ? 24 : 0);

          ctx.strokeStyle = flash > 0.25 ? '#ffffff' : (isSlain ? '#475569' : (i % 2 === 0 ? '#ff0077' : '#a855f7'));
          ctx.lineWidth = tentWidth;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo(cx1, cy1, x2, y2);
          ctx.stroke();

          ctx.fillStyle = isSlain ? '#64748b' : (i % 2 === 0 ? '#ffd700' : '#00f0ff');
          ctx.beginPath();
          ctx.arc(x2, y2, Math.max(3.5, bRad * 0.044), 0, Math.PI * 2);
          ctx.fill();
        }

        // 4. Armored Bio-Mechanical Leviathan Carapace
        const hullGrad = ctx.createRadialGradient(-bRad * 0.16, -bRad * 0.18, bRad * 0.08, 0, 0, bRad * 0.85);
        if (isSlain) {
          hullGrad.addColorStop(0, flash > 0.2 ? '#ffffff' : '#1e293b');
          hullGrad.addColorStop(0.55, flash > 0.2 ? '#94a3b8' : '#0f172a');
          hullGrad.addColorStop(1, '#020617');
        } else {
          hullGrad.addColorStop(0, flash > 0.2 ? '#ffffff' : '#3b0764');
          hullGrad.addColorStop(0.55, flash > 0.2 ? '#ff7597' : '#1e062c');
          hullGrad.addColorStop(1, '#090312');
        }
        ctx.fillStyle = hullGrad;
        ctx.strokeStyle = flash > 0.2 ? '#ffffff' : (isSlain ? '#64748b' : '#ff2d78');
        ctx.lineWidth = Math.max(3, bRad * 0.036);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
          const rr = bRad * (i % 2 === 0 ? 0.78 : 0.66);
          const vx = Math.cos(a) * rr;
          const vy = Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Fractured Battle-Damage Cracks when Slain
        if (isSlain) {
          ctx.strokeStyle = 'rgba(255, 77, 121, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-bRad * 0.42, -bRad * 0.24);
          ctx.lineTo(-bRad * 0.15, -bRad * 0.06);
          ctx.lineTo(-bRad * 0.28, bRad * 0.18);
          ctx.moveTo(bRad * 0.36, -bRad * 0.12);
          ctx.lineTo(bRad * 0.14, bRad * 0.08);
          ctx.lineTo(bRad * 0.32, bRad * 0.34);
          ctx.stroke();
        }

        // Twin Mandible Blades (dimmed when slain)
        ctx.fillStyle = isSlain ? '#475569' : '#ff0055';
        ctx.beginPath();
        ctx.moveTo(-bRad * 0.27, bRad * 0.48); ctx.lineTo(-bRad * 0.44, bRad * 0.77); ctx.lineTo(-bRad * 0.15, bRad * 0.64); ctx.closePath();
        ctx.moveTo(bRad * 0.27, bRad * 0.48);  ctx.lineTo(bRad * 0.44, bRad * 0.77);  ctx.lineTo(bRad * 0.15, bRad * 0.64);  ctx.closePath();
        ctx.fill();

        // 5. Singularity Core Eye (Extinguished X-eye when Slain, Tracking Eye when Alive)
        if (isSlain) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, bRad * 0.26, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Dead X mark inside eye
          const xr = bRad * 0.14;
          ctx.strokeStyle = '#ff4d79';
          ctx.lineWidth = Math.max(3, bRad * 0.04);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-xr, -xr); ctx.lineTo(xr, xr);
          ctx.moveTo(xr, -xr);  ctx.lineTo(-xr, xr);
          ctx.stroke();
        } else {
          const eyeAng = Math.atan2(this.ship2D.y - by, this.ship2D.x - bx);
          const pupilX = Math.cos(eyeAng) * (bRad * 0.085);
          const pupilY = Math.sin(eyeAng) * (bRad * 0.085);
          const eyeR = bRad * 0.31;
          const eyeGrad = ctx.createRadialGradient(0, 0, bRad * 0.04, 0, 0, eyeR);
          eyeGrad.addColorStop(0, '#fff7ed');
          eyeGrad.addColorStop(0.35, '#ffd700');
          eyeGrad.addColorStop(0.75, '#ff0055');
          eyeGrad.addColorStop(1, 'rgba(189, 0, 255, 0)');
          ctx.fillStyle = eyeGrad;
          ctx.beginPath();
          ctx.arc(0, 0, eyeR + Math.sin(t * 5) * 2.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#05020a';
          ctx.beginPath();
          ctx.ellipse(pupilX, pupilY, bRad * 0.058, bRad * 0.135, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 6. Overhead Nameplate & Live HP Bar (EMPTY 0% bar when Slain!)
        const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.18, zoom)));
        const barW = 164 * uiScale;
        const barH = 9 * uiScale;
        const barX = bx - barW / 2;
        const barY = by - bRad * 1.48 - 18 * uiScale;
        const hpPct = isSlain ? 0 : Math.min(1, Math.max(0, wb.hp / Math.max(1, wb.maxHp)));

        ctx.fillStyle = isSlain ? '#94a3b8' : '#ff2d78';
        ctx.font = `900 ${Math.round(12.5 * uiScale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(`👾 QUANTUM LEVIATHAN • LVL ${wb.level}${isSlain ? ' (SLAIN)' : ''}`, bx, barY - 6 * uiScale);

        ctx.fillStyle = 'rgba(5, 8, 22, 0.9)';
        ctx.strokeStyle = isSlain ? '#64748b' : '#ff0077';
        ctx.lineWidth = 1.5 * uiScale;
        ctx.fillRect(barX, barY, barW, barH);
        if (hpPct > 0) {
          const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
          fillGrad.addColorStop(0, '#ff0055');
          fillGrad.addColorStop(1, '#bd00ff');
          ctx.fillStyle = fillGrad;
          ctx.fillRect(barX, barY, barW * hpPct, barH);
        }
        ctx.strokeRect(barX, barY, barW, barH);

        ctx.fillStyle = isSlain ? '#00ff88' : '#fde047';
        ctx.font = `bold ${Math.round(10 * uiScale)}px monospace`;
        const hpLine = isSlain
          ? `💀 0 / ${Math.round(wb.maxHp).toLocaleString()} HP • 🏆 ${wb.poolPgt.toLocaleString()} PGT Pool`
          : `${Math.round(wb.hp).toLocaleString()} / ${Math.round(wb.maxHp).toLocaleString()} HP (${(hpPct * 100).toFixed(1)}%)`;
        ctx.fillText(hpLine, bx, barY + barH + 13 * uiScale);

        // 7. Live Strike VFX (Plasma Beams, Shockwaves, Sparks, Floating Damage Numbers)
        if (vfx) {
          for (const bm of vfx.beams) {
            const a = Math.max(0, bm.life / bm.maxLife);
            ctx.save();
            ctx.globalAlpha = a;
            ctx.strokeStyle = bm.color;
            ctx.lineWidth = (bm.width + 4) * uiScale;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(bm.x1, bm.y1);
            ctx.lineTo(bm.x2, bm.y2);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = bm.width * 0.55 * uiScale;
            ctx.beginPath();
            ctx.moveTo(bm.x1, bm.y1);
            ctx.lineTo(bm.x2, bm.y2);
            ctx.stroke();
            ctx.restore();
          }
          for (const sw of vfx.shockwaves) {
            const a = Math.max(0, sw.life / sw.maxLife);
            ctx.save();
            ctx.globalAlpha = a;
            ctx.strokeStyle = sw.color;
            ctx.lineWidth = 3.5 * uiScale;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          for (const sp of vfx.sparks) {
            const a = Math.max(0, sp.life / sp.maxLife);
            ctx.save();
            ctx.globalAlpha = a;
            ctx.fillStyle = sp.color;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.size * uiScale, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          for (const pp of vfx.popups) {
            const a = Math.max(0, Math.min(1, pp.life / (pp.maxLife * 0.45)));
            ctx.save();
            ctx.globalAlpha = a;
            ctx.font = `900 ${Math.round((pp.big ? 16 : 13) * uiScale)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillStyle = '#020617';
            ctx.fillText(pp.text, pp.x + 1.5, pp.y + 1.5);
            ctx.fillStyle = pp.color;
            ctx.fillText(pp.text, pp.x, pp.y);
            ctx.restore();
          }
        }

        ctx.restore();
      }

      getPilotRank(xp) {
        if (xp >= 250000) return { title: 'Galactic Legend', icon: '👑', color: '#ffd700' };
        if (xp >= 100000) return { title: 'Fleet Admiral', icon: '💎', color: '#c084fc' };
        if (xp >= 40000) return { title: 'Star Commander', icon: '🔥', color: '#ff4d79' };
        if (xp >= 15000) return { title: 'Ace Pilot', icon: '⭐', color: '#f59e0b' };
        if (xp >= 5000) return { title: 'Vanguard', icon: '🔷', color: '#38bdf8' };
        if (xp >= 1000) return { title: 'Ensign', icon: '🟢', color: '#00ff88' };
        return { title: 'Cadet', icon: '🔹', color: '#94a3b8' };
      }

      _getCodexKillsMap() {
        let map = {};
        try {
          const ls = localStorage.getItem('polyspace_codex_kills');
          if (ls) Object.assign(map, JSON.parse(ls) || {});
        } catch (_) {}
        const psKills = window.polySpace && window.polySpace.state && window.polySpace.state.codexKills;
        if (psKills && typeof psKills === 'object') {
          for (const k of Object.keys(psKills)) {
            map[k] = Math.max(Number(map[k] || 0), Number(psKills[k] || 0));
          }
        }
        const stKills = window.appState && window.appState.state && window.appState.state.spaceState && window.appState.state.spaceState.codexKills;
        if (stKills && typeof stKills === 'object') {
          for (const k of Object.keys(stKills)) {
            map[k] = Math.max(Number(map[k] || 0), Number(stKills[k] || 0));
          }
        }
        return map;
      }

      _getCodexKeyForEnemy(e) {
        if (!e) return 'scout_interceptor';
        if (e.isSingularityBoss) return 'boss_singularity';
        if (e.isBoss) {
          if (e.bossType === 'carrier') return 'boss_carrier';
          if (e.bossType === 'twins') return 'boss_twins';
          if (e.bossType === 'juggernaut') return 'boss_juggernaut';
          return 'boss_siege';
        }
        if (e.archetype === 'swarm') return 'swarm';
        if (e.archetype === 'sniper') return 'sniper';
        if (e.archetype === 'shielded') return 'shielded';
        if (e.archetype === 'missile') return 'missile';
        if (e.color === '#f59e0b') return 'heavy_raider';
        return 'scout_interceptor';
      }

      _recordCodexKill(e) {
        const key = this._getCodexKeyForEnemy(e);
        const map = this._getCodexKillsMap();
        map[key] = Number(map[key] || 0) + 1;
        try { localStorage.setItem('polyspace_codex_kills', JSON.stringify(map)); } catch (_) {}
        if (window.polySpace && window.polySpace.state) {
          window.polySpace.state.codexKills = { ...map };
        }
        if (window.appState && window.appState.state && window.appState.state.spaceState) {
          window.appState.state.spaceState.codexKills = { ...map };
        }
      }

      awardCombatXp(amount, isKill = false) {
        if (!amount || amount <= 0) return;
        this.combatXpAllTime += amount;
        this.combatXpWeekly += amount;
        if (isKill) {
          this.totalKills += 1;
          this.missionKills = (this.missionKills || 0) + 1;
        }
        const rk = this.getPilotRank(this.combatXpAllTime);
        const badge = document.getElementById('hud-rank-badge');
        if (badge) badge.innerText = `${rk.icon} ${rk.title} • ${this.combatXpAllTime.toLocaleString()} XP`;
      }

      openRankLeaderboard() {
        document.getElementById('rank-modal').style.display = 'flex';
        this.switchRankTab(this.rankTab || 'power');
      }

      switchRankTab(tab) {
        const validTabs = ['power', 'mined', 'minerals', 'weekly', 'alltime'];
        this.rankTab = validTabs.includes(tab) ? tab : 'power';
        validTabs.forEach((t) => {
          const btn = document.getElementById(`tab-rank-${t}`);
          if (btn) btn.classList.toggle('active', this.rankTab === t);
        });
        this.renderRankLeaderboard();
      }

      async renderRankLeaderboard() {
        this.updateUpgrades();
        const subEl = document.getElementById('rank-modal-subtitle');
        const titleEl = document.getElementById('rank-modal-title');
        if (this.rankTab === 'power' || this.rankTab === 'mined' || this.rankTab === 'minerals') {
          if (subEl) subEl.innerText = 'FLEET POWER • W / L / C / S / T MODULES & MINING OUTPUT';
          if (titleEl) {
            titleEl.innerText = this.rankTab === 'mined'
              ? '💎 TOP POLYSPACE PGT EARNERS'
              : (this.rankTab === 'minerals' ? '🪨 TOP POLYSPACE MINERAL MINERS' : '🏆 TOP FLEET POWER LEADERBOARD');
          }
          await this.renderFleetRankLeaderboard(this.rankTab);
          return;
        }

        if (subEl) subEl.innerText = 'COMBAT XP • KILLS & TACTICAL DUELS';
        if (titleEl) titleEl.innerText = '🏆 ACE PILOT COMBAT RANKING';

        const myRank = this.getPilotRank(this.combatXpAllTime);
        document.getElementById('rank-my-summary').innerHTML = `
          <span><strong>Your Rank:</strong> <span style="color:${myRank.color}; font-weight:900;">${myRank.icon} ${myRank.title}</span> &nbsp;<span style="font-size:0.7rem; padding:1px 6px; border-radius:4px; background:rgba(56,189,248,0.14); border:1px solid rgba(56,189,248,0.35); color:#38bdf8;">🛡️ S${this.shieldLevel}</span> <span style="font-size:0.7rem; padding:1px 6px; border-radius:4px; background:rgba(255,77,121,0.14); border:1px solid rgba(255,77,121,0.35); color:#ff4d79;">☄️ T${this.turretLevel}</span></span>
          <span>Weekly: <strong style="color:#00ff88;">${this.combatXpWeekly.toLocaleString()} XP</strong> • All-Time: <strong style="color:#ffd700;">${this.combatXpAllTime.toLocaleString()} XP</strong> • Kills: <strong>${this.totalKills}</strong></span>
        `;

        const wrapEl = document.getElementById('rank-table-wrap');
        const isWeekly = this.rankTab === 'weekly';
        const mode = isWeekly ? 'weekly' : 'alltime';
        if (wrapEl) {
          wrapEl.innerHTML = '<div style="text-align:center; padding:18px; color:#94a3b8;">⏳ Loading live Ace Pilot rankings...</div>';
        }

        const { sb, pid } = this._getSupabaseAndPlayerId();
        let rows = [];
        if (sb) {
          try {
            const { data, error } = await sb.rpc('get_polyspace_combat_leaderboard', {
              p_mode: mode,
              p_limit: 50
            });
            if (!error && data && data.success && Array.isArray(data.rows)) {
              rows = data.rows.map((r) => {
                const rPid = String(r.player_id || '').toLowerCase();
                const isMe = Boolean(pid && rPid === pid);
                const rawName = r.username || (rPid.length > 10 ? `${rPid.slice(0, 6)}…${rPid.slice(-4)}` : (rPid || 'Pilot'));
                const safeName = typeof window.escapeHtml === 'function'
                  ? window.escapeHtml(rawName)
                  : rawName.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
                return {
                  name: isMe ? `${safeName} (You)` : safeName,
                  isMe,
                  xp: Number(r.xp || 0),
                  pgtEarned: Number(r.pgt_earned || 0),
                  totalXp: Number(r.combat_xp_total || r.xp || 0),
                  kills: Number(r.kills || 0),
                  cleared: Number(r.cleared || 0),
                  shield: Number(r.shield_level || 1),
                  turret: Number(r.turret_level || 1)
                };
              });
            }
          } catch (err) {
            console.warn('[PolySpaceGalaxy] get_polyspace_combat_leaderboard error:', err);
          }
        }

        if (!wrapEl) return;
        if (rows.length === 0) {
          wrapEl.innerHTML = `<div style="text-align:center; padding:22px 12px; color:#94a3b8;">
            🚀 No ${isWeekly ? 'Weekly Sprint' : 'All-Time'} combat clears yet — launch a 3D Solar System mission to claim <strong>#1</strong>!
          </div>`;
          return;
        }

        let html = `<table style="width:100%; border-collapse:collapse;">
          <tr style="color:#94a3b8; border-bottom:1px solid rgba(255,255,255,0.12); text-align:left;">
            <th style="padding:6px;">#</th>
            <th style="padding:6px;">Pilot & Rank</th>
            <th style="padding:6px; text-align:center;">Ship</th>
            <th style="padding:6px; text-align:right;">PGT</th>
            <th style="padding:6px; text-align:right;">${isWeekly ? 'Weekly XP' : 'All-Time XP'}</th>
            <th style="padding:6px; text-align:right;">Kills</th>
            <th style="padding:6px; text-align:right;">Sys</th>
          </tr>`;
        rows.forEach((r, idx) => {
          const rk = this.getPilotRank(r.totalXp);
          const bg = r.isMe ? 'rgba(0,240,255,0.14)' : (idx % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent');
          html += `<tr style="background:${bg}; border-bottom:1px solid rgba(255,255,255,0.05);">
            <td style="padding:6px; font-weight:900; color:${idx < 3 ? '#ffd700' : '#94a3b8'};">#${idx + 1}</td>
            <td style="padding:6px; font-weight:${r.isMe ? '900' : '700'}; color:${r.isMe ? '#00f0ff' : '#fff'};">${r.name} <span style="font-size:0.68rem; color:${rk.color};">${rk.icon} ${rk.title}</span></td>
            <td style="padding:6px; text-align:center; white-space:nowrap;">
              <span title="Quantum Shield Level" style="font-size:0.66rem; font-weight:800; padding:1px 5px; border-radius:4px; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.32); color:#38bdf8;">🛡️${r.shield}</span>
              <span title="Plasma Turrets Level" style="font-size:0.66rem; font-weight:800; padding:1px 5px; border-radius:4px; background:rgba(255,77,121,0.12); border:1px solid rgba(255,77,121,0.32); color:#ff4d79;">☄️${r.turret}</span>
            </td>
            <td style="padding:6px; text-align:right; font-family:monospace; font-weight:800; color:#ffd700; white-space:nowrap;">${Math.round(r.pgtEarned).toLocaleString()}</td>
            <td style="padding:6px; text-align:right; font-family:monospace; font-weight:800; color:${isWeekly ? '#00ff88' : '#ffd700'};">${r.xp.toLocaleString()}</td>
            <td style="padding:6px; text-align:right; font-family:monospace;">${r.kills.toLocaleString()}</td>
            <td style="padding:6px; text-align:right; font-family:monospace; color:#cbd5e1;">${r.cleared}/50</td>
          </tr>`;
        });
        html += '</table>';
        wrapEl.innerHTML = html;
      }

      async renderFleetRankLeaderboard(mode = 'power') {
        const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
        const myWarp = Math.max(1, parseInt(ps.warpLevel || this.warpLevel, 10) || 1);
        const myLaser = Math.max(1, parseInt(ps.laserLevel, 10) || 1);
        const myCargo = Math.max(1, parseInt(ps.cargoLevel, 10) || 1);
        const myShield = Math.max(1, parseInt(ps.shieldLevel || this.shieldLevel, 10) || 1);
        const myTurret = Math.max(1, parseInt(ps.turretLevel || this.turretLevel, 10) || 1);
        const myPower = Math.max(100, Number(ps.fleetPower || (window.polySpace && typeof window.polySpace.getFleetPower === 'function' ? window.polySpace.getFleetPower() : 100)) || 100);
        const myPgtMined = Math.max(0, Number(ps.pgtMinedTotal) || 0);
        const myMineralsMined = Math.max(0, parseInt(ps.mineralsMinedTotal, 10) || 0);

        const summaryEl = document.getElementById('rank-my-summary');
        if (summaryEl) {
          summaryEl.innerHTML = `
            <span style="display:flex; flex-wrap:wrap; align-items:center; gap:4px;">
              <strong>Your Fleet:</strong>
              <span style="font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:rgba(0,240,255,0.1); border:1px solid rgba(0,240,255,0.28); color:#67e8f9;">🚀 W${myWarp}</span>
              <span style="font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:rgba(255,153,0,0.1); border:1px solid rgba(255,153,0,0.3); color:#fdba74;">🔫 L${myLaser}</span>
              <span style="font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:rgba(0,255,136,0.1); border:1px solid rgba(0,255,136,0.28); color:#86efac;">📦 C${myCargo}</span>
              <span style="font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.32); color:#38bdf8;">🛡️ S${myShield}</span>
              <span style="font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:rgba(255,77,121,0.12); border:1px solid rgba(255,77,121,0.32); color:#ff4d79;">☄️ T${myTurret}</span>
            </span>
            <span>Power: <strong style="color:#00f0ff;">⚡ ${Math.round(myPower).toLocaleString()}</strong> • Mined: <strong style="color:#ffd700;">💎 ${myPgtMined.toLocaleString(undefined, { maximumFractionDigits: 2 })} PGT</strong> • <strong style="color:#86efac;">🪨 ${myMineralsMined.toLocaleString()}</strong></span>
          `;
        }

        const wrapEl = document.getElementById('rank-table-wrap');
        if (!wrapEl) return;

        const nowMs = Date.now();
        let mapped = null;
        if (this._rankFleetCache && (nowMs - this._rankFleetCacheAt < 45000)) {
          mapped = this._rankFleetCache.slice();
        } else if (window.polySpace && Array.isArray(window.polySpace._fleetLbCachedMapped) && window.polySpace._fleetLbCachedMapped.length > 0) {
          mapped = window.polySpace._fleetLbCachedMapped.slice();
        }

        if (!mapped) {
          wrapEl.innerHTML = '<div style="text-align:center; padding:18px; color:#94a3b8;">⏳ Loading live Fleet Power rankings...</div>';
          const { sb } = this._getSupabaseAndPlayerId();
          let rawData = [];
          if (sb) {
            try {
              const { data: rpcData, error: rpcErr } = await sb.rpc('get_fleet_power_leaderboard', { p_limit: 500 });
              if (rpcData && !rpcErr && Array.isArray(rpcData)) {
                rawData = rpcData;
              } else {
                const { data } = await sb
                  .from('users')
                  .select('player_id, linked_wallet_address, user_id, username, vip_until, vip_level, equipped_starship, is_banned, space_state')
                  .not('space_state', 'is', null)
                  .limit(1000);
                if (Array.isArray(data)) rawData = data;
              }
            } catch (err) {
              console.warn('[PolySpaceGalaxy] Fleet leaderboard load error:', err);
            }
          }

          const activePId = (window.appState && window.appState.state ? (window.appState.state.playerId || '') : '').toLowerCase();
          const activeLinked = (window.appState && window.appState.state ? (window.appState.state.linkedWalletAddress || window.appState.state.walletAddress || '') : '').toLowerCase();
          const activeUName = (window.appState && window.appState.state ? (window.appState.state.username || '') : '').toLowerCase();

          let userFound = false;
          const seenIdentities = new Set();
          mapped = [];

          rawData.forEach((u) => {
            if (u.is_banned === true) return;
            let isUser = window.checkIsUserRow ? window.checkIsUserRow(u) : false;
            if (!isUser) {
              const uPid = (u.player_id || '').toLowerCase();
              const uLinked = (u.linked_wallet_address || '').toLowerCase();
              const uName = (u.username || '').toLowerCase();
              if (uPid && activePId && uPid === activePId) isUser = true;
              else if (uLinked && activeLinked && uLinked === activeLinked) isUser = true;
              else if (uName && activeUName && uName === activeUName) isUser = true;
            }
            if (isUser) userFound = true;

            const identityKey = (u.user_id || u.player_id || u.linked_wallet_address || u.username || '').toLowerCase();
            if (identityKey && seenIdentities.has(identityKey)) return;
            if (identityKey) seenIdentities.add(identityKey);

            const ss = (u.space_state && typeof u.space_state === 'object') ? u.space_state : {};
            const power = (u.fleet_power != null ? parseInt(u.fleet_power, 10) : parseInt(ss.fleetPower, 10)) || 100;
            const warpLevel = Math.max(1, parseInt(ss.warpLevel, 10) || 1);
            const laserLevel = Math.max(1, parseInt(ss.laserLevel, 10) || 1);
            const cargoLevel = Math.max(1, parseInt(ss.cargoLevel, 10) || 1);
            const shieldLevel = Math.max(1, parseInt(ss.shieldLevel, 10) || 1);
            const turretLevel = Math.max(1, parseInt(ss.turretLevel, 10) || 1);
            const pgtMined = Math.max(0, parseFloat(ss.pgtMinedTotal) || 0);
            const mineralsMined = Math.max(0, parseInt(ss.mineralsMinedTotal, 10) || 0);

            mapped.push({
              rawUser: u,
              playerId: u.player_id || '',
              power: isUser ? Math.max(power, Math.round(myPower)) : power,
              warpLevel: isUser ? Math.max(warpLevel, myWarp) : warpLevel,
              laserLevel: isUser ? Math.max(laserLevel, myLaser) : laserLevel,
              cargoLevel: isUser ? Math.max(cargoLevel, myCargo) : cargoLevel,
              shieldLevel: isUser ? Math.max(shieldLevel, myShield) : shieldLevel,
              turretLevel: isUser ? Math.max(turretLevel, myTurret) : turretLevel,
              pgtMined: isUser ? Math.max(pgtMined, myPgtMined) : pgtMined,
              mineralsMined: isUser ? Math.max(mineralsMined, myMineralsMined) : mineralsMined,
              isUser
            });
          });

          if (!userFound && window.appState && window.appState.state) {
            const uState = window.appState.state;
            const pidVal = uState.playerId || uState.walletAddress || '';
            mapped.push({
              rawUser: {
                player_id: pidVal,
                linked_wallet_address: uState.linkedWalletAddress || uState.walletAddress || '',
                username: uState.username || '',
                vip_until: uState.vipUntil || null,
                vip_level: uState.vipLevel || 0,
                equipped_starship: uState.equippedStarship || null
              },
              playerId: pidVal,
              power: Math.round(myPower),
              warpLevel: myWarp,
              laserLevel: myLaser,
              cargoLevel: myCargo,
              shieldLevel: myShield,
              turretLevel: myTurret,
              pgtMined: myPgtMined,
              mineralsMined: myMineralsMined,
              isUser: true
            });
          }

          if (sb && mapped.length > 0) {
            try {
              const topByPower = mapped.slice().sort((a, b) => b.power - a.power).slice(0, 20);
              const topByMined = mapped.slice().sort((a, b) => b.pgtMined - a.pgtMined).slice(0, 20);
              const topByMinerals = mapped.slice().sort((a, b) => b.mineralsMined - a.mineralsMined).slice(0, 20);
              const userEntry = mapped.find(m => m.isUser);
              const candidateIds = Array.from(new Set(
                [...topByPower, ...topByMined, ...topByMinerals, ...(userEntry ? [userEntry] : [])]
                  .map(m => m.playerId)
                  .filter(Boolean)
              ));
              if (candidateIds.length > 0) {
                const { data: metaRows } = await sb
                  .from('users')
                  .select('player_id, vip_until, vip_level, equipped_starship, is_banned')
                  .in('player_id', candidateIds);
                if (Array.isArray(metaRows)) {
                  const metaById = new Map();
                  metaRows.forEach(r => { if (r.player_id) metaById.set(r.player_id.toLowerCase(), r); });
                  for (let i = mapped.length - 1; i >= 0; i--) {
                    const meta = metaById.get((mapped[i].playerId || '').toLowerCase());
                    if (meta) {
                      if (meta.is_banned === true) { mapped.splice(i, 1); continue; }
                      mapped[i].rawUser = {
                        ...mapped[i].rawUser,
                        vip_until: meta.vip_until,
                        vip_level: meta.vip_level,
                        equipped_starship: meta.equipped_starship
                      };
                    }
                  }
                }
              }
            } catch (_) {}
          }

          this._rankFleetCache = mapped.slice();
          this._rankFleetCacheAt = Date.now();
        }

        mapped.sort((a, b) => {
          if (mode === 'mined') return (b.pgtMined !== a.pgtMined) ? (b.pgtMined - a.pgtMined) : (b.power - a.power);
          if (mode === 'minerals') return (b.mineralsMined !== a.mineralsMined) ? (b.mineralsMined - a.mineralsMined) : (b.pgtMined - a.pgtMined);
          return (b.power !== a.power) ? (b.power - a.power) : (b.pgtMined - a.pgtMined);
        });

        if (mapped.length === 0) {
          wrapEl.innerHTML = '<div style="text-align:center; padding:18px; color:#94a3b8;">No fleet commanders ranked yet. Upgrade your ship to claim #1!</div>';
          return;
        }

        const buildFleetRow = (player, rank, isPinned = false) => {
          const badge = rank === 1 ? '🥇 ' : rank === 2 ? '🥈 ' : rank === 3 ? '🥉 ' : `#${rank} `;
          const u = player.rawUser || {};
          const addr = u.linked_wallet_address || u.player_id || '';
          let nameHtml = '';
          if (window.formatLeaderboardName) {
            nameHtml = window.formatLeaderboardName(u, player.isUser, true);
          } else if (u.username && u.username.trim().length > 0) {
            nameHtml = this._escapeHtml(u.username);
          } else if (addr.length >= 10) {
            nameHtml = `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
          } else {
            nameHtml = this._escapeHtml(addr || 'Commander');
          }

          const minedFmt = Number(player.pgtMined || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          const minFmt = Number(player.mineralsMined || 0).toLocaleString();
          let primaryStat = '';
          let secondaryStat = '';
          if (mode === 'mined') {
            primaryStat = `<strong style="color:#ffd700; font-size:0.86rem;">💎 ${minedFmt} PGT</strong>`;
            secondaryStat = `<span style="color:#94a3b8; font-size:0.69rem; font-weight:700;"><span style="color:#00f0ff;">⚡ ${player.power.toLocaleString()}</span> • <span style="color:#86efac;">🪨 ${minFmt}</span></span>`;
          } else if (mode === 'minerals') {
            primaryStat = `<strong style="color:#00ff88; font-size:0.86rem;">🪨 ${minFmt} Minerals</strong>`;
            secondaryStat = `<span style="color:#94a3b8; font-size:0.69rem; font-weight:700;"><span style="color:#ffd700;">💎 ${minedFmt} PGT</span> • <span style="color:#00f0ff;">⚡ ${player.power.toLocaleString()}</span></span>`;
          } else {
            primaryStat = `<strong style="color:#00f0ff; font-size:0.86rem;">⚡ ${player.power.toLocaleString()} Power</strong>`;
            secondaryStat = `<span style="color:#94a3b8; font-size:0.69rem; font-weight:700;"><span style="color:#ffd700;">💎 ${minedFmt} PGT</span> • <span style="color:#86efac;">🪨 ${minFmt}</span></span>`;
          }

          const podiumBorder = rank === 1 ? 'rgba(255,215,0,0.5)' : rank === 2 ? 'rgba(192,192,192,0.4)' : rank === 3 ? 'rgba(205,127,50,0.4)' : 'rgba(255,255,255,0.08)';
          const rowBg = player.isUser ? 'rgba(0,240,255,0.12)' : (rank <= 3 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.025)');
          return `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 10px; background:${rowBg}; border:1px solid ${player.isUser ? '#00f0ff' : podiumBorder}; border-radius:8px; flex-wrap:wrap; ${isPinned ? 'opacity:0.96;' : ''}">
              <div style="display:flex; flex-direction:column; gap:4px; min-width:170px; flex:1 1 200px;">
                <div style="line-height:1.35;">
                  <span style="font-weight:800; margin-right:4px;">${badge}</span>${nameHtml}${player.isUser ? ' <span style="color:#00f0ff; font-size:0.72rem; font-weight:800;">(You)</span>' : ''}
                </div>
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:4px;">
                  <span title="Warp Drive Level" style="font-size:0.66rem; font-weight:700; padding:1px 5px; border-radius:4px; background:rgba(0,240,255,0.1); border:1px solid rgba(0,240,255,0.28); color:#67e8f9;">🚀 W${player.warpLevel}</span>
                  <span title="Mining Laser Level" style="font-size:0.66rem; font-weight:700; padding:1px 5px; border-radius:4px; background:rgba(255,153,0,0.1); border:1px solid rgba(255,153,0,0.3); color:#fdba74;">🔫 L${player.laserLevel}</span>
                  <span title="Quantum Cargo Level" style="font-size:0.66rem; font-weight:700; padding:1px 5px; border-radius:4px; background:rgba(0,255,136,0.1); border:1px solid rgba(0,255,136,0.28); color:#86efac;">📦 C${player.cargoLevel}</span>
                  <span title="Quantum Shield Level" style="font-size:0.66rem; font-weight:700; padding:1px 5px; border-radius:4px; background:rgba(56,189,248,0.12); border:1px solid rgba(56,189,248,0.32); color:#38bdf8;">🛡️ S${player.shieldLevel || 1}</span>
                  <span title="Plasma Turrets Level" style="font-size:0.66rem; font-weight:700; padding:1px 5px; border-radius:4px; background:rgba(255,77,121,0.12); border:1px solid rgba(255,77,121,0.32); color:#ff4d79;">☄️ T${player.turretLevel || 1}</span>
                </div>
              </div>
              <div style="display:flex; flex-direction:column; align-items:flex-end; gap:2px; white-space:nowrap;">
                ${primaryStat}
                ${secondaryStat}
              </div>
            </div>
          `;
        };

        const top20 = mapped.slice(0, 20);
        let cardsHtml = `<div style="display:flex; flex-direction:column; gap:6px;">` + top20.map((p, i) => buildFleetRow(p, i + 1, false)).join('');
        const userIdx = mapped.findIndex(p => p.isUser);
        if (userIdx >= 20) {
          cardsHtml += `<div style="font-size:0.7rem; font-weight:800; color:#00f0ff; letter-spacing:0.5px; margin-top:4px; padding-top:6px; border-top:1px dashed rgba(0,240,255,0.25);">⚡ YOUR STANDING</div>`;
          cardsHtml += buildFleetRow(mapped[userIdx], userIdx + 1, true);
        }
        cardsHtml += `</div>`;
        wrapEl.innerHTML = cardsHtml;
      }

      _applyTradeSpaceState(newSpaceState) {
        if (!newSpaceState || typeof newSpaceState !== 'object') return;
        if (window.polySpace && window.polySpace.state) {
          window.polySpace.state = { ...window.polySpace.state, ...newSpaceState };
          try { localStorage.setItem('polyspace_state', JSON.stringify(window.polySpace.state)); } catch (_) {}
          if (typeof window.polySpace.updateUI === 'function') window.polySpace.updateUI();
        }
        if (window.appState) {
          window.appState.update({ spaceState: { ...(window.appState.state && window.appState.state.spaceState), ...newSpaceState } });
        }
        this._lastDisplayedOres = null;
      }

      _getFairTradeEquivalent(offerKey, offerAmt, wantKey) {
        // Exact Planetary Ore Refinery ratios (in Iron-equivalent units):
        // 1,500 Iron = 400 Titanium (3.75), 1,000 Titanium = 300 Quantum (12.5), 5,000 Quantum = 2 Rare PGT Ore (31,250)
        const unitVal = { iron: 1, titanium: 3.75, quantum: 12.5, pgtOre: 31250 };
        const oVal = unitVal[offerKey] || 1;
        const wVal = unitVal[wantKey] || 1;
        return Math.max(2, Math.round((offerAmt * oVal) / wVal));
      }

      _getTradeAdvantageBadgeHtml(tb) {
        if (!tb) return '';
        const parseKey = (label) => {
          const s = String(label || '').toLowerCase();
          if (s.includes('pgt')) return 'pgtOre';
          if (s.includes('quant')) return 'quantum';
          if (s.includes('tit')) return 'titanium';
          return 'iron';
        };
        const unitVal = { iron: 1, titanium: 3.75, quantum: 12.5, pgtOre: 31250 };
        const offerKey = parseKey(tb.offerAsset);
        const wantKey = parseKey(tb.wantAsset);
        const offerAmt = Number(tb.offerAmt || 0);
        const wantAmt = Number(tb.wantAmt || 0);
        if (offerAmt <= 0 || wantAmt <= 0) return '';

        const burnedOffer = Math.max(1, Math.ceil(offerAmt * 0.05));
        const netReceive = Math.max(1, offerAmt - burnedOffer);
        const receiveVal = netReceive * (unitVal[offerKey] || 1);
        const payVal = wantAmt * (unitVal[wantKey] || 1);
        if (receiveVal <= 0 || payVal <= 0) return '';

        const buyerAdvPct = Math.round(((receiveVal - payVal) / payVal) * 100);
        if (Math.abs(buyerAdvPct) <= 5) {
          return `<span style="display:inline-block; padding:1px 6px; border-radius:4px; font-size:0.66rem; font-weight:800; background:rgba(56,189,248,0.16); border:1px solid rgba(56,189,248,0.45); color:#7dd3fc;">⚖️ Fair Price</span>`;
        }
        if (buyerAdvPct > 2) {
          return `<span style="display:inline-block; padding:1px 6px; border-radius:4px; font-size:0.66rem; font-weight:800; background:rgba(0,255,136,0.16); border:1px solid rgba(0,255,136,0.5); color:#00ff88;">🟢 Buyer +${buyerAdvPct}% advantage</span>`;
        }
        const sellerAdvPct = Math.max(1, Math.round(((payVal - receiveVal) / receiveVal) * 100));
        return `<span style="display:inline-block; padding:1px 6px; border-radius:4px; font-size:0.66rem; font-weight:800; background:rgba(245,158,11,0.18); border:1px solid rgba(245,158,11,0.55); color:#fbbf24;">🟠 Seller +${sellerAdvPct}% advantage</span>`;
      }

      updateTradeFairPrice() {
        const oreBar = document.getElementById('trade-post-ore-bar');
        if (oreBar) oreBar.innerHTML = this._renderHubOreBarHtml();
        const box = document.getElementById('trade-fair-price-box');
        if (!box) return;
        const offerLabel = document.getElementById('beacon-offer-asset')?.value || '';
        const wantLabel = document.getElementById('beacon-want-asset')?.value || '';
        const offerKey = this._assetLabelToKey(offerLabel);
        const wantKey = this._assetLabelToKey(wantLabel);
        const offerAmt = Math.max(0, parseInt(document.getElementById('beacon-offer-amt')?.value, 10) || 0);
        const wantAmt = Math.max(0, parseInt(document.getElementById('beacon-want-amt')?.value, 10) || 0);

        if (offerKey === wantKey) {
          box.innerHTML = '<span style="color:#ff4d79; font-weight:800;">⚠️ Offer and Request assets must be different.</span>';
          return;
        }
        const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
        const avail = Math.floor(Number(ps[offerKey] || 0));
        const fairWant = this._getFairTradeEquivalent(offerKey, Math.max(2, offerAmt), wantKey);

        let tagHtml = '';
        if (offerAmt > avail) {
          tagHtml = `<span style="color:#ff4d79; font-weight:800;">⚠️ Exceeds your balance (${avail.toLocaleString()})</span>`;
        } else if (offerAmt > 0 && wantAmt > 0) {
          tagHtml = this._getTradeAdvantageBadgeHtml({
            offerAsset: offerLabel,
            wantAsset: wantLabel,
            offerAmt,
            wantAmt
          });
        }

        box.innerHTML = `
          <div>
            <span style="color:#fde047; font-weight:800;">⚖️ Refinery Fair Value:</span>
            <strong style="color:#fff;">${fairWant.toLocaleString()} ${this._escapeHtml(wantLabel)}</strong>
            <span style="margin-left:6px;">${tagHtml}</span>
          </div>
          <button type="button" class="btn" style="padding:3px 8px; font-size:0.68rem; border-color:#ffd700; color:#fde047;" onclick="window.PolySpaceGalaxy.instance.applyFairTradePrice()">✨ Set Fair</button>
        `;
      }

      applyFairTradePrice() {
        const offerKey = this._assetLabelToKey(document.getElementById('beacon-offer-asset')?.value || '');
        const wantKey = this._assetLabelToKey(document.getElementById('beacon-want-asset')?.value || '');
        const offerAmt = Math.max(2, parseInt(document.getElementById('beacon-offer-amt')?.value, 10) || 2);
        if (offerKey === wantKey) return;
        const fairWant = this._getFairTradeEquivalent(offerKey, offerAmt, wantKey);
        const wantInput = document.getElementById('beacon-want-amt');
        if (wantInput) wantInput.value = String(fairWant);
        this.updateTradeFairPrice();
      }

      openPostTradeBeacon() {
        this.selectedBeacon = null;
        document.getElementById('trade-subtitle').innerText = `POST AT YOUR COORDS (X: ${Math.round(this.ship2D.x)}, Y: ${Math.round(this.ship2D.y)})`;
        document.getElementById('trade-title').innerText = '🤝 DROP OPEN TRADE BEACON';
        document.getElementById('trade-post-view').style.display = 'block';
        document.getElementById('trade-accept-view').style.display = 'none';
        document.getElementById('trade-modal').style.display = 'flex';
        this.updateTradeFairPrice();
      }

      async deployTradeBeacon() {
        const offerLabel = document.getElementById('beacon-offer-asset').value;
        const offerKey = this._assetLabelToKey(offerLabel);
        const offerAmt = Math.max(2, parseInt(document.getElementById('beacon-offer-amt').value, 10) || 2);
        const wantLabel = document.getElementById('beacon-want-asset').value;
        const wantKey = this._assetLabelToKey(wantLabel);
        const wantAmt = Math.max(2, parseInt(document.getElementById('beacon-want-amt').value, 10) || 2);
        const bx = Math.round(this.ship2D.x);
        const by = Math.round(this.ship2D.y);

        const { sb, pid } = this._getSupabaseAndPlayerId();
        if (!sb || !pid) {
          this.showToast('⚠️ Connect your account to drop a live Trade Beacon.');
          return;
        }
        const { data, error } = await sb.rpc('create_polyspace_trade_beacon', {
          p_player_id: pid,
          p_x: bx,
          p_y: by,
          p_offer_asset: offerKey,
          p_offer_amount: offerAmt,
          p_want_asset: wantKey,
          p_want_amount: wantAmt
        });
        if (error || !data || !data.success) {
          this.showToast(`❌ ${(data && data.error) || (error && error.message) || 'Could not drop Trade Beacon.'}`);
          return;
        }
        if (data.new_space_state) {
          this._applyTradeSpaceState(data.new_space_state);
        }
        document.getElementById('trade-modal').style.display = 'none';
        await this.loadTradeBeaconsFromDB();
        if (this.livePresenceChannel) {
          this.livePresenceChannel.send({ type: 'broadcast', event: 'beacon_updated', payload: { by: pid } });
        }
        const _sellerName = ((window.appState && window.appState.state && window.appState.state.username) || pid.slice(0, 8));
        this.broadcastGalaxyActivity('trade_post', `🤝 ${_sellerName} posted ${offerAmt.toLocaleString()} ${offerLabel} ⇄ ${wantAmt.toLocaleString()} ${wantLabel}`, { x: bx, y: by }, '#00ff88');
        this.showToast(`📡 Live Trade Beacon dropped at (${bx}, ${by}): ${offerAmt.toLocaleString()} ${offerLabel} for ${wantAmt.toLocaleString()} ${wantLabel}!`);
      }

      openInspectTradeBeacon(tb) {
        this.selectedBeacon = tb;
        const burnedOffer = Math.max(1, Math.ceil(tb.offerAmt * 0.05));
        const netReceive = Math.max(1, tb.offerAmt - burnedOffer);
        document.getElementById('trade-subtitle').innerText = `TRADE BEACON AT (X: ${tb.x}, Y: ${tb.y}) • POSTED BY ${tb.seller.toUpperCase()}`;
        document.getElementById('trade-title').innerText = tb.isMine ? '📡 YOUR ACTIVE TRADE BEACON' : `🤝 TRADE OFFER FROM ${tb.seller.toUpperCase()}`;
        document.getElementById('trade-post-view').style.display = 'none';
        document.getElementById('trade-accept-view').style.display = 'block';
        const advBadge = this._getTradeAdvantageBadgeHtml(tb);
        document.getElementById('beacon-detail-box').innerHTML = `
          <div><strong style="color:#00ff88;">YOU RECEIVE:</strong> ${netReceive.toLocaleString()} ${tb.offerAsset} <span style="color:#94a3b8; font-size:0.74rem;">(${tb.offerAmt.toLocaleString()} − ${burnedOffer.toLocaleString()} burned)</span></div>
          <div><strong style="color:#ffd700;">YOU PAY:</strong> ${tb.wantAmt.toLocaleString()} ${tb.wantAsset} <span style="color:#94a3b8; font-size:0.74rem;">(5% burn fee applies)</span></div>
          ${advBadge ? `<div style="margin-top:6px;">${advBadge} <span style="color:#94a3b8; font-size:0.68rem;">(vs. Forge Prime Refinery)</span></div>` : ''}
        `;
        const btn = document.getElementById('btn-accept-beacon');
        btn.innerText = tb.isMine ? '🗑️ CANCEL & RECLAIM' : '✅ 1-CLICK ACCEPT TRADE';
        btn.style.borderColor = tb.isMine ? '#ff0055' : '#00ff88';
        document.getElementById('trade-modal').style.display = 'flex';
      }

      async acceptSelectedBeacon() {
        const tb = this.selectedBeacon;
        if (!tb) return;
        const { sb, pid } = this._getSupabaseAndPlayerId();
        if (!sb || !pid) {
          this.showToast('⚠️ Connect your account to trade.');
          return;
        }
        const rpcName = tb.isMine ? 'cancel_polyspace_trade_beacon' : 'accept_polyspace_trade_beacon';
        const { data, error } = await sb.rpc(rpcName, { p_player_id: pid, p_beacon_id: tb.id });
        if (error || !data || !data.success) {
          this.showToast(`❌ ${(data && data.error) || (error && error.message) || 'Trade failed.'}`);
          return;
        }
        if (data.new_space_state) {
          this._applyTradeSpaceState(data.new_space_state);
        }
        this.selectedBeacon = null;
        document.getElementById('trade-modal').style.display = 'none';
        await this.loadTradeBeaconsFromDB();
        if (this.livePresenceChannel) {
          this.livePresenceChannel.send({ type: 'broadcast', event: 'beacon_updated', payload: { by: pid } });
        }
        if (tb.isMine) {
          this.showToast(`🔄 Cancelled Trade Beacon — ${tb.offerAmt.toLocaleString()} ${tb.offerAsset} refunded!`);
        } else {
          const netReceive = Number(data.received_amount || Math.max(1, Math.floor(tb.offerAmt * 0.95)));
          const _buyerName = ((window.appState && window.appState.state && window.appState.state.username) || pid.slice(0, 8));
          this.broadcastGalaxyActivity('trade_fill', `💰 ${_buyerName} filled ${tb.seller}'s trade (${netReceive.toLocaleString()} ${tb.offerAsset})`, { x: tb.x, y: tb.y }, '#38bdf8');
          this.showToast(`✅ Trade Complete with ${tb.seller}! Received ${netReceive.toLocaleString()} ${tb.offerAsset} (5% burn applied).`);
        }
      }

      // --------------------------------------------------------------------------
      // 3D. FORGE PRIME (ORE REFINERY PLANET) & BAZAAR MOON (ALL PLAYER TRADES)
      // --------------------------------------------------------------------------
      getTradeMoonPos(nowMs = performance.now()) {
        const th = this.tradeHub || { x: -1120, y: -360, moonOrbit: 155, moonSpeed: 0.14 };
        const ang = (nowMs / 1000) * th.moonSpeed + 0.8;
        return {
          x: th.x + Math.cos(ang) * th.moonOrbit,
          y: th.y + Math.sin(ang) * th.moonOrbit,
          angle: ang
        };
      }

      flyToTradeHub() {
        if (this.mode !== 'galaxy') this.switchMode('galaxy');
        const th = this.tradeHub;
        const ang = Math.atan2(this.ship2D.y - th.y, this.ship2D.x - th.x);
        this.ship2D.targetX = Math.round(th.x + Math.cos(ang) * 185);
        this.ship2D.targetY = Math.round(th.y + Math.sin(ang) * 185);
        this.followShip2D = true;
        this.showToast(`🌙 Autopilot locked onto Forge Prime & Bazaar Moon (${th.x}, ${th.y})!`);
      }

      _renderHubOreBarHtml() {
        const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
        return `
          <div style="color:#cbd5e1;">🪨 <strong>${Math.floor(Number(ps.iron || 0)).toLocaleString()}</strong></div>
          <div style="color:#38bdf8;">⚙️ <strong>${Math.floor(Number(ps.titanium || 0)).toLocaleString()}</strong></div>
          <div style="color:#c084fc;">💎 <strong>${Math.floor(Number(ps.quantum || 0)).toLocaleString()}</strong></div>
          <div style="color:#fde047;">☄️ <strong>${Math.floor(Number(ps.pgtOre || 0)).toLocaleString()}</strong></div>
        `;
      }

      openRefineryModal() {
        const bar = document.getElementById('refinery-ore-bar');
        if (bar) bar.innerHTML = this._renderHubOreBarHtml();
        const modal = document.getElementById('refinery-modal');
        if (modal) modal.style.display = 'flex';
      }

      async smeltFromRefineryModal(recipe) {
        if (this._isSmeltingInModal) return;
        this._isSmeltingInModal = true;
        try {
          if (window.polySpace && typeof window.polySpace.smeltOre === 'function') {
            await window.polySpace.smeltOre(recipe);
          } else if (typeof window.smeltSpaceOre === 'function') {
            await window.smeltSpaceOre(recipe);
          } else {
            this.showToast('⚠️ Ore Refinery unavailable right now.');
            return;
          }
          // Force live refresh of modal ore bar + fullscreen ore pill
          this._lastDisplayedOres = null;
          const bar = document.getElementById('refinery-ore-bar');
          if (bar) bar.innerHTML = this._renderHubOreBarHtml();
          const mBar = document.getElementById('moon-market-ore-bar');
          if (mBar) mBar.innerHTML = this._renderHubOreBarHtml();
        } finally {
          this._isSmeltingInModal = false;
        }
      }

      async openMoonMarketModal() {
        const modal = document.getElementById('moon-market-modal');
        const listEl = document.getElementById('moon-market-list');
        const bar = document.getElementById('moon-market-ore-bar');
        if (bar) bar.innerHTML = this._renderHubOreBarHtml();
        if (listEl) listEl.innerHTML = '<div style="text-align:center; color:#94a3b8; padding:18px;">📡 Scanning galaxy trade beacons...</div>';
        if (modal) modal.style.display = 'flex';
        await this.loadTradeBeaconsFromDB();
        this.renderMoonMarketList();
      }

      renderMoonMarketList() {
        const listEl = document.getElementById('moon-market-list');
        const bar = document.getElementById('moon-market-ore-bar');
        if (bar) bar.innerHTML = this._renderHubOreBarHtml();
        if (!listEl) return;
        const list = this.tradeBeacons || [];
        if (list.length === 0) {
          listEl.innerHTML = '<div style="text-align:center; color:#94a3b8; padding:22px; background:rgba(255,255,255,0.03); border-radius:8px;">🌙 No active player trades across the Galaxy yet.<br/><span style="color:#67e8f9; font-size:0.72rem;">Click 📡 Post Trade above to list the first offer!</span></div>';
          return;
        }
        listEl.innerHTML = list.map((tb) => {
          const safeId = this._escapeHtml(tb.id);
          const safeSeller = this._escapeHtml(tb.seller || 'Pilot');
          const burnedOffer = Math.max(1, Math.ceil(tb.offerAmt * 0.05));
          const netReceive = Math.max(1, tb.offerAmt - burnedOffer);
          const btnHtml = tb.isMine
            ? `<button class="btn" style="padding:5px 10px; font-size:0.72rem; border-color:#ff0055; color:#ff94b4; background:rgba(255,0,85,0.18);" onclick="window.PolySpaceGalaxy.instance.acceptOrCancelMoonTrade('${safeId}')">❌ CANCEL</button>`
            : `<button class="btn" style="padding:5px 11px; font-size:0.72rem; border-color:#00ff88; color:#000; background:linear-gradient(135deg,#00ff88,#059669); font-weight:900;" onclick="window.PolySpaceGalaxy.instance.acceptOrCancelMoonTrade('${safeId}')">✅ ACCEPT</button>`;
          const swapHtml = tb.isMine
            ? `<div style="display:flex; flex-direction:column; gap:2px; font-size:0.76rem; font-weight:800;">
                <div><span style="color:#94a3b8; font-size:0.68rem;">🔒 ESCROWED:</span> <span style="color:#00f0ff;">${Number(tb.offerAmt).toLocaleString()} ${this._escapeHtml(tb.offerAsset)}</span></div>
                <div><span style="color:#94a3b8; font-size:0.68rem;">🎯 ASKING:</span> <span style="color:#fde047;">${Number(tb.wantAmt).toLocaleString()} ${this._escapeHtml(tb.wantAsset)}</span></div>
              </div>`
            : `<div style="display:flex; flex-direction:column; gap:2px; font-size:0.76rem; font-weight:800;">
                <div><span style="color:#00ff88; font-size:0.68rem;">📥 YOU RECEIVE:</span> <span style="color:#00ff88;">+${netReceive.toLocaleString()} ${this._escapeHtml(tb.offerAsset)}</span> <span style="color:#64748b; font-size:0.66rem; font-weight:600;">(after 5% burn)</span></div>
                <div><span style="color:#ffd700; font-size:0.68rem;">📤 YOU PAY:</span> <span style="color:#ffd700;">-${Number(tb.wantAmt).toLocaleString()} ${this._escapeHtml(tb.wantAsset)}</span></div>
              </div>`;
          const advBadge = this._getTradeAdvantageBadgeHtml(tb);
          return `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; background:rgba(15,23,42,0.78); border:1px solid ${tb.isMine ? 'rgba(0,240,255,0.38)' : 'rgba(0,255,136,0.3)'}; border-radius:9px; padding:9px 11px; flex-wrap:wrap;">
              <div style="min-width:0; flex:1;">
                <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px; font-size:0.7rem; color:${tb.isMine ? '#38bdf8' : '#94a3b8'}; margin-bottom:4px;">
                  <span>🛸 <strong style="color:#fff;">${safeSeller}</strong>${tb.isMine ? ' <span style="color:#38bdf8;">(You)</span>' : ''} • <span style="font-family:monospace;">(${tb.x}, ${tb.y})</span></span>
                  ${advBadge}
                </div>
                ${swapHtml}
              </div>
              <div style="flex-shrink:0;">${btnHtml}</div>
            </div>
          `;
        }).join('');
      }

      async acceptOrCancelMoonTrade(beaconId) {
        const tb = (this.tradeBeacons || []).find(b => String(b.id) === String(beaconId));
        if (!tb) return;
        this.selectedBeacon = tb;
        await this.acceptSelectedBeacon();
        this.renderMoonMarketList();
      }

      drawTradeHub2D(ctx, zoom = 1) {
        const th = this.tradeHub;
        if (!th) return;
        const nowMs = performance.now();
        const t = nowMs / 1000;
        const moon = this.getTradeMoonPos(nowMs);
        const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));

        ctx.save();

        // 1. Forge Prime Soft Molten Aura
        const aura = ctx.createRadialGradient(th.x, th.y, th.planetRadius * 0.25, th.x, th.y, th.planetRadius * 2.0);
        aura.addColorStop(0, 'rgba(245, 158, 11, 0.30)');
        aura.addColorStop(0.55, 'rgba(234, 88, 12, 0.12)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(th.x, th.y, th.planetRadius * 2.0, 0, Math.PI * 2);
        ctx.fill();

        // 2. Bazaar Moon Orbit Path
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = 1.4 / Math.sqrt(Math.max(0.2, zoom));
        ctx.setLineDash([7, 9]);
        ctx.beginPath();
        ctx.arc(th.x, th.y, th.moonOrbit, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // 3. Forge Prime Planet (Industrial Molten Refinery World)
        ctx.save();
        ctx.translate(th.x, th.y);
        const pGrad = ctx.createRadialGradient(-th.planetRadius * 0.3, -th.planetRadius * 0.3, th.planetRadius * 0.1, 0, 0, th.planetRadius);
        pGrad.addColorStop(0, '#fde047');
        pGrad.addColorStop(0.35, '#ea580c');
        pGrad.addColorStop(0.78, '#7c2d12');
        pGrad.addColorStop(1, '#1c0a04');
        ctx.fillStyle = pGrad;
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, th.planetRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glowing Smelter Equator Band & Orbital Ring
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, th.planetRadius * 1.38, th.planetRadius * 0.36, -0.32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Forge Prime Label
        ctx.fillStyle = '#fde047';
        ctx.font = `900 ${Math.round(11.5 * uiScale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('🏭 Forge Prime (Refinery)', th.x, th.y - th.planetRadius - 10 * uiScale);

        // 4. Orbiting Bazaar Moon (Silvery-Cyan Player Trade Hub)
        ctx.save();
        ctx.translate(moon.x, moon.y);
        const mGlow = ctx.createRadialGradient(0, 0, th.moonRadius * 0.3, 0, 0, th.moonRadius * 1.9);
        mGlow.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
        mGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = mGlow;
        ctx.beginPath();
        ctx.arc(0, 0, th.moonRadius * 1.9, 0, Math.PI * 2);
        ctx.fill();

        const mGrad = ctx.createRadialGradient(-th.moonRadius * 0.32, -th.moonRadius * 0.32, 3, 0, 0, th.moonRadius);
        mGrad.addColorStop(0, '#f8fafc');
        mGrad.addColorStop(0.5, '#94a3b8');
        mGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = mGrad;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, th.moonRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Subtle Moon Craters
        ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
        ctx.beginPath();
        ctx.arc(-8, -5, 5.5, 0, Math.PI * 2);
        ctx.arc(9, 7, 4.2, 0, Math.PI * 2);
        ctx.arc(4, -10, 3, 0, Math.PI * 2);
        ctx.fill();

        // Orbiting Trade Pulse Ring
        const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
        ctx.strokeStyle = `rgba(0, 255, 136, ${0.3 + pulse * 0.45})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, th.moonRadius + 6 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Bazaar Moon Label with Live Open Trade Count
        const openCount = (this.tradeBeacons && this.tradeBeacons.length) || 0;
        ctx.fillStyle = openCount > 0 ? '#00ff88' : '#7dd3fc';
        ctx.font = `900 ${Math.round(10.5 * uiScale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(`🌙 Trade Moon (${openCount} open)`, moon.x, moon.y - th.moonRadius - 9 * uiScale);

        ctx.restore();
      }

      // --------------------------------------------------------------------------
      // 3E. AEGIS SHIPYARD (HANGAR & DEFENSE UPGRADE STATION PLANET)
      // --------------------------------------------------------------------------
      flyToHangarStation() {
        if (this.mode !== 'galaxy') this.switchMode('galaxy');
        const hs = this.hangarStation || { x: 360, y: -1100, planetRadius: 62 };
        const ang = Math.atan2(this.ship2D.y - hs.y, this.ship2D.x - hs.x);
        this.ship2D.targetX = Math.round(hs.x + Math.cos(ang) * 140);
        this.ship2D.targetY = Math.round(hs.y + Math.sin(ang) * 140);
        this.followShip2D = true;
        this.showToast(`⚙️ Autopilot locked onto Aegis Shipyard (${hs.x}, ${hs.y})!`);
      }

      openHangarStationModal() {
        this.renderHangarStationModal();
        const modal = document.getElementById('hangar-station-modal');
        if (modal) modal.style.display = 'flex';
      }

      renderHangarStationModal() {
        const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
        const balPgt = Number((window.appState && window.appState.state && window.appState.state.balancePgt) || 0);
        const bar = document.getElementById('hangar-station-ore-bar');
        if (bar) {
          bar.innerHTML = `
            <div style="color:#cbd5e1;">🪨 <strong>${Math.floor(Number(ps.iron || 0)).toLocaleString()}</strong></div>
            <div style="color:#38bdf8;">⚙️ <strong>${Math.floor(Number(ps.titanium || 0)).toLocaleString()}</strong></div>
            <div style="color:#c084fc;">💎 <strong>${Math.floor(Number(ps.quantum || 0)).toLocaleString()}</strong></div>
            <div style="color:#fde047;">☄️ <strong>${Math.floor(Number(ps.pgtOre || 0)).toLocaleString()}</strong></div>
            <div style="color:#00ff88;">💰 <strong>${balPgt.toLocaleString(undefined, { maximumFractionDigits: 2 })} PGT</strong></div>
          `;
        }

        const grid = document.getElementById('hangar-station-grid');
        if (!grid) return;

        const getCost = (lvl, part) => {
          if (window.polySpace && typeof window.polySpace.getModuleUpgradeCost === 'function') {
            return window.polySpace.getModuleUpgradeCost(lvl, part);
          }
          const mult = Math.pow(1.45, Math.max(0, lvl - 1));
          return { iron: Math.round(40 * mult), tit: Math.round(10 * mult), pgt: Math.round(50 * mult) };
        };

        const warpLvl = Math.max(1, Number(ps.warpLevel || 1));
        const laserLvl = Math.max(1, Number(ps.laserLevel || 1));
        const cargoLvl = Math.max(1, Number(ps.cargoLevel || 1));
        const shieldLvl = Math.max(1, Number(ps.shieldLevel || 1));
        const turretLvl = Math.max(1, Number(ps.turretLevel || 1));

        const curLaserMult = (window.polySpace && typeof window.polySpace.getLaserMultiplier === 'function')
          ? window.polySpace.getLaserMultiplier(laserLvl)
          : (1 + (laserLvl - 1) * 0.15);
        const curLaserPct = Math.round((curLaserMult - 1) * 100);
        const curCargoPct = Math.round((cargoLvl - 1) * 25);
        const curShieldHp = 400 + shieldLvl * 120;
        const curHullHp = 500 + shieldLvl * 60;
        const curDmg = Math.round(18 + Math.pow(turretLvl, 1.55) * 1.45);
        const turretPattern = turretLvl >= 25 ? 'Quad Singularity' : 'Twin Plasma';

        const ironHave = Number(ps.iron || 0);
        const titHave = Number(ps.titanium || 0);

        const buildCard = ({ part, title, lvl, accent, border, bonusHtml, btnLabel }) => {
          const isMax = lvl >= 50;
          const c = isMax ? null : getCost(lvl, part);
          const canAfford = !isMax && ironHave >= c.iron && titHave >= c.tit && balPgt >= c.pgt;
          const costHtml = isMax
            ? `<div style="font-size:0.72rem; color:#00ff88; font-weight:800; margin:4px 0 8px;">⭐ MAX LEVEL 50 REACHED</div>`
            : `<div style="font-size:0.7rem; color:${canAfford ? '#fde047' : '#94a3b8'}; font-weight:700; margin:4px 0 8px;">Cost: ${c.iron.toLocaleString()} Iron | ${c.tit.toLocaleString()} Tit | ${c.pgt.toLocaleString()} PGT</div>`;
          const btnStyle = isMax
            ? 'width:100%; padding:6px 8px; font-size:0.74rem; opacity:0.5; cursor:default;'
            : (canAfford
              ? `width:100%; padding:6px 8px; font-size:0.74rem; font-weight:900; border-color:${accent}; color:${accent}; background:rgba(0,240,255,0.12); cursor:pointer;`
              : `width:100%; padding:6px 8px; font-size:0.74rem; font-weight:700; border-color:rgba(148,163,184,0.35); color:#94a3b8; background:rgba(15,23,42,0.5); cursor:pointer;`);
          return `
            <div style="background:rgba(15,23,42,0.82); border:1px solid ${border}; border-radius:9px; padding:10px;">
              <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.82rem; margin-bottom:3px;">
                <strong style="color:#fff;">${title}</strong>
                <span style="color:${accent}; font-weight:900;">Lvl ${lvl}</span>
              </div>
              <div style="font-size:0.71rem; color:#cbd5e1; line-height:1.35;">${bonusHtml}</div>
              ${costHtml}
              <button type="button" class="btn" style="${btnStyle}" ${isMax ? 'disabled' : `onclick="window.PolySpaceGalaxy.instance.upgradeFromHangarModal('${part}')"`}>
                ${isMax ? 'MAXED' : btnLabel}
              </button>
            </div>
          `;
        };

        const miningHtml = [
          buildCard({
            part: 'warp', title: '🌀 Warp Drive', lvl: warpLvl, accent: '#00f0ff', border: 'rgba(0,240,255,0.28)',
            bonusHtml: `Faster fleet flights &amp; deep-space sectors (+100 Power/lvl)`,
            btnLabel: '⬆️ Upgrade Warp'
          }),
          buildCard({
            part: 'laser', title: '⚡ Mining Laser', lvl: laserLvl, accent: '#38bdf8', border: 'rgba(56,189,248,0.28)',
            bonusHtml: `<strong>+${curLaserPct}% PGT Yield</strong>${laserLvl >= 35 ? ' • ✨ PGT Ore Active' : ` • 🔒 PGT Ore Lvl 35`}`,
            btnLabel: '⬆️ Upgrade Laser'
          }),
          buildCard({
            part: 'cargo', title: '📦 Cargo Hold', lvl: cargoLvl, accent: '#f59e0b', border: 'rgba(245,158,11,0.28)',
            bonusHtml: `<strong>+${curCargoPct}% Ore Boost</strong> (+50 Power/lvl)`,
            btnLabel: '⬆️ Upgrade Cargo'
          })
        ].join('');

        const combatHtml = [
          buildCard({
            part: 'shield', title: '🛡️ Quantum Shield', lvl: shieldLvl, accent: '#38bdf8', border: 'rgba(56,189,248,0.45)',
            bonusHtml: `<strong>${curShieldHp.toLocaleString()} Shield</strong> • ${curHullHp.toLocaleString()} Hull`,
            btnLabel: '🛡️ Upgrade Shield'
          }),
          buildCard({
            part: 'turret', title: '☄️ Plasma Turrets', lvl: turretLvl, accent: '#ff4d79', border: 'rgba(255,77,121,0.45)',
            bonusHtml: `<strong>${curDmg.toLocaleString()} DMG</strong> (${turretPattern})`,
            btnLabel: '☄️ Upgrade Turrets'
          })
        ].join('');

        const avgGear = ((shieldLvl + turretLvl) / 2).toFixed(1);
        grid.innerHTML = `
          <div style="font-size:0.72rem; font-weight:900; color:#00f0ff; letter-spacing:0.7px; text-transform:uppercase; margin-bottom:6px;">⛏️ Mining Upgrades</div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:8px; margin-bottom:12px;">${miningHtml}</div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; flex-wrap:wrap; gap:6px;">
            <div style="font-size:0.72rem; font-weight:900; color:#ff4d79; letter-spacing:0.7px; text-transform:uppercase;">⚔️ 3D Attack Upgrades</div>
            <div style="font-size:0.7rem; color:#94a3b8; font-weight:700;">Avg Combat Gear: <strong style="color:#38bdf8;">Lvl ${avgGear}</strong></div>
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(185px, 1fr)); gap:8px;">${combatHtml}</div>
        `;
      }

      async upgradeFromHangarModal(part) {
        if (this._isUpgradingInHangarModal) return;
        this._isUpgradingInHangarModal = true;
        try {
          if (window.polySpace && typeof window.polySpace.upgrade === 'function') {
            await window.polySpace.upgrade(part);
            if (typeof window.polySpace.loadFleetPowerLeaderboard === 'function') {
              window.polySpace.loadFleetPowerLeaderboard();
            }
          } else if (typeof window.upgradeSpacePart === 'function') {
            await window.upgradeSpacePart(part);
          } else {
            this.showToast('⚠️ Upgrade station unavailable right now.');
            return;
          }
          // Force live refresh of modal + fullscreen ore pill + 3D gear HUD
          this._lastDisplayedOres = null;
          this.renderHangarStationModal();
          const refBar = document.getElementById('refinery-ore-bar');
          if (refBar) refBar.innerHTML = this._renderHubOreBarHtml();
          const mBar = document.getElementById('moon-market-ore-bar');
          if (mBar) mBar.innerHTML = this._renderHubOreBarHtml();
        } finally {
          this._isUpgradingInHangarModal = false;
        }
      }

      drawHangarStation2D(ctx, zoom = 1) {
        const hs = this.hangarStation;
        if (!hs) return;
        const t = performance.now() / 1000;
        const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));

        ctx.save();

        // 1. Cyan Shield-Dome Aura
        const aura = ctx.createRadialGradient(hs.x, hs.y, hs.planetRadius * 0.25, hs.x, hs.y, hs.planetRadius * 2.05);
        aura.addColorStop(0, 'rgba(0, 240, 255, 0.28)');
        aura.addColorStop(0.55, 'rgba(56, 189, 248, 0.12)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(hs.x, hs.y, hs.planetRadius * 2.05, 0, Math.PI * 2);
        ctx.fill();

        // 2. Rotating Hexagonal Orbital Defense Drydock Ring
        ctx.save();
        ctx.translate(hs.x, hs.y);
        ctx.rotate(t * 0.16);
        const ringR = hs.planetRadius * 1.42;
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.52)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const px = Math.cos(a) * ringR;
          const py = Math.sin(a) * ringR;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        // 6 Docking Beacon Nodes on the Hex Ring
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const bx = Math.cos(a) * ringR;
          const by = Math.sin(a) * ringR;
          ctx.fillStyle = (i % 2 === 0) ? '#00f0ff' : '#ff4d79';
          ctx.beginPath();
          ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 3. Armored Shipyard Planet Core
        ctx.save();
        ctx.translate(hs.x, hs.y);
        const pGrad = ctx.createRadialGradient(-hs.planetRadius * 0.3, -hs.planetRadius * 0.3, hs.planetRadius * 0.12, 0, 0, hs.planetRadius);
        pGrad.addColorStop(0, '#bae6fd');
        pGrad.addColorStop(0.35, '#0284c7');
        pGrad.addColorStop(0.76, '#0f2942');
        pGrad.addColorStop(1, '#020617');
        ctx.fillStyle = pGrad;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, hs.planetRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Equatorial Drydock Belt + Hangar Bay Glyph
        ctx.strokeStyle = 'rgba(255, 77, 121, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, hs.planetRadius * 1.24, hs.planetRadius * 0.30, 0.28, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = `bold ${Math.round(hs.planetRadius * 0.65)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚙️', 0, 1);
        ctx.restore();

        // 4. Label
        ctx.fillStyle = '#7dd3fc';
        ctx.font = `900 ${Math.round(11.5 * uiScale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('⚙️ Aegis Shipyard (Hangar & Upgrades)', hs.x, hs.y - hs.planetRadius - 14 * uiScale);

        ctx.restore();
      }

      flyToHomePlanet(openModalNow = false) {
        if (this.mode !== 'galaxy') this.switchMode('galaxy');
        const hp = this.homePlanet || { x: -360, y: 1100, planetRadius: 62 };
        const ang = Math.atan2(this.ship2D.y - hp.y, this.ship2D.x - hp.x);
        this.ship2D.targetX = Math.round(hp.x + Math.cos(ang) * 145);
        this.ship2D.targetY = Math.round(hp.y + Math.sin(ang) * 145);
        this.followShip2D = true;
        if (openModalNow) {
          this.openMyShipStatsModal('stats');
        } else {
          this.showToast(`🌍 Autopilot locked onto Terra Command (${hp.x}, ${hp.y})!`);
        }
      }

      drawHomePlanet2D(ctx, zoom = 1) {
        const hp = this.homePlanet;
        if (!hp) return;
        const t = performance.now() / 1000;
        const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));

        ctx.save();

        // 1. Emerald & Sapphire Atmospheric Halo
        const aura = ctx.createRadialGradient(hp.x, hp.y, hp.planetRadius * 0.25, hp.x, hp.y, hp.planetRadius * 2.1);
        aura.addColorStop(0, 'rgba(16, 185, 129, 0.30)');
        aura.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, hp.planetRadius * 2.1, 0, Math.PI * 2);
        ctx.fill();

        // 2. Rotating Orbital Telemetry Ring + 4 Relay Satellites
        ctx.save();
        ctx.translate(hp.x, hp.y);
        ctx.rotate(-t * 0.14);
        const ringR = hp.planetRadius * 1.44;
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.48)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          const sx = Math.cos(a) * ringR;
          const sy = Math.sin(a) * ringR;
          ctx.fillStyle = i % 2 === 0 ? '#34d399' : '#38bdf8';
          ctx.beginPath();
          ctx.arc(sx, sy, 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 3. Lush Home Planet Sphere
        ctx.save();
        ctx.translate(hp.x, hp.y);
        const pGrad = ctx.createRadialGradient(-hp.planetRadius * 0.32, -hp.planetRadius * 0.32, hp.planetRadius * 0.1, 0, 0, hp.planetRadius);
        pGrad.addColorStop(0, '#a7f3d0');
        pGrad.addColorStop(0.32, '#10b981');
        pGrad.addColorStop(0.68, '#0369a1');
        pGrad.addColorStop(1, '#082f49');
        ctx.fillStyle = pGrad;
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, hp.planetRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Tilted Command Ring
        ctx.strokeStyle = 'rgba(167, 243, 208, 0.48)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, hp.planetRadius * 1.24, hp.planetRadius * 0.28, -0.24, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = `bold ${Math.round(hp.planetRadius * 0.65)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🌍', 0, 1);
        ctx.restore();

        // 4. Label
        ctx.fillStyle = '#6ee7b7';
        ctx.font = `900 ${Math.round(11.5 * uiScale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('🌍 Terra Command (Home Planet • Stats & Codex)', hp.x, hp.y - hp.planetRadius - 14 * uiScale);

        ctx.restore();
      }

      _getMinimapRect() {
        const w = this.width || 800;
        const h = this.height || 600;
        const size = w < 640 ? 124 : (w >= 900 ? Math.min(300, Math.max(240, Math.round(h * 0.34))) : 185);
        const pad = 14;
        const x = w - size - pad;
        const y = h - size - pad;
        const btnW = 78;
        const btnH = 24;
        const btnX = w - btnW - pad;
        const btnY = this.minimapOpen ? (y - btnH - 5) : (h - btnH - pad);
        return { x, y, size, btnX, btnY, btnW, btnH };
      }

      _handleMinimapClick(sx, sy) {
        const r = this._getMinimapRect();
        // 1. Toggle button hit test
        if (sx >= r.btnX && sx <= r.btnX + r.btnW && sy >= r.btnY && sy <= r.btnY + r.btnH) {
          this.minimapOpen = !this.minimapOpen;
          try { localStorage.setItem('psg_minimap_open', this.minimapOpen ? '1' : '0'); } catch (e) {}
          return true;
        }
        // 2. Minimap box click -> pan camera to clicked galaxy coordinates
        if (this.minimapOpen && sx >= r.x && sx <= r.x + r.size && sy >= r.y && sy <= r.y + r.size) {
          const half = r.size / 2;
          const mapRange = 8000;
          const normX = (sx - (r.x + half)) / (half - 8);
          const normY = (sy - (r.y + half)) / (half - 8);
          const wx = Math.max(-10000, Math.min(10000, Math.round(normX * mapRange)));
          const wy = Math.max(-10000, Math.min(10000, Math.round(normY * mapRange)));
          this.followShip2D = false;
          this.camX = wx;
          this.camY = wy;
          return true;
        }
        return false;
      }

      _updateAndDrawShipTrail2D(ctx, s) {
        if (!this.ship2DTrail) this.ship2DTrail = [];
        const now = performance.now();
        const trail = this.ship2DTrail;
        const last = trail.length > 0 ? trail[trail.length - 1] : null;
        if (!last || Math.hypot(s.x - last.x, s.y - last.y) >= 10) {
          trail.push({ x: s.x, y: s.y, t: now });
          if (trail.length > 30) trail.shift();
        }
        while (trail.length > 0 && now - trail[0].t > 1150) {
          trail.shift();
        }
        if (trail.length < 2) return;

        // Match equipped NFT Starship flame color if available
        const _psShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
          ? window.polySpace.getEquippedStarshipMultiplier() : null;
        const flameColor = (_psShip && _psShip.rarity && _psShip.rarity.flame) || '#00f0ff';
        const invZoom = Math.max(0.85, 1.15 / Math.sqrt(Math.max(0.15, this.camZoom || 1)));

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < trail.length; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const ageFrac = Math.max(0, 1 - (now - p1.t) / 1150);
          const ratio = (i / trail.length) * ageFrac;
          if (ratio <= 0.02) continue;

          // Outer neon plasma glow
          ctx.strokeStyle = flameColor;
          ctx.globalAlpha = ratio * 0.48;
          ctx.lineWidth = Math.max(1.5, 8.5 * ratio * invZoom);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          // Bright white-hot inner core
          ctx.strokeStyle = '#e0faff';
          ctx.globalAlpha = ratio * 0.65;
          ctx.lineWidth = Math.max(0.8, 2.8 * ratio * invZoom);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      drawGalaxyMinimap2D(ctx) {
        const r = this._getMinimapRect();
        const t = performance.now() / 1000;

        ctx.save();
        // 1. Toggle Pill Button
        ctx.fillStyle = this.minimapOpen ? 'rgba(8, 15, 32, 0.88)' : 'rgba(8, 15, 32, 0.92)';
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(r.btnX, r.btnY, r.btnW, r.btnH, 6);
        else ctx.rect(r.btnX, r.btnY, r.btnW, r.btnH);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#00f0ff';
        ctx.font = '800 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.minimapOpen ? '🗺️ HIDE' : '🗺️ RADAR', r.btnX + r.btnW / 2, r.btnY + r.btnH / 2 + 0.5);

        if (!this.minimapOpen) {
          ctx.restore();
          return;
        }

        // 2. Radar Frame Backdrop
        const cx = r.x + r.size / 2;
        const cy = r.y + r.size / 2;
        const rad = r.size / 2 - 8;
        const mapRange = 8000;
        const dotScale = r.size >= 220 ? 1.4 : 1.0;
        const toMap = (wx, wy) => ({
          mx: cx + (wx / mapRange) * rad,
          my: cy + (wy / mapRange) * rad
        });

        ctx.fillStyle = 'rgba(4, 8, 20, 0.88)';
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(r.x, r.y, r.size, r.size, 10);
        else ctx.rect(r.x, r.y, r.size, r.size);
        ctx.fill();
        ctx.stroke();

        // Clip inside minimap box
        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(r.x + 1, r.y + 1, r.size - 2, r.size - 2, 9);
        else ctx.rect(r.x + 1, r.y + 1, r.size - 2, r.size - 2);
        ctx.clip();

        // Concentric range rings & crosshairs
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
        ctx.lineWidth = 0.8;
        [0.33, 0.66, 1.0].forEach(f => {
          ctx.beginPath();
          ctx.arc(cx, cy, rad * f, 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.beginPath();
        ctx.moveTo(r.x + 6, cy); ctx.lineTo(r.x + r.size - 6, cy);
        ctx.moveTo(cx, r.y + 6); ctx.lineTo(cx, r.y + r.size - 6);
        ctx.stroke();

        // 50 Solar Systems
        if (this.solarSystems) {
          for (const sys of this.solarSystems) {
            const p = toMap(sys.x, sys.y);
            const cleared = this.clearedSystems && this.clearedSystems.has(sys.id);
            ctx.fillStyle = cleared ? '#00ff88' : 'rgba(148, 163, 184, 0.65)';
            ctx.beginPath();
            ctx.arc(p.mx, p.my, (cleared ? 2.1 : 1.7) * dotScale, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 5 Inner Hubs + Outpost Hub (0,0)
        const hubs = [
          { x: 0, y: 0, c: '#00f0ff', sz: 2.6 },
          this.tradeHub ? { x: this.tradeHub.x, y: this.tradeHub.y, c: '#f59e0b', sz: 2.2 } : null,
          this.hangarStation ? { x: this.hangarStation.x, y: this.hangarStation.y, c: '#38bdf8', sz: 2.2 } : null,
          this.opsHub ? { x: this.opsHub.x, y: this.opsHub.y, c: '#fb923c', sz: 2.2 } : null,
          this.homePlanet ? { x: this.homePlanet.x, y: this.homePlanet.y, c: '#2dd4bf', sz: 2.2 } : null,
          this.stakingStation ? { x: this.stakingStation.x, y: this.stakingStation.y, c: '#ffd700', sz: 2.4 } : null
        ].filter(Boolean);
        for (const h of hubs) {
          const p = toMap(h.x, h.y);
          ctx.fillStyle = h.c;
          ctx.beginPath();
          ctx.arc(p.mx, p.my, h.sz, 0, Math.PI * 2);
          ctx.fill();
        }

        // World Boss (pulsing crimson)
        if (this.worldBoss) {
          const bp = toMap(this.worldBoss.x, this.worldBoss.y);
          const pulse = 3.2 + Math.sin(t * 4) * 1.1;
          ctx.strokeStyle = 'rgba(255, 0, 85, 0.85)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(bp.mx, bp.my, pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#ff0055';
          ctx.beginPath();
          ctx.arc(bp.mx, bp.my, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Weekly Black Hole Rift (pulsing purple/gold ring)
        if (this.weeklyBlackHole) {
          const rp = toMap(this.weeklyBlackHole.x, this.weeklyBlackHole.y);
          const pulse = 3.8 + Math.sin(t * 3.5) * 1.3;
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(rp.mx, rp.my, pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#ffd700';
          ctx.beginPath();
          ctx.arc(rp.mx, rp.my, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Deep-Space Scanner Rings (manual-only with fade) & Discovered Caches on Corner Radar Minimap
        const scanRemaining = (this._giftScanOverlayUntil || 0) - Date.now();
        if (scanRemaining > 0 && Array.isArray(this.giftScanHistory)) {
          const scanFade = Math.min(1, scanRemaining / 3000);
          for (let i = 0; i < this.giftScanHistory.length; i++) {
            const entry = this.giftScanHistory[i];
            if (!entry || !entry.radius) continue;
            const isLatest = i === this.giftScanHistory.length - 1;
            const theme = this._getGiftScanTheme(entry.heat);
            const spRing = toMap(entry.x, entry.y);
            const rPx = (entry.radius / mapRange) * rad;
            ctx.strokeStyle = `rgba(${theme.strokeRgb}, ${(isLatest ? 0.72 : 0.28) * scanFade})`;
            ctx.lineWidth = isLatest ? 1.3 : 0.9;
            if (!isLatest) ctx.setLineDash([2, 2]);
            ctx.beginPath();
            ctx.arc(spRing.mx, spRing.my, Math.max(2, rPx), 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
        if (Array.isArray(this.hiddenGifts)) {
          for (const g of this.hiddenGifts) {
            if (!g || !Number.isFinite(Number(g.x)) || !Number.isFinite(Number(g.y))) continue;
            const gp = toMap(g.x, g.y);
            if (g.claimed) {
              ctx.fillStyle = (g.isEasterEgg || g.is_easter_egg) ? '#c084fc' : '#34d399';
              ctx.strokeStyle = 'rgba(2, 6, 23, 0.9)';
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.arc(gp.mx, gp.my, 2.4 * dotScale, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            } else {
              const pulse = 3.4 + Math.sin(t * 5) * 1.1;
              ctx.strokeStyle = 'rgba(255, 215, 0, 0.9)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.arc(gp.mx, gp.my, pulse, 0, Math.PI * 2);
              ctx.stroke();
              ctx.fillStyle = '#ffd700';
              ctx.beginPath();
              ctx.arc(gp.mx, gp.my, 2.2 * dotScale, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // Current Camera Viewport Box
        const viewW = ((this.width || 800) / (this.camZoom || 1)) / mapRange * rad;
        const viewH = ((this.height || 600) / (this.camZoom || 1)) / mapRange * rad;
        const camP = toMap(this.camX || 0, this.camY || 0);
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(camP.mx - viewW / 2, camP.my - viewH / 2, Math.max(6, viewW), Math.max(6, viewH));

        // Player Ship Autopilot Line & Live Blip
        if (this.ship2D) {
          const sp = toMap(this.ship2D.x, this.ship2D.y);
          if (this.ship2D.targetX !== null && this.ship2D.targetY !== null) {
            const tp = toMap(this.ship2D.targetX, this.ship2D.targetY);
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
            ctx.setLineDash([2, 2]);
            ctx.beginPath();
            ctx.moveTo(sp.mx, sp.my);
            ctx.lineTo(tp.mx, tp.my);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = '#00f0ff';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.arc(sp.mx, sp.my, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        ctx.restore();
        ctx.restore();
      }

      // --------------------------------------------------------------------------
      // 3D1. AUTO-GENERATED WEEKLY BLACK HOLE RIFT (LV 30+ • 2-3 PASSIVE CARRIERS)
      // --------------------------------------------------------------------------
      _getUtcIsoWeekKey() {
        const d = new Date();
        const tmp = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
        const dayNum = tmp.getUTCDay() || 7;
        tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
        const weekNo = Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
        return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
      }

      _getNextMondayUtcCountdown() {
        const now = new Date();
        const day = now.getUTCDay(); // 0=Sun, 1=Mon
        const daysUntilMon = day === 0 ? 1 : (8 - day);
        const nextMon = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysUntilMon, 0, 0, 0);
        const diff = Math.max(0, nextMon - now.getTime());
        const d = Math.floor(diff / 86400000);
        const h = Math.floor((diff % 86400000) / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        return `${d}d ${h}h ${m}m`;
      }

      generateWeeklyBlackHole() {
        const weekKey = this._getUtcIsoWeekKey();
        let hash = 2166136261;
        for (let i = 0; i < weekKey.length; i++) {
          hash ^= weekKey.charCodeAt(i);
          hash = Math.imul(hash, 16777619);
        }
        const rand = () => {
          hash ^= hash << 13; hash ^= hash >>> 17; hash ^= hash << 5;
          return ((hash >>> 0) % 100000) / 100000;
        };

        const names = [
          'Obsidian Maw', 'Chronos Singularity', 'Abyssal Event Horizon',
          'Crimson Void Rift', 'Aether Singularity', 'Erebus Collapse',
          'Hyperion Wormhole', 'Nyx Singularity', 'Eclipse Horizon',
          'Vortex of Tartarus', 'Omega Gravity Well', 'Astral Abyss'
        ];
        const palettes = [
          { core: '#050014', ring1: '#a855f7', ring2: '#00f0ff', glow: 'rgba(168,85,247,0.34)' },
          { core: '#080010', ring1: '#ff007f', ring2: '#ffd700', glow: 'rgba(255,0,127,0.32)' },
          { core: '#020817', ring1: '#00f0ff', ring2: '#38bdf8', glow: 'rgba(0,240,255,0.32)' },
          { core: '#0f0500', ring1: '#f59e0b', ring2: '#ff0055', glow: 'rgba(245,158,11,0.34)' }
        ];
        const allSwarmTypes = [
          { archetype: 'swarm',       label: 'Void Drones',       color: '#34d399', radius: 28, speed: 225 },
          { archetype: 'interceptor', label: 'Rift Interceptors', color: '#38bdf8', radius: 30, speed: 245 },
          { archetype: 'raider',      label: 'Corsair Raiders',   color: '#f59e0b', radius: 32, speed: 215 },
          { archetype: 'fighter',     label: 'Singularity Scouts',color: '#ff4d88', radius: 30, speed: 220 },
          { archetype: 'bomber',      label: 'Plasma Skiffs',     color: '#c084fc', radius: 34, speed: 195 }
        ];

        // Pick a clear outer-galaxy position on radius 4400..7200 (avoiding World Boss & Solar Systems)
        let bx = -5200, by = -4200;
        for (let attempt = 0; attempt < 30; attempt++) {
          const ang = rand() * Math.PI * 2;
          const dist = 4400 + rand() * 2800;
          const tx = Math.round(Math.cos(ang) * dist);
          const ty = Math.round(Math.sin(ang) * dist);
          const farBoss = Math.hypot(tx - 3000, ty - 3000) > 1300;
          const farSys = !(this.solarSystems || []).some(s => Math.hypot(tx - s.x, ty - s.y) < 550);
          if (farBoss && farSys) { bx = tx; by = ty; break; }
        }

        const name = names[Math.floor(rand() * names.length)];
        const palette = palettes[Math.floor(rand() * palettes.length)];
        const carrierCount = rand() < 0.5 ? 2 : 3;
        // Shuffle swarm pool and pick 3-4 distinct easy ship types for this week
        const shuffled = [...allSwarmTypes].sort(() => rand() - 0.5);
        const swarmPool = shuffled.slice(0, 3 + (rand() < 0.5 ? 1 : 0));

        return {
          weekKey,
          name,
          x: bx,
          y: by,
          radius: 78,
          carrierCount,
          palette,
          swarmPool,
          recommendedLevel: 30
        };
      }

      _isWeeklyRiftClearedThisWeek() {
        const bh = this.weeklyBlackHole || this.generateWeeklyBlackHole();
        const ps = (window.polySpace && window.polySpace.state)
          || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
        return String(ps.weeklyRiftClearedWeek || '') === String(bh.weekKey);
      }

      flyToWeeklyBlackHole(openModalNow = false) {
        if (this.mode !== 'galaxy') this.switchMode('galaxy');
        const curWeek = this._getUtcIsoWeekKey();
        if (!this.weeklyBlackHole || this.weeklyBlackHole.weekKey !== curWeek) {
          this.weeklyBlackHole = this.generateWeeklyBlackHole();
        }
        const bh = this.weeklyBlackHole;
        const ang = Math.atan2(this.ship2D.y - bh.y, this.ship2D.x - bh.x);
        this.ship2D.targetX = Math.round(bh.x + Math.cos(ang) * (bh.radius + 135));
        this.ship2D.targetY = Math.round(bh.y + Math.sin(ang) * (bh.radius + 135));
        this.followShip2D = true;
        this.camX = bh.x;
        this.camY = bh.y;
        if (openModalNow) {
          this.openWeeklyBlackHoleModal();
        } else {
          this.showToast(`🌀 Autopilot locked onto Weekly Rift: ${bh.name} (${bh.x}, ${bh.y})!`);
        }
      }

      drawWeeklyBlackHole2D(ctx, zoom = 1) {
        const curWeek = this._getUtcIsoWeekKey();
        if (!this.weeklyBlackHole || this.weeklyBlackHole.weekKey !== curWeek) {
          this.weeklyBlackHole = this.generateWeeklyBlackHole();
        }
        const bh = this.weeklyBlackHole;
        if (!bh) return;
        const t = performance.now() / 1000;
        const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.18, zoom)));
        const cleared = this._isWeeklyRiftClearedThisWeek();

        ctx.save();
        ctx.translate(bh.x, bh.y);

        // 1. Gravitational lensing outer halo
        const aura = ctx.createRadialGradient(0, 0, bh.radius * 0.35, 0, 0, bh.radius * 2.4);
        aura.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
        aura.addColorStop(0.38, bh.palette.glow);
        aura.addColorStop(0.7, 'rgba(0, 240, 255, 0.12)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, bh.radius * 2.4, 0, Math.PI * 2);
        ctx.fill();

        // 2. Swirling tilted relativistic accretion disks
        ctx.save();
        ctx.rotate(t * 0.45);
        ctx.strokeStyle = bh.palette.ring1;
        ctx.lineWidth = 4;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.ellipse(0, 0, bh.radius * 1.65, bh.radius * 0.52, -0.35, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = bh.palette.ring2;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.ellipse(0, 0, bh.radius * 1.25, bh.radius * 0.42, 0.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // 3. Orbiting photon sparks
        for (let i = 0; i < 6; i++) {
          const a = t * 1.2 + (i * Math.PI) / 3;
          const ox = Math.cos(a) * bh.radius * 1.35;
          const oy = Math.sin(a) * bh.radius * 0.65;
          ctx.fillStyle = i % 2 === 0 ? bh.palette.ring1 : bh.palette.ring2;
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.arc(ox, oy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 4. Pitch-black singularity event horizon + glowing rim
        ctx.fillStyle = '#020008';
        ctx.beginPath();
        ctx.arc(0, 0, bh.radius * 0.56, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 2.6;
        ctx.shadowColor = bh.palette.ring1;
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // 5. Labels
        ctx.textAlign = 'center';
        ctx.font = `900 ${Math.round(13 * uiScale)}px sans-serif`;
        ctx.fillStyle = '#e9d5ff';
        ctx.fillText(`🌀 ${bh.name.toUpperCase()} (WEEKLY RIFT)`, 0, -bh.radius * 1.22 - 8 * uiScale);

        ctx.font = `800 ${Math.round(10.5 * uiScale)}px monospace`;
        ctx.fillStyle = cleared ? '#00ff88' : '#ffd700';
        ctx.fillText(
          cleared ? '✓ WEEKLY BOUNTY CLEARED • REPLAY FOR XP' : `LV 30+ • ${bh.carrierCount} MOTHERSHIPS • 500 PGT + 100K IRON`,
          0,
          bh.radius * 1.28 + 12 * uiScale
        );

        ctx.restore();
      }

      openWeeklyBlackHoleModal() {
        const curWeek = this._getUtcIsoWeekKey();
        if (!this.weeklyBlackHole || this.weeklyBlackHole.weekKey !== curWeek) {
          this.weeklyBlackHole = this.generateWeeklyBlackHole();
        }
        const bh = this.weeklyBlackHole;
        const cleared = this._isWeeklyRiftClearedThisWeek();
        this.updateUpgrades();
        const avgGear = Math.round(((this.shieldLevel || 1) + (this.turretLevel || 1)) / 2);

        let modal = document.getElementById('weekly-rift-modal');
        if (!modal) {
          modal = document.createElement('div');
          modal.id = 'weekly-rift-modal';
          modal.style.cssText = 'position:fixed; inset:0; background:rgba(2,4,14,0.84); backdrop-filter:blur(8px); z-index:100000027; display:none; align-items:center; justify-content:center; padding:14px;';
          modal.addEventListener('click', (ev) => {
            if (ev.target === modal) modal.style.display = 'none';
          });
          document.body.appendChild(modal);
        }

        const swarmBadges = bh.swarmPool.map(s => `<span style="background:rgba(255,255,255,0.06); border:1px solid ${s.color}66; color:${s.color}; padding:2px 8px; border-radius:999px; font-size:0.72rem; font-weight:800;">${s.label}</span>`).join(' ');
        const gearWarn = avgGear < 30
          ? `<div style="background:rgba(245,158,11,0.12); border:1px solid rgba(245,158,11,0.45); color:#fde68a; border-radius:8px; padding:7px 10px; font-size:0.74rem; margin-bottom:10px;">⚠️ Recommended Gear: <strong>Lv 30+</strong> (your avg Shield/Turrets: <strong>Lv ${avgGear}</strong>). Anyone can attempt it, but it will be tough!</div>`
          : `<div style="background:rgba(0,255,136,0.10); border:1px solid rgba(0,255,136,0.35); color:#86efac; border-radius:8px; padding:7px 10px; font-size:0.74rem; margin-bottom:10px;">✅ Combat Ready! Your Avg Shield/Turrets (<strong>Lv ${avgGear}</strong>) meets the Lv 30+ recommendation.</div>`;

        modal.innerHTML = `
          <div style="background:linear-gradient(160deg,#0c071c,#050814); border:2px solid #a855f7; border-radius:14px; max-width:500px; width:100%; padding:18px 20px; box-shadow:0 0 40px rgba(168,85,247,0.38); color:#f8fafc;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; margin-bottom:10px;">
              <div>
                <div style="font-size:0.68rem; color:#c084fc; font-weight:900; letter-spacing:0.8px;">🌀 WEEKLY BLACK HOLE RIFT • ${bh.weekKey} • RESETS IN ${this._getNextMondayUtcCountdown()}</div>
                <h3 style="margin:3px 0 0; font-size:1.18rem; font-weight:900; color:#fff;">${bh.name}</h3>
              </div>
              <button type="button" onclick="document.getElementById('weekly-rift-modal').style.display='none'" style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:8px; padding:4px 10px; cursor:pointer; font-weight:800;">✕</button>
            </div>

            <p style="font-size:0.8rem; color:#cbd5e1; line-height:1.45; margin:0 0 10px;">
              A massive outer-rim singularity has opened at <code>(${bh.x}, ${bh.y})</code>! Destroy all <strong style="color:#ffd700;">${bh.carrierCount} passive Rift Motherships</strong> (non-attacking, heavy Lv 30+ armor) while fighting through continuous waves of varied easy swarm ships to collapse the Black Hole.
            </p>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:10px;">
              <div style="background:rgba(255,215,0,0.08); border:1px solid rgba(255,215,0,0.35); border-radius:9px; padding:8px 10px;">
                <div style="font-size:0.66rem; color:#fde68a; font-weight:800; text-transform:uppercase;">Weekly First-Clear Bounty</div>
                <div style="font-size:0.9rem; font-weight:900; color:${cleared ? '#00ff88' : '#ffd700'}; margin-top:2px;">
                  ${cleared ? '✓ Claimed This Week' : '500 PGT + 100,000 Iron'}
                </div>
                <div style="font-size:0.68rem; color:#94a3b8; margin-top:2px;">Once per week (resets Mon 00:00 UTC)</div>
              </div>
              <div style="background:rgba(0,240,255,0.07); border:1px solid rgba(0,240,255,0.3); border-radius:9px; padding:8px 10px;">
                <div style="font-size:0.66rem; color:#7dd3fc; font-weight:800; text-transform:uppercase;">Every Run Rewards</div>
                <div style="font-size:0.9rem; font-weight:900; color:#00f0ff; margin-top:2px;">Kill PGT + Lv 30 XP</div>
                <div style="font-size:0.68rem; color:#94a3b8; margin-top:2px;">Repeatable anytime (1 PGT/kill + XP)</div>
              </div>
            </div>

            <div style="margin-bottom:10px;">
              <div style="font-size:0.68rem; color:#94a3b8; font-weight:800; text-transform:uppercase; margin-bottom:5px;">This Week's Rift Swarm (${bh.carrierCount} Passive Motherships)</div>
              <div style="display:flex; flex-wrap:wrap; gap:5px;">${swarmBadges}</div>
            </div>

            ${gearWarn}

            <div style="display:flex; gap:8px; justify-content:flex-end;">
              <button type="button" onclick="document.getElementById('weekly-rift-modal').style.display='none'" style="padding:8px 14px; border-radius:8px; border:1px solid rgba(255,255,255,0.2); background:rgba(255,255,255,0.06); color:#cbd5e1; font-weight:700; cursor:pointer;">Close</button>
              <button type="button" onclick="document.getElementById('weekly-rift-modal').style.display='none'; window.PolySpaceGalaxy.instance.launchWeeklyRift3D();" style="flex:1; padding:9px 16px; border-radius:8px; border:none; background:linear-gradient(135deg,#a855f7,#00f0ff); color:#000; font-weight:900; font-size:0.86rem; cursor:pointer; box-shadow:0 0 18px rgba(168,85,247,0.5);">🚀 Enter Black Hole Rift</button>
            </div>
          </div>
        `;
        modal.style.display = 'flex';
      }

      _spawnRiftSwarmShip(carrierPos, idx = 0) {
        const bh = this.weeklyBlackHole || this.generateWeeklyBlackHole();
        const pool = bh.swarmPool && bh.swarmPool.length ? bh.swarmPool : [{ archetype: 'swarm', label: 'Void Drone', color: '#34d399', radius: 28, speed: 225 }];
        const pick = pool[Math.floor(Math.random() * pool.length)];
        const now = performance.now();
        const sysLvl = 30;
        const baseHp = 85 + Math.pow(sysLvl, 1.54) * 14.5;
        const baseDmg = 13 + Math.pow(sysLvl, 1.36) * 2.35;
        const ang = Math.random() * Math.PI * 2;
        const spread = 130 + Math.random() * 140;
        const pos = {
          x: carrierPos.x + Math.cos(ang) * spread,
          y: carrierPos.y + (Math.random() - 0.5) * 140,
          z: carrierPos.z + Math.sin(ang) * spread
        };
        const p = this.player3D;
        const dirToPlayer = p ? this.vecNorm({ x: p.pos.x - pos.x, y: p.pos.y - pos.y, z: p.pos.z - pos.z }) : { x: 0, y: 0, z: -1 };
        this.enemies3D.push({
          id: `rift_swarm_${now}_${idx}_${Math.floor(Math.random() * 999)}`,
          name: pick.label,
          archetype: pick.archetype,
          bossType: null,
          isBoss: false,
          isRiftCarrier: false,
          noFire: false,
          isSingularityBoss: false,
          pos,
          vel: { x: dirToPlayer.x * pick.speed, y: dirToPlayer.y * pick.speed, z: dirToPlayer.z * pick.speed },
          // Easy, fast-to-pop swarm ships (~22% of Lv30 base HP, ~30% damage)
          hp: Math.round(baseHp * 0.22),
          maxHp: Math.round(baseHp * 0.22),
          enemyShield: 0,
          maxEnemyShield: 0,
          sniperCharge: 0,
          lastMissileAt: now + 999999,
          lastHitAt: now,
          dmg: Math.round(baseDmg * 0.30),
          speed: pick.speed,
          curSpeed: pick.speed,
          radius: pick.radius,
          color: pick.color,
          aiState: 'attack_pass',
          aiTimer: 0,
          flankSide: Math.random() < 0.5 ? -1 : 1,
          flankUp: (Math.random() - 0.5) * 220,
          reengageDist: 2300,
          lastShot: now + 900 + Math.random() * 900
        });
        this.spawn3DExplosion(pos, pick.color, 7);
      }

      launchWeeklyRift3D() {
        this.updateUpgrades();
        const curWeek = this._getUtcIsoWeekKey();
        if (!this.weeklyBlackHole || this.weeklyBlackHole.weekKey !== curWeek) {
          this.weeklyBlackHole = this.generateWeeklyBlackHole();
        }
        const bh = this.weeklyBlackHole;
        this.isWeeklyRiftMission = true;
        this.riftCarriersDestroyed = 0;
        this.riftTotalCarriers = bh.carrierCount || 2;
        this.activeSystem = {
          id: 0,
          level: 30,
          name: `🌀 ${bh.name} (Weekly Rift)`,
          x: bh.x,
          y: bh.y,
          color: bh.palette.ring1
        };
        this.missionKills = 0;
        this.missionAsteroidsDestroyed = 0;
        this.activeMissionSessionId = null;
        this.useKeyboardSteer = true;
        this.switchMode('combat3d');

        // Initialize 3D Player Ship (same stats formula as standard Solar System missions)
        this.rarityBonus = this.getShipRarityBonuses();
        this.sectorTheme = {
          id: 'weekly_rift',
          label: 'Weekly Rift',
          bgTop: '#060212',
          bgBot: '#02040a',
          nebulaColor: bh.palette.glow || 'rgba(168,85,247,0.28)',
          dustColor: 'rgba(192, 132, 252, 0.50)',
          speedMult: 1.0,
          missileCdMult: 1.0,
          enemyHpMult: 1.0,
          enemyDmgMult: 1.0
        };
        const maxShield = Math.round((380 + this.shieldLevel * 135 + Math.pow(this.shieldLevel, 1.45) * 12) * this.rarityBonus.shieldMult);
        const maxHull = Math.round((480 + this.shieldLevel * 75 + Math.pow(this.shieldLevel, 1.35) * 8) * this.rarityBonus.shieldMult);
        this.hullHitFlash = 0;
        this.shieldHitFlash = 0;
        this.screenShake = 0;
        this.hitmarker = null;
        this.damagePopups3D = [];
        this.lastRollTime = 0;
        this.rollCooldownMs = Math.round(4000 * this.rarityBonus.cdMult);
        this.rollDurationMs = 620;
        this.rollDir = 1;
        this.player3D = {
          pos: { x: 0, y: 0, z: 0 },
          vel: { x: 0, y: 0, z: 0 },
          forward: { x: 0, y: 0, z: 1 },
          up: { x: 0, y: 1, z: 0 },
          right: { x: 1, y: 0, z: 0 },
          pitchRate: 0,
          yawRate: 0,
          rollBank: 0,
          rollAnimAngle: 0,
          rollDir: 1,
          evadeTimer: 0,
          speed: 220,
          shield: maxShield,
          maxShield: maxShield,
          hull: maxHull,
          maxHull: maxHull,
          lastHitTime: 0,
          lastFireTime: 0
        };

        this.spaceDust3D = [];
        for (let i = 0; i < 220; i++) {
          this.spaceDust3D.push({
            x: (Math.random() - 0.5) * 3000,
            y: (Math.random() - 0.5) * 3000,
            z: (Math.random() - 0.5) * 3000
          });
        }

        this.lasers3D = [];
        this.missiles3D = [];
        this.enemyMissiles3D = [];
        this.powerups3D = [];
        this.overchargeTimer = 0;
        this.warpSlowTimer = 0;
        this.bossPhase2Triggered = false;
        this.lastMissileTime = 0;
        this.missileCooldownMs = Math.round(10000 * this.rarityBonus.cdMult);
        this.missileCamImpact = null;
        this.explosions3D = [];
        this.enemies3D = [];
        this.waveSpawnQueue = [];
        this.nextSpawnAt = 0;
        this.combatWave = 1;
        this.combatMaxWaves = 1;
        this.missionStartTime = performance.now();
        this.combatEnded = false;

        this.spawnSectorAsteroids3D();

        // Spawn 2 or 3 PASSIVE Rift Motherships (start further away, high HP, 30s invulnerability shield, pace near player speed)
        const now = performance.now();
        this.riftShieldUntil = now + 30000;
        this.riftShieldDropAnnounced = false;
        const lv30BaseHp = 85 + Math.pow(30, 1.54) * 14.5; // ~2,810
        const carrierHp = Math.round(lv30BaseHp * 10.5);   // ~29,500 HP + ~13,275 Shield (~42.8k EHP each)
        const carrierShield = Math.round(carrierHp * 0.45);
        for (let c = 0; c < bh.carrierCount; c++) {
          const spreadX = (c - (bh.carrierCount - 1) / 2) * 820;
          const spreadY = (c % 2 === 0 ? 1 : -1) * 160;
          const dist = 3000 + c * 300;
          const cPos = {
            x: spreadX,
            y: spreadY,
            z: dist
          };
          this.enemies3D.push({
            id: `rift_carrier_${c}_${now}`,
            name: `🛸 Rift Mothership ${c + 1}/${bh.carrierCount}`,
            archetype: 'boss',
            bossType: 'carrier',
            isBoss: true,
            isRiftCarrier: true,
            noFire: true,
            invulnerableUntil: now + 30000,
            isSingularityBoss: false,
            pos: cPos,
            vel: { x: 0, y: 0, z: 205 },
            hp: carrierHp,
            maxHp: carrierHp,
            enemyShield: carrierShield,
            maxEnemyShield: carrierShield,
            sniperCharge: 0,
            lastMissileAt: now + 9999999,
            lastNovaAt: now + 9999999,
            lastCarrierSpawnAt: now - (c * 1600),
            lastHitAt: now,
            dmg: 0,
            speed: 205,
            curSpeed: 205,
            radius: 112,
            color: bh.palette.ring1,
            aiState: 'rift_pace',
            aiTimer: 0,
            flankSide: c % 2 === 0 ? -1 : 1,
            flankUp: (c - 1) * 160,
            reengageDist: 2800,
            lastShot: now + 9999999
          });
        }

        // Spawn initial easy swarm ships around the carriers
        for (let i = 0; i < 4; i++) {
          const host = this.enemies3D[i % bh.carrierCount];
          if (host) this._spawnRiftSwarmShip(host.pos, i);
        }

        this.update3DHUD();
        this.showToast(`🌀 ${bh.name}: Destroy all ${bh.carrierCount} passive Rift Motherships!`);
      }

      // --------------------------------------------------------------------------
      // 3D2. VAULT CITADEL — STAKING STATION (PGT + ALL 4 POLYSPACE ORES)
      // --------------------------------------------------------------------------
      flyToStakingStation(openModalNow = false) {
        if (this.mode !== 'galaxy') this.switchMode('galaxy');
        const ss = this.stakingStation || { x: 1220, y: -1020, planetRadius: 60 };
        const ang = Math.atan2(this.ship2D.y - ss.y, this.ship2D.x - ss.x);
        this.ship2D.targetX = Math.round(ss.x + Math.cos(ang) * 145);
        this.ship2D.targetY = Math.round(ss.y + Math.sin(ang) * 145);
        this.followShip2D = true;
        if (openModalNow) {
          this.openStakingStationModal();
        } else {
          this.showToast(`🏦 Autopilot locked onto Vault Citadel (${ss.x}, ${ss.y})!`);
        }
      }

      drawStakingStation2D(ctx, zoom = 1) {
        const ss = this.stakingStation;
        if (!ss) return;
        const t = performance.now() / 1000;
        const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));

        ctx.save();

        // 1. Gold & Amethyst Vault Aura
        const aura = ctx.createRadialGradient(ss.x, ss.y, ss.planetRadius * 0.25, ss.x, ss.y, ss.planetRadius * 2.15);
        aura.addColorStop(0, 'rgba(255, 215, 0, 0.30)');
        aura.addColorStop(0.55, 'rgba(168, 85, 247, 0.14)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(ss.x, ss.y, ss.planetRadius * 2.15, 0, Math.PI * 2);
        ctx.fill();

        // 2. Rotating Octagonal Golden Vault Ring
        ctx.save();
        ctx.translate(ss.x, ss.y);
        ctx.rotate(t * 0.15);
        const ringR = ss.planetRadius * 1.44;
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.55)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const px = Math.cos(a) * ringR;
          const py = Math.sin(a) * ringR;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.fillStyle = i % 2 === 0 ? '#ffd700' : '#c084fc';
          ctx.beginPath();
          ctx.arc(Math.cos(a) * ringR, Math.sin(a) * ringR, 3.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 3. Crystalline Vault Citadel Core
        ctx.save();
        ctx.translate(ss.x, ss.y);
        const pGrad = ctx.createRadialGradient(-ss.planetRadius * 0.3, -ss.planetRadius * 0.3, ss.planetRadius * 0.1, 0, 0, ss.planetRadius);
        pGrad.addColorStop(0, '#fef08a');
        pGrad.addColorStop(0.32, '#f59e0b');
        pGrad.addColorStop(0.72, '#581c87');
        pGrad.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = pGrad;
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, ss.planetRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, ss.planetRadius * 1.25, ss.planetRadius * 0.28, 0.22, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = `bold ${Math.round(ss.planetRadius * 0.64)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🏦', 0, 1);
        ctx.restore();

        // 4. Label
        ctx.fillStyle = '#fde047';
        ctx.font = `900 ${Math.round(11.5 * uiScale)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('🏦 Vault Citadel (PGT & Ore Staking)', ss.x, ss.y - ss.planetRadius - 14 * uiScale);

        ctx.restore();
      }

      _getVaultPoolMeta(pool) {
        const key = (pool || 'pgt').toLowerCase();
        const map = {
          pgt:      { key: 'pgt',      label: 'PGT',      icon: '⚡', color: '#00ff88', stateKey: null },
          iron:     { key: 'iron',     label: 'Iron',     icon: '🪨', color: '#cbd5e1', stateKey: 'iron' },
          titanium: { key: 'titanium', label: 'Titanium', icon: '⚙️', color: '#38bdf8', stateKey: 'titanium' },
          quantum:  { key: 'quantum',  label: 'Quantum',  icon: '💎', color: '#c084fc', stateKey: 'quantum' },
          pgt_ore:  { key: 'pgt_ore',  label: 'PGT Ore',  icon: '☄️', color: '#fbbf24', stateKey: 'pgtOre' }
        };
        return map[key] || map.pgt;
      }

      _getVaultPoolBalance(pool) {
        const meta = this._getVaultPoolMeta(pool);
        if (meta.key === 'pgt') {
          return Number((window.appState && window.appState.state && window.appState.state.balancePgt) || 0);
        }
        const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
        return Number(ps[meta.stateKey] || 0);
      }

      _setVaultOreBalance(pool, newVal) {
        const meta = this._getVaultPoolMeta(pool);
        if (!meta.stateKey || newVal === null || newVal === undefined) return;
        const cleanVal = Math.max(0, Number(newVal));
        if (window.polySpace && window.polySpace.state) {
          window.polySpace.state[meta.stateKey] = cleanVal;
          if (typeof window.polySpace.updateUI === 'function') window.polySpace.updateUI();
        }
        if (window.appState && window.appState.state && window.appState.state.spaceState) {
          window.appState.state.spaceState[meta.stateKey] = cleanVal;
        }
      }

      _calcVaultApy(tier) {
        const baseApy = tier === 'year' ? 3.0 : (tier === 'month' ? 2.0 : 1.0);
        const as = window.appState;
        const multis = (as && typeof as.getMultipliers === 'function') ? as.getMultipliers() : { nftStakingBoost: 1.0, ambassadorStakingBoost: 1.0 };
        const isVip = !!(as && typeof as.isVipActive === 'function' && as.isVipActive());
        const vipLvl = (as && typeof as.getVipLevel === 'function') ? as.getVipLevel() : 2;
        const vipMult = multis.vipStakingBoost !== undefined ? multis.vipStakingBoost : (isVip ? (vipLvl >= 2 ? 2.0 : 1.25) : 1.0);
        const finalApy = Math.min(50.0, baseApy * (multis.nftStakingBoost || 1.0) * (multis.ambassadorStakingBoost || 1.0) * vipMult);
        return { baseApy, finalApy, vipMult, nftBoost: multis.nftStakingBoost || 1.0, ambBoost: multis.ambassadorStakingBoost || 1.0 };
      }

      async openStakingStationModal(pool = null) {
        if (pool) this._vaultPool = pool;
        if (!this._vaultPool) this._vaultPool = 'pgt';
        if (!this._vaultTier) this._vaultTier = 'day';

        let modal = document.getElementById('vault-citadel-modal');
        if (!modal) {
          modal = document.createElement('div');
          modal.id = 'vault-citadel-modal';
          modal.style.cssText = 'position:fixed; inset:0; background:rgba(2,6,18,0.84); backdrop-filter:blur(6px); z-index:100000026; display:none; align-items:center; justify-content:center; padding:12px;';
          modal.addEventListener('click', (e) => {
            if (e.target === modal) this.closeStakingStationModal();
          });
          modal.innerHTML = `
            <div style="width:min(580px, 96vw); max-height:92vh; overflow-y:auto; background:linear-gradient(160deg, rgba(16,14,42,0.98), rgba(6,8,24,0.98)); border:1px solid rgba(255,215,0,0.48); border-radius:14px; padding:16px; color:#f8fafc; box-shadow:0 0 40px rgba(255,215,0,0.2);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px;">
                <div>
                  <div style="font-size:0.66rem; font-weight:900; color:#fde047; letter-spacing:1px; text-transform:uppercase;">🏦 VAULT CITADEL • STAKING STATION</div>
                  <h3 style="margin:2px 0 0 0; font-size:1.05rem; color:#fff;">⚡ PGT &amp; PolySpace Ore Staking</h3>
                </div>
                <button type="button" onclick="window.PolySpaceGalaxy.instance.closeStakingStationModal()" style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); color:#fff; border-radius:8px; padding:4px 10px; font-weight:800; cursor:pointer;">✕</button>
              </div>
              <div id="vault-citadel-status" style="display:none; margin-bottom:8px; padding:7px 10px; border-radius:8px; font-size:0.74rem; font-weight:700;"></div>
              <div id="vault-citadel-body"></div>
            </div>
          `;
          document.body.appendChild(modal);
        }

        modal.style.display = 'flex';
        this.renderStakingStationModal();

        // Refresh canonical stakes from Supabase on open
        try {
          const { sb, pid } = this._getSupabaseAndPlayerId();
          const wallet = (typeof window.getStakingWalletAddress === 'function' ? window.getStakingWalletAddress() : pid) || pid;
          if (sb && wallet) {
            const { data } = await sb.rpc('get_user_stakes', { p_wallet: wallet });
            if (data && data.success && Array.isArray(data.stakes) && window.appState) {
              window.appState.state.stakes = data.stakes.map(s => ({ ...s, interest: s.interest || 0 }));
              this.renderStakingStationModal();
            }
          }
        } catch (_) {}

        if (this._vaultStationTimer) clearInterval(this._vaultStationTimer);
        this._vaultStationTimer = setInterval(() => {
          const m = document.getElementById('vault-citadel-modal');
          if (!m || m.style.display === 'none') {
            clearInterval(this._vaultStationTimer);
            this._vaultStationTimer = null;
            return;
          }
          this._tickVaultStationYields();
        }, 1000);
      }

      closeStakingStationModal() {
        if (this._vaultStationTimer) {
          clearInterval(this._vaultStationTimer);
          this._vaultStationTimer = null;
        }
        const modal = document.getElementById('vault-citadel-modal');
        if (modal) modal.style.display = 'none';
      }

      selectVaultPool(pool) {
        this._vaultPool = pool;
        this.renderStakingStationModal();
      }

      selectVaultTier(tier) {
        this._vaultTier = tier;
        this.renderStakingStationModal();
      }

      fillVaultAmount(frac) {
        const bal = this._getVaultPoolBalance(this._vaultPool);
        const inp = document.getElementById('vault-citadel-amount');
        if (inp) {
          inp.value = Math.floor(bal * frac);
          this._updateVaultEstPreview();
        }
      }

      _updateVaultEstPreview() {
        const inp = document.getElementById('vault-citadel-amount');
        const estEl = document.getElementById('vault-citadel-est');
        if (!inp || !estEl) return;
        const amt = parseFloat(inp.value) || 0;
        const { finalApy } = this._calcVaultApy(this._vaultTier);
        const frac = this._vaultTier === 'year' ? 1.0 : (this._vaultTier === 'month' ? 30 / 365 : 1 / 365);
        const est = amt * (finalApy / 100) * frac;
        const meta = this._getVaultPoolMeta(this._vaultPool);
        estEl.innerHTML = `Est. ${this._vaultTier === 'year' ? '1y' : (this._vaultTier === 'month' ? '30d' : '24h')} Yield: <strong style="color:${meta.color};">+${est.toFixed(4)} ${meta.label}</strong>`;
      }

      _calcLiveStakeYield(stake, nowMs) {
        const lastH = stake.lastHarvest || stake.stakedAt || nowMs;
        const isDay = (stake.tier || 'day').toLowerCase() === 'day';
        const effectiveEnd = (!isDay && stake.lockUntil) ? Math.min(nowMs, stake.lockUntil) : nowMs;
        const elapsedSec = Math.max(0, (effectiveEnd - lastH) / 1000);
        return Number(stake.amount || 0) * (Number(stake.apy || 1) / 100) * (elapsedSec / 31536000);
      }

      _showVaultStatus(msg, type = 'info') {
        this.showToast(msg, type);
        const el = document.getElementById('vault-citadel-status');
        if (!el) return;
        const isErr = type === 'error';
        const isOk = type === 'success';
        el.style.display = 'block';
        el.style.background = isErr ? 'rgba(255,0,85,0.16)' : (isOk ? 'rgba(0,255,136,0.16)' : 'rgba(56,189,248,0.16)');
        el.style.border = `1px solid ${isErr ? '#ff4d79' : (isOk ? '#00ff88' : '#38bdf8')}`;
        el.style.color = isErr ? '#fda4af' : (isOk ? '#6ee7b7' : '#bae6fd');
        el.textContent = msg;
        if (this._vaultStatusTimer) clearTimeout(this._vaultStatusTimer);
        this._vaultStatusTimer = setTimeout(() => {
          if (el) el.style.display = 'none';
        }, 4500);
      }

      _tickVaultStationYields() {
        const stakes = (window.appState && window.appState.state && window.appState.state.stakes) || [];
        const nowMs = Date.now();
        stakes.forEach(s => {
          const y = this._calcLiveStakeYield(s, nowMs);
          s.interest = y;
          const el = document.getElementById(`vault-yield-${s.id}`);
          if (el) {
            const meta = this._getVaultPoolMeta(s.pool);
            el.textContent = `+${y.toFixed(5)} ${meta.label}`;
          }
          const hBtn = document.getElementById(`vault-harvest-btn-${s.id}`);
          if (hBtn) {
            const canHarvest = y > 0.0001;
            hBtn.disabled = !canHarvest;
            hBtn.style.opacity = canHarvest ? '1' : '0.4';
            hBtn.style.cursor = canHarvest ? 'pointer' : 'not-allowed';
          }
        });
      }

      renderStakingStationModal() {
        const body = document.getElementById('vault-citadel-body');
        if (!body) return;

        const pools = ['pgt', 'iron', 'titanium', 'quantum', 'pgt_ore'];
        const curMeta = this._getVaultPoolMeta(this._vaultPool);
        const curBal = this._getVaultPoolBalance(this._vaultPool);
        const apyInfo = this._calcVaultApy(this._vaultTier);
        const allStakes = (window.appState && window.appState.state && window.appState.state.stakes) || [];
        const nowMs = Date.now();
        const showAll = !!this._vaultShowAllPools;
        const visibleStakes = showAll
          ? allStakes
          : allStakes.filter(s => (s.pool || 'pgt').toLowerCase() === this._vaultPool);

        const prevInput = document.getElementById('vault-citadel-amount')?.value || '';

        const fmtBal = (pool, val) => {
          const n = Number(val || 0);
          if ((pool === 'pgt' || pool === 'pgt_ore') && Math.abs(n - Math.floor(n)) >= 0.005) {
            return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          }
          return Math.floor(n).toLocaleString();
        };

        const poolPillsHtml = pools.map(p => {
          const m = this._getVaultPoolMeta(p);
          const b = this._getVaultPoolBalance(p);
          const active = p === this._vaultPool;
          return `
            <button type="button" onclick="window.PolySpaceGalaxy.instance.selectVaultPool('${p}')" style="padding:6px 4px; border-radius:8px; cursor:pointer; border:1px solid ${active ? m.color : 'rgba(255,255,255,0.12)'}; background:${active ? m.color + '22' : 'rgba(15,23,42,0.75)'}; color:${active ? m.color : '#cbd5e1'}; text-align:center;">
              <div style="font-size:0.74rem; font-weight:800;">${m.icon} ${m.label}</div>
              <div style="font-size:0.64rem; color:#94a3b8; font-family:monospace;">${fmtBal(p, b)}</div>
            </button>
          `;
        }).join('');

        const tiers = [
          { id: 'day',   label: '1 Day',   sub: 'Continuous' },
          { id: 'month', label: '1 Month', sub: '2× Base' },
          { id: 'year',  label: '1 Year',  sub: '3× Base' }
        ];
        const tierBtnsHtml = tiers.map(t => {
          const active = t.id === this._vaultTier;
          const info = this._calcVaultApy(t.id);
          return `
            <button type="button" onclick="window.PolySpaceGalaxy.instance.selectVaultTier('${t.id}')" style="padding:7px 6px; border-radius:8px; cursor:pointer; border:1px solid ${active ? '#ffd700' : 'rgba(255,255,255,0.12)'}; background:${active ? 'rgba(255,215,0,0.18)' : 'rgba(15,23,42,0.75)'}; color:${active ? '#fde047' : '#cbd5e1'}; text-align:center;">
              <div style="font-size:0.76rem; font-weight:800;">${t.label} • ${info.finalApy.toFixed(2)}%</div>
              <div style="font-size:0.62rem; color:#94a3b8;">${t.sub}</div>
            </button>
          `;
        }).join('');

        const stakesHtml = visibleStakes.length === 0
          ? `<div style="text-align:center; padding:14px; font-size:0.74rem; color:#94a3b8; background:rgba(15,23,42,0.55); border-radius:8px;">No active ${showAll ? '' : curMeta.label + ' '}stakes yet. Deposit above to start earning!</div>`
          : visibleStakes.map(s => {
              const m = this._getVaultPoolMeta(s.pool);
              const y = this._calcLiveStakeYield(s, nowMs);
              const diff = (s.lockUntil || 0) - nowMs;
              const isDay = (s.tier || 'day').toLowerCase() === 'day';
              let statusBadge = '';
              if (diff <= 0) {
                statusBadge = isDay
                  ? '<span style="color:#34d399; font-weight:800;">Unlocked • Earning</span>'
                  : '<span style="color:#fde047; font-weight:800;">Unlocked • Restake</span>';
              } else {
                const d = Math.floor(diff / 86400000);
                const h = Math.floor((diff % 86400000) / 3600000);
                const mn = Math.floor((diff % 3600000) / 60000);
                statusBadge = `<span style="color:#94a3b8;">🔒 ${d > 0 ? `${d}d ${h}h` : `${h}h ${mn}m`}</span>`;
              }
              return `
                <div style="background:rgba(15,23,42,0.82); border:1px solid ${m.color}40; border-radius:9px; padding:8px 10px; display:flex; flex-direction:column; gap:5px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:4px; font-size:0.76rem;">
                    <span style="font-weight:800; color:${m.color};">${m.icon} ${Number(s.amount || 0).toLocaleString()} ${m.label} <span style="color:#ffd700; font-size:0.7rem;">(${Number(s.apy || 0).toFixed(2)}% • ${(s.tier || 'day').toUpperCase()})</span></span>
                    <span style="font-size:0.68rem;">${statusBadge}</span>
                  </div>
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                    <span id="vault-yield-${s.id}" style="font-family:monospace; font-size:0.75rem; font-weight:800; color:#00ff88;">+${y.toFixed(5)} ${m.label}</span>
                    <div style="display:flex; gap:5px;">
                      <button type="button" id="vault-harvest-btn-${s.id}" onclick="window.PolySpaceGalaxy.instance.harvestFromVaultStation('${s.id}')" ${y <= 0.0001 ? 'disabled title="Minimum 0.0001 yield required to harvest"' : 'title="Harvest accrued yield"'} style="padding:3px 8px; border-radius:6px; border:none; background:#00ff88; color:#000; font-size:0.68rem; font-weight:800; ${y <= 0.0001 ? 'opacity:0.4; cursor:not-allowed;' : 'cursor:pointer;'}">Harvest</button>
                      ${(diff <= 0 && !isDay) ? `<button type="button" onclick="window.PolySpaceGalaxy.instance.restakeFromVaultStation('${s.id}')" style="padding:3px 8px; border-radius:6px; border:none; background:linear-gradient(135deg,#00ff88,#00f0ff); color:#000; font-size:0.68rem; font-weight:800; cursor:pointer;">🔄 Restake</button>` : ''}
                      <button type="button" onclick="window.PolySpaceGalaxy.instance.unstakeFromVaultStation('${s.id}')" ${diff > 0 ? 'disabled style="padding:3px 8px; border-radius:6px; border:1px solid rgba(255,255,255,0.12); background:rgba(255,255,255,0.04); color:#64748b; font-size:0.68rem; cursor:not-allowed;"' : 'style="padding:3px 8px; border-radius:6px; border:1px solid rgba(255,255,255,0.25); background:rgba(255,255,255,0.08); color:#fff; font-size:0.68rem; font-weight:700; cursor:pointer;"'}>Unstake</button>
                    </div>
                  </div>
                </div>
              `;
            }).join('');

        body.innerHTML = `
          <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:5px; margin-bottom:10px;">
            ${poolPillsHtml}
          </div>

          <div style="background:rgba(15,23,42,0.75); border:1px solid ${curMeta.color}44; border-radius:10px; padding:10px; margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:7px; font-size:0.74rem;">
              <span>Available: <strong style="color:${curMeta.color};">${fmtBal(this._vaultPool, curBal)} ${curMeta.label}</strong></span>
              <span style="color:#fde047; font-weight:800;">APY: ${apyInfo.finalApy.toFixed(2)}% <span style="color:#94a3b8; font-weight:600; font-size:0.65rem;">(Base ${apyInfo.baseApy}% × VIP/NFT)</span></span>
            </div>

            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px; margin-bottom:8px;">
              ${tierBtnsHtml}
            </div>

            <div style="display:flex; gap:6px; align-items:center; margin-bottom:6px;">
              <input id="vault-citadel-amount" type="number" min="1" step="any" value="${prevInput}" oninput="window.PolySpaceGalaxy.instance._updateVaultEstPreview()" placeholder="Amount of ${curMeta.label} to stake..." style="flex:1; background:rgba(2,6,18,0.85); border:1px solid rgba(255,255,255,0.18); border-radius:8px; padding:7px 10px; color:#fff; font-size:0.82rem; font-family:monospace;" />
              <button type="button" onclick="window.PolySpaceGalaxy.instance.fillVaultAmount(0.5)" style="padding:7px 9px; border-radius:7px; border:1px solid rgba(255,255,255,0.2); background:rgba(255,255,255,0.08); color:#cbd5e1; font-size:0.72rem; font-weight:800; cursor:pointer;">50%</button>
              <button type="button" onclick="window.PolySpaceGalaxy.instance.fillVaultAmount(1.0)" style="padding:7px 9px; border-radius:7px; border:1px solid rgba(255,215,0,0.45); background:rgba(255,215,0,0.14); color:#fde047; font-size:0.72rem; font-weight:800; cursor:pointer;">MAX</button>
              <button type="button" id="btn-vault-citadel-stake" onclick="window.PolySpaceGalaxy.instance.depositFromVaultStation()" style="padding:7px 14px; border-radius:8px; border:none; background:linear-gradient(135deg,#ffd700,#f59e0b); color:#000; font-size:0.78rem; font-weight:900; cursor:pointer;">🔒 Stake</button>
            </div>
            <div id="vault-citadel-est" style="font-size:0.68rem; color:#94a3b8;">1-Day stakes continue accruing yield after unlock • Month &amp; Year lock for higher APY.</div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <span style="font-size:0.72rem; font-weight:900; color:#fde047; text-transform:uppercase; letter-spacing:0.6px;">📋 Active Vault Positions (${visibleStakes.length})</span>
            <button type="button" onclick="window.PolySpaceGalaxy.instance._vaultShowAllPools = !window.PolySpaceGalaxy.instance._vaultShowAllPools; window.PolySpaceGalaxy.instance.renderStakingStationModal();" style="padding:3px 8px; border-radius:6px; border:1px solid rgba(255,255,255,0.18); background:rgba(255,255,255,0.06); color:#cbd5e1; font-size:0.66rem; font-weight:700; cursor:pointer;">${showAll ? `Filter: ${curMeta.label} Only` : `Show All Pools (${allStakes.length})`}</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:6px;">
            ${stakesHtml}
          </div>
        `;
        if (prevInput) this._updateVaultEstPreview();
      }

      async depositFromVaultStation() {
        const inp = document.getElementById('vault-citadel-amount');
        const btn = document.getElementById('btn-vault-citadel-stake');
        const amt = parseFloat(inp ? inp.value : 0) || 0;
        const pool = this._vaultPool || 'pgt';
        const tier = this._vaultTier || 'day';
        const meta = this._getVaultPoolMeta(pool);
        if (amt <= 0) { this._showVaultStatus(`Enter a valid ${meta.label} amount to stake.`, 'error'); return; }
        const bal = this._getVaultPoolBalance(pool);
        if (amt > bal) { this._showVaultStatus(`Insufficient ${meta.label} balance.`, 'error'); return; }

        const { sb, pid } = this._getSupabaseAndPlayerId();
        const wallet = (typeof window.getStakingWalletAddress === 'function' ? window.getStakingWalletAddress() : pid) || pid;
        if (!sb || !wallet) { this._showVaultStatus('Please sign in to stake.', 'error'); return; }

        if (btn) { btn.disabled = true; btn.textContent = '...'; }
        try {
          const { finalApy } = this._calcVaultApy(tier);
          const durMs = tier === 'year' ? 365 * 86400000 : (tier === 'month' ? 30 * 86400000 : 86400000);
          let { data: res, error } = await sb.rpc('deposit_stake', {
            p_wallet: wallet,
            p_pool: pool,
            p_amount: amt,
            p_tier: tier,
            p_apy: finalApy,
            p_duration_ms: durMs
          });
          if (Array.isArray(res)) res = res[0];
          if (error || !res || !res.success) {
            this._showVaultStatus(res?.error || error?.message || 'Staking deposit failed', 'error');
            return;
          }

          const now = Date.now();
          const newStake = {
            id: res.stake_id,
            pool: pool,
            amount: amt,
            tier: tier,
            apy: Number(res.apy || finalApy),
            stakedAt: now,
            lockUntil: res.lock_until ? new Date(res.lock_until).getTime() : (now + durMs),
            lastHarvest: now,
            interest: 0
          };
          const stakes = [...((window.appState && window.appState.state && window.appState.state.stakes) || []), newStake];
          if (pool === 'pgt') {
            window.appState.update({
              stakes,
              balancePgt: Number(res.new_balance !== undefined ? res.new_balance : Math.max(0, bal - amt)),
              stakedBalancePgt: Number((window.appState.state.stakedBalancePgt || 0) + amt)
            });
          } else {
            this._setVaultOreBalance(pool, res.new_ore_balance !== null && res.new_ore_balance !== undefined ? res.new_ore_balance : Math.max(0, bal - amt));
            if (window.appState) window.appState.update({ stakes });
          }
          if (inp) inp.value = '';
          this._showVaultStatus(`🏦 Staked ${amt.toLocaleString()} ${meta.label} (${tier.toUpperCase()} @ ${Number(res.apy || finalApy).toFixed(2)}% APY)!`, 'success');
          this.renderStakingStationModal();
        } catch (err) {
          this._showVaultStatus(err?.message || 'Network error while staking', 'error');
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = '🔒 Stake'; }
        }
      }

      async harvestFromVaultStation(stakeId) {
        const { sb, pid } = this._getSupabaseAndPlayerId();
        const wallet = (typeof window.getStakingWalletAddress === 'function' ? window.getStakingWalletAddress() : pid) || pid;
        if (!sb || !wallet) return;
        try {
          let { data: res, error } = await sb.rpc('harvest_yield', { p_wallet: wallet, p_stake_id: stakeId });
          if (Array.isArray(res)) res = res[0];
          if (error || !res || !res.success) {
            this._showVaultStatus(res?.error || error?.message || 'No substantial yield accumulated yet (min 0.0001)', 'error');
            return;
          }
          const pool = (res.pool || 'pgt').toLowerCase();
          const meta = this._getVaultPoolMeta(pool);
          const stakes = [...((window.appState && window.appState.state && window.appState.state.stakes) || [])];
          const target = stakes.find(s => s.id === stakeId);
          if (target) { target.interest = 0; target.lastHarvest = Date.now(); }
          if (pool === 'pgt') {
            window.appState.update({
              stakes,
              balancePgt: Number(res.new_balance !== undefined ? res.new_balance : ((window.appState.state.balancePgt || 0) + Number(res.yield || 0))),
              totalStakingYield: Number(window.appState.state.totalStakingYield || 0) + Number(res.yield || 0)
            });
          } else {
            this._setVaultOreBalance(pool, res.new_ore_balance);
            if (window.appState) window.appState.update({ stakes });
          }
          this._showVaultStatus(`✨ Harvested +${Number(res.yield || 0).toFixed(4)} ${meta.label}!`, 'success');
          this.renderStakingStationModal();
        } catch (err) {
          this._showVaultStatus(err?.message || 'Harvest failed', 'error');
        }
      }

      async restakeFromVaultStation(stakeId) {
        const { sb, pid } = this._getSupabaseAndPlayerId();
        const wallet = (typeof window.getStakingWalletAddress === 'function' ? window.getStakingWalletAddress() : pid) || pid;
        if (!sb || !wallet) return;
        try {
          let { data: res, error } = await sb.rpc('restake_position', { p_wallet: wallet, p_stake_id: stakeId });
          if (Array.isArray(res)) res = res[0];
          if (error || !res || !res.success) {
            this._showVaultStatus(res?.error || error?.message || 'Restake failed', 'error');
            return;
          }
          const pool = (res.pool || 'pgt').toLowerCase();
          const meta = this._getVaultPoolMeta(pool);
          const stakes = [...((window.appState && window.appState.state && window.appState.state.stakes) || [])];
          const target = stakes.find(s => s.id === stakeId);
          if (target) {
            target.apy = Number(res.apy || target.apy);
            target.stakedAt = res.staked_at ? new Date(res.staked_at).getTime() : Date.now();
            target.lockUntil = res.lock_until ? new Date(res.lock_until).getTime() : (Date.now() + 86400000);
            target.lastHarvest = target.stakedAt;
            target.interest = 0;
          }
          if (pool === 'pgt') {
            window.appState.update({
              stakes,
              balancePgt: Number(res.new_balance !== undefined ? res.new_balance : (window.appState.state.balancePgt || 0))
            });
          } else {
            if (res.new_ore_balance !== null && res.new_ore_balance !== undefined) this._setVaultOreBalance(pool, res.new_ore_balance);
            if (window.appState) window.appState.update({ stakes });
          }
          this._showVaultStatus(`🔄 Restaked ${meta.label} @ ${Number(res.apy || 0).toFixed(2)}% APY!`, 'success');
          this.renderStakingStationModal();
        } catch (err) {
          this._showVaultStatus(err?.message || 'Restake failed', 'error');
        }
      }

      async unstakeFromVaultStation(stakeId) {
        const { sb, pid } = this._getSupabaseAndPlayerId();
        const wallet = (typeof window.getStakingWalletAddress === 'function' ? window.getStakingWalletAddress() : pid) || pid;
        if (!sb || !wallet) return;
        try {
          let { data: res, error } = await sb.rpc('unstake_position', { p_wallet: wallet, p_stake_id: stakeId });
          if (Array.isArray(res)) res = res[0];
          if (error || !res || !res.success) {
            this._showVaultStatus(res?.error || error?.message || 'Unstake failed', 'error');
            return;
          }
          const pool = (res.pool || 'pgt').toLowerCase();
          const meta = this._getVaultPoolMeta(pool);
          const allStakes = (window.appState && window.appState.state && window.appState.state.stakes) || [];
          const removed = allStakes.find(s => s.id === stakeId);
          const stakes = allStakes.filter(s => s.id !== stakeId);
          if (pool === 'pgt') {
            window.appState.update({
              stakes,
              balancePgt: Number(res.new_balance !== undefined ? res.new_balance : ((window.appState.state.balancePgt || 0) + Number(res.payback || 0))),
              stakedBalancePgt: Math.max(0, Number(window.appState.state.stakedBalancePgt || 0) - Number(removed?.amount || 0)),
              totalStakingYield: Number(window.appState.state.totalStakingYield || 0) + Number(res.yield || 0)
            });
          } else {
            this._setVaultOreBalance(pool, res.new_ore_balance);
            if (window.appState) window.appState.update({ stakes });
          }
          this._showVaultStatus(`🔓 Unstaked +${Number(res.payback || 0).toFixed(2)} ${meta.label}!`, 'success');
          this.renderStakingStationModal();
        } catch (err) {
          this._showVaultStatus(err?.message || 'Unstake failed', 'error');
        }
      }

      // --------------------------------------------------------------------------
      // 3F. FLEET MINING PLANETS, LIVE FLIGHT CORRIDORS & ANTI-CLICKER CLAIM PODS
      // --------------------------------------------------------------------------
      // 3E. VANGUARD RELAY (DEEP-SPACE OPERATIONS & OUTPOST HUB)
      // --------------------------------------------------------------------------
      getDailyOpsStatus() {
        const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
        const todayStr = new Date().toISOString().split('T')[0];
        const pokeReady = !(ps.lastPokeDate && ps.lastPokeDate >= todayStr);
        const raidReady = !(ps.lastRaidDate && ps.lastRaidDate >= todayStr);
        const now = Date.now();
        const lastScan = Number(ps.lastAnomalyScanTime || 0);
        const cooldownMs = 6 * 60 * 60 * 1000;
        const elapsed = now - lastScan;
        const anomalyReady = elapsed >= cooldownMs;
        let anomalyRemText = 'Ready';
        if (!anomalyReady) {
          const remSecs = Math.ceil((cooldownMs - elapsed) / 1000);
          const hrs = Math.floor(remSecs / 3600);
          const mins = Math.floor((remSecs % 3600) / 60);
          const secs = remSecs % 60;
          anomalyRemText = `${hrs}h ${mins}m ${secs < 10 ? '0' : ''}${secs}s`;
        }
        const readyCount = (pokeReady ? 1 : 0) + (raidReady ? 1 : 0) + (anomalyReady ? 1 : 0);
        return { pokeReady, raidReady, anomalyReady, anomalyRemText, readyCount };
      }

      flyToOpsHub(openModalNow = false) {
        if (this.mode !== 'galaxy') this.switchMode('galaxy');
        const oh = this.opsHub || { x: 1120, y: 360, radius: 58 };
        const ang = Math.atan2(this.ship2D.y - oh.y, this.ship2D.x - oh.x);
        this.ship2D.targetX = Math.round(oh.x + Math.cos(ang) * 145);
        this.ship2D.targetY = Math.round(oh.y + Math.sin(ang) * 145);
        this.followShip2D = true;
        if (openModalNow) {
          this.openOpsHubModal();
        } else {
          this.showToast(`📡 Autopilot locked onto Vanguard Relay (${oh.x}, ${oh.y})!`);
        }
      }

      openOpsHubModal() {
        this.renderOpsHubModal();
        const modal = document.getElementById('ops-hub-modal');
        if (modal) modal.style.display = 'flex';
      }

      renderOpsHubModal() {
        const body = document.getElementById('ops-hub-body');
        if (!body) return;
        const ops = this.getDailyOpsStatus();
        const busyPoke = !!(window.polySpace && window.polySpace._isPokingOutpost);
        const busyRaid = !!(window.polySpace && window.polySpace._isRaidingOutpost);
        const busyScan = !!(window.polySpace && window.polySpace._isScanningAnomaly);

        const outcomeHtml = this._lastOpsOutcome
          ? `<div style="margin-bottom:10px; padding:8px 10px; border-radius:8px; background:rgba(0,240,255,0.12); border:1px solid rgba(0,240,255,0.45); color:#e0f2fe; font-size:0.78rem; font-weight:800; line-height:1.35;">${this._escapeHtml(this._lastOpsOutcome)}</div>`
          : '';

        body.innerHTML = `
          ${this._renderHubOreBarHtml()}
          ${outcomeHtml}
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; font-size:0.75rem;">
            <span style="color:#94a3b8;">Execute daily deep-space recon, raids &amp; anomaly scans directly from orbit.</span>
            <span style="font-weight:900; padding:2px 8px; border-radius:99px; background:${ops.readyCount > 0 ? 'rgba(245,158,11,0.22)' : 'rgba(148,163,184,0.12)'}; border:1px solid ${ops.readyCount > 0 ? '#f59e0b' : 'rgba(148,163,184,0.35)'}; color:${ops.readyCount > 0 ? '#fde047' : '#94a3b8'}; white-space:nowrap;">
              ${ops.readyCount > 0 ? `⚡ ${ops.readyCount} READY` : '✓ ALL ON CD'}
            </span>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <button type="button" class="btn" ${(!ops.pokeReady || busyPoke) ? 'disabled' : ''} onclick="window.PolySpaceGalaxy.instance.triggerDailyOp('poke')" style="width:100%; justify-content:space-between; padding:10px 12px; font-size:0.8rem; border-color:${ops.pokeReady ? '#00ff88' : 'rgba(148,163,184,0.3)'}; background:${ops.pokeReady ? 'rgba(0,255,136,0.18)' : 'rgba(15,23,42,0.7)'}; color:${ops.pokeReady ? '#a7f3d0' : '#94a3b8'}; opacity:${ops.pokeReady ? '1' : '0.6'}; cursor:${ops.pokeReady ? 'pointer' : 'not-allowed'};">
              <span>🤝 Poke Allied Outpost (+Shield &amp; Bonus Loot)</span>
              <span style="font-size:0.7rem; font-weight:900;">${ops.pokeReady ? 'READY' : '00:00 UTC'}</span>
            </button>
            <button type="button" class="btn" ${(!ops.raidReady || busyRaid) ? 'disabled' : ''} onclick="window.PolySpaceGalaxy.instance.triggerDailyOp('raid')" style="width:100%; justify-content:space-between; padding:10px 12px; font-size:0.8rem; border-color:${ops.raidReady ? '#ff4d79' : 'rgba(148,163,184,0.3)'}; background:${ops.raidReady ? 'rgba(255,0,85,0.22)' : 'rgba(15,23,42,0.7)'}; color:${ops.raidReady ? '#fda4af' : '#94a3b8'}; opacity:${ops.raidReady ? '1' : '0.6'}; cursor:${ops.raidReady ? 'pointer' : 'not-allowed'};">
              <span>🎯 Launch Outpost Raid (Steal Minerals)</span>
              <span style="font-size:0.7rem; font-weight:900;">${ops.raidReady ? 'READY' : '00:00 UTC'}</span>
            </button>
            <button type="button" class="btn" ${(!ops.anomalyReady || busyScan) ? 'disabled' : ''} onclick="window.PolySpaceGalaxy.instance.triggerDailyOp('anomaly')" style="width:100%; justify-content:space-between; padding:10px 12px; font-size:0.8rem; border-color:${ops.anomalyReady ? '#00f0ff' : 'rgba(148,163,184,0.3)'}; background:${ops.anomalyReady ? 'rgba(0,240,255,0.18)' : 'rgba(15,23,42,0.7)'}; color:${ops.anomalyReady ? '#67e8f9' : '#94a3b8'}; opacity:${ops.anomalyReady ? '1' : '0.6'}; cursor:${ops.anomalyReady ? 'pointer' : 'not-allowed'};">
              <span>🌌 Pulse-Scan Deep-Space Anomaly</span>
              <span style="font-size:0.7rem; font-weight:900; font-family:monospace;">${ops.anomalyReady ? 'READY' : ops.anomalyRemText}</span>
            </button>
          </div>
        `;
      }

      async triggerDailyOp(opKey) {
        let capturedMsg = null;
        const origToast = window.triggerToast;
        if (opKey !== 'raid' && typeof origToast === 'function') {
          window.triggerToast = (msg, type) => {
            capturedMsg = msg;
            origToast(msg, type);
          };
        }
        try {
          if (opKey === 'poke' && window.polySpace && typeof window.polySpace.pokeFriendlyBase === 'function') {
            await window.polySpace.pokeFriendlyBase();
          } else if (opKey === 'raid') {
            const opsModal = document.getElementById('ops-hub-modal');
            if (opsModal) opsModal.style.display = 'none';
            if (window.polySpace && typeof window.polySpace.openSectorTacticalRadar === 'function') {
              window.polySpace.openSectorTacticalRadar();
            } else if (typeof window.launchSpaceRaid === 'function') {
              window.launchSpaceRaid();
            }
            return;
          } else if (opKey === 'anomaly') {
            if (window.polySpace && typeof window.polySpace.scanAnomaly === 'function') {
              await window.polySpace.scanAnomaly();
            } else if (typeof window.scanSpaceAnomaly === 'function') {
              await window.scanSpaceAnomaly();
            }
          }
        } catch (err) {
          console.warn('[PolySpaceGalaxy] triggerDailyOp error:', err);
        } finally {
          if (opKey !== 'raid' && typeof origToast === 'function') {
            window.triggerToast = origToast;
          }
          if (capturedMsg) {
            this._lastOpsOutcome = capturedMsg;
            this.showToast(capturedMsg, 5000);
          }
          this._lastFleetBadgeSync = 0;
          this.renderOpsHubModal();
          setTimeout(() => {
            const modal = document.getElementById('ops-hub-modal');
            if (modal && modal.style.display === 'flex') this.renderOpsHubModal();
          }, 600);
        }
      }

      drawOpsHub2D(ctx, zoom = 1) {
        const oh = this.opsHub;
        if (!oh) return;
        const t = performance.now() / 1000;
        const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));
        const ops = this.getDailyOpsStatus();
        const hasReady = ops.readyCount > 0;

        ctx.save();

        // 1. Expanding Radar Pulse Wave from Vanguard Relay
        const pulsePhase = (t * 0.55) % 1;
        const pulseR = oh.radius * (1.1 + pulsePhase * 1.45);
        ctx.strokeStyle = hasReady
          ? `rgba(251, 191, 36, ${(1 - pulsePhase) * 0.55})`
          : `rgba(56, 189, 248, ${(1 - pulsePhase) * 0.32})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(oh.x, oh.y, pulseR, 0, Math.PI * 2);
        ctx.stroke();

        // 2. Ambient Amber/Cyan Comms Aura
        const aura = ctx.createRadialGradient(oh.x, oh.y, oh.radius * 0.2, oh.x, oh.y, oh.radius * 2.0);
        aura.addColorStop(0, hasReady ? 'rgba(245, 158, 11, 0.30)' : 'rgba(56, 189, 248, 0.18)');
        aura.addColorStop(0.6, 'rgba(245, 158, 11, 0.08)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(oh.x, oh.y, oh.radius * 2.0, 0, Math.PI * 2);
        ctx.fill();

        // 3. Rotating Twin Radar Dish Arms
        ctx.save();
        ctx.translate(oh.x, oh.y);
        ctx.rotate(-t * 0.38);
        const armLen = oh.radius * 1.38;
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-armLen, 0);
        ctx.lineTo(armLen, 0);
        ctx.moveTo(0, -armLen * 0.85);
        ctx.lineTo(0, armLen * 0.85);
        ctx.stroke();

        // Dish tips with blinking beacons
        const blink = 0.55 + 0.45 * Math.sin(t * 5.2);
        const tips = [[-armLen, 0], [armLen, 0], [0, -armLen * 0.85], [0, armLen * 0.85]];
        tips.forEach(([tx, ty], i) => {
          ctx.fillStyle = (i % 2 === 0) ? `rgba(251, 191, 36, ${blink})` : `rgba(0, 240, 255, ${blink})`;
          ctx.beginPath();
          ctx.arc(tx, ty, 4.2, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();

        // 4. Octagonal Orbital Relay Core Chassis
        ctx.save();
        ctx.translate(oh.x, oh.y);
        const r = oh.radius * 0.82;
        const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.35, '#d97706');
        grad.addColorStop(0.78, '#1e293b');
        grad.addColorStop(1, '#020617');
        ctx.fillStyle = grad;
        ctx.strokeStyle = hasReady ? '#fbbf24' : '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Center Antenna Emblem
        ctx.font = `bold ${Math.round(24)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('📡', 0, 1);
        ctx.restore();

        // 5. Label & Ready Badge
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.font = `900 ${Math.round(13 * uiScale)}px system-ui, sans-serif`;
        ctx.fillStyle = '#fde047';
        ctx.fillText('📡 VANGUARD RELAY', oh.x, oh.y + oh.radius + 10 * uiScale);
        ctx.font = `700 ${Math.round(10 * uiScale)}px system-ui, sans-serif`;
        ctx.fillStyle = hasReady ? '#00ff88' : '#94a3b8';
        ctx.fillText(hasReady ? `⚡ ${ops.readyCount} DAILY OPS READY — CLICK` : 'Deep-Space Ops & Outpost Hub', oh.x, oh.y + oh.radius + 26 * uiScale);

        ctx.restore();
      }

      // --------------------------------------------------------------------------
      getMiningPlanetByType(type) {
        return (this.miningPlanets || []).find(p => p.type === type) || (this.miningPlanets && this.miningPlanets[0]) || null;
      }

      getOrbitingClaimPodPos(cx, cy, orbitRadius, seedIdx = 0, speed = 0.82, nowMs = performance.now()) {
        const ang = (nowMs / 1000) * speed + seedIdx * 2.15 + 0.4;
        return {
          x: cx + Math.cos(ang) * orbitRadius,
          y: cy + Math.sin(ang) * orbitRadius,
          angle: ang
        };
      }

      handleMiningFleetClick(wx, wy) {
        const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
        const exps = Array.isArray(ps.expeditions) ? ps.expeditions : [];
        const now = Date.now();
        const nowMs = performance.now();
        const readyExps = exps.filter(e => now >= Number(e.endTime || 0));

        // 1. Check orbiting Claim All pod around Outpost Command Hub (0, 0)
        if (readyExps.length > 0) {
          const hubPod = this.getOrbitingClaimPodPos(0, 0, 78, 0, 0.72, nowMs);
          if (Math.hypot(wx - hubPod.x, wy - hubPod.y) <= Math.max(24, 26 / this.camZoom)) {
            if (readyExps.length === 1) {
              this.claimFleetFromModal(readyExps[0].id);
            } else {
              this.claimAllFleetFromModal();
            }
            return true;
          }
        }

        // 2. Check orbiting Claim Loot pods around Mining Planets (anti-clicker moving targets!)
        for (let i = 0; i < readyExps.length; i++) {
          const exp = readyExps[i];
          const planet = this.getMiningPlanetByType(exp.type);
          if (!planet) continue;
          const pod = this.getOrbitingClaimPodPos(planet.x, planet.y, planet.radius + 22, i + 1, 0.88, nowMs);
          if (Math.hypot(wx - pod.x, wy - pod.y) <= Math.max(22, 24 / this.camZoom)) {
            this.claimFleetFromModal(exp.id);
            return true;
          }
        }

        // 3. Check click on any of the 6 Mining Destination Planets
        for (const p of (this.miningPlanets || [])) {
          if (Math.hypot(wx - p.x, wy - p.y) <= Math.max(p.radius + 16, 40 / this.camZoom)) {
            this.openFleetCommandModal(p.type);
            return true;
          }
        }

        // 4. Check click on Central Outpost Command Hub (0, 0)
        if (Math.hypot(wx, wy) <= Math.max(54, 46 / this.camZoom)) {
          this.openFleetCommandModal(null);
          return true;
        }

        return false;
      }

      openFleetCommandModal(focusType = null) {
        this._fleetFocusType = focusType || null;
        // Re-randomize anti-clicker claim button slot every time the modal opens
        this._fleetClaimJitterSeed = Math.random();
        this.renderFleetCommandModal();
        const modal = document.getElementById('fleet-command-modal');
        if (modal) modal.style.display = 'flex';
      }

      renderFleetCommandModal() {
        const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
        const balPgt = Number((window.appState && window.appState.state && window.appState.state.balancePgt) || 0);
        const bar = document.getElementById('fleet-command-ore-bar');
        if (bar) {
          bar.innerHTML = `
            <div style="color:#cbd5e1;">🪨 <strong>${Math.floor(Number(ps.iron || 0)).toLocaleString()}</strong></div>
            <div style="color:#38bdf8;">⚙️ <strong>${Math.floor(Number(ps.titanium || 0)).toLocaleString()}</strong></div>
            <div style="color:#c084fc;">💎 <strong>${Math.floor(Number(ps.quantum || 0)).toLocaleString()}</strong></div>
            <div style="color:#fde047;">☄️ <strong>${Math.floor(Number(ps.pgtOre || 0)).toLocaleString()}</strong></div>
            <div style="color:#00ff88;">💰 <strong>${balPgt.toLocaleString(undefined, { maximumFractionDigits: 2 })} PGT</strong></div>
          `;
        }

        const body = document.getElementById('fleet-command-body');
        if (!body) return;

        const exps = Array.isArray(ps.expeditions) ? ps.expeditions : [];
        const warpLvl = Math.max(1, Number(ps.warpLevel || 1));
        const maxSlots = Math.min(5, 3 + Math.floor(warpLvl / 10));
        const availableSlots = Math.max(0, maxSlots - exps.length);
        const now = Date.now();
        const readyExps = exps.filter(e => now >= Number(e.endTime || 0));

        // Update HUD button badge too
        const hudBtn = document.getElementById('btn-hud-fleet-cmd');
        if (hudBtn) {
          const iconEl = hudBtn.querySelector('.psg-sc-icon');
          if (readyExps.length > 0) {
            if (iconEl) iconEl.textContent = `🛰️${readyExps.length}`;
            else hudBtn.innerHTML = `🛰️${readyExps.length}`;
            hudBtn.style.background = 'rgba(0,255,136,0.28)';
            hudBtn.style.boxShadow = '0 0 10px rgba(0,255,136,0.65)';
          } else {
            if (iconEl) iconEl.textContent = '🛰️';
            else hudBtn.innerHTML = '🛰️';
            hudBtn.style.background = '';
            hudBtn.style.boxShadow = '';
          }
        }

        const fmtLeft = (ms) => {
          const s = Math.max(0, Math.ceil(ms / 1000));
          const d = Math.floor(s / 86400);
          const h = Math.floor((s % 86400) / 3600);
          const m = Math.floor((s % 3600) / 60);
          const sec = s % 60;
          if (d > 0) return `${d}d ${h}h ${m}m`;
          if (h > 0) return `${h}h ${m}m ${sec}s`;
          return `${m}m ${sec}s`;
        };

        // Anti-clicker randomized alignment (Left / Center / Right + jitter) per open/claim
        const alignChoices = ['flex-start', 'center', 'flex-end'];
        const seed = this._fleetClaimJitterSeed || 0.37;
        const claimAllAlign = alignChoices[Math.floor(seed * 3) % 3];
        const claimAllPad = Math.round((seed * 24) % 18);

        let activeHtml = '';
        if (readyExps.length > 1) {
          activeHtml += `
            <div style="display:flex; justify-content:${claimAllAlign}; padding:0 ${claimAllPad}px; margin-bottom:10px;">
              <button type="button" class="btn" style="padding:7px 14px; font-size:0.78rem; font-weight:900; border-color:#00ff88; color:#000; background:linear-gradient(135deg,#00ff88,#059669); box-shadow:0 0 14px rgba(0,255,136,0.45); cursor:pointer;" onclick="window.PolySpaceGalaxy.instance.claimAllFleetFromModal()">
                🎁 CLAIM ALL READY (${readyExps.length})
              </button>
            </div>
          `;
        }

        if (exps.length === 0) {
          activeHtml += `<div style="text-align:center; padding:12px; color:#94a3b8; font-size:0.76rem; background:rgba(15,23,42,0.55); border-radius:8px; margin-bottom:12px;">All ${maxSlots} fleet slots are docked at Hub (0, 0). Launch a mission below!</div>`;
        } else {
          activeHtml += `<div style="display:flex; flex-direction:column; gap:7px; margin-bottom:12px;">` + exps.map((exp, idx) => {
            const planet = this.getMiningPlanetByType(exp.type);
            const icon = planet ? planet.icon : '🪐';
            const endMs = Number(exp.endTime || 0);
            const startMs = Number(exp.startTime || (endMs - 900000));
            const isReady = now >= endMs;
            const pct = isReady ? 100 : Math.max(2, Math.min(99, Math.round(((now - startMs) / Math.max(1, endMs - startMs)) * 100)));
            const safeId = this._escapeHtml(exp.id);
            const rowAlign = alignChoices[Math.floor(((seed * 17 + idx * 7) % 3))];
            const rowShift = Math.round(((seed * 41 + idx * 13) % 16));
            if (isReady) {
              return `
                <div style="background:rgba(0,255,136,0.10); border:1px solid #00ff88; border-radius:8px; padding:8px 10px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
                    <span style="font-size:0.8rem; font-weight:800; color:#00ff88;">${icon} ${this._escapeHtml(exp.name || 'Expedition')} — Returned!</span>
                    <span style="font-size:0.68rem; color:#6ee7b7; font-weight:800;">100%</span>
                  </div>
                  <div style="display:flex; justify-content:${rowAlign}; padding:0 ${rowShift}px;">
                    <button type="button" class="btn" style="padding:5px 12px; font-size:0.74rem; font-weight:900; border-color:#00ff88; color:#000; background:#00ff88; cursor:pointer;" onclick="window.PolySpaceGalaxy.instance.claimFleetFromModal('${safeId}')">
                      🎁 CLAIM LOOT
                    </button>
                  </div>
                </div>
              `;
            }
            const boostControl = !exp.hasBoosted
              ? `<button type="button" class="btn" style="padding:2px 7px; font-size:0.68rem; font-weight:900; border:none; color:#000; background:linear-gradient(135deg,#00f0ff,#bd00ff); box-shadow:0 0 8px rgba(0,240,255,0.4); cursor:pointer;" onclick="window.PolySpaceGalaxy.instance.boostFleetFromModal('${safeId}')" title="Align hyperdrive harmonic rings for -10% to -35% flight duration!">⚡ Boost</button>`
              : exp.boostMissed
                ? `<span style="background:rgba(255,68,68,0.15); color:#ff5555; border:1px solid rgba(255,68,68,0.35); font-size:0.65rem; font-weight:700; padding:1px 6px; border-radius:4px;" title="Hyperdrive calibration timed out">⚡ Missed</span>`
                : `<span style="background:rgba(0,255,102,0.15); color:#00ff66; border:1px solid rgba(0,255,102,0.3); font-size:0.65rem; font-weight:700; padding:1px 6px; border-radius:4px;" title="Hyperdrive speed calibration active">⚡ ${exp.boostPct ? `-${exp.boostPct}%` : 'Boosted'}</span>`;
            return `
              <div style="background:rgba(15,23,42,0.75); border:1px solid rgba(56,189,248,0.28); border-radius:8px; padding:8px 10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:5px; font-size:0.78rem;">
                  <span style="font-weight:700; color:#e2e8f0;">${icon} ${this._escapeHtml(exp.name || 'Expedition')}</span>
                  <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                    <span style="color:#38bdf8; font-weight:800; font-family:monospace;">⏳ ${fmtLeft(endMs - now)}</span>
                    ${boostControl}
                  </div>
                </div>
                <div style="height:5px; background:rgba(255,255,255,0.08); border-radius:3px; overflow:hidden;">
                  <div style="width:${pct}%; height:100%; background:linear-gradient(90deg,#00f0ff,#38bdf8);"></div>
                </div>
              </div>
            `;
          }).join('') + `</div>`;
        }

        // Order destinations: focused planet first if user clicked one on the map
        const orderedPlanets = [...(this.miningPlanets || [])].sort((a, b) => {
          if (this._fleetFocusType && a.type === this._fleetFocusType) return -1;
          if (this._fleetFocusType && b.type === this._fleetFocusType) return 1;
          return 0;
        });

        const baseDurMap = {
          asteroids: 15 * 60 * 1000,
          nebula:    2 * 60 * 60 * 1000,
          void:      8 * 60 * 60 * 1000,
          sector9:   24 * 60 * 60 * 1000,
          deepspace: 72 * 60 * 60 * 1000,
          odyssey:   168 * 60 * 60 * 1000
        };
        const fleetWarpLvl = Math.max(1, Number((ps && ps.warpLevel) || this.warpLevel || 1));
        const warpSpeedMult = 1 + ((fleetWarpLvl - 1) * 0.05);
        const fmtBoostedDur = (ms) => {
          const totalSec = Math.max(60, Math.round(ms / 1000));
          const days = Math.floor(totalSec / 86400);
          const hrs = Math.floor((totalSec % 86400) / 3600);
          const mins = Math.floor((totalSec % 3600) / 60);
          const secs = totalSec % 60;
          if (days > 0) return hrs > 0 ? `${days}d ${hrs}h` : `${days}d`;
          if (hrs > 0) return `${hrs}h${String(mins).padStart(2, '0')}`;
          return secs > 0 ? `${mins}m${String(secs).padStart(2, '0')}s` : `${mins}m`;
        };

        const launchCardsHtml = orderedPlanets.map((p) => {
          const isFocused = this._fleetFocusType === p.type;
          const baseMs = baseDurMap[p.type] || (15 * 60 * 1000);
          const boostedMs = Math.max(60000, Math.round(baseMs / warpSpeedMult));
          const durHtml = fleetWarpLvl > 1
            ? `⏱ ${p.durationLabel} <span style="color:#00ff88;">(${fmtBoostedDur(boostedMs)})</span>`
            : `⏱ ${p.durationLabel}`;
          const disabledAttr = availableSlots <= 0 ? 'disabled' : '';
          const opacityStyle = availableSlots <= 0 ? 'opacity:0.45; cursor:not-allowed;' : 'cursor:pointer;';
          return `
            <div style="background:${isFocused ? 'rgba(0,240,255,0.12)' : 'rgba(15,23,42,0.78)'}; border:1px solid ${isFocused ? p.color : 'rgba(255,255,255,0.12)'}; border-radius:9px; padding:9px 10px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <strong style="font-size:0.82rem; color:${p.color};">${p.icon} ${p.name}</strong>
                <span style="font-size:0.68rem; color:#94a3b8; font-weight:700;">${durHtml}</span>
              </div>
              <div style="display:flex; gap:6px; margin-top:6px;">
                <button type="button" class="btn" ${disabledAttr} style="flex:1; padding:5px 8px; font-size:0.72rem; font-weight:800; border-color:${p.color}; color:${p.color}; background:rgba(255,255,255,0.05); ${opacityStyle}" onclick="window.PolySpaceGalaxy.instance.launchFleetFromModal('${p.type}', 1)">
                  🚀 Launch 1x
                </button>
                ${availableSlots > 1 ? `
                  <button type="button" class="btn" style="padding:5px 10px; font-size:0.72rem; font-weight:900; border-color:#00ff88; color:#000; background:#00ff88; cursor:pointer;" onclick="window.PolySpaceGalaxy.instance.launchFleetFromModal('${p.type}', ${availableSlots})">
                    🚀 ALL (${availableSlots})
                  </button>
                ` : ''}
              </div>
            </div>
          `;
        }).join('');

        body.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:7px;">
            <div style="font-size:0.72rem; font-weight:900; color:#00ff88; text-transform:uppercase; letter-spacing:0.6px;">📡 Active Fleet (${exps.length} / ${maxSlots} Slots)</div>
            <div style="font-size:0.68rem; color:#94a3b8;">Tip: Click orbiting 🎁 pods on the map to claim!</div>
          </div>
          ${activeHtml}
          <div style="font-size:0.72rem; font-weight:900; color:#38bdf8; text-transform:uppercase; letter-spacing:0.6px; margin-bottom:7px;">🚀 Launch New Expeditions (${availableSlots} Free)</div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:8px;">
            ${launchCardsHtml}
          </div>
        `;
      }

      async launchFleetFromModal(type, count = 1) {
        if (this._isFleetModalBusy) return;
        this._isFleetModalBusy = true;
        try {
          if (window.polySpace && typeof window.polySpace.startOfflineExpedition === 'function') {
            await window.polySpace.startOfflineExpedition(type, count);
          } else {
            this.showToast('⚠️ Fleet dispatch unavailable right now.');
            return;
          }
          this._fleetClaimJitterSeed = Math.random();
          this.renderFleetCommandModal();
        } finally {
          this._isFleetModalBusy = false;
        }
      }

      async claimFleetFromModal(expId) {
        if (this._isFleetModalBusy) return;
        this._isFleetModalBusy = true;
        try {
          if (window.polySpace && typeof window.polySpace.claimExpeditionLoot === 'function') {
            await window.polySpace.claimExpeditionLoot(expId);
          } else {
            this.showToast('⚠️ Claim unavailable right now.');
            return;
          }
          this._lastDisplayedOres = null;
          this._fleetClaimJitterSeed = Math.random();
          this.renderFleetCommandModal();
        } finally {
          this._isFleetModalBusy = false;
        }
      }

      async claimAllFleetFromModal() {
        if (this._isFleetModalBusy) return;
        this._isFleetModalBusy = true;
        try {
          if (window.polySpace && typeof window.polySpace.claimAllExpeditions === 'function') {
            await window.polySpace.claimAllExpeditions();
          } else {
            this.showToast('⚠️ Batch claim unavailable right now.');
            return;
          }
          this._lastDisplayedOres = null;
          this._fleetClaimJitterSeed = Math.random();
          this.renderFleetCommandModal();
        } finally {
          this._isFleetModalBusy = false;
        }
      }

      boostFleetFromModal(expId) {
        if (!expId) return;
        if (window.polySpace && typeof window.polySpace.openHyperdriveCalibration === 'function') {
          window.polySpace.openHyperdriveCalibration(expId);
        } else {
          this.showToast('⚠️ Hyperdrive calibration unavailable right now.');
        }
      }

      drawMiningFleet2D(ctx, zoom = 1) {
        const planets = this.miningPlanets || [];
        if (planets.length === 0) return;
        const now = Date.now();
        const nowMs = performance.now();
        const t = nowMs / 1000;
        const uiScale = Math.max(0.85, 1.0 / Math.sqrt(Math.max(0.2, zoom)));

        const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || {};
        const exps = Array.isArray(ps.expeditions) ? ps.expeditions : [];
        const readyExps = exps.filter(e => now >= Number(e.endTime || 0));

        // Keep HUD 🛰️ & 📡 shortcut badges synced + flashing when ready (~1x/sec)
        if (!this._lastFleetBadgeSync || (nowMs - this._lastFleetBadgeSync) > 1000) {
          this._lastFleetBadgeSync = nowMs;
          const maxSlots = (window.polySpace && typeof window.polySpace.getMaxExpeditionSlots === 'function')
            ? window.polySpace.getMaxExpeditionSlots()
            : 3;
          const hasOpenSlot = exps.length < maxSlots;
          const hudBtn = document.getElementById('btn-hud-fleet-cmd');
          if (hudBtn) {
            const hudIcon = hudBtn.querySelector('.psg-sc-icon');
            if (readyExps.length > 0) {
              if (hudIcon) hudIcon.textContent = `🛰️${readyExps.length}`;
              else hudBtn.innerHTML = `🛰️${readyExps.length}`;
              hudBtn.classList.add('psg-shortcut-ready-green');
            } else if (hasOpenSlot) {
              if (hudIcon) hudIcon.textContent = '🛰️';
              else hudBtn.innerHTML = '🛰️';
              hudBtn.classList.add('psg-shortcut-ready-green');
            } else {
              if (hudIcon) hudIcon.textContent = '🛰️';
              else hudBtn.innerHTML = '🛰️';
              hudBtn.classList.remove('psg-shortcut-ready-green');
              hudBtn.style.background = '';
              hudBtn.style.boxShadow = '';
            }
          }
          const opsBtn = document.getElementById('btn-hud-ops-hub');
          if (opsBtn && typeof this.getDailyOpsStatus === 'function') {
            const opsIcon = opsBtn.querySelector('.psg-sc-icon');
            const ops = this.getDailyOpsStatus();
            if (ops.readyCount > 0) {
              if (opsIcon) opsIcon.textContent = `📡${ops.readyCount}`;
              else opsBtn.innerHTML = `📡${ops.readyCount}`;
              opsBtn.classList.add('psg-shortcut-ready-amber');
            } else {
              if (opsIcon) opsIcon.textContent = '📡';
              else opsBtn.innerHTML = '📡';
              opsBtn.classList.remove('psg-shortcut-ready-amber');
            }
          }
        }

        ctx.save();

        // 1. Render Active Flight Corridors & Animated Ships from Hub (0,0) -> Target Mining Planet
        exps.forEach((exp, idx) => {
          const p = this.getMiningPlanetByType(exp.type);
          if (!p) return;
          const endMs = Number(exp.endTime || 0);
          const startMs = Number(exp.startTime || (endMs - 900000));
          const isReady = now >= endMs;
          const progress = isReady ? 1 : Math.max(0.03, Math.min(0.97, (now - startMs) / Math.max(1, endMs - startMs)));

          // Dotted trajectory corridor
          ctx.strokeStyle = isReady ? 'rgba(0, 255, 136, 0.45)' : 'rgba(0, 240, 255, 0.28)';
          ctx.lineWidth = (isReady ? 2.0 : 1.4) / Math.sqrt(Math.max(0.2, zoom));
          ctx.setLineDash([8, 10]);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.setLineDash([]);

          if (!isReady) {
            // Animated ship flying along the corridor (with slight perpendicular lane offset if multiple ships share route)
            const ang = Math.atan2(p.y, p.x);
            const laneOff = ((idx % 3) - 1) * 14;
            const sx = p.x * progress - Math.sin(ang) * laneOff;
            const sy = p.y * progress + Math.cos(ang) * laneOff;

            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(ang);
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.moveTo(11, 0);
            ctx.lineTo(-6, -6);
            ctx.lineTo(-3, 0);
            ctx.lineTo(-6, 6);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            ctx.fillStyle = '#e2e8f0';
            ctx.font = `800 ${Math.round(9.5 * uiScale)}px monospace`;
            ctx.textAlign = 'center';
            ctx.fillText(`${Math.round(progress * 100)}%`, sx, sy - 11 * uiScale);
          }
        });

        // 2. Render all 6 Mining Destination Planets
        for (const p of planets) {
          const aura = ctx.createRadialGradient(p.x, p.y, p.radius * 0.25, p.x, p.y, p.radius * 1.9);
          aura.addColorStop(0, p.color + '44');
          aura.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 1.9, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(p.x, p.y);
          const grad = ctx.createRadialGradient(-p.radius * 0.3, -p.radius * 0.3, p.radius * 0.12, 0, 0, p.radius);
          grad.addColorStop(0, p.coreColor);
          grad.addColorStop(0.45, p.color);
          grad.addColorStop(1, p.darkColor);
          ctx.fillStyle = grad;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.font = `bold ${Math.round(p.radius * 0.65)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.icon, 0, 1);
          ctx.restore();

          // Planet Label
          ctx.fillStyle = p.coreColor;
          ctx.font = `900 ${Math.round(10.5 * uiScale)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(`${p.icon} ${p.name} (${p.durationLabel})`, p.x, p.y - p.radius - 10 * uiScale);
        }

        // 3. Render Orbiting Anti-Clicker 🎁 CLAIM Loot Pods around each ready destination planet
        const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
        readyExps.forEach((exp, idx) => {
          const p = this.getMiningPlanetByType(exp.type);
          if (!p) return;
          const pod = this.getOrbitingClaimPodPos(p.x, p.y, p.radius + 22, idx + 1, 0.88, nowMs);

          ctx.save();
          ctx.translate(pod.x, pod.y);
          ctx.fillStyle = 'rgba(0, 255, 136, 0.25)';
          ctx.strokeStyle = '#00ff88';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.arc(0, 0, 13 + pulse * 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🎁', 0, 1);
          ctx.restore();

          ctx.fillStyle = '#00ff88';
          ctx.font = `900 ${Math.round(9 * uiScale)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText('CLAIM', pod.x, pod.y - 16 * uiScale);
        });

        // 4. Render Orbiting Anti-Clicker 🎁 READY Pod around Central Outpost Hub (0, 0) when any mission is ready
        if (readyExps.length > 0) {
          const hubPod = this.getOrbitingClaimPodPos(0, 0, 78, 0, 0.72, nowMs);
          ctx.strokeStyle = 'rgba(0, 255, 136, 0.35)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([5, 7]);
          ctx.beginPath();
          ctx.arc(0, 0, 78, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.save();
          ctx.translate(hubPod.x, hubPod.y);
          ctx.fillStyle = 'rgba(0, 255, 136, 0.32)';
          ctx.strokeStyle = '#00ff88';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 16 + pulse * 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = 'bold 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🎁', 0, 1);
          ctx.restore();

          ctx.fillStyle = '#00ff88';
          ctx.font = `900 ${Math.round(9.5 * uiScale)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(`CLAIM ${readyExps.length > 1 ? `ALL (${readyExps.length})` : 'LOOT'}`, hubPod.x, hubPod.y - 20 * uiScale);
        }

        ctx.restore();
      }

      drawFloatingRadarPgtToken2D(ctx) {
        const ps = window.polySpace;
        if (!ps || !ps._radarPgtCoinSpawned || !ps._radarPgtTokenNormalized) return;
        const { angle, dist } = ps._radarPgtTokenNormalized;
        const tokenX = Math.cos(angle) * dist;
        const bobY = Math.sin(Date.now() / 320) * 3.5;
        const tokenY = Math.sin(angle) * dist + bobY;

        ctx.save();
        ctx.translate(tokenX, tokenY);

        // 1. Pulsing Outer Aura
        const pulse = 16 + Math.sin(Date.now() / 200) * 3;
        const auraGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, pulse + 6);
        auraGrad.addColorStop(0, 'rgba(0, 240, 255, 0.45)');
        auraGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.3)');
        auraGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, 0, pulse + 6, 0, Math.PI * 2);
        ctx.fill();

        // 2. Rotating Hologram Ring
        const rot = (Date.now() / 1500) % (Math.PI * 2);
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 7, rot, 0, Math.PI * 2);
        ctx.stroke();

        // 3. Official Circular PGT Token
        const tokenRadius = 13;
        if (ps._pgtTokenImg && ps._pgtTokenImg.complete && ps._pgtTokenImg.naturalWidth > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(ps._pgtTokenImg, -tokenRadius, -tokenRadius, tokenRadius * 2, tokenRadius * 2);
          ctx.restore();
        } else {
          ctx.fillStyle = '#7c3aed';
          ctx.beginPath();
          ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 9px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('PGT', 0, 0);
        }

        // 4. Neon Cyan Glow Border
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1.8;
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.restore();
      }

      openTacticalDuel() {
        if (!this.selectedPilot) return;
        this.acceptingDuelId = null;
        if (this.duelAnimId) {
          cancelAnimationFrame(this.duelAnimId);
          this.duelAnimId = null;
        }
        const isBot = Boolean(this.selectedPilot.isBot);
        document.getElementById('duel-title').innerText = isBot
          ? `🤖 SPARRING vs. ${this.selectedPilot.name.toUpperCase()} (0 PGT Friendly)`
          : `⚔️ CHALLENGE ${this.selectedPilot.name.toUpperCase()} (60s Accept • 5% Fee)`;
        const wagerSel = document.getElementById('duel-wager');
        if (wagerSel) {
          if (isBot) {
            wagerSel.value = '0';
            wagerSel.disabled = true;
          } else {
            wagerSel.disabled = false;
          }
        }
        document.getElementById('duel-setup-phase').style.display = 'block';
        document.getElementById('duel-playback-phase').style.display = 'none';
        document.getElementById('tactical-duel-modal').style.display = 'flex';
        this.renderDuelSelector();
      }

      closeTacticalDuel() {
        if (this.duelAnimId) {
          cancelAnimationFrame(this.duelAnimId);
          this.duelAnimId = null;
        }
        document.getElementById('tactical-duel-modal').style.display = 'none';
      }

      setDuelMove(kind, roundIdx, dir) {
        if (kind === 'atk') this.duelMyAttacks[roundIdx] = dir;
        else this.duelMyDefenses[roundIdx] = dir;
        this.renderDuelSelector();
      }

      randomizeDuelMoves() {
        const dirs = ['LEFT', 'TOP', 'RIGHT'];
        for (let r = 0; r < 3; r++) {
          this.duelMyAttacks[r] = dirs[Math.floor(Math.random() * 3)];
          this.duelMyDefenses[r] = dirs[Math.floor(Math.random() * 3)];
        }
        this.renderDuelSelector();
      }

      renderDuelSelector() {
        const wrap = document.getElementById('duel-rounds-selector');
        if (!wrap) return;
        const dirs = [
          { id: 'LEFT', label: '⬅️ LEFT' },
          { id: 'TOP', label: '⬆️ TOP' },
          { id: 'RIGHT', label: '➡️ RIGHT' }
        ];
        const w = Number(this.duelWins || 0);
        const l = Number(this.duelLosses || 0);
        const d = Number(this.duelDraws || 0);
        const total = w + l + d;
        const winPct = total > 0 ? Math.round((w / total) * 100) : 0;
        let html = `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; background:rgba(0,240,255,0.06); border:1px solid rgba(0,240,255,0.22); border-radius:8px; padding:6px 10px; margin-bottom:2px; font-size:0.72rem;">
            <span style="color:#94a3b8; font-weight:800; text-transform:uppercase; letter-spacing:0.4px;">⚔️ Your PvP Duel Record</span>
            <span style="display:flex; align-items:center; gap:8px; font-weight:800;">
              <span style="color:#00ff88;">🏆 ${w}W</span>
              <span style="color:#ff4d79;">💀 ${l}L</span>
              <span style="color:#ffd700;">🤝 ${d}D</span>
              ${total > 0 ? `<span style="color:#38bdf8;">(${winPct}%)</span>` : ''}
            </span>
          </div>`;
        for (let r = 0; r < 3; r++) {
          html += `
            <div style="display:grid; grid-template-columns:68px 1fr; align-items:center; gap:10px; background:rgba(15,23,42,0.75); border:1px solid rgba(255,255,255,0.08); border-radius:8px; padding:8px 10px;">
              <span style="font-size:0.74rem; font-weight:900; color:var(--gold);">ROUND ${r + 1}</span>
              <div style="display:flex; flex-direction:column; gap:6px;">
                <div style="display:grid; grid-template-columns:34px 1fr; align-items:center; gap:6px;">
                  <span style="font-size:0.68rem; color:#ff4d79; font-weight:800;">ATK:</span>
                  <div class="vec-group" style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px;">
                    ${dirs.map(d => `<button class="vec-btn ${this.duelMyAttacks[r] === d.id ? 'atk-active' : ''}" onclick="window.PolySpaceGalaxy.instance.setDuelMove('atk', ${r}, '${d.id}')">${d.label}</button>`).join('')}
                  </div>
                </div>
                <div style="display:grid; grid-template-columns:34px 1fr; align-items:center; gap:6px;">
                  <span style="font-size:0.68rem; color:var(--cyan); font-weight:800;">DEF:</span>
                  <div class="vec-group" style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px;">
                    ${dirs.map(d => `<button class="vec-btn ${this.duelMyDefenses[r] === d.id ? 'def-active' : ''}" onclick="window.PolySpaceGalaxy.instance.setDuelMove('def', ${r}, '${d.id}')">${d.label}</button>`).join('')}
                  </div>
                </div>
              </div>
            </div>`;
        }
        wrap.innerHTML = html;
      }

      async startTacticalDuelPlayback() {
        const rival = this.selectedPilot;
        if (!rival) return;

        // 1. Live PvP: Accepting an incoming 60s challenge
        if (this.acceptingDuelId) {
          const duelId = this.acceptingDuelId;
          this.acceptingDuelId = null;
          const { sb, pid } = this._getSupabaseAndPlayerId();
          const { data, error } = await sb.rpc('accept_polyspace_duel', {
            p_player_id: pid,
            p_duel_id: duelId,
            p_attacks: this.duelMyAttacks,
            p_defenses: this.duelMyDefenses
          });
          if (error || !data || !data.success) {
            this.showToast(`❌ ${(data && data.error) || (error && error.message) || 'Could not accept duel.'}`);
            this.closeTacticalDuel();
            return;
          }
          if (data.new_balance !== undefined && window.appState) {
            window.appState.update({ balancePgt: parseFloat(parseFloat(data.new_balance).toFixed(2)) });
            if (typeof window.appState.syncUI === 'function') window.appState.syncUI();
          }
          this._playedDuelIds.add(duelId);
          if (this.livePresenceChannel && data.battle_log) {
            this.livePresenceChannel.send({ type: 'broadcast', event: 'duel_resolved', payload: { p1Id: data.battle_log.p1Id, p2Id: data.battle_log.p2Id } });
          }
          this.playServerDuelLog(data.battle_log);
          return;
        }

        // 2. Live PvP: Sending a 60-second challenge to a real online pilot
        if (!rival.isBot) {
          const { sb, pid } = this._getSupabaseAndPlayerId();
          const wager = parseInt(document.getElementById('duel-wager').value, 10) || 0;
          const { data, error } = await sb.rpc('create_polyspace_duel', {
            p_player_id: pid,
            p_opponent_id: rival.playerId || rival.id,
            p_wager_pgt: wager,
            p_attacks: this.duelMyAttacks,
            p_defenses: this.duelMyDefenses
          });
          if (error || !data || !data.success) {
            this.showToast(`❌ ${(data && data.error) || (error && error.message) || 'Could not send challenge.'}`);
            return;
          }
          if (data.new_balance !== undefined && window.appState) {
            window.appState.update({ balancePgt: parseFloat(parseFloat(data.new_balance).toFixed(2)) });
            if (typeof window.appState.syncUI === 'function') window.appState.syncUI();
          }
          this._waitingDuelId = data.duel_id;
          this._waitingDuelOpponent = rival.name;
          this._waitingDuelWager = wager;
          this._waitingDuelExpiresAt = data.expires_at ? new Date(data.expires_at).getTime() : (Date.now() + 60000);
          if (this.livePresenceChannel) {
            this.livePresenceChannel.send({ type: 'broadcast', event: 'duel_challenge', payload: { duel_id: data.duel_id, opponent_id: rival.playerId || rival.id } });
          }
          document.getElementById('duel-setup-phase').style.display = 'none';
          document.getElementById('duel-playback-phase').style.display = 'block';
          document.getElementById('duel-result-actions').style.display = 'none';
          document.getElementById('duel-p2-name').innerText = rival.name.toUpperCase();
          document.getElementById('duel-log-box').innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
              <span>⏳ <strong>Challenge sent to ${this._escapeHtml(rival.name)}!</strong> Waiting <strong style="color:#ffd700; font-variant-numeric:tabular-nums;"><span id="duel-wait-rem-sec">60</span>s</strong> to accept.</span>
              <button type="button" onclick="window.PolySpaceGalaxy.instance.cancelOutgoingDuel()" style="background:rgba(255,0,85,0.22); color:#ff94b4; border:1px solid #ff0055; border-radius:6px; padding:4px 10px; font-weight:800; font-size:0.72rem; cursor:pointer;">Cancel &amp; Refund</button>
            </div>
            <div style="width:100%; height:6px; background:rgba(255,255,255,0.08); border-radius:999px; overflow:hidden; margin-bottom:6px;">
              <div id="duel-wait-bar" style="width:100%; height:100%; background:linear-gradient(90deg, #00f0ff, #38bdf8); transition:width 0.25s linear;"></div>
            </div>
            <div style="font-size:0.7rem; color:#94a3b8;">${wager} PGT escrowed (5% fee on win). Closing this window keeps the challenge active until the timer hits 0s or you cancel.</div>
          `;
          this._startWaitingDuelTimer();
          this.showToast(`⚔️ Duel challenge sent to ${rival.name} (60s to accept)!`);
          return;
        }

        // 3. Calm Sparring Bot (0 PGT Friendly Practice Duel)
        const dirs = ['LEFT', 'TOP', 'RIGHT'];
        const rivalAtks = [0, 1, 2].map(() => dirs[Math.floor(Math.random() * 3)]);
        const rivalDefs = [0, 1, 2].map(() => dirs[Math.floor(Math.random() * 3)]);

        const myMaxHp = 500 + this.shieldLevel * 45;
        const rivalMaxHp = 500 + rival.shield * 45;
        const myBaseDmg = 140 + this.turretLevel * 14;
        const rivalBaseDmg = 140 + rival.turret * 14;

        const rounds = [];
        let p1Hp = myMaxHp;
        let p2Hp = rivalMaxHp;
        for (let r = 0; r < 3; r++) {
          const p1Atk = this.duelMyAttacks[r];
          const p1Def = this.duelMyDefenses[r];
          const p2Atk = rivalAtks[r];
          const p2Def = rivalDefs[r];

          const p1BlockedByP2 = (p1Atk === p2Def);
          const p2BlockedByP1 = (p2Atk === p1Def);

          const dmgToP2 = Math.round(myBaseDmg * (p1BlockedByP2 ? 0.30 : 1.0));
          const dmgToP1 = Math.round(rivalBaseDmg * (p2BlockedByP1 ? 0.30 : 1.0));

          const startP1 = p1Hp;
          const startP2 = p2Hp;
          p2Hp = Math.max(0, p2Hp - dmgToP2);
          p1Hp = Math.max(0, p1Hp - dmgToP1);

          rounds.push({
            num: r + 1,
            p1Atk, p1Def, p2Atk, p2Def,
            p1BlockedByP2, p2BlockedByP1,
            dmgToP2, dmgToP1,
            startP1, startP2,
            endP1: p1Hp, endP2: p2Hp
          });
        }

        const wager = 0;
        const winner = p1Hp > p2Hp ? 'p1' : (p2Hp > p1Hp ? 'p2' : 'draw');

        document.getElementById('duel-setup-phase').style.display = 'none';
        document.getElementById('duel-playback-phase').style.display = 'block';
        document.getElementById('duel-result-actions').style.display = 'none';
        document.getElementById('duel-p2-name').innerText = rival.name.toUpperCase();
        document.getElementById('duel-log-box').innerHTML = '⚡ Initializing tactical battle simulation...';

        this.duelSim = {
          rival,
          rounds,
          myMaxHp,
          rivalMaxHp,
          wager,
          winner,
          startTime: performance.now(),
          roundDuration: 3200, // 3 rounds × 3.2s = ~9.6s clear tactical playback
          lastLoggedRound: -1,
          finished: false
        };

        if (this.duelAnimId) {
          cancelAnimationFrame(this.duelAnimId);
          this.duelAnimId = null;
        }
        const tick = (now) => {
          this.animateDuelFrame(now);
          if (this.duelSim && !this.duelSim.finished) {
            this.duelAnimId = requestAnimationFrame(tick);
          }
        };
        this.duelAnimId = requestAnimationFrame(tick);
      }

      animateDuelFrame(now) {
        const sim = this.duelSim;
        if (!sim || !Array.isArray(sim.rounds) || sim.rounds.length === 0) return;
        const canvas = document.getElementById('duel-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;

        const elapsed = Math.max(0, now - sim.startTime);
        const totalDur = sim.roundDuration * sim.rounds.length;
        const rIdx = Math.max(0, Math.min(sim.rounds.length - 1, Math.floor(elapsed / sim.roundDuration)));
        const rProg = Math.max(0, Math.min(1, (elapsed - rIdx * sim.roundDuration) / sim.roundDuration));
        const rd = sim.rounds[rIdx];
        if (!rd) return;

        // Update HP bars at impact moment (rProg >= 0.58)
        const curP1 = rProg >= 0.58 ? rd.endP1 : rd.startP1;
        const curP2 = rProg >= 0.58 ? rd.endP2 : rd.startP2;
        document.getElementById('duel-p1-hp-txt').innerText = `${curP1} / ${sim.myMaxHp}`;
        document.getElementById('duel-p1-hp-bar').style.width = `${(curP1 / sim.myMaxHp) * 100}%`;
        document.getElementById('duel-p2-hp-txt').innerText = `${curP2} / ${sim.rivalMaxHp}`;
        document.getElementById('duel-p2-hp-bar').style.width = `${(curP2 / sim.rivalMaxHp) * 100}%`;
        document.getElementById('duel-round-badge').innerText = elapsed >= totalDur
          ? (sim.winner === 'p1' ? '🏆 VICTORY' : sim.winner === 'p2' ? '💀 DEFEAT' : '🤝 DRAW')
          : `ROUND ${rd.num} / 3`;

        // Update round text log once per round impact
        if (rProg >= 0.58 && sim.lastLoggedRound < rIdx) {
          sim.lastLoggedRound = rIdx;
          const lines = [];
          for (let k = 0; k <= rIdx; k++) {
            const rk = sim.rounds[k];
            const myRes = rk.p1BlockedByP2 ? `🛡️ Blocked (-${rk.dmgToP2})` : `💥 DIRECT HIT (-${rk.dmgToP2})`;
            const rvRes = rk.p2BlockedByP1 ? `🛡️ Blocked (-${rk.dmgToP1})` : `💥 HIT (-${rk.dmgToP1})`;
            lines.push(`<strong>R${rk.num}:</strong> You ATK <b>${rk.p1Atk}</b> vs DEF <b>${rk.p2Def}</b> → ${myRes} | Rival ATK <b>${rk.p2Atk}</b> vs your DEF <b>${rk.p1Def}</b> → ${rvRes}`);
          }
          document.getElementById('duel-log-box').innerHTML = lines.join('<br/>');
        }

        // Screen shake on direct hit impact
        const shake = (rProg >= 0.56 && rProg <= 0.78 && (!rd.p1BlockedByP2 || !rd.p2BlockedByP1))
          ? (Math.random() - 0.5) * 7 : 0;

        ctx.save();
        ctx.translate(shake, shake * 0.6);

        // Deep Space Duel Arena Background
        ctx.fillStyle = '#030816';
        ctx.fillRect(-10, -10, w + 20, h + 20);
        for (let i = 0; i < 42; i++) {
          const sx = ((i * 137 + elapsed * 0.04) % w);
          const sy = (i * 89) % h;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(0,240,255,0.45)' : 'rgba(255,255,255,0.3)';
          ctx.fillRect(sx, sy, 2, 2);
        }

        const p1x = 108, p1y = h / 2 + Math.sin(elapsed / 260) * 6;
        const p2x = w - 108, p2y = h / 2 + Math.cos(elapsed / 240) * 6;

        // Helper: vector lane Y offset (TOP = high arc, LEFT = mid-center, RIGHT = lower arc)
        const laneOffsetY = (dir) => dir === 'TOP' ? -46 : (dir === 'LEFT' ? 0 : 46);
        const laneY = (dir) => (h / 2) + laneOffsetY(dir);

        // Draw Deflector Shields for both ships with clear lane indicator & block shockwave
        const drawShieldArc = (cx, cy, facingRight, defDir, color, blocked) => {
          const dy = laneOffsetY(defDir);
          const shieldX = cx + (facingRight ? 46 : -46);
          const shieldY = cy + dy * 0.72;
          const isImpact = blocked && rProg >= 0.56;
          const imp = isImpact ? Math.min(1, (rProg - 0.56) / 0.44) : 0;

          ctx.save();
          // Faint inactive lane markers so the 3 defense zones are obvious
          ['TOP', 'LEFT', 'RIGHT'].forEach((slot) => {
            if (slot === defDir) return;
            const sy = cy + laneOffsetY(slot) * 0.72;
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([3, 4]);
            ctx.beginPath();
            if (facingRight) ctx.arc(cx + 22, sy, 22, -0.7, 0.7);
            else ctx.arc(cx - 22, sy, 22, Math.PI - 0.7, Math.PI + 0.7);
            ctx.stroke();
          });
          ctx.setLineDash([]);

          // Active translucent energy shield fill + crisp outer arc
          const arcX = cx + (facingRight ? 20 : -20);
          const arcR = isImpact ? 32 + Math.sin(imp * Math.PI) * 5 : 30;
          const startAng = facingRight ? -0.95 : Math.PI - 0.95;
          const endAng = facingRight ? 0.95 : Math.PI + 0.95;

          ctx.fillStyle = isImpact
            ? 'rgba(255, 255, 255, 0.22)'
            : (facingRight ? 'rgba(0, 240, 255, 0.14)' : 'rgba(255, 45, 120, 0.14)');
          ctx.beginPath();
          ctx.arc(arcX, shieldY, arcR, startAng, endAng);
          ctx.arc(arcX, shieldY, arcR - 10, endAng, startAng, true);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = isImpact ? '#ffffff' : color;
          ctx.lineWidth = isImpact ? 5.5 : 3.5;
          ctx.shadowColor = isImpact ? '#ffffff' : color;
          ctx.shadowBlur = isImpact ? 20 : 12;
          ctx.beginPath();
          ctx.arc(arcX, shieldY, arcR, startAng, endAng);
          ctx.stroke();

          // Inner bright core rim
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = isImpact ? 0.95 : 0.45;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(arcX, shieldY, arcR - 4, startAng * 0.75, endAng * 0.75);
          ctx.stroke();
          ctx.globalAlpha = 1;

          // Clear lane badge right next to the shield
          ctx.shadowBlur = 0;
          ctx.fillStyle = isImpact ? '#ffffff' : color;
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`🛡️${defDir}`, shieldX + (facingRight ? 4 : -4), shieldY + (defDir === 'TOP' ? -24 : defDir === 'RIGHT' ? 30 : -24));

          // Expanding deflection shockwave ring on block
          if (isImpact) {
            ctx.globalAlpha = Math.max(0, 1 - imp);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(shieldX, shieldY, 12 + imp * 26, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        };

        const rivalColor = (sim.rival && sim.rival.color) || '#ff2d78';
        drawShieldArc(p1x, p1y, true, rd.p1Def, '#00f0ff', rd.p2BlockedByP1);
        drawShieldArc(p2x, p2y, false, rd.p2Def, rivalColor, rd.p1BlockedByP2);

        // Draw Both Starships
        const drawDuelShip = (x, y, facingRight, primaryColor) => {
          ctx.save();
          ctx.translate(x, y);
          if (!facingRight) ctx.scale(-1, 1);
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = primaryColor;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(32, 0);
          ctx.lineTo(6, -10);
          ctx.lineTo(-14, -26);
          ctx.lineTo(-24, -20);
          ctx.lineTo(-18, -7);
          ctx.lineTo(-24, 0);
          ctx.lineTo(-18, 7);
          ctx.lineTo(-24, 20);
          ctx.lineTo(-14, 26);
          ctx.lineTo(6, 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Glowing Cockpit
          ctx.fillStyle = '#ffd700';
          ctx.beginPath();
          ctx.ellipse(8, 0, 7, 3.2, 0, 0, Math.PI * 2);
          ctx.fill();

          // Thruster Glow
          ctx.fillStyle = primaryColor;
          ctx.beginPath();
          ctx.moveTo(-23, -6);
          ctx.lineTo(-38 - Math.random() * 10, 0);
          ctx.lineTo(-23, 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };

        drawDuelShip(p1x, p1y, true, '#00f0ff');
        drawDuelShip(p2x, p2y, false, rivalColor);

        // Animated Curved Attack Volleys (rProg 0.12 -> 0.58)
        const drawVolley = (sx, sy, tx, ty, atkDir, color, blocked) => {
          const endY = ty + laneOffsetY(atkDir) * (blocked ? 0.72 : 0.25);
          const endX = blocked ? (tx + (sx < tx ? -22 : 22)) : tx;
          const ctrlX = (sx + endX) / 2;
          const ctrlY = laneY(atkDir);
          if (rProg >= 0.10 && rProg <= 0.62) {
            const t = Math.min(1, (rProg - 0.10) / 0.48);
            const bx = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * ctrlX + t * t * endX;
            const by = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * ctrlY + t * t * endY;

            // Faint trajectory arc
            ctx.strokeStyle = `${color}44`;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
            ctx.stroke();
            ctx.setLineDash([]);

            // Glowing Plasma Volley Orb
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = color;
            ctx.shadowBlur = 16;
            ctx.beginPath();
            ctx.arc(bx, by, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.restore();
          }

          // Impact Flash / Block Sparks (rProg 0.56 -> 0.95)
          if (rProg >= 0.56) {
            const imp = (rProg - 0.56) / 0.44;
            const rBlast = (blocked ? 22 : 44) * imp;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - imp);
            ctx.fillStyle = blocked ? '#00f0ff' : '#ffd700';
            ctx.beginPath();
            ctx.arc(endX, endY, rBlast, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.fillStyle = blocked ? '#38bdf8' : '#ffd700';
            ctx.font = 'bold 12px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(blocked ? '🛡️ BLOCKED!' : '💥 DIRECT HIT!', endX, endY - 34 - imp * 14);
          }
        };

        drawVolley(p1x + 30, p1y, p2x - 24, p2y, rd.p1Atk, '#00f0ff', rd.p1BlockedByP2);
        drawVolley(p2x - 30, p2y, p1x + 24, p1y, rd.p2Atk, rivalColor, rd.p2BlockedByP1);

        // Final Victory / Defeat Banner Overlay
        if (elapsed >= totalDur) {
          if (!sim.finished) {
            if (sim.winner === 'p1') {
              this.duelWins += 1;
              const rSh = Number((sim.rival && sim.rival.shield) || 10);
              const rTu = Number((sim.rival && sim.rival.turret) || 10);
              const duelXp = Math.round(25 * ((rSh + rTu) / 2));
              this.awardCombatXp(duelXp, false);
            } else if (sim.winner === 'p2') {
              this.duelLosses += 1;
            } else {
              this.duelDraws += 1;
            }
          }
          sim.finished = true;
          ctx.fillStyle = 'rgba(2, 6, 18, 0.72)';
          ctx.fillRect(0, h / 2 - 36, w, 72);
          ctx.fillStyle = sim.winner === 'p1' ? '#00ff88' : (sim.winner === 'p2' ? '#ff4d79' : '#ffd700');
          ctx.font = 'bold 20px sans-serif';
          ctx.textAlign = 'center';
          const potWin = sim.payout ? Number(sim.payout) : Math.round(sim.wager * 1.9);
          const msg = sim.winner === 'p1'
            ? `🏆 VICTORY! ${sim.wager > 0 ? `+${potWin} PGT Won (5% Burned)` : 'Honor Earned!'}`
            : (sim.winner === 'p2' ? `💀 DEFEAT! ${sim.rival.name} outmaneuvered your fleet` : '🤝 TACTICAL DRAW! Stakes Refunded');
          ctx.fillText(msg, w / 2, h / 2 + 7);
          document.getElementById('duel-result-actions').style.display = 'flex';
        }

        ctx.restore();
      }

      fireFunLaser2D() {
        const s = this.ship2D;
        if (!s) return;
        this.funLaserCd2D = 0.12;
        const cos = Math.cos(s.angle);
        const sin = Math.sin(s.angle);
        const px = -sin;
        const py = cos;
        const boltSpeed = 1150;
        const noseDist = 18;
        const wingOffset = 7;

        for (const side of [-1, 1]) {
          const bx = s.x + cos * noseDist + px * wingOffset * side;
          const by = s.y + sin * noseDist + py * wingOffset * side;
          this.funLasers2D.push({
            x: bx,
            y: by,
            vx: cos * boltSpeed + (s.vx || 0) * 0.25,
            vy: sin * boltSpeed + (s.vy || 0) * 0.25,
            angle: s.angle,
            life: 0.75,
            maxLife: 0.75,
            color: side === -1 ? '#00f0ff' : '#ff4d94'
          });
          this.funSparks2D.push({
            x: bx,
            y: by,
            vx: cos * 140 + (Math.random() - 0.5) * 90,
            vy: sin * 140 + (Math.random() - 0.5) * 90,
            life: 0.18,
            maxLife: 0.18,
            color: '#ffffff'
          });
        }
        if (this.funLasers2D.length > 80) this.funLasers2D.splice(0, this.funLasers2D.length - 80);
      }

      renderFunLasers2D(ctx, zoom) {
        const invZ = 1 / Math.max(0.25, Math.sqrt(zoom || 1));
        if (this.funLasers2D && this.funLasers2D.length) {
          ctx.save();
          ctx.lineCap = 'round';
          for (const b of this.funLasers2D) {
            const alpha = Math.max(0, Math.min(1, b.life / b.maxLife));
            const len = 18 * invZ;
            const tx = b.x - Math.cos(b.angle) * len;
            const ty = b.y - Math.sin(b.angle) * len;
            ctx.strokeStyle = b.color;
            ctx.globalAlpha = alpha * 0.9;
            ctx.lineWidth = 3.2 * invZ;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();

            ctx.strokeStyle = '#ffffff';
            ctx.globalAlpha = alpha;
            ctx.lineWidth = 1.4 * invZ;
            ctx.beginPath();
            ctx.moveTo(b.x - Math.cos(b.angle) * len * 0.45, b.y - Math.sin(b.angle) * len * 0.45);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
          ctx.restore();
        }
        if (this.funSparks2D && this.funSparks2D.length) {
          ctx.save();
          for (const sp of this.funSparks2D) {
            const alpha = Math.max(0, Math.min(1, sp.life / sp.maxLife));
            ctx.fillStyle = sp.color;
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, Math.max(1.2, 2.8 * alpha * invZ), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      updateGalaxy2D(dt) {
        const s = this.ship2D;
        const maxSpeed = 360 + this.warpLevel * 18; // Warp level scales 2D galaxy cruise speed (+50% boost)
        const accel = maxSpeed * 0.9; // Smooth ~1.1s ramp up to maxSpeed
        const B = this.galaxyBound;

        // Desktop Arrow-Key Manual Flight
        const k = this.keys || {};
        const ix = (k['ArrowRight'] ? 1 : 0) - (k['ArrowLeft'] ? 1 : 0);
        const iy = (k['ArrowDown'] ? 1 : 0) - (k['ArrowUp'] ? 1 : 0);

        if (ix !== 0 || iy !== 0) {
          this._markOwnActivity();
          s.targetX = null;
          s.targetY = null;
          this.followShip2D = true;
          s._isManualThrust = true;

          const desiredAngle = Math.atan2(iy, ix);
          let diff = desiredAngle - s.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          s.angle += diff * Math.min(1, dt * 14);

          const mag = Math.hypot(ix, iy) || 1;
          const tvx = (ix / mag) * maxSpeed;
          const tvy = (iy / mag) * maxSpeed;
          const dvx = tvx - s.vx;
          const dvy = tvy - s.vy;
          const dmag = Math.hypot(dvx, dvy);
          const maxDelta = accel * dt;
          if (dmag <= maxDelta) {
            s.vx = tvx;
            s.vy = tvy;
          } else {
            s.vx += (dvx / dmag) * maxDelta;
            s.vy += (dvy / dmag) * maxDelta;
          }
          const nextPos = this.clampGalaxyPos(s.x + s.vx * dt, s.y + s.vy * dt, s.x, s.y);
          s.x = nextPos.x;
          s.y = nextPos.y;

          if (Math.random() < 0.75) {
            s.trail.push({ x: s.x, y: s.y, life: 1.0 });
          }
        } else if (s.targetX !== null && s.targetY !== null) {
          s._isManualThrust = false;
          const dx = s.targetX - s.x;
          const dy = s.targetY - s.y;
          const dist = Math.hypot(dx, dy);

          if (dist > 6) {
            const desiredAngle = Math.atan2(dy, dx);
            // Smooth angular turn
            let diff = desiredAngle - s.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            s.angle += diff * Math.min(1, dt * 10);

            const desiredSpeed = Math.min(maxSpeed, dist * 4.5 + 90);
            const tvx = Math.cos(s.angle) * desiredSpeed;
            const tvy = Math.sin(s.angle) * desiredSpeed;
            const currentSpeed = Math.hypot(s.vx, s.vy);
            const dvx = tvx - s.vx;
            const dvy = tvy - s.vy;
            const dmag = Math.hypot(dvx, dvy);
            const steerRate = currentSpeed > desiredSpeed ? maxSpeed * 3.0 : accel;
            const maxDelta = steerRate * dt;
            if (dmag <= maxDelta) {
              s.vx = tvx;
              s.vy = tvy;
            } else {
              s.vx += (dvx / dmag) * maxDelta;
              s.vy += (dvy / dmag) * maxDelta;
            }
            const nextPos = this.clampGalaxyPos(s.x + s.vx * dt, s.y + s.vy * dt, s.x, s.y);
            s.x = nextPos.x;
            s.y = nextPos.y;

            if (Math.random() < 0.7) {
              s.trail.push({ x: s.x, y: s.y, life: 1.0 });
            }
          } else {
            s.x = s.targetX;
            s.y = s.targetY;
            s.vx = 0;
            s.vy = 0;
            s.targetX = null;
            s.targetY = null;
            if (Math.hypot(s.x - this._lastGiftPingX, s.y - this._lastGiftPingY) >= 140 && Date.now() - this._lastGiftPingAt >= 1800) {
              this.scanForGalacticGifts(false);
            }
          }
        } else {
          s._isManualThrust = false;
          if (Math.hypot(s.vx, s.vy) > 4) {
            const damp = Math.pow(0.02, dt);
            s.vx *= damp;
            s.vy *= damp;
            const nextPos = this.clampGalaxyPos(s.x + s.vx * dt, s.y + s.vy * dt, s.x, s.y);
            s.x = nextPos.x;
            s.y = nextPos.y;
          } else {
            s.vx = 0;
            s.vy = 0;
          }
        }

        // Heat-adaptive movement-gated Galactic Cache proximity scan (0 requests while idle!)
        const _scanDist = Math.hypot(s.x - this._lastGiftPingX, s.y - this._lastGiftPingY);
        const _scanElapsed = Date.now() - this._lastGiftPingAt;
        const _curHeat = this.giftHint || this.giftScanHeat || 'cold';
        const _reqDist = _curHeat === 'hot' ? 180 : (_curHeat === 'warm' ? 320 : 450);
        const _reqElapsed = _curHeat === 'hot' ? 2000 : (_curHeat === 'warm' ? 3000 : 4000);
        if (_scanDist >= _reqDist && _scanElapsed >= _reqElapsed) {
          this.scanForGalacticGifts(false);
        }

        // Cosmetic Spacebar Rapid-Fire Lasers (Just for fun!)
        this.funLaserCd2D = Math.max(0, (this.funLaserCd2D || 0) - dt);
        if (k['Space'] && this.funLaserCd2D <= 0) {
          this.fireFunLaser2D();
        }
        for (let i = this.funLasers2D.length - 1; i >= 0; i--) {
          const b = this.funLasers2D[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.life -= dt;
          let hit = false;
          for (const sys of this.solarSystems) {
            if (Math.hypot(b.x - sys.x, b.y - sys.y) <= sys.radius + 3) {
              hit = true;
              break;
            }
          }
          if (hit || b.life <= 0) {
            if (hit) {
              for (let p = 0; p < 5; p++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 50 + Math.random() * 140;
                this.funSparks2D.push({
                  x: b.x,
                  y: b.y,
                  vx: Math.cos(a) * sp,
                  vy: Math.sin(a) * sp,
                  life: 0.28,
                  maxLife: 0.28,
                  color: b.color
                });
              }
            }
            this.funLasers2D.splice(i, 1);
          }
        }
        for (let i = this.funSparks2D.length - 1; i >= 0; i--) {
          const sp = this.funSparks2D[i];
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.life -= dt;
          if (sp.life <= 0) this.funSparks2D.splice(i, 1);
        }

        // Smooth Radar -> Galaxy Zoom-Out Intro Transition
        if (this._introZoomTarget != null) {
          this.camZoom += (this._introZoomTarget - this.camZoom) * Math.min(1, dt * 3.8);
          if (Math.abs(this.camZoom - this._introZoomTarget) < 0.006) {
            this.camZoom = this._introZoomTarget;
            this._introZoomTarget = null;
          }
        }

        // Update thruster trail
        for (let i = s.trail.length - 1; i >= 0; i--) {
          s.trail[i].life -= dt * 1.4;
          if (s.trail[i].life <= 0) s.trail.splice(i, 1);
        }

        // Push our own live coordinates to Supabase Realtime Presence (throttled ~1.5s while moving, 0 traffic while parked)
        this.pushPresenceIfMoved(false);
        if (this.pendingIncomingDuel) {
          this.renderIncomingDuelBanner();
        }
        this.updateBossVfx(dt);

        // Update Calm Sparring Bot (idles, hops every 25-40s) & Smoothly Interpolate Real Online Pilots
        if (this.otherPilots) {
          const nowMs = performance.now();
          for (const pl of this.otherPilots) {
            const dx = pl.targetX - pl.x;
            const dy = pl.targetY - pl.y;
            const dist = Math.hypot(dx, dy);
            if (pl.isBot) {
              if (dist > 8) {
                const ang = Math.atan2(dy, dx);
                let diff = ang - pl.angle;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                pl.angle += diff * Math.min(1, dt * 4);
                pl.x += Math.cos(pl.angle) * pl.speed * dt;
                pl.y += Math.sin(pl.angle) * pl.speed * dt;
                if (Math.random() < 0.25) pl.trail.push({ x: pl.x, y: pl.y, life: 1.0 });
              } else if (nowMs >= (pl.nextHopAt || 0)) {
                const a = Math.random() * Math.PI * 2;
                const r = 170 + Math.random() * 190;
                pl.targetX = Math.round(Math.cos(a) * r);
                pl.targetY = Math.round(Math.sin(a) * r);
                pl.nextHopAt = nowMs + 25000 + Math.random() * 15000;
              }
            } else {
              // Real online pilot: smooth 60 FPS lerp toward their latest Presence coordinates
              if (dist > 2) {
                pl.x += dx * Math.min(1, dt * 4.5);
                pl.y += dy * Math.min(1, dt * 4.5);
                if (dist > 14 && Math.random() < 0.35) pl.trail.push({ x: pl.x, y: pl.y, life: 1.0 });
              }
            }
            for (let k = pl.trail.length - 1; k >= 0; k--) {
              pl.trail[k].life -= dt * 1.6;
              if (pl.trail[k].life <= 0) pl.trail.splice(k, 1);
            }
          }
        }

        if (this.followShip2D) {
          this.camX += (s.x - this.camX) * Math.min(1, dt * 7);
          this.camY += (s.y - this.camY) * Math.min(1, dt * 7);
        }

        // Check proximity to solar systems to auto-show briefing
        for (const sys of this.solarSystems) {
          if (Math.hypot(s.x - sys.x, s.y - sys.y) < 42 && this.selectedSystemId !== sys.id) {
            this.selectedSystemId = sys.id;
            this.showSystemBriefing(sys);
          }
        }

        // Update Live Coordinate Telemetry HUD
        const rx = Math.round(s.x);
        const ry = Math.round(s.y);
        const coordEl = document.getElementById('coord-readout');
        if (coordEl) {
          coordEl.innerText = `X: ${rx >= 0 ? '+' + rx : rx} | Y: ${ry >= 0 ? '+' + ry : ry}`;
        }
        const pgtEl = document.getElementById('galaxy-pgt-readout');
        if (pgtEl && window.appState && window.appState.state) {
          const livePgt = Number(window.appState.state.balancePgt || 0);
          if (this._lastDisplayedPgt !== livePgt) {
            const prevPgt = this._lastDisplayedPgt;
            this._lastDisplayedPgt = livePgt;
            const formatted = Math.floor(livePgt).toLocaleString();
            if (prevPgt !== undefined && livePgt > prevPgt) {
              const diff = Math.round(livePgt - prevPgt);
              pgtEl.innerHTML = `🪙 ${formatted} PGT <span style="color:#00ff88; margin-left:3px;">+${diff.toLocaleString()}</span>`;
              pgtEl.style.textShadow = '0 0 10px rgba(0, 255, 136, 0.85)';
              clearTimeout(this._pgtFlashTimer);
              this._pgtFlashTimer = setTimeout(() => {
                const el = document.getElementById('galaxy-pgt-readout');
                if (el) {
                  el.innerText = `🪙 ${Math.floor(Number(window.appState?.state?.balancePgt || 0)).toLocaleString()} PGT`;
                  el.style.textShadow = 'none';
                }
              }, 2400);
            } else {
              pgtEl.innerText = `🪙 ${formatted} PGT`;
            }
          }
        }
        // Fullscreen Ore Quantities Pill
        if (this._isFullscreen) {
          const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState) || null;
          if (ps) {
            const iVal = Math.floor(Number(ps.iron || 0));
            const tVal = Math.floor(Number(ps.titanium || 0));
            const qVal = Math.floor(Number(ps.quantum || 0));
            const pVal = Math.floor(Number(ps.pgtOre || 0));
            const oreKey = `${iVal}|${tVal}|${qVal}|${pVal}`;
            if (this._lastDisplayedOres !== oreKey) {
              this._lastDisplayedOres = oreKey;
              const eI = document.getElementById('fs-ore-iron');
              const eT = document.getElementById('fs-ore-titanium');
              const eQ = document.getElementById('fs-ore-quantum');
              const eP = document.getElementById('fs-ore-pgt');
              if (eI) eI.innerText = iVal.toLocaleString();
              if (eT) eT.innerText = tVal.toLocaleString();
              if (eQ) eQ.innerText = qVal.toLocaleString();
              if (eP) eP.innerText = pVal.toLocaleString();
            }
          }
        }
        const secEl = document.getElementById('sector-readout');
        if (secEl) {
          const rDist = Math.hypot(rx, ry);
          secEl.innerText = rDist < 260
            ? '🌍 Inner Core Sector (Outpost Hub & 6 Idle Missions)'
            : rDist < 1100
              ? '🌌 Orion-Perseus Rim (Solar Systems 1–20)'
              : rDist < 2100
                ? '☄️ Sagittarius-Scutum Arms (Solar Systems 21–40)'
                : '👑 Galactic Singularity Rim (Solar Systems 41–50)';
        }
      }

      renderOutpostHub(ctx, x, y, nowOutpost = Date.now(), showCoords = true) {
        const hubPulse = 0.5 + 0.5 * Math.sin(nowOutpost / 650);
        const hubRot = (nowOutpost / 9000) % (Math.PI * 2);

        ctx.save();
        ctx.translate(x, y);

        // Soft Outer Energy Shield Halo
        const hubHalo = ctx.createRadialGradient(0, 0, 14, 0, 0, 56);
        hubHalo.addColorStop(0, 'rgba(0, 240, 255, 0.34)');
        hubHalo.addColorStop(0.55, 'rgba(29, 78, 216, 0.16)');
        hubHalo.addColorStop(1, 'rgba(0, 240, 255, 0)');
        ctx.fillStyle = hubHalo;
        ctx.beginPath();
        ctx.arc(0, 0, 56, 0, Math.PI * 2);
        ctx.fill();

        // Rotating Outer Starbase Docking Ring + 4 Cardinal Solar Wing Pylons
        ctx.save();
        ctx.rotate(hubRot);
        for (let a = 0; a < 4; a++) {
          ctx.save();
          ctx.rotate((a * Math.PI) / 2);
          ctx.fillStyle = '#1e293b';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.2;
          ctx.fillRect(14, -3.5, 24, 7);
          ctx.strokeRect(14, -3.5, 24, 7);
          ctx.fillStyle = 'rgba(0, 240, 255, 0.28)';
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 1;
          ctx.fillRect(22, -10, 11, 5.5);
          ctx.strokeRect(22, -10, 11, 5.5);
          ctx.fillRect(22, 4.5, 11, 5.5);
          ctx.strokeRect(22, 4.5, 11, 5.5);
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(40, 0, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffd700';
          ctx.stroke();
          ctx.fillStyle = (Math.floor(nowOutpost / 450 + a) % 2 === 0) ? '#00ff88' : '#ffd700';
          ctx.beginPath();
          ctx.arc(40, 0, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 27, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, 27, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Central Octagonal Command Citadel
        ctx.save();
        ctx.rotate(-hubRot * 0.6);
        const hubCitadelGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, 18);
        hubCitadelGrad.addColorStop(0, '#38bdf8');
        hubCitadelGrad.addColorStop(0.5, '#1d4ed8');
        hubCitadelGrad.addColorStop(1, '#0b1636');
        ctx.fillStyle = hubCitadelGrad;
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const px = Math.cos(ang) * 17;
          const py = Math.sin(ang) * 17;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Pulsing Quantum Reactor Core
        const reactorGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 9 + hubPulse * 2);
        reactorGrad.addColorStop(0, '#ffffff');
        reactorGrad.addColorStop(0.45, '#00f0ff');
        reactorGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
        ctx.fillStyle = reactorGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 9 + hubPulse * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Outpost Label Pill
        const labelTxt = showCoords ? '🛰️ Outpost Hub (0,0)' : '🛰️ Outpost Hub';
        const pillW = showCoords ? 124 : 96;
        ctx.fillStyle = 'rgba(4, 12, 28, 0.82)';
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-pillW / 2, 46, pillW, 18, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(labelTxt, 0, 58.5);
        ctx.restore();
      }

      renderSolarSystemPlanet(ctx, sys, nowPlanet = Date.now()) {
        const isSelected = this.selectedSystemId === sys.id;
        const isCleared = this.clearedSystems.has(sys.id);
        const r = sys.radius;
        const baseColor = isCleared ? '#00ff88' : sys.color;
        const hasRing = sys.id === 50 || sys.id % 2 === 0 || sys.id % 10 === 0;
        const ringTilt = ((sys.id % 5) - 2) * 0.16 + 0.25;
        const pulse = Math.sin(nowPlanet / 280 + sys.id) * 2.5;

        ctx.save();
        ctx.translate(sys.x, sys.y);

        // Atmospheric Halo Glow
        const haloR = r * (sys.id === 50 ? 2.25 : 1.75);
        const halo = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, haloR);
        halo.addColorStop(0, sys.id === 50 ? 'rgba(255, 215, 0, 0.42)' : `${baseColor}55`);
        halo.addColorStop(0.55, sys.id === 50 ? 'rgba(192, 132, 252, 0.22)' : `${baseColor}1f`);
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Back Half of Planetary Ring
        if (hasRing) {
          ctx.save();
          ctx.rotate(ringTilt);
          ctx.strokeStyle = sys.id === 50 ? 'rgba(255, 215, 0, 0.55)' : 'rgba(255, 255, 255, 0.28)';
          ctx.lineWidth = sys.id === 50 ? 4.5 : 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.72, r * 0.48, 0, Math.PI, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = sys.id === 50 ? 'rgba(0, 240, 255, 0.45)' : `${baseColor}66`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.98, r * 0.56, 0, Math.PI, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 3D-Shaded Planet Sphere + Clipped Procedural Surface Details
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.clip();

        if (sys.id === 50) {
          const bhGrad = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r);
          bhGrad.addColorStop(0, '#02000a');
          bhGrad.addColorStop(0.62, '#1e0538');
          bhGrad.addColorStop(0.84, '#c084fc');
          bhGrad.addColorStop(1, '#ffd700');
          ctx.fillStyle = bhGrad;
          ctx.fillRect(-r, -r, r * 2, r * 2);
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.62, (nowPlanet / 500) % (Math.PI * 2), (nowPlanet / 500) % (Math.PI * 2) + 2.4);
          ctx.stroke();
        } else {
          const pGrad = ctx.createRadialGradient(-r * 0.36, -r * 0.36, r * 0.1, 0, 0, r * 1.15);
          pGrad.addColorStop(0, '#ffffff');
          pGrad.addColorStop(0.24, baseColor);
          pGrad.addColorStop(0.74, '#0c1630');
          pGrad.addColorStop(1, '#020612');
          ctx.fillStyle = pGrad;
          ctx.fillRect(-r, -r, r * 2, r * 2);

          const biome = sys.id % 3;
          if (biome === 0) {
            ctx.rotate(ringTilt * 0.5);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
            ctx.fillRect(-r, -r * 0.52, r * 2, r * 0.22);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
            ctx.fillRect(-r, -r * 0.12, r * 2, r * 0.24);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
            ctx.fillRect(-r, r * 0.28, r * 2, r * 0.18);
            ctx.fillStyle = 'rgba(255, 230, 160, 0.28)';
            ctx.beginPath();
            ctx.ellipse(r * 0.2, r * 0.16, r * 0.26, r * 0.13, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (biome === 1) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
            ctx.beginPath();
            ctx.ellipse(-r * 0.22, -r * 0.22, r * 0.42, r * 0.24, -0.4, 0, Math.PI * 2);
            ctx.ellipse(r * 0.28, r * 0.22, r * 0.36, r * 0.2, 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(230, 250, 255, 0.35)';
            ctx.beginPath();
            ctx.ellipse(0, -r * 0.85, r * 0.55, r * 0.22, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.lineWidth = 1;
            const craters = [[-0.3, -0.15, 0.22], [0.22, 0.24, 0.18], [-0.08, 0.38, 0.14]];
            for (const [cxOff, cyOff, cr] of craters) {
              ctx.beginPath();
              ctx.arc(r * cxOff, r * cyOff, r * cr, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
          }

          const shadowGrad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.55, 0, 0, r);
          shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
          shadowGrad.addColorStop(1, 'rgba(2, 4, 14, 0.62)');
          ctx.fillStyle = shadowGrad;
          ctx.fillRect(-r, -r, r * 2, r * 2);
        }
        ctx.restore();

        // Crisp Lit Rim-Light Border
        ctx.strokeStyle = sys.id === 50 ? '#ffd700' : `${baseColor}cc`;
        ctx.lineWidth = sys.id === 50 ? 2.4 : 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        // Front Half of Planetary Ring
        if (hasRing) {
          ctx.save();
          ctx.rotate(ringTilt);
          ctx.strokeStyle = sys.id === 50 ? 'rgba(255, 215, 0, 0.85)' : 'rgba(255, 255, 255, 0.48)';
          ctx.lineWidth = sys.id === 50 ? 4.5 : 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.72, r * 0.48, 0, 0, Math.PI);
          ctx.stroke();
          ctx.strokeStyle = sys.id === 50 ? 'rgba(0, 240, 255, 0.72)' : `${baseColor}aa`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.98, r * 0.56, 0, 0, Math.PI);
          ctx.stroke();
          ctx.restore();
        }

        // Orbiting Moon
        const moonAng = (nowPlanet / (2400 + sys.id * 90)) + sys.id * 1.7;
        const mx = Math.cos(moonAng) * (r * 1.48);
        const my = Math.sin(moonAng) * (r * 0.62);
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(mx, my, Math.max(2.4, r * 0.13), 0, Math.PI * 2);
        ctx.fill();

        // Selection / Cleared / Boss Outer Tactical Ring
        if (isSelected || sys.id === 50 || isCleared) {
          ctx.strokeStyle = isSelected ? '#ffd700' : (isCleared ? '#00ff88' : '#c084fc');
          ctx.lineWidth = isSelected ? 2.5 : 1.8;
          ctx.setLineDash(isSelected ? [8, 5] : []);
          ctx.beginPath();
          ctx.arc(0, 0, r + 9 + pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // System Number & Level Label
        ctx.fillStyle = '#ffffff';
        ctx.font = sys.id === 50 ? 'bold 13px sans-serif' : 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          `${sys.id === 50 ? '👑 ' : (isCleared ? '✅ ' : '')}#${sys.id} ${sys.name} (Lvl ${sys.level})`,
          0,
          r + 22
        );
        ctx.restore();
      }

      renderGalaxy2D() {
        const ctx = this.ctx;
        const w = this.width;
        const h = this.height;

        ctx.fillStyle = '#02040a';
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.scale(this.camZoom, this.camZoom);
        ctx.translate(-this.camX, -this.camY);

        // 1. Milky Way Spiral Galaxy Core Glow (clean deep-space indigo/cyan nebula)
        const coreGrad = ctx.createRadialGradient(0, 0, 40, 0, 0, 3200);
        coreGrad.addColorStop(0, 'rgba(56, 189, 248, 0.06)');
        coreGrad.addColorStop(0.18, 'rgba(99, 102, 241, 0.07)');
        coreGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.04)');
        coreGrad.addColorStop(1, 'rgba(2, 4, 10, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 3200, 0, Math.PI * 2);
        ctx.fill();

        // Concentric Galactic Coordinate Rings & Outer ±10,000 Sector Perimeter
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
        ctx.lineWidth = 1 / this.camZoom;
        [250, 1000, 1800, 2600, 3200, 6000, 10000].forEach(r => {
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
        });

        // Glowing Galactic Sector Boundary Box (-10,000 .. +10,000) with Subtle NW Corner Breach Gap
        const B = this.galaxyBound;
        const gap = 260;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 0, 85, 0.45)';
        ctx.lineWidth = 2.5 / this.camZoom;
        ctx.setLineDash([28 / this.camZoom, 18 / this.camZoom]);
        ctx.beginPath();
        // Top edge (leaves subtle breach gap at NW corner -B..-B+gap)
        ctx.moveTo(-B + gap, -B); ctx.lineTo(B, -B);
        // Right edge
        ctx.lineTo(B, B);
        // Bottom edge
        ctx.lineTo(-B, B);
        // Left edge (stops short of NW corner breach gap)
        ctx.lineTo(-B, -B + gap);
        ctx.stroke();
        ctx.setLineDash([]);

        // Subtle Shimmering Rift Flicker at the NW Corner Breach
        const breachPulse = 0.25 + 0.35 * Math.sin(Date.now() / 380);
        ctx.strokeStyle = `rgba(0, 240, 255, ${breachPulse})`;
        ctx.lineWidth = 2 / this.camZoom;
        ctx.beginPath();
        ctx.moveTo(-B, -B + gap);
        ctx.lineTo(-B, -B);
        ctx.lineTo(-B + gap, -B);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 77, 121, 0.72)';
        ctx.font = `bold ${Math.max(12, Math.round(13 / this.camZoom))}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText('⚠️ GALACTIC PERIMETER (Y = -10,000)', 0, -B - 14 / this.camZoom);
        ctx.fillText('⚠️ GALACTIC PERIMETER (Y = +10,000)', 0, B + 22 / this.camZoom);
        ctx.restore();

        // 2. Render 1,400 Milky Way Spiral Arm Stars
        for (const st of this.galaxyStars) {
          ctx.fillStyle = st.color;
          ctx.globalAlpha = st.alpha;
          ctx.fillRect(st.x, st.y, st.size * 1.5, st.size * 1.5);
        }
        ctx.globalAlpha = 1.0;

        // 3. Inner Core Outpost Hub (0,0)
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 310, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Outpost Hub at (0,0) — Detailed Multi-Ring Orbital Starbase
        // (6 Mining Destination Planets, animated flight corridors & orbiting claim pods are rendered by drawMiningFleet2D)
        this.renderOutpostHub(ctx, 0, 0, Date.now(), true);
        ctx.restore();

        // 4. Render 50 Outer Solar Systems (2× Larger, 3D-Shaded Procedural Planets with Rings, Moons & Atmospheres)
        const nowPlanet = Date.now();
        const viewHalfW = (w / this.camZoom) * 0.65 + 180;
        const viewHalfH = (h / this.camZoom) * 0.65 + 180;

        for (const sys of this.solarSystems) {
          if (Math.abs(sys.x - this.camX) > viewHalfW || Math.abs(sys.y - this.camY) > viewHalfH) continue;
          this.renderSolarSystemPlanet(ctx, sys, nowPlanet);
        }

        // 5. Deep-Space Scanner Radius Rings + Hidden & Discovered Galactic Caches
        this.drawGiftScannerOverlay2D(ctx, this.camZoom);
        this.drawHiddenGifts2D(ctx, this.camZoom);

        // 5a. Render Open Map Trade Beacons (Glowing Green 🤝 Icons Any Pilot Can 1-Click Accept!)
        if (this.tradeBeacons) {
          const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 280);
          const bScale = Math.max(0.85, 1.05 / Math.sqrt(this.camZoom));
          for (const tb of this.tradeBeacons) {
            ctx.save();
            ctx.translate(tb.x, tb.y);

            // Pulsing Beacon Ring
            ctx.strokeStyle = tb.isMine ? `rgba(0, 240, 255, ${0.4 + pulse * 0.45})` : `rgba(0, 255, 136, ${0.4 + pulse * 0.45})`;
            ctx.lineWidth = 2 / this.camZoom;
            ctx.beginPath();
            ctx.arc(0, 0, (16 + pulse * 6) * bScale, 0, Math.PI * 2);
            ctx.stroke();

            // Solid Badge Circle
            ctx.fillStyle = tb.isMine ? 'rgba(6, 30, 52, 0.92)' : 'rgba(4, 34, 24, 0.92)';
            ctx.strokeStyle = tb.isMine ? '#00f0ff' : '#00ff88';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 13 * bScale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.font = `${Math.round(13 * bScale)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🤝', 0, 1);

            if (this.camZoom > 0.24) {
              ctx.fillStyle = tb.isMine ? '#7dd3fc' : '#6ee7b7';
              ctx.font = `bold ${Math.max(9, Math.round(9.5 / Math.sqrt(this.camZoom)))}px sans-serif`;
              ctx.textBaseline = 'alphabetic';
              ctx.fillText(`${tb.seller}: ${tb.offerAmt} → ${tb.wantAmt}`, 0, -18 * bScale);
            }
            ctx.restore();
          }
        }

        // 5b. Render Forge Prime (Refinery) & Bazaar Moon (All Player Trades) + Aegis Shipyard (Hangar & Upgrades) + Fleet Mining Planets & Ships + Floating PGT Token + Quantum Leviathan World Boss
        this.drawTradeHub2D(ctx, this.camZoom);
        this.drawHangarStation2D(ctx, this.camZoom);
        this.drawHomePlanet2D(ctx, this.camZoom);
        this.drawStakingStation2D(ctx, this.camZoom);
        this.drawOpsHub2D(ctx, this.camZoom);
        this.drawMiningFleet2D(ctx, this.camZoom);
        this.drawFloatingRadarPgtToken2D(ctx);
        this.drawWorldBoss2D(ctx, this.camZoom);
        this.drawWeeklyBlackHole2D(ctx, this.camZoom);

        // 5c. Render Other Live Pilots on the 2D Milky Way (Clickable for Trade or Tactical Duel!)
        if (this.otherPilots) {
          const pScale = Math.max(0.75, 1.0 / Math.sqrt(this.camZoom));
          for (const pl of this.otherPilots) {
            const isAfk = this._isPilotAfk(pl);
            // Subtle wake trail
            for (const tr of pl.trail) {
              ctx.fillStyle = pl.color;
              ctx.globalAlpha = tr.life * (isAfk ? 0.15 : 0.35);
              ctx.beginPath();
              ctx.arc(tr.x, tr.y, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.globalAlpha = isAfk ? 0.42 : 1.0;

            ctx.save();
            ctx.translate(pl.x, pl.y);
            ctx.rotate(pl.angle);
            ctx.scale(pScale, pScale);

            // Render other pilot's real on-chain NFT Starship if available, else Cyber Starfighter silhouette
            const plMoving = Math.hypot((pl.targetX ?? pl.x) - pl.x, (pl.targetY ?? pl.y) - pl.y) > 4;
            if (!pl.isBot && pl.dna && window.PolyHangar && typeof window.PolyHangar.renderProceduralShip === 'function') {
              window.PolyHangar.renderProceduralShip(ctx, 0, 0, pl.dna, 0.30, 0, Date.now() / 300, plMoving);
            } else {
              // Mini Starfighter Silhouette
              ctx.fillStyle = '#0f172a';
              ctx.strokeStyle = pl.color;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(13, 0);
              ctx.lineTo(-4, -10);
              ctx.lineTo(-9, -7);
              ctx.lineTo(-6, 0);
              ctx.lineTo(-9, 7);
              ctx.lineTo(-4, 10);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();

              // Cockpit core
              ctx.fillStyle = pl.color;
              ctx.beginPath();
              ctx.arc(2, 0, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();

            // Pilot Name Tag
            if (this.camZoom > 0.22) {
              ctx.fillStyle = isAfk ? '#94a3b8' : pl.color;
              ctx.font = `bold ${Math.max(9, Math.round(10 / Math.sqrt(this.camZoom)))}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.fillText(isAfk ? `💤 ${pl.name} (AFK)` : `🛸 ${pl.name}`, pl.x, pl.y - (pl.dna ? 22 : 14) * pScale);
            }
            ctx.globalAlpha = 1.0;
          }
        }

        // 6. Player 2D Waypoint Line & Flagship Sprite
        const s = this.ship2D;
        if (s.targetX !== null && s.targetY !== null) {
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 1.5 / this.camZoom;
          ctx.setLineDash([6 / this.camZoom, 6 / this.camZoom]);
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.targetX, s.targetY);
          ctx.stroke();
          ctx.setLineDash([]);

          // Target Crosshair
          ctx.strokeStyle = '#00ff88';
          ctx.beginPath();
          ctx.arc(s.targetX, s.targetY, 10 / this.camZoom, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Thruster Particles (tapered plasma wake)
        for (const tr of s.trail) {
          const r = Math.max(1.2, tr.life * 4.2);
          ctx.fillStyle = `rgba(0, 240, 255, ${tr.life * 0.55})`;
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cosmetic 2D Fun Plasma Lasers & Neon Flight Trail
        this.renderFunLasers2D(ctx, this.camZoom);
        this._updateAndDrawShipTrail2D(ctx, s);

        // Draw Player Flagship (Real Equipped On-Chain NFT Starship if available, else Cyber Starfighter)
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        const shipScale = Math.max(0.95, 1.3 / Math.sqrt(this.camZoom));
        ctx.scale(shipScale, shipScale);

        const _psShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
          ? window.polySpace.getEquippedStarshipMultiplier() : null;
        if (_psShip && _psShip.ship && _psShip.ship.dna && window.PolyHangar && typeof window.PolyHangar.renderProceduralShip === 'function') {
          window.PolyHangar.renderProceduralShip(ctx, 0, 0, _psShip.ship.dna, 0.34, 0, Date.now() / 300, s.targetX !== null || Boolean(s._isManualThrust));
        } else {
        const tPulse = 0.5 + 0.5 * Math.sin(Date.now() / 220);
        const isCruising = s.targetX !== null || Boolean(s._isManualThrust);

        // Subtle Shield Energy Halo
        const shieldGrad = ctx.createRadialGradient(2, 0, 6, 2, 0, 28);
        shieldGrad.addColorStop(0, 'rgba(0, 240, 255, 0.02)');
        shieldGrad.addColorStop(0.75, 'rgba(0, 240, 255, 0.14)');
        shieldGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
        ctx.fillStyle = shieldGrad;
        ctx.beginPath();
        ctx.arc(2, 0, 28, 0, Math.PI * 2);
        ctx.fill();

        // Twin Ion Afterburner Plumes
        const plumeLen = isCruising ? (24 + Math.random() * 10) : (10 + tPulse * 4);
        for (const ey of [-5.5, 5.5]) {
          // Outer cyan/violet plasma flame
          const flameGrad = ctx.createLinearGradient(-12, ey, -12 - plumeLen, ey);
          flameGrad.addColorStop(0, '#ffffff');
          flameGrad.addColorStop(0.3, '#00f0ff');
          flameGrad.addColorStop(0.75, 'rgba(168, 85, 247, 0.65)');
          flameGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
          ctx.fillStyle = flameGrad;
          ctx.beginPath();
          ctx.moveTo(-12, ey - 2.6);
          ctx.lineTo(-12 - plumeLen, ey);
          ctx.lineTo(-12, ey + 2.6);
          ctx.closePath();
          ctx.fill();

          // White-hot inner core
          ctx.fillStyle = '#e0faff';
          ctx.beginPath();
          ctx.moveTo(-12, ey - 1.2);
          ctx.lineTo(-12 - plumeLen * 0.45, ey);
          ctx.lineTo(-12, ey + 1.2);
          ctx.closePath();
          ctx.fill();
        }

        // Twin Forward Wing-Mounted Laser Cannons
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(4, -9.5); ctx.lineTo(14, -9.5);
        ctx.moveTo(4, 9.5);  ctx.lineTo(14, 9.5);
        ctx.stroke();
        ctx.fillStyle = '#00f0ff';
        ctx.fillRect(13.5, -10.3, 2.2, 1.6);
        ctx.fillRect(13.5, 8.7, 2.2, 1.6);

        // Swept Main Delta Wings + Metallic Hull Gradient
        const hullGrad = ctx.createLinearGradient(-15, -16, 22, 16);
        hullGrad.addColorStop(0, '#0f172a');
        hullGrad.addColorStop(0.45, '#1e293b');
        hullGrad.addColorStop(0.8, '#334155');
        hullGrad.addColorStop(1, '#0f172a');

        ctx.fillStyle = hullGrad;
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1.6;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(23, 0);          // Sharp nose tip
        ctx.lineTo(10, -4.5);       // Forward fuselage chine
        ctx.lineTo(3, -7);          // Inner wing root
        ctx.lineTo(-7, -18);        // Swept port wingtip
        ctx.lineTo(-13.5, -15.5);   // Wingtip trailing edge
        ctx.lineTo(-10, -8);        // Engine pod outer
        ctx.lineTo(-13.5, -7);      // Port thruster cowling
        ctx.lineTo(-13.5, -3.5);
        ctx.lineTo(-11, 0);         // Tail spine
        ctx.lineTo(-13.5, 3.5);
        ctx.lineTo(-13.5, 7);       // Starboard thruster cowling
        ctx.lineTo(-10, 8);
        ctx.lineTo(-13.5, 15.5);    // Starboard wingtip trailing
        ctx.lineTo(-7, 18);         // Swept starboard wingtip
        ctx.lineTo(3, 7);
        ctx.lineTo(10, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Armored Center Fuselage Spine
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(6, -4.2);
        ctx.lineTo(-10, -4.8);
        ctx.lineTo(-10, 4.8);
        ctx.lineTo(6, 4.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing Neon Energy Wing Trim Stripes
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(2, -7.5);  ctx.lineTo(-7.5, -15.5);
        ctx.moveTo(2, 7.5);   ctx.lineTo(-7.5, 15.5);
        ctx.stroke();

        // Sleek Illuminated Cockpit Canopy
        const canopyGrad = ctx.createLinearGradient(12, 0, -2, 0);
        canopyGrad.addColorStop(0, '#fde047');
        canopyGrad.addColorStop(0.55, '#00f0ff');
        canopyGrad.addColorStop(1, '#0284c7');
        ctx.fillStyle = canopyGrad;
        ctx.beginPath();
        ctx.moveTo(12.5, 0);
        ctx.quadraticCurveTo(6, -3.3, -1.5, -2.2);
        ctx.lineTo(-3.5, 0);
        ctx.lineTo(-1.5, 2.2);
        ctx.quadraticCurveTo(6, 3.3, 12.5, 0);
        ctx.closePath();
        ctx.fill();

        // Cockpit Specular Highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.beginPath();
        ctx.ellipse(6.5, -0.8, 3.2, 0.85, 0, 0, Math.PI * 2);
        ctx.fill();

        // Port (Red) & Starboard (Green) Wingtip Navigation Strobes
        ctx.fillStyle = `rgba(255, 59, 92, ${0.55 + tPulse * 0.45})`;
        ctx.beginPath();
        ctx.arc(-8.5, -16.8, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(0, 255, 136, ${0.55 + tPulse * 0.45})`;
        ctx.beginPath();
        ctx.arc(-8.5, 16.8, 1.8, 0, Math.PI * 2);
        ctx.fill();
        }

        ctx.restore();

        ctx.restore();

        // 6b. Interactive Toggleable Corner Radar Minimap (screen space)
        this.drawGalaxyMinimap2D(ctx);

        // 7. Edge-of-Screen Pointers for Real Online Pilots outside current viewport
        if (this.otherPilots && this.otherPilots.length > 1) {
          const pad = 42;
          for (const pl of this.otherPilots) {
            if (pl.isBot) continue;
            const scr = this.worldToScreen(pl.x, pl.y);
            if (scr.x >= 18 && scr.x <= this.width - 18 && scr.y >= 18 && scr.y <= this.height - 18) continue;
            const ang = Math.atan2(scr.y - this.height / 2, scr.x - this.width / 2);
            const ex = Math.max(pad, Math.min(this.width - pad, this.width / 2 + Math.cos(ang) * (this.width / 2 - pad)));
            const ey = Math.max(pad + 34, Math.min(this.height - pad, this.height / 2 + Math.sin(ang) * (this.height / 2 - pad)));
            const distU = Math.round(Math.hypot(pl.x - this.ship2D.x, pl.y - this.ship2D.y));
            const distLabel = distU >= 1000 ? `${(distU / 1000).toFixed(1)}k` : `${distU}u`;
            ctx.save();
            ctx.translate(ex, ey);
            ctx.rotate(ang);
            ctx.fillStyle = pl.color || '#00ff88';
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.lineTo(-7, -6);
            ctx.lineTo(-4, 0);
            ctx.lineTo(-7, 6);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
            ctx.save();
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#020617';
            ctx.fillText(`🛸 ${pl.name} (${distLabel})`, ex + 1, ey - 11);
            ctx.fillStyle = pl.color || '#00ff88';
            ctx.fillText(`🛸 ${pl.name} (${distLabel})`, ex, ey - 12);
            ctx.restore();
          }
        }
      }

      // --------------------------------------------------------------------------
      // 4. 3D SOLAR SYSTEM DOGFIGHT ENGINE (6-DOF Physics + 3D AI + 360° Mini-Radar)
      // --------------------------------------------------------------------------
      setFullscreen(enabled) {
        const root = document.getElementById('psg-root');
        const host = document.getElementById('space-galaxy-host');
        const vp = document.getElementById('psg-viewport');
        const dc = document.getElementById('demo-canvas');
        if (!root) return;
        this._isFullscreen = Boolean(enabled);
        if (enabled) {
          if (root.parentElement !== document.body) {
            document.body.appendChild(root);
          }
          root.classList.add('psg-fullscreen');
          root.style.position = 'fixed';
          root.style.inset = '0';
          root.style.width = '100vw';
          root.style.height = '100vh';
          root.style.zIndex = '99999';
          root.style.pointerEvents = 'auto';
          if (vp) { vp.style.background = '#02040a'; vp.style.pointerEvents = 'auto'; }
          if (dc) dc.style.display = 'block';
          document.body.style.overflow = 'hidden';
        } else {
          root.classList.remove('psg-fullscreen');
          root.style.position = '';
          root.style.inset = '';
          root.style.width = '';
          root.style.height = '';
          root.style.zIndex = '';
          root.style.pointerEvents = 'none';
          if (vp) { vp.style.background = 'transparent'; vp.style.pointerEvents = 'none'; }
          if (dc) dc.style.display = 'none';
          if (host && root.parentElement !== host) {
            host.appendChild(root);
          }
          document.body.style.overflow = '';
        }
        const fsBtn = document.getElementById('psg-btn-fullscreen');
        if (fsBtn) fsBtn.innerText = enabled ? '✕ Collapse' : '⛶ Expand';
        if (enabled) {
          if (window.polySpace && typeof window.polySpace._mapZoom === 'number') {
            this.camZoom = Math.max(0.06, Math.min(3.0, window.polySpace._mapZoom));
          }
          this._setGalaxyChatCollapsed(window.innerWidth <= 720);
        } else {
          this._setGalaxyChatCollapsed(true);
          if (window.polySpace && window.polySpace._canvasMode === 'galaxy' && typeof window.polySpace.setMapZoom === 'function') {
            window.polySpace.setMapZoom(this.camZoom);
          }
        }
        this.resize();
        setTimeout(() => this.resize(), 40);
      }

      switchMode(newMode) {
        const prevMode = this.mode;
        this.mode = newMode;
        const h2 = document.getElementById('hud-2d');
        const h3 = document.getElementById('hud-3d');
        if (h2) h2.style.display = newMode === 'galaxy' ? 'block' : 'none';
        if (h3) h3.style.display = newMode === 'combat3d' ? 'block' : 'none';
        const mm = document.getElementById('mission-modal');
        if (mm) mm.style.display = 'none';
        const root = document.getElementById('psg-root');
        if (root) {
          if (newMode === 'combat3d') {
            this._wasFullscreenBefore3D = root.classList.contains('psg-fullscreen');
            this.setFullscreen(true);
          } else {
            this.setFullscreen(Boolean(this._wasFullscreenBefore3D));
          }
        }
        if (window.sfx) {
          if (newMode === 'combat3d' && typeof window.sfx.startPolySpace3DAudio === 'function') {
            window.sfx.startPolySpace3DAudio();
          } else if (prevMode === 'combat3d' && newMode !== 'combat3d' && typeof window.sfx.stopPolySpace3DAudio === 'function') {
            window.sfx.stopPolySpace3DAudio(true);
          }
        }
      }

      toggleFullscreen() {
        const root = document.getElementById('psg-root');
        if (!root) return;
        const nextFs = !root.classList.contains('psg-fullscreen');
        this._wasFullscreenBefore3D = nextFs;
        this.setFullscreen(nextFs);
      }

      _escapeHtml(str) {
        return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      }

      _getSupabaseAndPlayerId() {
        const sb = (window.polySpace && typeof window.polySpace.getSupabaseClient === 'function' && window.polySpace.getSupabaseClient())
          || window.supabaseClient
          || window.supabase
          || null;
        const st = (window.appState && window.appState.state) || window.PolyState || {};
        const pid = String(st.playerId || st.player_id || st.walletAddress || '').trim().toLowerCase();
        return { sb, pid };
      }

      async _hasAuthenticatedSession(sb, pid) {
        if (!sb || !pid || pid.startsWith('0xguest')) return false;
        try {
          if (sb.auth && typeof sb.auth.getSession === 'function') {
            const { data } = await sb.auth.getSession();
            return Boolean(data && data.session && data.session.access_token);
          }
        } catch (_) {}
        return false;
      }

      async loadGalaxyProfileFromDB() {
        const { sb, pid } = this._getSupabaseAndPlayerId();
        if (!(await this._hasAuthenticatedSession(sb, pid))) return;
        try {
          const { data, error } = await sb.rpc('get_polyspace_galaxy_profile', { p_player_id: pid });
          if (error || !data || !data.success) return;
          if (Array.isArray(data.cleared_systems)) {
            this.clearedSystems = new Set(data.cleared_systems.map(Number));
          }
          this.dailyMissionsCount = Number(data.daily_missions_count || 0);
          this.dailyMissionsMax = Number(data.daily_missions_max || 20);
          this.combatXpAllTime = Number(data.combat_xp_total || 0);
          this.combatXpWeekly = Number(data.combat_xp_weekly || 0);
          this.totalKills = Number(data.kills_total || 0);
          this.duelWins = Number(data.duel_wins || 0);
          if (typeof data.gifts_total_standard === 'number') {
            this.giftTotalStandard = data.gifts_total_standard;
          }
          if (Array.isArray(data.claimed_gifts)) {
            this._mergeClaimedGifts(data.claimed_gifts);
            this._updateGiftScanBadge(this.giftHint || this.giftScanHeat || 'cold', this.giftClaimedCount, this.giftTotalStandard);
          }
          if (window.polySpace && typeof window.polySpace.renderStarterChecklist === 'function') {
            window.polySpace.renderStarterChecklist();
          }
        } catch (err) {
          console.warn('[PolySpaceGalaxy] loadGalaxyProfileFromDB warning:', err);
        }
      }

      focusStarterSolarSystem() {
        if (this.mode !== 'galaxy') this.switchMode('galaxy');
        const sys = (this.solarSystems || []).find(s => !this.clearedSystems || !this.clearedSystems.has(s.id)) || (this.solarSystems && this.solarSystems[0]);
        if (!sys) return;
        this.selectedSystemId = sys.id;
        this.ship2D.targetX = sys.x;
        this.ship2D.targetY = sys.y;
        this.followShip2D = true;
        this.showSystemBriefing(sys);
        this.showToast(`⚔️ Targeted System #${sys.id} (${sys.name}) — click LAUNCH to start 3D combat!`);
      }

      getShipRarityBonuses() {
        const _psShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
          ? window.polySpace.getEquippedStarshipMultiplier() : null;
        const rarity = String((_psShip && _psShip.ship && _psShip.ship.rarity) || 'Pilot');
        const table = {
          Common:    { label: 'Common',    color: '#94a3b8', dmgMult: 1.04, shieldMult: 1.04, cdMult: 0.96, pct: 4 },
          Uncommon:  { label: 'Uncommon',  color: '#4ade80', dmgMult: 1.07, shieldMult: 1.07, cdMult: 0.93, pct: 7 },
          Rare:      { label: 'Rare',      color: '#38bdf8', dmgMult: 1.11, shieldMult: 1.11, cdMult: 0.90, pct: 11 },
          Epic:      { label: 'Epic',      color: '#c084fc', dmgMult: 1.15, shieldMult: 1.15, cdMult: 0.86, pct: 15 },
          Legendary: { label: 'Legendary', color: '#f59e0b', dmgMult: 1.20, shieldMult: 1.20, cdMult: 0.82, pct: 20 },
          Mythic:    { label: 'Mythic',    color: '#ffd700', dmgMult: 1.26, shieldMult: 1.26, cdMult: 0.78, pct: 26 }
        };
        return table[rarity] || { label: 'Pilot', color: '#94a3b8', dmgMult: 1.0, shieldMult: 1.0, cdMult: 1.0, pct: 0 };
      }

      getSectorTheme(sys) {
        const themes = [
          {
            id: 'asteroids',
            label: '🪨 Asteroid Belt',
            bossType: 'carrier',
            bgTop: '#030712',
            bgBot: '#0b1120',
            nebulaColor: 'rgba(56, 189, 248, 0.10)',
            dustColor: 'rgba(148, 163, 184, 0.5)',
            asteroidCount: 16,
            missileCdMult: 1.0,
            speedMult: 1.0,
            dropBonus: 0.05
          },
          {
            id: 'nebula',
            label: '🟣 Ion Nebula',
            bossType: 'twins',
            bgTop: '#0e041d',
            bgBot: '#1f0836',
            nebulaColor: 'rgba(192, 132, 252, 0.20)',
            dustColor: 'rgba(232, 121, 249, 0.55)',
            asteroidCount: 5,
            missileCdMult: 0.85,
            speedMult: 1.0,
            dropBonus: 0.0
          },
          {
            id: 'corona',
            label: '☀️ Solar Corona',
            bossType: 'siege',
            bgTop: '#160903',
            bgBot: '#291206',
            nebulaColor: 'rgba(251, 146, 60, 0.18)',
            dustColor: 'rgba(253, 224, 71, 0.55)',
            asteroidCount: 2,
            missileCdMult: 1.0,
            speedMult: 1.12,
            dropBonus: 0.0
          },
          {
            id: 'rift',
            label: '💠 Deep Void Rift',
            bossType: 'juggernaut',
            bgTop: '#020817',
            bgBot: '#041e33',
            nebulaColor: 'rgba(0, 240, 255, 0.16)',
            dustColor: 'rgba(0, 240, 255, 0.55)',
            asteroidCount: 9,
            missileCdMult: 0.82,
            speedMult: 1.05,
            dropBonus: 0.08
          }
        ];
        return themes[(sys ? sys.id : 1) % themes.length];
      }

      _createAsteroid3D(p, forwardBias = false) {
        const rad = 46 + Math.random() * 52;
        let x, y, z;
        if (forwardBias) {
          const dist = 480 + Math.random() * 1450;
          const ox = (Math.random() - 0.5) * 1150;
          const oy = (Math.random() - 0.5) * 780;
          x = p.pos.x + p.forward.x * dist + p.right.x * ox + p.up.x * oy;
          y = p.pos.y + p.forward.y * dist + p.right.y * ox + p.up.y * oy;
          z = p.pos.z + p.forward.z * dist + p.right.z * ox + p.up.z * oy;
        } else {
          // True 360-degree spherical shell around player so turning in ANY direction reveals asteroids!
          const dist = 520 + Math.random() * 1850;
          const theta = Math.random() * Math.PI * 2;
          const cosPhi = Math.random() * 2 - 1;
          const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
          x = p.pos.x + dist * sinPhi * Math.cos(theta);
          y = p.pos.y + dist * cosPhi;
          z = p.pos.z + dist * sinPhi * Math.sin(theta);
        }

        // Procedural 11-vertex irregular boulder silhouette + 3 shaded impact craters + glowing mineral veins
        const vCount = 11;
        const verts = [];
        for (let k = 0; k < vCount; k++) {
          verts.push(0.76 + Math.random() * 0.32);
        }
        const craters = [];
        const cCount = 2 + Math.floor(Math.random() * 2);
        for (let c = 0; c < cCount; c++) {
          const ca = Math.random() * Math.PI * 2;
          const cd = 0.16 + Math.random() * 0.36;
          craters.push({
            x: Math.cos(ca) * cd,
            y: Math.sin(ca) * cd,
            r: 0.14 + Math.random() * 0.14
          });
        }
        const isCrystal = !!(this.sectorTheme && this.sectorTheme.id === 'rift');
        const veinPalette = isCrystal
          ? ['#38bdf8', '#22d3ee', '#a855f7']
          : ['#f59e0b', '#38bdf8', '#c084fc', '#fb923c'];
        const veinColor = veinPalette[Math.floor(Math.random() * veinPalette.length)];
        const hasVeins = isCrystal || Math.random() < 0.65;

        const sysLvl = (this.activeSystem && this.activeSystem.level) ? this.activeSystem.level : 1;
        const scaledAstHp = Math.round((rad / 70) * (40 + Math.pow(sysLvl, 1.50) * 5.2));
        return {
          pos: { x, y, z },
          vel: {
            x: (Math.random() - 0.5) * 48,
            y: (Math.random() - 0.5) * 38,
            z: (Math.random() - 0.5) * 48
          },
          radius: rad,
          hp: scaledAstHp,
          maxHp: scaledAstHp,
          rot: Math.random() * Math.PI * 2,
          rotSpd: (Math.random() - 0.5) * 1.15,
          crystal: isCrystal,
          verts,
          craters,
          hasVeins,
          veinColor
        };
      }

      spawnSectorAsteroids3D() {
        this.asteroids3D = [];
        const baseCount = (this.sectorTheme && this.sectorTheme.asteroidCount) || 10;
        const p = this.player3D;
        if (!p) return;
        // Distinct asteroid density per planet series + per-run randomness
        const jitter = Math.floor(Math.random() * 5) - 2; // -2 .. +2
        const count = Math.max(4, baseCount * 2 + jitter);
        for (let i = 0; i < count; i++) {
          // Place first 40% ahead at close-mid range for immediate visibility, rest across full 360-degree sphere
          this.asteroids3D.push(this._createAsteroid3D(p, i < Math.ceil(count * 0.4)));
        }
      }

      spawnPowerup3D(pos, forceDrop = false) {
        const dropChance = forceDrop ? 1.0 : (0.18 + (((this.sectorTheme && this.sectorTheme.dropBonus) || 0) * 0.5));
        if (Math.random() > dropChance) return;
        const roll = Math.random();
        let kind = 'overcharge';
        if (this.player3D && this.player3D.shield < this.player3D.maxShield * 0.55 && roll < 0.42) {
          kind = 'shield';
        } else if (roll < 0.30) {
          kind = 'overcharge';
        } else if (roll < 0.58) {
          kind = 'shield';
        } else if (roll < 0.80) {
          kind = 'missile';
        } else {
          kind = 'warpslow';
        }
        const meta = {
          overcharge: { icon: '⚡', label: 'OVERCHARGE', color: '#ffd700' },
          shield:     { icon: '🛡️', label: 'SHIELD CELL', color: '#00ff88' },
          missile:    { icon: '🚀', label: 'MISSILE RELOAD', color: '#f97316' },
          warpslow:   { icon: '⏱️', label: 'WARP SLOW', color: '#38bdf8' }
        }[kind];
        this.powerups3D.push({
          kind,
          icon: meta.icon,
          label: meta.label,
          color: meta.color,
          pos: { x: pos.x, y: pos.y, z: pos.z },
          life: 14.0
        });
      }

      launch3DMission(systemId = 15) {
        this.updateUpgrades();
        const sys = this.solarSystems.find(s => s.id === systemId) || this.solarSystems[0];
        const avgGear = (this.shieldLevel + this.turretLevel) / 2;
        const reqAvg = Math.max(1, sys.level - 5);
        if (avgGear < reqAvg) {
          const avgLabel = Number.isInteger(avgGear) ? String(avgGear) : avgGear.toFixed(1);
          this.showToast(`🔒 System #${sys.id} requires Avg Level ${reqAvg} Shield & Turrets (yours: ${avgLabel}). Upgrade in Hangar!`);
          return;
        }
        this.isWeeklyRiftMission = false;
        this.activeSystem = sys;
        this.selectedSystemId = sys.id;
        this.missionKills = 0;
        this.missionAsteroidsDestroyed = 0;
        this.activeMissionSessionId = null;
        this.useKeyboardSteer = true; // Ignore stale pointer position until mouse actually moves
        this.switchMode('combat3d');

        // Start authoritative server-side mission session (non-blocking, authenticated only)
        const { sb, pid } = this._getSupabaseAndPlayerId();
        if (sb && pid) {
          this._hasAuthenticatedSession(sb, pid).then((isAuthed) => {
            if (!isAuthed) return;
            return sb.rpc('start_polyspace_solar_mission', {
              p_player_id: pid,
              p_system_id: sys.id
            }).then(({ data, error }) => {
              if (!error && data && data.success && data.session_id) {
                this.activeMissionSessionId = data.session_id;
              }
            });
          }).catch((e) => console.warn('[PolySpaceGalaxy] start_polyspace_solar_mission error:', e));
        }

        // Initialize 3D Player Ship with 6-DOF Orientation Basis Vectors + NFT Rarity & Sector Modifiers
        this.rarityBonus = this.getShipRarityBonuses();
        this.sectorTheme = this.getSectorTheme(sys);
        const maxShield = Math.round((380 + this.shieldLevel * 135 + Math.pow(this.shieldLevel, 1.45) * 12) * this.rarityBonus.shieldMult);
        const maxHull = Math.round((480 + this.shieldLevel * 75 + Math.pow(this.shieldLevel, 1.35) * 8) * this.rarityBonus.shieldMult);
        this.hullHitFlash = 0;
        this.shieldHitFlash = 0;
        this.screenShake = 0;
        this.hitmarker = null;
        this.damagePopups3D = [];
        this.lastRollTime = 0;
        this.rollCooldownMs = Math.round(4000 * this.rarityBonus.cdMult);
        this.rollDurationMs = 620;
        this.rollDir = 1;
        this.player3D = {
          pos: { x: 0, y: 0, z: 0 },
          vel: { x: 0, y: 0, z: 0 },
          forward: { x: 0, y: 0, z: 1 },
          up: { x: 0, y: 1, z: 0 },
          right: { x: 1, y: 0, z: 0 },
          pitchRate: 0,
          yawRate: 0,
          rollBank: 0,
          rollAnimAngle: 0,
          rollDir: 1,
          evadeTimer: 0,
          speed: Math.round(220 * this.sectorTheme.speedMult),
          shield: maxShield,
          maxShield: maxShield,
          hull: maxHull,
          maxHull: maxHull,
          lastHitTime: 0,
          lastFireTime: 0
        };

        // 3D Starfield Dust particles around the ship for speed sensation
        this.spaceDust3D = [];
        for (let i = 0; i < 220; i++) {
          this.spaceDust3D.push({
            x: (Math.random() - 0.5) * 3000,
            y: (Math.random() - 0.5) * 3000,
            z: (Math.random() - 0.5) * 3000
          });
        }

        this.lasers3D = [];
        this.missiles3D = [];
        this.enemyMissiles3D = [];
        this.powerups3D = [];
        this.overchargeTimer = 0;
        this.warpSlowTimer = 0;
        this.bossPhase2Triggered = false;
        this.lastMissileTime = 0;
        this.missileCooldownMs = Math.round(10000 * this.rarityBonus.cdMult * this.sectorTheme.missileCdMult);
        this.missileCamImpact = null;
        this.explosions3D = [];
        this.enemies3D = [];
        this.waveSpawnQueue = [];
        this.nextSpawnAt = 0;
        this.combatWave = 1;
        this.combatMaxWaves = 3;
        this.missionStartTime = performance.now();
        this.combatEnded = false;

        this.spawnSectorAsteroids3D();
        this.spawnCombatWave(1);
        this.update3DHUD();
        const rarityNote = this.rarityBonus.pct > 0 ? ` • ✨ ${this.rarityBonus.label} (+${this.rarityBonus.pct}%)` : '';
        this.showToast(`⚔️ System #${sys.id}: ${sys.name} (${this.sectorTheme.label}${rarityNote})`);
      }

      retry3DMission() {
        document.getElementById('mission-modal').style.display = 'none';
        if (this.isWeeklyRiftMission) {
          this.launchWeeklyRift3D();
        } else {
          this.launch3DMission(this.selectedSystemId);
        }
      }

      closeModalAndReturn() {
        document.getElementById('mission-modal').style.display = 'none';
        this.switchMode('galaxy');
      }

      spawnCombatWave(waveNum) {
        this.combatWave = waveNum;
        const sysLvl = this.activeSystem.level;

        // Enemy HP & Damage scale with Solar System Level (1..50) — tuned to balanced midpoint
        const baseEnemyHp = 85 + Math.pow(sysLvl, 1.54) * 14.5;
        const baseEnemyDmg = 13 + Math.pow(sysLvl, 1.36) * 2.35;
        const speedBonus = Math.min(60, sysLvl * 1.2);

        this.waveSpawnQueue = [];
        this.nextSpawnAt = performance.now(); // First ship warps in immediately; each subsequent ship every 1.0s

        const themeId = (this.sectorTheme && this.sectorTheme.id) || 'asteroids';
        const bossType = (this.sectorTheme && this.sectorTheme.bossType) || 'carrier';

        if (waveNum < 3) {
          // Ion Nebula = High-Count Swarm Rush (+20% tougher than initial pass, randomized count each try!)
          if (themeId === 'nebula') {
            const swarmCount = waveNum === 1
              ? (7 + Math.floor(Math.random() * 4))   // 7..10 ships
              : (12 + Math.floor(Math.random() * 5)); // 12..16 ships
            const hpM = waveNum === 1 ? 0.41 : 0.36;
            const dmgM = waveNum === 1 ? 0.53 : 0.46;
            for (let i = 0; i < swarmCount; i++) {
              const col = i % 3 === 0 ? '#e879f9' : '#34d399';
              const jitter = 0.92 + Math.random() * 0.16;
              this.waveSpawnQueue.push({
                id: `e_${waveNum}_${i}`,
                name: `⚡ Nebula Swarm ${i + 1}`,
                archetype: 'swarm',
                isBoss: false,
                hp: Math.round(baseEnemyHp * hpM * jitter),
                enemyShield: 0,
                maxEnemyShield: 0,
                dmg: Math.round(baseEnemyDmg * dmgM),
                speed: Math.round((205 + speedBonus + ((i % 4) * 8)) * (0.94 + Math.random() * 0.12)),
                radius: 30,
                color: col,
                dist: 2650 + (i % 4) * 240,
                spreadX: ((i % 5) - 2) * 320,
                spreadY: ((i % 3) - 1) * 210,
                flankSide: i % 2 === 0 ? 1 : -1,
                flankUp: ((i % 3) - 1) * 180,
                reengageDist: 2450 + (i % 3) * 240,
                spawnDelayMs: waveNum === 1 ? 320 : 250
              });
            }
          } else {
            // Mix distinct enemy archetypes per planet series & wave + slight per-run randomness!
            const seed = this.activeSystem.id + Math.floor(Math.random() * 4);
            const wave1Pools = themeId === 'corona'
              ? [['sniper', 'missile', 'fighter', 'sniper'], ['sniper', 'fighter', 'missile', 'swarm']]
              : themeId === 'rift'
                ? [['shielded', 'missile', 'shielded', 'fighter', 'swarm'], ['shielded', 'sniper', 'missile', 'fighter']]
                : [
                    ['swarm', 'swarm', 'fighter', 'sniper'],
                    ['fighter', 'missile', 'swarm', 'swarm'],
                    ['shielded', 'fighter', 'swarm', 'sniper'],
                    ['swarm', 'missile', 'fighter', 'shielded']
                  ];
            const wave2Pools = themeId === 'corona'
              ? [['sniper', 'missile', 'sniper', 'fighter', 'missile'], ['missile', 'sniper', 'fighter', 'sniper', 'swarm']]
              : themeId === 'rift'
                ? [['shielded', 'shielded', 'missile', 'sniper', 'fighter', 'swarm'], ['shielded', 'missile', 'shielded', 'sniper', 'missile']]
                : [
                    ['shielded', 'missile', 'sniper', 'fighter', 'swarm'],
                    ['missile', 'shielded', 'swarm', 'swarm', 'sniper'],
                    ['sniper', 'missile', 'shielded', 'fighter', 'missile'],
                    ['shielded', 'sniper', 'missile', 'swarm', 'fighter']
                  ];
            const baseRoster = waveNum === 1
              ? [...wave1Pools[seed % wave1Pools.length]]
              : [...wave2Pools[(seed + 1) % wave2Pools.length]];
            // Random +/- 1 ship count variation per attempt
            const deltaRoll = Math.random();
            if (deltaRoll < 0.30 && baseRoster.length > 3) {
              baseRoster.pop();
            } else if (deltaRoll > 0.68) {
              const extras = themeId === 'corona' ? ['sniper', 'missile'] : themeId === 'rift' ? ['shielded', 'swarm'] : ['swarm', 'fighter', 'missile'];
              baseRoster.push(extras[Math.floor(Math.random() * extras.length)]);
            }
            const roster = baseRoster;
            const count = roster.length;

            for (let i = 0; i < count; i++) {
              const arch = roster[i];
              const isWave2 = waveNum === 2;
              const cfg = {
                swarm:    { name: `⚡ Swarm Drone ${i + 1}`,     hpM: 0.56, dmgM: 0.72, spd: 210, rad: 30, col: '#34d399', shieldM: 0 },
                sniper:   { name: `🎯 Sniper Frigate ${i + 1}`,  hpM: 0.95, dmgM: 1.45, spd: 132, rad: 44, col: '#f43f5e', shieldM: 0 },
                shielded: { name: `🛡️ Shield Cruiser ${i + 1}`,  hpM: 1.05, dmgM: 1.05, spd: 138, rad: 48, col: '#38bdf8', shieldM: 0.65 },
                missile:  { name: `🚀 Missile Gunship ${i + 1}`, hpM: 1.15, dmgM: 1.15, spd: 145, rad: 46, col: '#f97316', shieldM: 0 },
                fighter:  { name: isWave2 ? `Heavy Raider β-${i + 1}` : `Scout Interceptor α-${i + 1}`, hpM: isWave2 ? 1.25 : 1.0, dmgM: isWave2 ? 1.1 : 1.0, spd: 155, rad: 42, col: isWave2 ? '#f59e0b' : '#ff0055', shieldM: 0 }
              }[arch];
              const jitter = 0.92 + Math.random() * 0.16;
              const hpVal = Math.round(baseEnemyHp * cfg.hpM * (isWave2 ? 1.15 : 1.0) * jitter);
              const maxEShield = cfg.shieldM > 0 ? Math.round(baseEnemyHp * cfg.shieldM * jitter) : 0;
              this.waveSpawnQueue.push({
                id: `e_${waveNum}_${i}`,
                name: cfg.name,
                archetype: arch,
                isBoss: false,
                hp: hpVal,
                enemyShield: maxEShield,
                maxEnemyShield: maxEShield,
                dmg: Math.round(baseEnemyDmg * cfg.dmgM),
                speed: Math.round((cfg.spd + speedBonus + (i * 6)) * (0.94 + Math.random() * 0.12)),
                radius: cfg.rad,
                color: cfg.col,
                dist: arch === 'sniper' ? 3550 : (3100 + (i % 3) * 260),
                spreadX: (i - (count - 1) / 2) * 340,
                spreadY: ((i % 2 === 0 ? 1 : -1) * 180),
                flankSide: i % 2 === 0 ? 1 : -1,
                flankUp: ((i % 3) - 1) * 170,
                reengageDist: arch === 'sniper' ? 3200 : (2750 + (i % 3) * 260)
              });
            }
          }
        } else {
          // Wave 3: Planet-Series-Specific Boss Encounters!
          const isFinalBoss = this.activeSystem.id === 50;
          this.bossPhase2Triggered = false;
          if (isFinalBoss) {
            this.waveSpawnQueue.push({
              id: 'boss_main',
              name: '👑 SINGULARITY LEVIATHAN MOTHERSHIP',
              archetype: 'boss',
              bossType: 'carrier',
              isBoss: true,
              isSingularityBoss: true,
              hp: Math.round(baseEnemyHp * 5.4),
              enemyShield: Math.round(baseEnemyHp * 1.6),
              maxEnemyShield: Math.round(baseEnemyHp * 1.6),
              dmg: Math.round(baseEnemyDmg * 1.75),
              speed: 118,
              radius: 172,
              color: '#ffd700',
              dist: 3900,
              spreadX: 0,
              spreadY: 90,
              flankSide: 1,
              flankUp: 160,
              reengageDist: 3400
            });
          } else if (bossType === 'twins') {
            // Ion Nebula: 2 Fast Flanking Twin Phantom Bosses (+20% tougher!)
            [-1, 1].forEach((side, idx) => {
              this.waveSpawnQueue.push({
                id: `boss_twin_${idx}`,
                name: idx === 0 ? `⚡ ${this.activeSystem.name} Phantom Alpha` : `⚡ ${this.activeSystem.name} Phantom Omega`,
                archetype: 'boss',
                bossType: 'twins',
                isBoss: true,
                isSingularityBoss: false,
                hp: Math.round(baseEnemyHp * 2.70),
                enemyShield: Math.round(baseEnemyHp * 0.55),
                maxEnemyShield: Math.round(baseEnemyHp * 0.55),
                dmg: Math.round(baseEnemyDmg * 1.20),
                speed: 176 + Math.min(35, sysLvl * 0.7),
                radius: 58,
                color: idx === 0 ? '#e879f9' : '#38bdf8',
                dist: 3200,
                spreadX: side * 520,
                spreadY: side * 120,
                flankSide: side,
                flankUp: side * 150,
                reengageDist: 2650,
                spawnDelayMs: 350
              });
            });
          } else if (bossType === 'carrier') {
            // Asteroid Belt: Slow Armored Carrier Mothership that launches Swarm Drones!
            this.waveSpawnQueue.push({
              id: 'boss_main',
              name: `👑 ${this.activeSystem.name} Carrier Mothership`,
              archetype: 'boss',
              bossType: 'carrier',
              isBoss: true,
              isSingularityBoss: false,
              hp: Math.round(baseEnemyHp * 4.2),
              enemyShield: Math.round(baseEnemyHp * 0.9),
              maxEnemyShield: Math.round(baseEnemyHp * 0.9),
              dmg: Math.round(baseEnemyDmg * 1.15),
              speed: 74 + Math.min(20, sysLvl * 0.4),
              radius: 115,
              color: '#f59e0b',
              dist: 3500,
              spreadX: 0,
              spreadY: 60,
              flankSide: 1,
              flankUp: 120,
              reengageDist: 2950
            });
          } else if (bossType === 'juggernaut') {
            // Deep Void Rift: Heavy Shield-Regenerating Void Juggernaut!
            this.waveSpawnQueue.push({
              id: 'boss_main',
              name: `💠 ${this.activeSystem.name} Void Juggernaut`,
              archetype: 'boss',
              bossType: 'juggernaut',
              isBoss: true,
              isSingularityBoss: false,
              hp: Math.round(baseEnemyHp * 3.5),
              enemyShield: Math.round(baseEnemyHp * 2.2),
              maxEnemyShield: Math.round(baseEnemyHp * 2.2),
              dmg: Math.round(baseEnemyDmg * 1.40),
              speed: 108 + Math.min(30, sysLvl * 0.6),
              radius: 94,
              color: '#00f0ff',
              dist: 3500,
              spreadX: 0,
              spreadY: 60,
              flankSide: 1,
              flankUp: 120,
              reengageDist: 3000
            });
          } else {
            // Solar Corona: Heavy Artillery Solar Siege Dreadnought (frequent Plasma Novas!)
            this.waveSpawnQueue.push({
              id: 'boss_main',
              name: `☀️ ${this.activeSystem.name} Solar Siege Dreadnought`,
              archetype: 'boss',
              bossType: 'siege',
              isBoss: true,
              isSingularityBoss: false,
              hp: Math.round(baseEnemyHp * 4.4),
              enemyShield: Math.round(baseEnemyHp * 1.0),
              maxEnemyShield: Math.round(baseEnemyHp * 1.0),
              dmg: Math.round(baseEnemyDmg * 1.45),
              speed: 96 + Math.min(28, sysLvl * 0.6),
              radius: 92,
              color: '#fb923c',
              dist: 3550,
              spreadX: 0,
              spreadY: 60,
              flankSide: 1,
              flankUp: 120,
              reengageDist: 3100
            });
          }
        }
      }

      processWaveSpawnQueue(now) {
        if (!this.waveSpawnQueue || this.waveSpawnQueue.length === 0) return;
        if (now < this.nextSpawnAt) return;

        const spec = this.waveSpawnQueue.shift();
        this.nextSpawnAt = now + (spec.spawnDelayMs || 1000);

        const p = this.player3D;
        const spawnPos = {
          x: p.pos.x + p.forward.x * spec.dist + p.right.x * spec.spreadX + p.up.x * spec.spreadY,
          y: p.pos.y + p.forward.y * spec.dist + p.right.y * spec.spreadX + p.up.y * spec.spreadY,
          z: p.pos.z + p.forward.z * spec.dist + p.right.z * spec.spreadX + p.up.z * spec.spreadY
        };

        this.enemies3D.push({
          id: spec.id,
          name: spec.name,
          archetype: spec.archetype || 'fighter',
          bossType: spec.bossType || null,
          isBoss: spec.isBoss,
          isSingularityBoss: !!spec.isSingularityBoss,
          pos: spawnPos,
          vel: { x: -p.forward.x * spec.speed, y: -p.forward.y * spec.speed, z: -p.forward.z * spec.speed },
          hp: spec.hp,
          maxHp: spec.hp,
          enemyShield: spec.enemyShield || 0,
          maxEnemyShield: spec.maxEnemyShield || 0,
          sniperCharge: 0,
          lastMissileAt: performance.now() - 2500,
          lastCarrierSpawnAt: performance.now() - 2000,
          lastHitAt: performance.now(),
          dmg: spec.dmg,
          speed: spec.speed,
          curSpeed: spec.speed,
          radius: spec.radius,
          color: spec.color,
          aiState: 'attack_pass',
          aiTimer: 0,
          flankSide: spec.flankSide,
          flankUp: spec.flankUp,
          reengageDist: spec.reengageDist,
          lastShot: now + 1100 + Math.random() * 1000
        });

        // Subtle warp-in flash at spawn point
        this.spawn3DExplosion(spawnPos, spec.isBoss ? '#c084fc' : '#00f0ff', spec.isBoss ? 26 : 10);
      }

      // Vector Math Helpers for 6-DOF 3D Flight
      vecNorm(v) {
        const len = Math.hypot(v.x, v.y, v.z) || 1;
        return { x: v.x / len, y: v.y / len, z: v.z / len };
      }
      vecCross(a, b) {
        return {
          x: a.y * b.z - a.z * b.y,
          y: a.z * b.x - a.x * b.z,
          z: a.x * b.y - a.y * b.x
        };
      }
      vecDot(a, b) {
        return a.x * b.x + a.y * b.y + a.z * b.z;
      }
      rotateBasis(v, axis, angle) {
        // Rodrigues' rotation formula
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const dot = this.vecDot(v, axis);
        const cross = this.vecCross(axis, v);
        return this.vecNorm({
          x: v.x * cos + cross.x * sin + axis.x * dot * (1 - cos),
          y: v.y * cos + cross.y * sin + axis.y * dot * (1 - cos),
          z: v.z * cos + cross.z * sin + axis.z * dot * (1 - cos)
        });
      }

      // Transform world 3D point into Player Ship's local Camera Space (x: right, y: up, z: forward depth)
      worldToShipLocal(worldPt) {
        const p = this.player3D;
        const dx = worldPt.x - p.pos.x;
        const dy = worldPt.y - p.pos.y;
        const dz = worldPt.z - p.pos.z;
        return {
          x: dx * p.right.x + dy * p.right.y + dz * p.right.z,
          y: dx * p.up.x + dy * p.up.y + dz * p.up.z,
          z: dx * p.forward.x + dy * p.forward.y + dz * p.forward.z
        };
      }

      // Web Audio 3D Starfighter Combat Synthesizer (respects global sfx mute toggle)
      playCombatSfx(type) {
        try {
          if (typeof window !== 'undefined' && window.sfx && window.sfx.enabled === false) return;
          let ctx = (typeof window !== 'undefined' && window.sfx && window.sfx.ctx) ? window.sfx.ctx : this._combatAudioCtx;
          if (!ctx && typeof window !== 'undefined') {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
              ctx = new AudioCtx();
              this._combatAudioCtx = ctx;
            }
          }
          if (!ctx) return;
          if (ctx.state === 'suspended') ctx.resume().catch(() => {});

          const t = ctx.currentTime;
          const makeNoise = (dur, filterFreq, gainVal) => {
            const bufLen = Math.max(1, Math.floor(ctx.sampleRate * dur));
            const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
            const src = ctx.createBufferSource();
            src.buffer = buf;
            const filt = ctx.createBiquadFilter();
            filt.type = 'lowpass';
            filt.frequency.setValueAtTime(filterFreq, t);
            filt.frequency.exponentialRampToValueAtTime(120, t + dur);
            const g = ctx.createGain();
            g.gain.setValueAtTime(gainVal, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + dur);
            src.connect(filt);
            filt.connect(g);
            g.connect(ctx.destination);
            src.start(t);
          };

          if (type === 'laser') {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(760 + Math.random() * 90, t);
            osc.frequency.exponentialRampToValueAtTime(210, t + 0.065);
            g.gain.setValueAtTime(0.032, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(t); osc.stop(t + 0.07);
          } else if (type === 'hit') {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(1180, t);
            osc.frequency.exponentialRampToValueAtTime(640, t + 0.035);
            g.gain.setValueAtTime(0.035, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(t); osc.stop(t + 0.04);
          } else if (type === 'crit') {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(1320, t);
            osc.frequency.setValueAtTime(1760, t + 0.03);
            g.gain.setValueAtTime(0.055, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(t); osc.stop(t + 0.12);
          } else if (type === 'missile') {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(980, t);
            osc.frequency.setValueAtTime(1320, t + 0.06);
            osc.frequency.exponentialRampToValueAtTime(340, t + 0.28);
            g.gain.setValueAtTime(0.045, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(t); osc.stop(t + 0.29);
            makeNoise(0.32, 1600, 0.07);
          } else if (type === 'barrel_roll') {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(280, t);
            osc.frequency.exponentialRampToValueAtTime(860, t + 0.18);
            osc.frequency.exponentialRampToValueAtTime(420, t + 0.42);
            g.gain.setValueAtTime(0.06, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(t); osc.stop(t + 0.45);
            makeNoise(0.35, 2200, 0.055);
          } else if (type === 'shield_hit') {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(420, t);
            osc.frequency.exponentialRampToValueAtTime(150, t + 0.12);
            g.gain.setValueAtTime(0.05, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(t); osc.stop(t + 0.14);
          } else if (type === 'hull_hit') {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(155, t);
            osc.frequency.exponentialRampToValueAtTime(42, t + 0.26);
            g.gain.setValueAtTime(0.14, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(t); osc.stop(t + 0.29);
            makeNoise(0.24, 900, 0.12);
          } else if (type === 'explosion' || type === 'boss_explosion') {
            const isBoss = type === 'boss_explosion';
            const dur = isBoss ? 0.72 : 0.34;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(isBoss ? 120 : 160, t);
            osc.frequency.exponentialRampToValueAtTime(28, t + dur);
            g.gain.setValueAtTime(isBoss ? 0.16 : 0.09, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + dur);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(t); osc.stop(t + dur + 0.02);
            makeNoise(dur, isBoss ? 1400 : 1100, isBoss ? 0.15 : 0.09);
          } else if (type === 'boss_warp') {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(92, t);
            osc.frequency.exponentialRampToValueAtTime(55, t + 0.65);
            g.gain.setValueAtTime(0.08, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.68);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(t); osc.stop(t + 0.7);
          } else if (type === 'victory') {
            [392, 523.25, 659.25, 783.99].forEach((freq, idx) => {
              const osc = ctx.createOscillator();
              const g = ctx.createGain();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(freq, t + idx * 0.09);
              g.gain.setValueAtTime(0.07, t + idx * 0.09);
              g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.09 + 0.25);
              osc.connect(g); g.connect(ctx.destination);
              osc.start(t + idx * 0.09); osc.stop(t + idx * 0.09 + 0.26);
            });
          } else if (type === 'defeat') {
            [260, 210, 155, 98].forEach((freq, idx) => {
              const osc = ctx.createOscillator();
              const g = ctx.createGain();
              osc.type = 'sawtooth';
              osc.frequency.setValueAtTime(freq, t + idx * 0.12);
              g.gain.setValueAtTime(0.06, t + idx * 0.12);
              g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.12 + 0.24);
              osc.connect(g); g.connect(ctx.destination);
              osc.start(t + idx * 0.12); osc.stop(t + idx * 0.12 + 0.25);
            });
          }
        } catch (e) {}
      }

      spawnDamagePopup3D(pos, text, color = '#ffffff', isBig = false) {
        if (!this.damagePopups3D) this.damagePopups3D = [];
        this.damagePopups3D.push({
          pos: { x: pos.x + (Math.random() - 0.5) * 30, y: pos.y + 20, z: pos.z },
          text,
          color,
          isBig,
          life: isBig ? 0.95 : 0.65,
          maxLife: isBig ? 0.95 : 0.65
        });
        if (this.damagePopups3D.length > 16) this.damagePopups3D.shift();
      }

      triggerBarrelRoll() {
        if (this.mode !== 'combat3d' || this.combatEnded || !this.player3D) return;
        const now = performance.now();
        const elapsed = now - (this.lastRollTime || 0);
        if (this.lastRollTime > 0 && elapsed < this.rollCooldownMs) {
          return;
        }
        this.lastRollTime = now;
        const p = this.player3D;
        let dir = this.rollDir;
        if (this.keys['KeyA'] || this.keys['ArrowLeft'] || (this.touchStick && this.touchStick.active && this.touchStick.nx < -0.15)) {
          dir = -1;
        } else if (this.keys['KeyD'] || this.keys['ArrowRight'] || (this.touchStick && this.touchStick.active && this.touchStick.nx > 0.15)) {
          dir = 1;
        } else {
          dir = -this.rollDir;
        }
        this.rollDir = dir;
        p.rollDir = dir;
        p.evadeTimer = this.rollDurationMs / 1000;
        p.rollAnimAngle = 0;
        this.screenShake = Math.max(this.screenShake || 0, 4);
        this.playCombatSfx('barrel_roll');

        // Barrel Roll breaks enemy missile lock & evades incoming homing missiles!
        if (this.enemyMissiles3D && this.enemyMissiles3D.length > 0) {
          let evaded = 0;
          for (let i = this.enemyMissiles3D.length - 1; i >= 0; i--) {
            const em = this.enemyMissiles3D[i];
            const dist = Math.hypot(em.pos.x - p.pos.x, em.pos.y - p.pos.y, em.pos.z - p.pos.z);
            if (dist < 1450) {
              this.spawn3DExplosion(em.pos, '#00f0ff', 14);
              this.enemyMissiles3D.splice(i, 1);
              evaded++;
            }
          }
          if (evaded > 0) {
            this.spawnDamagePopup3D(
              { x: p.pos.x + p.forward.x * 260, y: p.pos.y + p.up.y * 40, z: p.pos.z + p.forward.z * 260 },
              `💨 EVADED ${evaded} MISSILE${evaded > 1 ? 'S' : ''}!`,
              '#00ff88',
              true
            );
            this.showToast(`💨 BARREL ROLL EVADED ${evaded} INCOMING MISSILE${evaded > 1 ? 'S' : ''}!`);
          }
        }
      }

      firePlayerLasers() {
        const now = performance.now();
        const isOvercharged = (this.overchargeTimer || 0) > 0;
        const baseCooldown = Math.max(95, 230 - this.turretLevel * 2.5);
        const cooldown = isOvercharged ? Math.max(60, baseCooldown * 0.6) : baseCooldown;
        if (now - this.player3D.lastFireTime < cooldown) return;
        this.player3D.lastFireTime = now;

        const p = this.player3D;
        const rMult = (this.rarityBonus && this.rarityBonus.dmgMult) || 1.0;
        const dmgPerShot = Math.round((18 + Math.pow(this.turretLevel, 1.55) * 1.45) * rMult * (isOvercharged ? 1.35 : 1.0));
        const laserSpeed = 1850 + this.turretLevel * 12;

        // Aim gently toward mouse cursor (desktop mouse mode) or straight ahead (mobile touch & keyboard mode — no auto-aim)
        let aimDir;
        if (this.isTouchDevice || this.useKeyboardSteer) {
          aimDir = { x: p.forward.x, y: p.forward.y, z: p.forward.z };
        } else {
          const normMx = (this.mouseX - this.width / 2) / (this.width / 2);
          const normMy = -(this.mouseY - this.height / 2) / (this.height / 2);
          aimDir = this.vecNorm({
            x: p.forward.x + p.right.x * normMx * 0.38 + p.up.x * normMy * 0.38,
            y: p.forward.y + p.right.y * normMx * 0.38 + p.up.y * normMy * 0.38,
            z: p.forward.z + p.right.z * normMx * 0.38 + p.up.z * normMy * 0.38
          });
        }

        // Wing hardpoint offsets (Twin cannons or Quad cannons at Turret Lvl 25+)
        const offsets = this.turretLevel >= 25 ? [-28, -12, 12, 28] : [-18, 18];
        const perBoltDmg = dmgPerShot / offsets.length;
        const color = this.turretLevel >= 40 ? '#ffd700' : this.turretLevel >= 20 ? '#c084fc' : '#00f0ff';

        for (const offX of offsets) {
          this.lasers3D.push({
            isPlayer: true,
            pos: {
              x: p.pos.x + p.forward.x * 35 + p.right.x * offX - p.up.x * 8,
              y: p.pos.y + p.forward.y * 35 + p.right.y * offX - p.up.y * 8,
              z: p.pos.z + p.forward.z * 35 + p.right.z * offX - p.up.z * 8
            },
            vel: {
              x: aimDir.x * laserSpeed,
              y: aimDir.y * laserSpeed,
              z: aimDir.z * laserSpeed
            },
            dmg: perBoltDmg,
            color,
            life: 2.2
          });
        }
        this.playCombatSfx('laser');
      }

      isEnemyInFrontView(e) {
        if (!e || !e.pos) return false;
        const loc = this.worldToShipLocal(e.pos);
        if (loc.z <= 40) return false;
        const w = this.width || 960;
        const h = this.height || 540;
        const fov = (this.player3D && this.player3D.evadeTimer > 0) ? 515 : 560;
        const scale = fov / loc.z;
        const sx = (w * 0.5) + loc.x * scale;
        const sy = (h * 0.5) - loc.y * scale;
        return sx >= 16 && sx <= w - 16 && sy >= 16 && sy <= h - 16;
      }

      getMissileLockTarget() {
        if (!this.enemies3D || this.enemies3D.length === 0) return null;
        let bestFront = null;
        let bestFrontDist = Infinity;

        for (const e of this.enemies3D) {
          if (!this.isEnemyInFrontView(e)) continue;
          const loc = this.worldToShipLocal(e.pos);
          const dist = Math.hypot(loc.x, loc.y, loc.z);
          if (dist < bestFrontDist) {
            bestFrontDist = dist;
            bestFront = e;
          }
        }
        return bestFront;
      }

      fireHomingMissile() {
        if (this.mode !== 'combat3d' || this.combatEnded) return;
        const now = performance.now();
        const elapsed = now - (this.lastMissileTime || 0);
        if (this.lastMissileTime > 0 && elapsed < this.missileCooldownMs) {
          const rem = ((this.missileCooldownMs - elapsed) / 1000).toFixed(1);
          this.showToast(`⏳ Homing Missile recharging (${rem}s)...`);
          return;
        }
        const target = this.getMissileLockTarget();
        if (!target) {
          this.showToast('🎯 No hostile in front view — turn toward a ship to lock missile!');
          return;
        }

        this.lastMissileTime = now;
        const p = this.player3D;
        const rMult = (this.rarityBonus && this.rarityBonus.dmgMult) || 1.0;
        const baseShotDmg = Math.round((18 + Math.pow(this.turretLevel, 1.55) * 1.45) * rMult);
        const missileDmg = Math.round(baseShotDmg * 5.0);

        const isMythic = !!(this.rarityBonus && this.rarityBonus.label === 'Mythic');
        const salvoTargets = [target];
        if (isMythic) {
          const secondTarget = (this.enemies3D || []).find(e => e.id !== target.id && this.isEnemyInFrontView(e)) || target;
          salvoTargets.push(secondTarget);
        }

        const wingOffsets = salvoTargets.length > 1 ? [-28, 28] : [0];
        const splayDirs = salvoTargets.length > 1 ? [-0.18, 0.18] : [0];
        for (let k = 0; k < salvoTargets.length; k++) {
          const tgt = salvoTargets[k];
          const off = wingOffsets[k];
          const sp = splayDirs[k];
          this.missiles3D.push({
            pos: {
              x: p.pos.x + p.forward.x * 45 + p.right.x * off - p.up.x * 16,
              y: p.pos.y + p.forward.y * 45 + p.right.y * off - p.up.y * 16,
              z: p.pos.z + p.forward.z * 45 + p.right.z * off - p.up.z * 16
            },
            vel: {
              x: (p.forward.x + p.right.x * sp) * 680,
              y: (p.forward.y + p.right.y * sp) * 680,
              z: (p.forward.z + p.right.z * sp) * 680
            },
            speed: 1080,
            targetId: tgt.id,
            dmg: missileDmg,
            life: 8.0,
            trail: []
          });
        }
        this.missileCamImpact = null;
        this.screenShake = Math.max(this.screenShake || 0, isMythic ? 5.0 : 3.5);
        this.playCombatSfx('missile');
        this.showToast(isMythic
          ? `🚀🚀 MYTHIC TWIN SALVO LOCKED ON ${target.name.toUpperCase()}!`
          : `🚀 HOMING MISSILE LOCKED ON ${target.name.toUpperCase()}!`);
      }

      applyDamageToEnemy3D(e, rawDmg, isMissile = false) {
        const now = performance.now();
        e.lastHitAt = now;
        if (e.invulnerableUntil && now < e.invulnerableUntil) {
          if (now - (e._lastShieldPopupAt || 0) > 650) {
            e._lastShieldPopupAt = now;
            const secLeft = Math.max(1, Math.ceil((e.invulnerableUntil - now) / 1000));
            this.spawnDamagePopup3D(e.pos, `🛡️ SHIELDED (${secLeft}s)`, '#38bdf8', true);
          }
          return;
        }
        let rem = rawDmg;
        if (e.enemyShield > 0) {
          const shieldDmg = isMissile ? Math.round(rem * 2.0) : rem;
          if (e.enemyShield >= shieldDmg) {
            e.enemyShield -= shieldDmg;
            rem = 0;
          } else {
            const absorbed = isMissile ? Math.round(e.enemyShield / 2.0) : e.enemyShield;
            e.enemyShield = 0;
            rem = Math.max(0, rem - absorbed);
            this.spawnDamagePopup3D(e.pos, '💥 SHIELD BROKEN!', '#38bdf8', true);
          }
        }
        if (rem > 0) e.hp -= rem;

        // Wave 3 Command Boss Phase 2 Overdrive at 50% HP (skip passive Rift Motherships)
        if (e.isBoss && !e.isRiftCarrier && !this.bossPhase2Triggered && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
          this.bossPhase2Triggered = true;
          this.screenShake = Math.max(this.screenShake || 0, 12);
          this.spawn3DExplosion(e.pos, '#ffd700', 30);
          this.showToast('🔥 BOSS PHASE 2 OVERDRIVE! Escort drones & homing missile incoming!');
          this.launchEnemyHomingMissile(e);
          // Spawn 2 Swarm Escort Drones around the boss
          const p = this.player3D;
          const sysLvl = this.activeSystem ? this.activeSystem.level : 1;
          const baseHp = 105 + Math.pow(sysLvl, 1.68) * 16.5;
          const baseDmg = 16 + Math.pow(sysLvl, 1.48) * 3.0;
          for (let k = 0; k < 2; k++) {
            const side = k === 0 ? -1 : 1;
            this.enemies3D.push({
              id: `boss_escort_${Date.now()}_${k}`,
              name: `⚡ Boss Escort Drone ${k + 1}`,
              archetype: 'swarm',
              isBoss: false,
              isSingularityBoss: false,
              pos: {
                x: e.pos.x + (p ? p.right.x * side * 220 : side * 220),
                y: e.pos.y + (p ? p.up.y * 80 : 80),
                z: e.pos.z + (p ? p.right.z * side * 220 : 0)
              },
              vel: { x: e.vel.x, y: e.vel.y, z: e.vel.z },
              hp: Math.round(baseHp * 0.55),
              maxHp: Math.round(baseHp * 0.55),
              enemyShield: 0,
              maxEnemyShield: 0,
              sniperCharge: 0,
              lastMissileAt: performance.now(),
              dmg: Math.round(baseDmg * 0.7),
              speed: 215 + Math.min(60, sysLvl * 1.2),
              curSpeed: 215,
              radius: 30,
              color: '#34d399',
              aiState: 'attack_pass',
              aiTimer: 0,
              flankSide: side,
              flankUp: side * 120,
              reengageDist: 2600,
              lastShot: performance.now(),
              lastCollisionAt: 0
            });
          }
        }
        return e.hp <= 0;
      }

      launchEnemyHomingMissile(e) {
        const p = this.player3D;
        if (!p || !e) return;
        const toP = this.vecNorm({
          x: p.pos.x - e.pos.x,
          y: p.pos.y - e.pos.y,
          z: p.pos.z - e.pos.z
        });
        const mSpeed = e.isBoss ? 560 : 510;
        this.enemyMissiles3D.push({
          pos: { x: e.pos.x, y: e.pos.y, z: e.pos.z },
          vel: { x: toP.x * mSpeed, y: toP.y * mSpeed, z: toP.z * mSpeed },
          speed: mSpeed,
          dmg: Math.round(e.dmg * (e.isBoss ? 2.1 : 1.75)),
          life: 6.5,
          trail: []
        });
        this.playCombatSfx('missile');
      }

      updateCombat3D(dt) {
        if (this.combatEnded) return;
        const p = this.player3D;
        const now = performance.now();

        // 0. Process Staggered 1-by-1 Wave Spawning (1 ship per second)
        this.processWaveSpawnQueue(now);

        // 1. Pitch & Yaw Steering Controls (Virtual Touch Stick on mobile, Mouse + WASD/Arrows on desktop)
        let targetYaw = 0;
        let targetPitch = 0;

        if (this.touchStick && this.touchStick.active) {
          const shapeStick = (val) => {
            const dead = 0.12;
            const mag = Math.abs(val);
            if (mag <= dead) return 0;
            const norm = Math.min(1, (mag - dead) / (1 - dead));
            return Math.sign(val) * (norm * norm);
          };
          targetYaw += shapeStick(this.touchStick.nx) * 0.62;
          targetPitch -= shapeStick(this.touchStick.ny) * 0.58;
        } else if (!this.isTouchDevice && !this.useKeyboardSteer) {
          // Mouse flight deadzone near center
          const mxNorm = (this.mouseX - this.width / 2) / (this.width / 2);
          const myNorm = (this.mouseY - this.height / 2) / (this.height / 2);
          if (Math.abs(mxNorm) > 0.08) targetYaw += mxNorm * 1.45;
          if (Math.abs(myNorm) > 0.08) targetPitch -= myNorm * 1.35;
        }

        if (this.keys['KeyA'] || this.keys['ArrowLeft']) targetYaw -= 0.95;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) targetYaw += 0.95;
        if (this.keys['KeyW'] || this.keys['ArrowUp']) targetPitch += 0.90;
        if (this.keys['KeyS'] || this.keys['ArrowDown']) targetPitch -= 0.90;

        // Smooth angular inertia
        p.yawRate += (targetYaw - p.yawRate) * Math.min(1, dt * 8);
        p.pitchRate += (targetPitch - p.pitchRate) * Math.min(1, dt * 8);
        p.rollBank += (-p.yawRate * 0.48 - p.rollBank) * Math.min(1, dt * 7);

        // Rotate ship 3D basis vectors (right = up × forward, up = forward × right)
        if (Math.abs(p.yawRate) > 0.001) {
          p.forward = this.rotateBasis(p.forward, p.up, p.yawRate * dt);
          p.right = this.vecNorm(this.vecCross(p.up, p.forward));
        }
        if (Math.abs(p.pitchRate) > 0.001) {
          p.forward = this.rotateBasis(p.forward, p.right, -p.pitchRate * dt);
          p.up = this.vecNorm(this.vecCross(p.forward, p.right));
        }

        // 2. 3D Combat Cruise Speed + Barrel-Roll Evade Boost & 360° Spin
        if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 28);
        if (p.evadeTimer > 0) {
          p.evadeTimer = Math.max(0, p.evadeTimer - dt);
          const rollDurSec = (this.rollDurationMs || 550) / 1000;
          const progress = 1 - (p.evadeTimer / rollDurSec);
          p.rollAnimAngle = progress * Math.PI * 2 * (p.rollDir || 1);
          p.speed = 360;
          const strafe = 290 * (p.rollDir || 1) * Math.sin(progress * Math.PI);
          p.vel.x = p.forward.x * p.speed + p.right.x * strafe;
          p.vel.y = p.forward.y * p.speed + p.right.y * strafe;
          p.vel.z = p.forward.z * p.speed + p.right.z * strafe;
        } else {
          p.rollAnimAngle = 0;
          p.speed = 220;
          p.vel.x = p.forward.x * p.speed;
          p.vel.y = p.forward.y * p.speed;
          p.vel.z = p.forward.z * p.speed;
        }

        p.pos.x += p.vel.x * dt;
        p.pos.y += p.vel.y * dt;
        p.pos.z += p.vel.z * dt;

        // Wrap space dust particles inside a 3000x3000x3000 cube around the player ship
        for (const d of this.spaceDust3D) {
          if (d.x - p.pos.x > 1500) d.x -= 3000;
          else if (d.x - p.pos.x < -1500) d.x += 3000;
          if (d.y - p.pos.y > 1500) d.y -= 3000;
          else if (d.y - p.pos.y < -1500) d.y += 3000;
          if (d.z - p.pos.z > 1500) d.z -= 3000;
          else if (d.z - p.pos.z < -1500) d.z += 3000;
        }

        // 3. Always-On Smart Auto-Shoot (Desktop + Mobile) when any enemy or destructible asteroid is in front cone (L-Click also fires manually)
        let shouldAutoFire = false;
        if (this.enemies3D.length > 0) {
          for (const e of this.enemies3D) {
            const loc = this.worldToShipLocal(e.pos);
            if (loc.z > 40 && loc.z < 3000 && Math.abs(loc.x / loc.z) < 0.50 && Math.abs(loc.y / loc.z) < 0.50) {
              shouldAutoFire = true;
              break;
            }
          }
        }
        if (!shouldAutoFire && this.asteroids3D && this.asteroids3D.length > 0) {
          for (const ast of this.asteroids3D) {
            const loc = this.worldToShipLocal(ast.pos);
            if (loc.z > 45 && loc.z < 2200 && Math.abs(loc.x / loc.z) < 0.28 && Math.abs(loc.y / loc.z) < 0.28) {
              shouldAutoFire = true;
              break;
            }
          }
        }
        if (this.mouseDown || shouldAutoFire) {
          this.firePlayerLasers();
        }

        // 4. Shield Auto-Regeneration after 3.2s out of enemy fire & hit-flash decay
        if (this.hullHitFlash > 0) this.hullHitFlash = Math.max(0, this.hullHitFlash - dt * 1.6);
        if (this.shieldHitFlash > 0) this.shieldHitFlash = Math.max(0, this.shieldHitFlash - dt * 2.2);
        if (now - p.lastHitTime > 3200 && p.shield < p.maxShield) {
          const regenRate = 24 + this.shieldLevel * 11;
          p.shield = Math.min(p.maxShield, p.shield + regenRate * dt);
        }

        // 5. Update 3D Enemy AI
        // Loop: Face-to-Face Approach (ramming hazard if you fly straight in!) -> Brief Rear Flyby -> Wide Side Flank Overtake -> Curve Back Face-to-Face!
        const sysLvl = this.activeSystem ? this.activeSystem.level : 1;
        for (let i = this.enemies3D.length - 1; i >= 0; i--) {
          const e = this.enemies3D[i];
          const local = this.worldToShipLocal(e.pos); // local.z > 0 is in front of player, local.x is right
          const toPlayer = {
            x: p.pos.x - e.pos.x,
            y: p.pos.y - e.pos.y,
            z: p.pos.z - e.pos.z
          };
          const dist = Math.hypot(toPlayer.x, toPlayer.y, toPlayer.z) || 1;
          const dirToPlayer = { x: toPlayer.x / dist, y: toPlayer.y / dist, z: toPlayer.z / dist };
          const enemyHeading = this.vecNorm(e.vel.x || e.vel.y || e.vel.z ? e.vel : dirToPlayer);
          const facingDotPre = enemyHeading.x * dirToPlayer.x + enemyHeading.y * dirToPlayer.y + enemyHeading.z * dirToPlayer.z;

          let desiredDir = dirToPlayer;
          let targetEnemySpeed = e.speed;

          if (e.aiState === 'attack_pass') {
            // Face-to-face approach; breaks off only on close pass/overshoot, not just because player turned 180° at range
            const breakOffDist = e.isSingularityBoss ? 340 : 215;
            if (dist < breakOffDist || (dist < 520 && facingDotPre < 0.05)) {
              e.aiState = 'pass_behind';
              e.aiTimer = 0.85;
              // Choose flank side away from current side or alternate for cinematic crossing passes
              if (Math.abs(local.x) > 80) {
                e.flankSide = local.x >= 0 ? 1 : -1;
              } else {
                e.flankSide = -e.flankSide;
              }
              e.flankUp = (Math.random() - 0.5) * 340;
            }
          } else if (e.aiState === 'pass_behind') {
            // Brief fly-past behind player while beginning to bank outward to the flank
            e.aiTimer -= dt;
            const bankTarget = {
              x: p.pos.x - p.forward.x * 450 + p.right.x * (e.flankSide * 620) + p.up.x * e.flankUp,
              y: p.pos.y - p.forward.y * 450 + p.right.y * (e.flankSide * 620) + p.up.y * e.flankUp,
              z: p.pos.z - p.forward.z * 450 + p.right.z * (e.flankSide * 620) + p.up.z * e.flankUp
            };
            desiredDir = this.vecNorm({
              x: bankTarget.x - e.pos.x,
              y: bankTarget.y - e.pos.y,
              z: bankTarget.z - e.pos.z
            });
            targetEnemySpeed = Math.max(e.speed * 1.4, p.speed * 0.9);
            if (e.aiTimer <= 0) {
              e.aiState = 'flank_return';
              e.aiTimer = 5.0;
            }
          } else if (e.aiState === 'flank_return') {
            // Turn around behind player and boost wide along the side to overtake into front hemisphere
            e.aiTimer -= dt;
            const flankWaypoint = {
              x: p.pos.x + p.forward.x * 1150 + p.right.x * (e.flankSide * 920) + p.up.x * e.flankUp,
              y: p.pos.y + p.forward.y * 1150 + p.right.y * (e.flankSide * 920) + p.up.y * e.flankUp,
              z: p.pos.z + p.forward.z * 1150 + p.right.z * (e.flankSide * 920) + p.up.z * e.flankUp
            };
            desiredDir = this.vecNorm({
              x: flankWaypoint.x - e.pos.x,
              y: flankWaypoint.y - e.pos.y,
              z: flankWaypoint.z - e.pos.z
            });
            // Boost faster than player so enemies never get stuck behind you
            targetEnemySpeed = Math.max(e.speed * 2.2, p.speed + 280);
            if (local.z > 650 || e.aiTimer <= 0) {
              e.aiState = 'reengage_front';
              e.aiTimer = 4.5;
            }
          } else if (e.isRiftCarrier) {
            // Rift Mothership pacing: fly in the EXACT same direction as the player (never turn back toward player)
            desiredDir = { x: p.forward.x, y: p.forward.y, z: p.forward.z };
            // Stay comfortably ahead: match player speed if within 1500u, otherwise cruise at 94% so player slowly closes in
            targetEnemySpeed = local.z < 1500 ? p.speed * 1.02 : p.speed * 0.94;
          } else if (e.aiState === 'reengage_front') {
            // Sweep back ahead of the player to set up a fresh face-to-face attack run
            e.aiTimer -= dt;
            const frontWaypoint = {
              x: p.pos.x + p.forward.x * e.reengageDist + p.right.x * (e.flankSide * 300) + p.up.x * (e.flankUp * 0.6),
              y: p.pos.y + p.forward.y * e.reengageDist + p.right.y * (e.flankSide * 300) + p.up.y * (e.flankUp * 0.6),
              z: p.pos.z + p.forward.z * e.reengageDist + p.right.z * (e.flankSide * 300) + p.up.z * (e.flankUp * 0.6)
            };
            desiredDir = this.vecNorm({
              x: frontWaypoint.x - e.pos.x,
              y: frontWaypoint.y - e.pos.y,
              z: frontWaypoint.z - e.pos.z
            });
            targetEnemySpeed = Math.max(e.speed * 1.9, p.speed + 230);
            if (local.z > 1850 || e.aiTimer <= 0) {
              e.aiState = 'attack_pass';
            }
          }

          const curDir = this.vecNorm(e.vel.x || e.vel.y || e.vel.z ? e.vel : desiredDir);
          const turnRate = e.aiState === 'attack_pass' ? (e.isBoss ? 1.5 : 2.2) : (e.isBoss ? 2.4 : 3.6);
          const newDir = this.vecNorm({
            x: curDir.x + (desiredDir.x - curDir.x) * Math.min(1, dt * turnRate),
            y: curDir.y + (desiredDir.y - curDir.y) * Math.min(1, dt * turnRate),
            z: curDir.z + (desiredDir.z - curDir.z) * Math.min(1, dt * turnRate)
          });

          e.curSpeed = (e.curSpeed || e.speed) + (targetEnemySpeed - (e.curSpeed || e.speed)) * Math.min(1, dt * 3.5);
          e.vel.x = newDir.x * e.curSpeed;
          e.vel.y = newDir.y * e.curSpeed;
          e.vel.z = newDir.z * e.curSpeed;

          const eDt = (this.warpSlowTimer || 0) > 0 ? dt * 0.48 : dt;
          e.pos.x += e.vel.x * eDt;
          e.pos.y += e.vel.y * eDt;
          e.pos.z += e.vel.z * eDt;

          // Shielded Cruiser & Boss slow shield regen
          if (e.maxEnemyShield > 0 && e.enemyShield > 0 && e.enemyShield < e.maxEnemyShield) {
            e.enemyShield = Math.min(e.maxEnemyShield, e.enemyShield + e.maxEnemyShield * 0.04 * eDt);
          }

          // Direct Ship-to-Ship Collision -> Bypasses Shield and damages HULL directly! (Evaded during Barrel Roll)
          const postDist = Math.hypot(p.pos.x - e.pos.x, p.pos.y - e.pos.y, p.pos.z - e.pos.z);
          if (p.evadeTimer <= 0 && postDist <= (e.radius + 34) && now - (e.lastCollisionAt || 0) > 1200) {
            e.lastCollisionAt = now;
            const collisionHullDmg = Math.round(p.maxHull * (e.isBoss ? 0.24 : 0.14) + e.dmg * 0.35);
            p.hull = Math.max(0, p.hull - collisionHullDmg);
            p.lastHitTime = now;
            this.hullHitFlash = 0.65;
            this.screenShake = Math.max(this.screenShake || 0, 15);
            this.playCombatSfx('hull_hit');
            this.spawn3DExplosion(e.pos, '#ff3300', 22);
            this.showToast(`💥 HULL COLLISION! -${collisionHullDmg.toLocaleString()} HULL!`);

            // Knock enemy into break-off pass and inflict minor ramming damage to enemy (blocked if invulnerable)
            if (!e.isRiftCarrier) {
              e.aiState = 'pass_behind';
              e.aiTimer = 0.9;
            }
            if (!(e.invulnerableUntil && now < e.invulnerableUntil)) {
              e.hp -= Math.round(e.maxHp * 0.12);
            }
            if (e.hp <= 0) {
              const killXp = (e.isBoss ? 50 : (e.color === '#f59e0b' ? 15 : 10)) * this.activeSystem.level;
              this.awardCombatXp(killXp, true);
              this._recordCodexKill(e);
              this.spawn3DExplosion(e.pos, e.color, e.isBoss ? 45 : 22);
              this.enemies3D.splice(i, 1);
              this.checkWaveProgression();
            }

            if (p.hull <= 0) {
              this.end3DMission(false);
              return;
            }
            continue;
          }

          // Enemy Archetype Weapons: fire when player is in the enemy's front hemisphere (even if player turned 180°)
          const enemyFacingDot = newDir.x * dirToPlayer.x + newDir.y * dirToPlayer.y + newDir.z * dirToPlayer.z;
          if (e.archetype === 'sniper' && e.aiState === 'attack_pass' && enemyFacingDot > 0.55 && dist > 240 && dist < 3200) {
            e.sniperCharge = (e.sniperCharge || 0) + eDt;
            if (e.sniperCharge >= 1.35) {
              e.sniperCharge = 0;
              e.lastShot = now;
              const railSpeed = 1650 + sysLvl * 8;
              const aimDir = this.vecNorm({ x: p.pos.x - e.pos.x, y: p.pos.y - e.pos.y, z: p.pos.z - e.pos.z });
              this.lasers3D.push({
                isPlayer: false,
                pos: { x: e.pos.x, y: e.pos.y, z: e.pos.z },
                vel: { x: aimDir.x * railSpeed, y: aimDir.y * railSpeed, z: aimDir.z * railSpeed },
                dmg: Math.round(e.dmg * 1.45),
                color: '#ff2d78',
                life: 2.6
              });
            }
          } else {
            e.sniperCharge = 0;
          }

          // Weekly Black Hole Rift Passive Motherships: DO NOT FIRE, release 1 easy swarm ship every 5s until dead
          if (e.isRiftCarrier) {
            if (now - (e.lastCarrierSpawnAt || 0) >= 5000) {
              const activeSwarm = this.enemies3D.filter(en => !en.isRiftCarrier).length;
              if (activeSwarm < 12) {
                e.lastCarrierSpawnAt = now;
                this._spawnRiftSwarmShip(e.pos, 0);
              }
            }
            continue;
          }

          // Boss-Type Special Mechanics: Carrier Drone Launch & Void Juggernaut Shield Regen
          if (e.isBoss && e.bossType === 'carrier' && now - (e.lastCarrierSpawnAt || 0) > 7500) {
            const activeDrones = this.enemies3D.filter(en => !en.isBoss).length;
            if (activeDrones < 4) {
              e.lastCarrierSpawnAt = now;
              const baseHp = 85 + Math.pow(sysLvl, 1.54) * 14.5;
              const baseDmg = 13 + Math.pow(sysLvl, 1.36) * 2.35;
              const toSpawn = Math.min(2, 4 - activeDrones);
              for (let dIdx = 0; dIdx < toSpawn; dIdx++) {
                const side = dIdx === 0 ? -1 : 1;
                const dPos = {
                  x: e.pos.x + p.right.x * (side * (e.radius + 45)),
                  y: e.pos.y + p.up.y * (side * 30),
                  z: e.pos.z + p.right.z * (side * (e.radius + 45))
                };
                this.enemies3D.push({
                  id: `carrier_drone_${now}_${dIdx}`,
                  name: '⚡ Carrier Drone',
                  archetype: 'swarm',
                  bossType: null,
                  isBoss: false,
                  isSingularityBoss: false,
                  pos: dPos,
                  vel: { x: dirToPlayer.x * 200, y: dirToPlayer.y * 200, z: dirToPlayer.z * 200 },
                  hp: Math.round(baseHp * 0.28),
                  maxHp: Math.round(baseHp * 0.28),
                  enemyShield: 0,
                  maxEnemyShield: 0,
                  sniperCharge: 0,
                  lastMissileAt: now,
                  lastHitAt: now,
                  dmg: Math.round(baseDmg * 0.38),
                  speed: 205 + Math.min(50, sysLvl),
                  curSpeed: 205,
                  radius: 28,
                  color: '#34d399',
                  aiState: 'attack_pass',
                  aiTimer: 0,
                  flankSide: side,
                  flankUp: side * 140,
                  reengageDist: 2350,
                  lastShot: now + 900
                });
                this.spawn3DExplosion(dPos, '#34d399', 8);
              }
              this.showToast('🚀 CARRIER LAUNCHED DRONE ESCORTS!');
            }
          }
          if (e.isBoss && e.bossType === 'juggernaut' && e.maxEnemyShield > 0 && e.enemyShield < e.maxEnemyShield && now - (e.lastHitAt || 0) > 2500) {
            e.enemyShield = Math.min(e.maxEnemyShield, e.enemyShield + e.maxEnemyShield * 0.04 * dt);
          }

          // Command Boss Telegraphed Plasma Nova (1.7s charge -> 5-bolt radial fan, evadable with Barrel Roll!)
          if (e.isBoss && (sysLvl >= 10 || e.bossType === 'siege')) {
            const novaCd = e.bossType === 'siege'
              ? (this.bossPhase2Triggered ? 4800 : 6400)
              : (this.bossPhase2Triggered ? 7800 : 10200);
            if ((e.bossNovaCharge || 0) > 0) {
              e.bossNovaCharge += dt;
              if (e.bossNovaCharge >= 1.7) {
                e.bossNovaCharge = 0;
                e.lastNovaAt = now;
                const novaSpeed = 880 + sysLvl * 5;
                const aimDir = this.vecNorm({
                  x: p.pos.x - e.pos.x,
                  y: p.pos.y - e.pos.y,
                  z: p.pos.z - e.pos.z
                });
                [-0.24, -0.12, 0, 0.12, 0.24].forEach((ang) => {
                  const shotDir = ang === 0 ? aimDir : this.rotateBasis(aimDir, p.up, ang);
                  this.lasers3D.push({
                    isPlayer: false,
                    pos: { x: e.pos.x, y: e.pos.y, z: e.pos.z },
                    vel: { x: shotDir.x * novaSpeed, y: shotDir.y * novaSpeed, z: shotDir.z * novaSpeed },
                    dmg: Math.round(e.dmg * 0.85),
                    color: '#ffd700',
                    life: 3.0
                  });
                });
                this.spawn3DExplosion(e.pos, '#c084fc', 14);
                this.playCombatSfx('missile');
              }
            } else if (e.aiState === 'attack_pass' && enemyFacingDot > 0.45 && dist > 200 && dist < 2600 && now - (e.lastNovaAt || 0) > novaCd) {
              e.bossNovaCharge = 0.01;
              this.showToast('⚡ BOSS CHARGING PLASMA NOVA — ROLL [SHIFT / 🌀]!');
            }
          }

          // Missile Gunship & Command Boss launch Homing Missiles (Roll to evade!)
          const missileCd = e.isBoss ? (this.bossPhase2Triggered ? 5200 : 7400) : 7200;
          if ((e.archetype === 'missile' || e.isBoss) && e.aiState === 'attack_pass' && enemyFacingDot > 0.45 && dist > 300 && dist < 2700 && now - (e.lastMissileAt || 0) > missileCd) {
            e.lastMissileAt = now;
            this.launchEnemyHomingMissile(e);
          }

          const fireCd = e.isBoss
            ? Math.max(620, 920 - sysLvl * 6)
            : Math.max(850, 1400 - sysLvl * 10);
          if (e.archetype !== 'sniper' && e.aiState === 'attack_pass' && enemyFacingDot > 0.5 && dist > 180 && dist < 2450 && now - e.lastShot > fireCd) {
            e.lastShot = now;
            const boltSpeed = 980 + sysLvl * 6;
            const leadTime = Math.min(1.1, dist / boltSpeed) * 0.35;
            const aimTarget = {
              x: p.pos.x + p.vel.x * leadTime,
              y: p.pos.y + p.vel.y * leadTime,
              z: p.pos.z + p.vel.z * leadTime
            };
            const leadDir = this.vecNorm({
              x: aimTarget.x - e.pos.x,
              y: aimTarget.y - e.pos.y,
              z: aimTarget.z - e.pos.z
            });
            const spreadOffsets = e.isSingularityBoss
              ? [-0.19, -0.095, 0, 0.095, 0.19]
              : (e.isBoss ? [-0.12, 0, 0.12] : [0]);
            for (const ang of spreadOffsets) {
              const shotDir = ang === 0 ? leadDir : this.rotateBasis(leadDir, p.up, ang);
              this.lasers3D.push({
                isPlayer: false,
                pos: { x: e.pos.x, y: e.pos.y, z: e.pos.z },
                vel: {
                  x: shotDir.x * boltSpeed,
                  y: shotDir.y * boltSpeed,
                  z: shotDir.z * boltSpeed
                },
                dmg: e.isBoss && ang !== 0 ? Math.round(e.dmg * 0.55) : e.dmg,
                color: e.isSingularityBoss ? (ang === 0 ? '#ffd700' : '#00f0ff') : (e.isBoss ? '#c084fc' : '#ff0055'),
                life: 2.8
              });
            }
          }
        }

        // Decay active 3D power-up timers
        if ((this.overchargeTimer || 0) > 0) this.overchargeTimer = Math.max(0, this.overchargeTimer - dt);
        if ((this.warpSlowTimer || 0) > 0) this.warpSlowTimer = Math.max(0, this.warpSlowTimer - dt);

        // 6. Update 3D Lasers & Hit Detection
        for (let i = this.lasers3D.length - 1; i >= 0; i--) {
          const l = this.lasers3D[i];
          const lDt = (!l.isPlayer && (this.warpSlowTimer || 0) > 0) ? dt * 0.48 : dt;
          l.pos.x += l.vel.x * lDt;
          l.pos.y += l.vel.y * lDt;
          l.pos.z += l.vel.z * lDt;
          l.life -= dt;

          if (l.life <= 0) {
            this.lasers3D.splice(i, 1);
            continue;
          }

          if (l.isPlayer) {
            // Check collision against 3D enemies
            let hit = false;
            for (let j = this.enemies3D.length - 1; j >= 0; j--) {
              const e = this.enemies3D[j];
              const d = Math.hypot(l.pos.x - e.pos.x, l.pos.y - e.pos.y, l.pos.z - e.pos.z);
              if (d <= e.radius + 18) {
                const isCrit = Math.random() < 0.12;
                const dealt = isCrit ? Math.round(l.dmg * 1.5) : l.dmg;
                const killed = this.applyDamageToEnemy3D(e, dealt, false);
                hit = true;
                this.hitmarker = { time: now, isCrit, isKill: killed };
                this.spawn3DExplosion(l.pos, isCrit ? '#ffd700' : l.color, isCrit ? 9 : 6);
                if (isCrit && !killed) {
                  this.spawnDamagePopup3D(e.pos, `⚡${Math.round(dealt)}`, '#ffd700', false);
                }
                if (killed) {
                  const killXp = (e.isBoss ? 50 : (e.color === '#f59e0b' ? 15 : 10)) * this.activeSystem.level;
                  this.awardCombatXp(killXp, true);
                  this._recordCodexKill(e);
                  this.spawn3DExplosion(e.pos, e.color, e.isBoss ? 45 : 22);
                  this.spawnDamagePopup3D(e.pos, e.isBoss ? '👑 BOSS DOWN!' : '💥 KILL!', '#00ff88', true);
                  this.screenShake = Math.max(this.screenShake || 0, e.isBoss ? 14 : 6);
                  this.playCombatSfx(e.isBoss ? 'boss_explosion' : 'explosion');
                  if (!e.isBoss) this.spawnPowerup3D(e.pos, false);
                  this.enemies3D.splice(j, 1);
                  this.checkWaveProgression();
                } else {
                  this.playCombatSfx(isCrit ? 'crit' : 'hit');
                }
                break;
              }
            }
            // Check player laser hits against destructible Sector Asteroids
            if (!hit && this.asteroids3D && this.asteroids3D.length > 0) {
              for (let a = this.asteroids3D.length - 1; a >= 0; a--) {
                const ast = this.asteroids3D[a];
                if (Math.hypot(l.pos.x - ast.pos.x, l.pos.y - ast.pos.y, l.pos.z - ast.pos.z) <= ast.radius + 16) {
                  ast.hp -= l.dmg;
                  hit = true;
                  this.spawn3DExplosion(l.pos, ast.crystal ? '#00f0ff' : '#94a3b8', 5);
                  if (ast.hp <= 0) {
                    this.missionAsteroidsDestroyed = (this.missionAsteroidsDestroyed || 0) + 1;
                    this.spawn3DExplosion(ast.pos, ast.crystal ? '#38bdf8' : '#f59e0b', 18);
                    this.spawnDamagePopup3D(ast.pos, '+0.1 PGT', '#ffd700', false);
                    if (Math.random() < 0.16) this.spawnPowerup3D(ast.pos, true);
                    this.asteroids3D.splice(a, 1);
                  }
                  break;
                }
              }
            }
            if (hit) this.lasers3D.splice(i, 1);
          } else {
            // Asteroids physically block enemy lasers (use rocks as cover in Asteroid Belt!)
            let blockedByRock = false;
            if (this.asteroids3D && this.asteroids3D.length > 0) {
              for (let a = this.asteroids3D.length - 1; a >= 0; a--) {
                const ast = this.asteroids3D[a];
                if (Math.hypot(l.pos.x - ast.pos.x, l.pos.y - ast.pos.y, l.pos.z - ast.pos.z) <= ast.radius + 14) {
                  this.spawn3DExplosion(l.pos, '#94a3b8', 4);
                  this.lasers3D.splice(i, 1);
                  blockedByRock = true;
                  break;
                }
              }
            }
            if (blockedByRock) continue;

            // Check collision against Player Ship (Evaded during Barrel Roll)
            if (p.evadeTimer > 0) continue;
            const dPlayer = Math.hypot(l.pos.x - p.pos.x, l.pos.y - p.pos.y, l.pos.z - p.pos.z);
            if (dPlayer <= 44) {
              p.lastHitTime = now;
              if (p.shield >= l.dmg) {
                p.shield -= l.dmg;
                this.shieldHitFlash = Math.max(this.shieldHitFlash || 0, 0.28);
                this.screenShake = Math.max(this.screenShake || 0, 5);
                this.playCombatSfx('shield_hit');
              } else {
                const rem = l.dmg - p.shield;
                p.shield = 0;
                p.hull = Math.max(0, p.hull - rem);
                this.hullHitFlash = Math.max(this.hullHitFlash || 0, 0.42);
                this.screenShake = Math.max(this.screenShake || 0, 8.5);
                this.playCombatSfx('hull_hit');
              }
              this.lasers3D.splice(i, 1);
              if (p.hull <= 0) {
                this.end3DMission(false);
                return;
              }
            }
          }
        }

        // 6b. Update Auto-Lock Homing Missiles
        for (let i = this.missiles3D.length - 1; i >= 0; i--) {
          const m = this.missiles3D[i];
          m.life -= dt;
          if (m.life <= 0) {
            this.missiles3D.splice(i, 1);
            continue;
          }

          // Track locked target (re-acquire only an alive enemy ahead of the missile if original target died)
          let target = this.enemies3D.find(e => e.id === m.targetId);
          if (!target && this.enemies3D.length > 0) {
            const curDir = this.vecNorm(m.vel);
            let bestAhead = null;
            let bestAheadDist = Infinity;
            for (const cand of this.enemies3D) {
              const dx = cand.pos.x - m.pos.x;
              const dy = cand.pos.y - m.pos.y;
              const dz = cand.pos.z - m.pos.z;
              const d = Math.hypot(dx, dy, dz) || 1;
              const dot = (dx * curDir.x + dy * curDir.y + dz * curDir.z) / d;
              if (dot > 0.25 && d < bestAheadDist) {
                bestAheadDist = d;
                bestAhead = cand;
              }
            }
            if (bestAhead) {
              target = bestAhead;
              m.targetId = bestAhead.id;
            }
          }

          if (target) {
            const toT = {
              x: target.pos.x - m.pos.x,
              y: target.pos.y - m.pos.y,
              z: target.pos.z - m.pos.z
            };
            const distToT = Math.hypot(toT.x, toT.y, toT.z) || 1;
            const desiredDir = { x: toT.x / distToT, y: toT.y / distToT, z: toT.z / distToT };
            const curDir = this.vecNorm(m.vel);
            const steer = Math.min(1, dt * 8.5);
            const newDir = this.vecNorm({
              x: curDir.x + (desiredDir.x - curDir.x) * steer,
              y: curDir.y + (desiredDir.y - curDir.y) * steer,
              z: curDir.z + (desiredDir.z - curDir.z) * steer
            });
            m.vel.x = newDir.x * m.speed;
            m.vel.y = newDir.y * m.speed;
            m.vel.z = newDir.z * m.speed;
          }

          m.trail.push({ x: m.pos.x, y: m.pos.y, z: m.pos.z });
          if (m.trail.length > 22) m.trail.shift();

          m.pos.x += m.vel.x * dt;
          m.pos.y += m.vel.y * dt;
          m.pos.z += m.vel.z * dt;

          // Check Impact
          let detonated = false;
          for (let j = this.enemies3D.length - 1; j >= 0; j--) {
            const e = this.enemies3D[j];
            const d = Math.hypot(m.pos.x - e.pos.x, m.pos.y - e.pos.y, m.pos.z - e.pos.z);
            if (d <= e.radius + 38) {
              const killed = this.applyDamageToEnemy3D(e, m.dmg, true);
              detonated = true;
              this.hitmarker = { time: now, isCrit: true, isKill: killed };
              this.screenShake = Math.max(this.screenShake || 0, (killed && e.isBoss) ? 16 : 9);
              this.playCombatSfx((killed && e.isBoss) ? 'boss_explosion' : 'explosion');
              this.spawnDamagePopup3D(e.pos, `🚀 -${m.dmg.toLocaleString()}`, '#ffd700', true);
              this.spawn3DExplosion(e.pos, '#ffd700', 28);
              this.spawn3DExplosion(e.pos, e.color, killed ? (e.isBoss ? 55 : 32) : 14);
              this.missileCamImpact = {
                time: now,
                targetName: e.name,
                killed,
                dmg: m.dmg
              };
              if (killed) {
                const killXp = (e.isBoss ? 50 : (e.color === '#f59e0b' ? 15 : 10)) * this.activeSystem.level;
                this.awardCombatXp(killXp, true);
                this._recordCodexKill(e);
                if (!e.isBoss) this.spawnPowerup3D(e.pos, false);
                this.enemies3D.splice(j, 1);
                this.checkWaveProgression();
              }
              break;
            }
          }
          if (detonated) {
            this.missiles3D.splice(i, 1);
          }
        }

        // 6c. Update Incoming Enemy Homing Missiles (Roll to Evade!)
        if (this.enemyMissiles3D && this.enemyMissiles3D.length > 0) {
          const emDt = (this.warpSlowTimer || 0) > 0 ? dt * 0.48 : dt;
          for (let i = this.enemyMissiles3D.length - 1; i >= 0; i--) {
            const em = this.enemyMissiles3D[i];
            em.life -= dt;
            if (em.life <= 0) {
              this.enemyMissiles3D.splice(i, 1);
              continue;
            }
            const toP = { x: p.pos.x - em.pos.x, y: p.pos.y - em.pos.y, z: p.pos.z - em.pos.z };
            const distP = Math.hypot(toP.x, toP.y, toP.z) || 1;
            const des = { x: toP.x / distP, y: toP.y / distP, z: toP.z / distP };
            const cur = this.vecNorm(em.vel);
            const steer = Math.min(1, emDt * 3.4);
            const nd = this.vecNorm({
              x: cur.x + (des.x - cur.x) * steer,
              y: cur.y + (des.y - cur.y) * steer,
              z: cur.z + (des.z - cur.z) * steer
            });
            em.vel.x = nd.x * em.speed;
            em.vel.y = nd.y * em.speed;
            em.vel.z = nd.z * em.speed;
            em.trail.push({ x: em.pos.x, y: em.pos.y, z: em.pos.z });
            if (em.trail.length > 16) em.trail.shift();
            em.pos.x += em.vel.x * emDt;
            em.pos.y += em.vel.y * emDt;
            em.pos.z += em.vel.z * emDt;

            if (distP <= 68) {
              if (p.evadeTimer > 0) {
                this.spawn3DExplosion(em.pos, '#00f0ff', 14);
                this.enemyMissiles3D.splice(i, 1);
                continue;
              }
              p.lastHitTime = now;
              if (p.shield >= em.dmg) {
                p.shield -= em.dmg;
                this.shieldHitFlash = Math.max(this.shieldHitFlash || 0, 0.45);
                this.playCombatSfx('shield_hit');
              } else {
                const rem = em.dmg - p.shield;
                p.shield = 0;
                p.hull = Math.max(0, p.hull - rem);
                this.hullHitFlash = Math.max(this.hullHitFlash || 0, 0.65);
                this.playCombatSfx('hull_hit');
              }
              this.screenShake = Math.max(this.screenShake || 0, 14);
              this.spawn3DExplosion(em.pos, '#ff0055', 24);
              this.showToast(`💥 HIT BY ENEMY MISSILE! (-${em.dmg.toLocaleString()} DMG — Roll to evade!)`);
              this.enemyMissiles3D.splice(i, 1);
              if (p.hull <= 0) {
                this.end3DMission(false);
                return;
              }
            }
          }
        }

        // 6d. Update Sector Asteroids (Drift + 360-Degree Dynamic Wrap + Ship Collision)
        if (this.asteroids3D && this.asteroids3D.length > 0) {
          let aheadCount = 0;
          for (let i = this.asteroids3D.length - 1; i >= 0; i--) {
            const ast = this.asteroids3D[i];
            ast.pos.x += ast.vel.x * dt;
            ast.pos.y += ast.vel.y * dt;
            ast.pos.z += ast.vel.z * dt;
            ast.rot += ast.rotSpd * dt;
            const dx = ast.pos.x - p.pos.x;
            const dy = ast.pos.y - p.pos.y;
            const dz = ast.pos.z - p.pos.z;
            const dP = Math.hypot(dx, dy, dz);
            const fwdDot = dx * p.forward.x + dy * p.forward.y + dz * p.forward.z;
            if (fwdDot > 200 && dP < 2900) aheadCount++;

            if (dP > 3100) {
              // Wrap far asteroids smoothly into the player's current heading cone
              const dist = 1900 + Math.random() * 950;
              const ox = (Math.random() - 0.5) * 2200;
              const oy = (Math.random() - 0.5) * 1400;
              ast.pos.x = p.pos.x + p.forward.x * dist + p.right.x * ox + p.up.x * oy;
              ast.pos.y = p.pos.y + p.forward.y * dist + p.right.y * ox + p.up.y * oy;
              ast.pos.z = p.pos.z + p.forward.z * dist + p.right.z * ox + p.up.z * oy;
              ast.hp = ast.maxHp;
            } else if (p.evadeTimer <= 0 && dP <= ast.radius + 54) {
              const dmg = Math.round(p.maxShield * 0.50);
              p.lastHitTime = now;
              if (p.shield >= dmg) {
                p.shield -= dmg;
                this.shieldHitFlash = Math.max(this.shieldHitFlash || 0, 0.55);
              } else {
                p.hull = Math.max(0, p.hull - (dmg - p.shield));
                p.shield = 0;
                this.hullHitFlash = Math.max(this.hullHitFlash || 0, 0.70);
              }
              this.screenShake = Math.max(this.screenShake || 0, 14);
              this.spawn3DExplosion(ast.pos, '#f59e0b', 24);
              this.showToast('🪨 ASTEROID IMPACT! (-50% Shield — Roll [SHIFT] to evade!)');
              this.asteroids3D.splice(i, 1);
              if (p.hull <= 0) { this.end3DMission(false); return; }
            }
          }
          // When player turns into an empty direction, recycle far-behind rocks ahead so the field never vanishes
          if (aheadCount < 5) {
            for (const ast of this.asteroids3D) {
              const dx = ast.pos.x - p.pos.x;
              const dy = ast.pos.y - p.pos.y;
              const dz = ast.pos.z - p.pos.z;
              const fwdDot = dx * p.forward.x + dy * p.forward.y + dz * p.forward.z;
              if (fwdDot < -600) {
                const dist = 1650 + Math.random() * 1100;
                const ox = (Math.random() - 0.5) * 2100;
                const oy = (Math.random() - 0.5) * 1350;
                ast.pos.x = p.pos.x + p.forward.x * dist + p.right.x * ox + p.up.x * oy;
                ast.pos.y = p.pos.y + p.forward.y * dist + p.right.y * ox + p.up.y * oy;
                ast.pos.z = p.pos.z + p.forward.z * dist + p.right.z * ox + p.up.z * oy;
                ast.hp = ast.maxHp;
                aheadCount++;
                if (aheadCount >= 7) break;
              }
            }
          }
        }

        // 6e. Update 3D Power-Up Orbs (Magnet Pull + Collect!)
        if (this.powerups3D && this.powerups3D.length > 0) {
          for (let i = this.powerups3D.length - 1; i >= 0; i--) {
            const pu = this.powerups3D[i];
            pu.life -= dt;
            if (pu.life <= 0) {
              this.powerups3D.splice(i, 1);
              continue;
            }
            const dx = p.pos.x - pu.pos.x;
            const dy = p.pos.y - pu.pos.y;
            const dz = p.pos.z - pu.pos.z;
            const dist = Math.hypot(dx, dy, dz) || 1;
            if (dist < 460) {
              const pull = 520 * dt;
              pu.pos.x += (dx / dist) * pull;
              pu.pos.y += (dy / dist) * pull;
              pu.pos.z += (dz / dist) * pull;
            }
            if (dist < 165) {
              if (pu.kind === 'overcharge') {
                this.overchargeTimer = 8.0;
                this.showToast('⚡ OVERCHARGE (8s): Rapid-Fire +35% Turret Damage!');
              } else if (pu.kind === 'shield') {
                p.shield = Math.min(p.maxShield, p.shield + Math.round(p.maxShield * 0.35));
                p.hull = Math.min(p.maxHull, p.hull + Math.round(p.maxHull * 0.15));
                this.showToast('🛡️ SHIELD CELL: +35% Shield & +15% Hull Restored!');
              } else if (pu.kind === 'missile') {
                this.lastMissileTime = 0;
                this.showToast('🚀 MISSILE RELOAD: Homing Missile READY!');
              } else if (pu.kind === 'warpslow') {
                this.warpSlowTimer = 5.0;
                this.showToast('⏱️ WARP SLOW (5s): Hostiles slowed to 48%!');
              }
              this.playCombatSfx('crit');
              this.spawn3DExplosion(pu.pos, pu.color, 14);
              this.powerups3D.splice(i, 1);
            }
          }
        }

        // 7. Update 3D Particle Explosions & Damage Popups
        for (let i = this.explosions3D.length - 1; i >= 0; i--) {
          const ex = this.explosions3D[i];
          ex.pos.x += ex.vel.x * dt;
          ex.pos.y += ex.vel.y * dt;
          ex.pos.z += ex.vel.z * dt;
          ex.life -= dt * 1.4;
          if (ex.life <= 0) this.explosions3D.splice(i, 1);
        }
        if (this.damagePopups3D) {
          for (let i = this.damagePopups3D.length - 1; i >= 0; i--) {
            const dp = this.damagePopups3D[i];
            dp.pos.y += 85 * dt;
            dp.life -= dt;
            if (dp.life <= 0) this.damagePopups3D.splice(i, 1);
          }
        }

        this.update3DHUD();
      }

      spawn3DExplosion(pos, color, count = 18) {
        for (let i = 0; i < count; i++) {
          this.explosions3D.push({
            pos: { x: pos.x, y: pos.y, z: pos.z },
            vel: {
              x: (Math.random() - 0.5) * 420,
              y: (Math.random() - 0.5) * 420,
              z: (Math.random() - 0.5) * 420
            },
            color,
            life: 1.0
          });
        }
      }

      checkWaveProgression() {
        if (this.isWeeklyRiftMission) {
          const aliveCarriers = this.enemies3D.filter(en => en.isRiftCarrier).length;
          const destroyedNow = Math.max(0, (this.riftTotalCarriers || 2) - aliveCarriers);
          if (destroyedNow > (this.riftCarriersDestroyed || 0)) {
            this.riftCarriersDestroyed = destroyedNow;
            if (aliveCarriers > 0) {
              this.showToast(`💥 RIFT MOTHERSHIP DESTROYED (${destroyedNow}/${this.riftTotalCarriers})! ${aliveCarriers} remaining!`);
            }
          }
          if (aliveCarriers === 0) {
            for (const sw of this.enemies3D) {
              this.spawn3DExplosion(sw.pos, sw.color || '#a855f7', 12);
            }
            this.enemies3D = [];
            this.end3DMission(true);
          }
          return;
        }
        if (this.enemies3D.length > 0 || (this.waveSpawnQueue && this.waveSpawnQueue.length > 0)) return;
        if (this.combatWave < this.combatMaxWaves) {
          const nextWave = this.combatWave + 1;
          if (nextWave === 3) {
            this.playCombatSfx('boss_warp');
            this.screenShake = Math.max(this.screenShake || 0, 8);
          }
          this.showToast(nextWave === 3 ? '🚨 WARNING: SOLAR SYSTEM COMMAND BOSS WARPING IN!' : `⚡ Wave ${this.combatWave} Cleared! Enemy Reinforcements Jumping In!`);
          this.spawnCombatWave(nextWave);
        } else {
          this.end3DMission(true);
        }
      }

      async end3DMission(victory) {
        this.combatEnded = true;
        this.playCombatSfx(victory ? 'victory' : 'defeat');
        const sys = this.activeSystem;
        const modal = document.getElementById('mission-modal');
        modal.style.display = 'flex';

        // Weekly Black Hole Rift Mission Settlement
        if (this.isWeeklyRiftMission) {
          const bh = this.weeklyBlackHole || this.generateWeeklyBlackHole();
          const durationSec = Math.max(1, Math.round((performance.now() - (this.missionStartTime || performance.now())) / 1000));
          const carriersDown = victory ? (this.riftTotalCarriers || bh.carrierCount || 2) : (this.riftCarriersDestroyed || 0);
          document.getElementById('modal-icon').innerText = victory ? '🌀' : '💥';
          document.getElementById('modal-title').innerText = victory ? 'WEEKLY BLACK HOLE COLLAPSED!' : 'RIFT SORTIE FAILED';
          document.getElementById('modal-title').style.color = victory ? '#00ff88' : '#ff4d88';
          document.getElementById('modal-desc').innerText = victory
            ? `You destroyed all ${carriersDown} Rift Motherships inside ${bh.name} (${bh.weekKey})! Verifying rewards...`
            : `Your ship was overwhelmed in ${bh.name}. Destroyed ${carriersDown}/${this.riftTotalCarriers || bh.carrierCount} Motherships & ${this.missionKills || 0} swarm ships.`;

          const lootEl = document.getElementById('modal-loot');
          lootEl.innerHTML = '⏳ Verifying Weekly Rift rewards with server...';
          const { sb, pid } = this._getSupabaseAndPlayerId();
          if (sb && pid) {
            try {
              const { data: res, error } = await sb.rpc('complete_polyspace_weekly_rift', {
                p_player_id: pid,
                p_victory: !!victory,
                p_kills: Math.max(0, this.missionKills || 0),
                p_carriers_destroyed: carriersDown,
                p_duration_sec: durationSec
              });
              if (!error && res && res.success) {
                const parts = [];
                if (res.is_first_weekly_clear) {
                  parts.push(`🌀 <strong>WEEKLY FIRST CLEAR BOUNTY:</strong> <span style="color:#ffd700;">+${Number(res.weekly_bounty_pgt || 500).toLocaleString()} PGT</span> &amp; <span style="color:#38bdf8;">+${Number(res.weekly_bounty_iron || 100000).toLocaleString()} Iron</span>`);
                } else if (victory) {
                  parts.push(`✓ Weekly Bounty already claimed for ${res.week_key || bh.weekKey}`);
                }
                if (Number(res.kill_pgt || 0) > 0) parts.push(`💰 Kill Payout: <strong style="color:#00ff88;">+${Number(res.kill_pgt).toFixed(2)} PGT</strong>`);
                if (Number(res.xp_gained || 0) > 0) parts.push(`⭐ Combat XP: <strong style="color:#c084fc;">+${Number(res.xp_gained).toLocaleString()} XP</strong>`);
                lootEl.innerHTML = parts.length ? parts.join('<br/>') : 'Combat logged (Daily mission cap reached or 0 kills).';

                // Sync local state
                if (window.appState && res.new_balance !== undefined && res.new_balance !== null) {
                  window.appState.update({ balancePgt: Number(res.new_balance) });
                }
                const ps = (window.polySpace && window.polySpace.state) || (window.appState && window.appState.state && window.appState.state.spaceState);
                if (ps) {
                  if (res.new_iron !== undefined && res.new_iron !== null) ps.iron = Number(res.new_iron);
                  if (res.is_first_weekly_clear) {
                    ps.weeklyRiftClearedWeek = res.week_key || bh.weekKey;
                    ps.weeklyRiftClears = Number(res.weekly_rift_clears || (ps.weeklyRiftClears || 0) + 1);
                  }
                  if (window.polySpace && typeof window.polySpace.updateUI === 'function') window.polySpace.updateUI();
                }
                if (res.is_first_weekly_clear && typeof this.broadcastGalaxyActivity === 'function') {
                  const _pilotName = (window.appState && window.appState.state && window.appState.state.username) || 'Ace Pilot';
                  this.broadcastGalaxyActivity('weekly_rift', `🌀 ${_pilotName} collapsed Weekly Black Hole "${bh.name}" (+500 PGT & +100k Iron)!`, { x: bh.x, y: bh.y }, '#a855f7');
                }
              } else {
                lootEl.textContent = res?.error || error?.message || 'Could not verify rewards.';
                lootEl.style.color = '#fda4af';
              }
            } catch (err) {
              lootEl.textContent = err?.message || 'Network error while verifying rewards.';
              lootEl.style.color = '#fda4af';
            }
          } else {
            lootEl.innerHTML = 'Sign in to claim the Weekly Rift Bounty (500 PGT + 100,000 Iron) & Combat XP.';
          }
          return;
        }

        if (victory) {
          const alreadyCleared = this.clearedSystems.has(sys.id);
          this.clearedSystems.add(sys.id);
          document.getElementById('modal-icon').innerText = sys.id === 50 ? '👑' : '🏆';
          document.getElementById('modal-title').innerText = alreadyCleared
            ? `SYSTEM #${sys.id} REPLAY CLEARED!`
            : (sys.id === 50 ? 'SYSTEM #50 CONQUERED!' : `SYSTEM #${sys.id} CLEARED!`);
          document.getElementById('modal-title').style.color = '#00ff88';
          document.getElementById('modal-desc').innerText = alreadyCleared
            ? `Great flying in ${sys.name} (Lvl ${sys.level})! Verifying combat rewards on server...`
            : `You destroyed all hostile squadrons and the Command Boss in ${sys.name} (Lvl ${sys.level})! Verifying rewards...`;

          const lootEl = document.getElementById('modal-loot');
          lootEl.innerHTML = '⏳ Verifying mission rewards with Polygon Gaming server...';

          const { sb, pid } = this._getSupabaseAndPlayerId();
          const killsToReport = Math.max(1, Math.min(10, this.missionKills || 10));
          const asteroidsToReport = Math.max(0, Math.min(30, this.missionAsteroidsDestroyed || 0));

          if (sb && pid && this.activeMissionSessionId) {
            try {
              const { data: res, error } = await sb.rpc('complete_polyspace_solar_mission', {
                p_player_id: pid,
                p_session_id: this.activeMissionSessionId,
                p_system_id: sys.id,
                p_kills: killsToReport,
                p_victory: true,
                p_asteroids: asteroidsToReport
              });
              this.activeMissionSessionId = null;

              if (!error && res && res.success) {
                if (Array.isArray(res.cleared_systems)) {
                  this.clearedSystems = new Set(res.cleared_systems.map(Number));
                }
                this.dailyMissionsCount = Number(res.daily_missions_count || 0);
                this.dailyMissionsMax = Number(res.daily_missions_max || 20);
                this.combatXpAllTime = Number(res.combat_xp_total || this.combatXpAllTime);
                this.combatXpWeekly = Number(res.combat_xp_weekly || this.combatXpWeekly);
                this.totalKills = Number(res.kills_total || this.totalKills);

                // Sync authoritative balance & space_state back into appState & PolySpace
                if (window.appState && typeof window.appState.update === 'function') {
                  const patch = {};
                  if (res.new_balance !== undefined && res.new_balance !== null) {
                    patch.balancePgt = parseFloat(parseFloat(res.new_balance).toFixed(2));
                  }
                  if (res.new_space_state && typeof res.new_space_state === 'object') {
                    patch.spaceState = res.new_space_state;
                  }
                  if (res.nft_awarded) {
                    const existingCrates = Array.isArray(window.appState.state?.crateNfts)
                      ? [...window.appState.state.crateNfts]
                      : [];
                    if (!existingCrates.includes('nft_singularity_conqueror')) {
                      existingCrates.push('nft_singularity_conqueror');
                    }
                    patch.crateNfts = existingCrates;
                  }
                  window.appState.update(patch);
                  if (typeof window.appState.syncUI === 'function') window.appState.syncUI();
                  if (res.nft_awarded) {
                    if (typeof window.renderNftInventory === 'function') window.renderNftInventory();
                    if (typeof window.renderNftMarketplace === 'function') window.renderNftMarketplace();
                  }
                }
                if (window.polySpace && typeof window.polySpace.syncCloudSpaceState === 'function') {
                  window.polySpace.syncCloudSpaceState(true);
                }

                const fcPgt = Number(res.first_clear_pgt || 0);
                const kPgt = Number(res.kill_pgt || 0);
                const astPgt = Number(res.asteroid_pgt || 0);
                const astCount = Number(res.asteroids || 0);
                const kRate = Number(res.kill_rate || 1);
                const rIron = Number(res.reward_iron || 0);
                const rTit = Number(res.reward_tit || 0);
                const xpGain = Number(res.xp_gained || 0);

                const parts = [];
                if (res.is_first_clear && fcPgt > 0) parts.push(`💰 +${fcPgt.toLocaleString()} PGT (First-Clear)`);
                if (kPgt > 0) parts.push(`🎯 +${kPgt.toLocaleString()} Kill PGT (${res.kills}×${kRate})`);
                else parts.push(`🎯 Daily Kill PGT cap reached (${this.dailyMissionsCount}/${this.dailyMissionsMax})`);
                if (astPgt > 0) parts.push(`🪨 +${astPgt.toFixed(1)} Asteroid PGT (${astCount}×0.1)`);
                if (rIron > 0 || rTit > 0) parts.push(`🪨 +${rIron.toLocaleString()} Iron • 💎 +${rTit.toLocaleString()} Tit`);
                parts.push(`⭐ +${xpGain.toLocaleString()} Combat XP`);
                if (res.nft_awarded) parts.push(`<br/>👑 +1 EXCLUSIVE SINGULARITY CONQUEROR NFT CREDITED!`);

                document.getElementById('modal-desc').innerText = res.is_first_clear
                  ? `Victory verified! System #${sys.id} (${sys.name}) conquered!`
                  : `Replay verified! Daily kill missions: ${this.dailyMissionsCount}/${this.dailyMissionsMax}`;
                lootEl.innerHTML = parts.join(' • ');
                const _pilotName = ((window.appState && window.appState.state && window.appState.state.username) || pid.slice(0, 8));
                const _totPgt = fcPgt + kPgt;
                const _pgtTag = _totPgt > 0 ? ` (+${_totPgt.toLocaleString()} PGT)` : '';
                if (res.nft_awarded) {
                  this.broadcastGalaxyActivity('mission_nft', `👑 ${_pilotName} conquered System #${sys.id} (${sys.name}) & won SINGULARITY CONQUEROR NFT!`, { x: sys.x, y: sys.y }, '#ffd700');
                } else if (res.is_first_clear) {
                  this.broadcastGalaxyActivity('mission_clear', `⚔️ ${_pilotName} conquered System #${sys.id} ${sys.name}${_pgtTag}`, { x: sys.x, y: sys.y }, '#c084fc');
                }
                if (window.polySpace && typeof window.polySpace.renderStarterChecklist === 'function') {
                  window.polySpace.renderStarterChecklist();
                }
                return;
              } else {
                const errMsg = (res && res.error) || (error && error.message) || 'Verification failed.';
                document.getElementById('modal-desc').innerText = `System #${sys.id} cleared, but server verification returned an error.`;
                lootEl.innerText = `⚠️ ${errMsg}`;
                return;
              }
            } catch (e) {
              console.warn('[PolySpaceGalaxy] complete_polyspace_solar_mission exception:', e);
              lootEl.innerHTML = '⚠️ Network error verifying rewards. Please try again.';
              return;
            }
          }

          // Fallback display if offline/disconnected
          const killRate = sys.level >= 26 ? 2 : 1;
          const killPgt = killsToReport * killRate;
          lootEl.innerHTML = alreadyCleared
            ? `✅ Replay Clear (Offline) • +${killPgt.toLocaleString()} PGT preview`
            : `💰 +${sys.rewardPgt.toLocaleString()} PGT preview (Connect account to claim on-chain/DB rewards)`;
        } else {
          const killsToReport = Math.max(0, Math.min(10, this.missionKills || 0));
          const asteroidsToReport = Math.max(0, Math.min(30, this.missionAsteroidsDestroyed || 0));
          const sessionId = this.activeMissionSessionId;
          this.activeMissionSessionId = null;

          document.getElementById('modal-icon').innerText = '💥';
          document.getElementById('modal-title').innerText = 'SHIP DESTROYED!';
          document.getElementById('modal-title').style.color = '#ff0055';
          document.getElementById('modal-desc').innerText =
            `System #${sys.id} (Lvl ${sys.level}) firepower overwhelmed your shields! Upgrade your Quantum Shield & Plasma Turrets closer to Level ${sys.level} and try again.`;
          const lootEl = document.getElementById('modal-loot');

          const { sb, pid } = this._getSupabaseAndPlayerId();
          let salvageErr = '';
          if (sb && pid && sessionId && (killsToReport > 0 || asteroidsToReport > 0)) {
            lootEl.innerHTML = '⏳ Salvaging PGT from destroyed ships &amp; asteroids...';
            try {
              const { data: res, error } = await sb.rpc('complete_polyspace_solar_mission', {
                p_player_id: pid,
                p_session_id: sessionId,
                p_system_id: sys.id,
                p_kills: killsToReport,
                p_victory: false,
                p_asteroids: asteroidsToReport
              });
              if (!error && res && res.success) {
                this.dailyMissionsCount = Number(res.daily_missions_count || this.dailyMissionsCount || 0);
                this.dailyMissionsMax = Number(res.daily_missions_max || 20);
                this.combatXpAllTime = Number(res.combat_xp_total || this.combatXpAllTime || 0);
                this.combatXpWeekly = Number(res.combat_xp_weekly || this.combatXpWeekly || 0);
                this.totalKills = Number(res.kills_total || this.totalKills || 0);
                if (window.appState && typeof window.appState.update === 'function' && res.new_balance !== undefined && res.new_balance !== null) {
                  window.appState.update({ balancePgt: parseFloat(parseFloat(res.new_balance).toFixed(2)) });
                  if (typeof window.appState.syncUI === 'function') window.appState.syncUI();
                }
                const kPgt = Number(res.kill_pgt || 0);
                const astPgt = Number(res.asteroid_pgt || 0);
                const totSalvaged = Number(res.total_pgt || 0);
                const xpGain = Number(res.xp_gained || 0);
                const parts = [];
                if (totSalvaged > 0) parts.push(`💰 +${totSalvaged.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })} PGT Salvaged`);
                if (kPgt > 0) parts.push(`🎯 ${res.kills} Ships (+${kPgt} PGT)`);
                else if (Number(res.kills || 0) > 0) parts.push(`🎯 ${res.kills} Ships (Daily Kill cap ${this.dailyMissionsCount}/${this.dailyMissionsMax})`);
                if (astPgt > 0) parts.push(`🪨 ${res.asteroids} Asteroids (+${astPgt.toFixed(1)} PGT)`);
                if (xpGain > 0) parts.push(`⭐ +${xpGain.toLocaleString()} Combat XP`);
                lootEl.innerHTML = parts.length > 0
                  ? parts.join(' • ')
                  : '⚠️ Daily Kill cap reached — 0 PGT salvaged. Upgrade Shield &amp; Turrets!';
                return;
              }
              salvageErr = (res && res.error) || (error && error.message) || 'Salvage verification failed';
            } catch (e) {
              console.warn('[PolySpaceGalaxy] defeat salvage RPC error:', e);
              salvageErr = e && e.message ? e.message : 'Salvage network error';
            }
          } else if (sb && pid && !sessionId) {
            salvageErr = 'Mission session not initialized';
          }

          const previewAst = +(asteroidsToReport * 0.1).toFixed(1);
          if (killsToReport > 0 || previewAst > 0) {
            lootEl.innerText = (sb && pid)
              ? `⚠️ Salvaged ${killsToReport} ships & ${asteroidsToReport} asteroids (${salvageErr || 'could not credit PGT'})`
              : `⚠️ Salvaged ${killsToReport} ships & ${asteroidsToReport} asteroids (connect account to claim PGT)`;
          } else {
            lootEl.innerText = '⚠️ 0 PGT — Destroy enemy ships or asteroids to salvage PGT!';
          }
        }
      }

      update3DHUD() {
        const p = this.player3D;
        const sys = this.activeSystem;
        if (!p || !sys) return;

        if (this.isWeeklyRiftMission) {
          const bh = this.weeklyBlackHole || {};
          const aliveCarriers = this.enemies3D.filter(en => en.isRiftCarrier).length;
          const totalCarriers = this.riftTotalCarriers || bh.carrierCount || 2;
          const shieldLeftSec = this.riftShieldUntil ? Math.max(0, Math.ceil((this.riftShieldUntil - performance.now()) / 1000)) : 0;
          if (shieldLeftSec === 0 && !this.riftShieldDropAnnounced && this.riftShieldUntil) {
            this.riftShieldDropAnnounced = true;
            this.showToast('⚡ MOTHERSHIP SHIELDS DOWN — OPEN FIRE!');
          }
          document.getElementById('hud3d-system-name').innerText = `🌀 ${bh.name || 'Weekly Rift'}`;
          document.getElementById('hud3d-wave').innerText = shieldLeftSec > 0
            ? `🛡️ Shield ${shieldLeftSec}s • 🛸 ${aliveCarriers}/${totalCarriers}`
            : `🛸 Motherships ${aliveCarriers}/${totalCarriers}`;
        } else {
          document.getElementById('hud3d-system-name').innerText = `#${sys.id} ${sys.name} (Lv ${sys.level})`;
          document.getElementById('hud3d-wave').innerText =
            this.combatWave === 3 ? 'Wave 3/3 • 👑 BOSS' : `Wave ${this.combatWave}/3`;
        }
        const remHostiles = this.enemies3D.length + (this.waveSpawnQueue ? this.waveSpawnQueue.length : 0);
        document.getElementById('hud3d-enemies').innerText = `${remHostiles} Hostile${remHostiles === 1 ? '' : 's'}`;

        const elapsedSec = Math.floor((performance.now() - this.missionStartTime) / 1000);
        const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
        const secs = String(elapsedSec % 60).padStart(2, '0');
        document.getElementById('hud3d-timer').innerText = `${mins}:${secs}`;

        const salvageEl = document.getElementById('hud3d-salvage');
        if (salvageEl) {
          const kills = this.isWeeklyRiftMission ? Math.min(80, this.missionKills || 0) : Math.min(10, this.missionKills || 0);
          const asts = Math.min(30, this.missionAsteroidsDestroyed || 0);
          const killRate = this.isWeeklyRiftMission ? 1 : (sys.level >= 26 ? 2 : 1);
          const underDailyCap = (this.dailyMissionsCount || 0) < (this.dailyMissionsMax || 20);
          const livePgt = (underDailyCap ? kills * killRate : 0) + (this.isWeeklyRiftMission ? 0 : asts * 0.1);
          salvageEl.innerText = this.isWeeklyRiftMission
            ? `💥 ${kills} kills • 💰 +${livePgt.toFixed(1)} PGT`
            : `🪨 ${asts} • 💰 +${livePgt.toFixed(1)} PGT`;
        }

        const sPct = Math.max(0, Math.min(100, (p.shield / p.maxShield) * 100));
        const hPct = Math.max(0, Math.min(100, (p.hull / p.maxHull) * 100));
        document.getElementById('hud3d-shield-txt').innerText = `${Math.round(p.shield).toLocaleString()} / ${p.maxShield.toLocaleString()}`;
        document.getElementById('hud3d-shield-bar').style.width = `${sPct}%`;
        document.getElementById('hud3d-hull-txt').innerText = `${Math.round(p.hull).toLocaleString()} / ${p.maxHull.toLocaleString()}`;
        document.getElementById('hud3d-hull-bar').style.width = `${hPct}%`;

        const dmgPerShot = Math.round(18 + Math.pow(this.turretLevel, 1.55) * 1.45);
        document.getElementById('hud3d-weapon-name').innerText =
          this.turretLevel >= 25 ? '☄️ QUAD SINGULARITY TURRETS' : '☄️ TWIN PLASMA TURRETS';
        document.getElementById('hud3d-dps-txt').innerText = `${dmgPerShot} DMG/shot`;

        // Homing Missile Cooldown Indicator
        const now = performance.now();
        const elapsed = this.lastMissileTime > 0 ? (now - this.lastMissileTime) : this.missileCooldownMs;
        const pct = Math.max(0, Math.min(100, (elapsed / this.missileCooldownMs) * 100));
        const ready = pct >= 100;
        const mTxt = document.getElementById('hud3d-missile-txt');
        const mBar = document.getElementById('hud3d-missile-bar');
        const mBtn = document.getElementById('btn-fire-missile');
        if (mTxt && mBar) {
          mTxt.innerText = ready ? 'READY' : `${((this.missileCooldownMs - elapsed) / 1000).toFixed(1)}s`;
          mTxt.style.color = ready ? '#00ff88' : '#ffd700';
          mBar.style.width = `${pct}%`;
          mBar.style.background = ready
            ? 'linear-gradient(90deg, #059669, #00ff88)'
            : 'linear-gradient(90deg, #b45309, #ffd700)';
        }
        if (mBtn) {
          mBtn.disabled = !ready || this.enemies3D.length === 0;
          mBtn.style.opacity = ready ? '1' : '0.45';
        }
        const mobMLbl = document.getElementById('mobile-missile-lbl');
        const mobMBtn = document.getElementById('btn-mobile-missile');
        if (mobMLbl) {
          mobMLbl.innerText = ready ? 'READY' : `${((this.missileCooldownMs - elapsed) / 1000).toFixed(1)}s`;
          mobMLbl.style.color = ready ? '#00ff88' : '#ffd700';
        }
        if (mobMBtn) {
          mobMBtn.style.opacity = ready ? '1' : '0.48';
        }

        // Barrel Roll Evade Cooldown Indicator
        const rElapsed = this.lastRollTime > 0 ? (now - this.lastRollTime) : (this.rollCooldownMs || 4000);
        const rReady = rElapsed >= (this.rollCooldownMs || 4000);
        const rRem = Math.max(0, ((this.rollCooldownMs || 4000) - rElapsed) / 1000).toFixed(1);
        const rBtn = document.getElementById('btn-barrel-roll');
        if (rBtn) {
          rBtn.disabled = !rReady;
          rBtn.style.opacity = rReady ? '1' : '0.45';
          rBtn.innerText = rReady ? '🌀 ROLL' : `🌀 ${rRem}s`;
        }
        const mobRLbl = document.getElementById('mobile-roll-lbl');
        const mobRBtn = document.getElementById('btn-mobile-roll');
        if (mobRLbl) {
          mobRLbl.innerText = rReady ? 'ROLL' : `${rRem}s`;
          mobRLbl.style.color = rReady ? '#00f0ff' : '#94a3b8';
        }
        if (mobRBtn) {
          mobRBtn.style.opacity = rReady ? '1' : '0.48';
        }
      }

      // --------------------------------------------------------------------------
      // 5. 3D PERSPECTIVE RENDERER + 360° SPHERICAL MINI-RADAR SCOPE
      // --------------------------------------------------------------------------
      renderCombat3D() {
        const ctx = this.ctx;
        const w = this.width;
        const h = this.height;
        const shakeAmt = this.screenShake || 0;
        const shakeX = shakeAmt > 0.2 ? (Math.random() - 0.5) * shakeAmt * 2 : 0;
        const shakeY = shakeAmt > 0.2 ? (Math.random() - 0.5) * shakeAmt * 2 : 0;
        const cx = w / 2 + shakeX;
        const cy = h / 2 + shakeY;
        const fov = (this.player3D && this.player3D.evadeTimer > 0) ? 515 : 560; // Dynamic FOV stretch during Barrel Roll!

        // Sector-Themed Deep Space Backdrop
        const th = this.sectorTheme || { bgTop: '#02050d', bgBot: '#02050d', nebulaColor: 'rgba(0,240,255,0.06)', dustColor: 'rgba(0, 240, 255, 0.45)' };
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, th.bgTop);
        bgGrad.addColorStop(1, th.bgBot);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);
        const nebGrad = ctx.createRadialGradient(w * 0.65, h * 0.3, 20, w * 0.65, h * 0.3, Math.max(w, h) * 0.65);
        nebGrad.addColorStop(0, th.nebulaColor);
        nebGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = nebGrad;
        ctx.fillRect(0, 0, w, h);

        // 1. Render 3D Space Dust Streaks (gives true 6-DOF speed & turning sensation)
        ctx.strokeStyle = th.dustColor;
        ctx.lineWidth = 1.3;
        for (const d of this.spaceDust3D) {
          const loc = this.worldToShipLocal(d);
          if (loc.z > 20 && loc.z < 1500) {
            const scale = fov / loc.z;
            const sx = cx + loc.x * scale;
            const sy = cy - loc.y * scale;
            const prevScale = fov / (loc.z + 35);
            const px = cx + loc.x * prevScale;
            const py = cy - loc.y * prevScale;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(px, py);
            ctx.stroke();
          }
        }

        // 2. Render 3D Lasers
        for (const l of this.lasers3D) {
          const loc = this.worldToShipLocal(l.pos);
          if (loc.z > 15) {
            const scale = fov / loc.z;
            const sx = cx + loc.x * scale;
            const sy = cy - loc.y * scale;
            const tailWorld = {
              x: l.pos.x - l.vel.x * 0.035,
              y: l.pos.y - l.vel.y * 0.035,
              z: l.pos.z - l.vel.z * 0.035
            };
            const tailLoc = this.worldToShipLocal(tailWorld);
            if (tailLoc.z > 15) {
              const tScale = fov / tailLoc.z;
              ctx.strokeStyle = l.color;
              ctx.lineWidth = Math.max(1.5, Math.min(6, 1800 / loc.z));
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(cx + tailLoc.x * tScale, cy - tailLoc.y * tScale);
              ctx.stroke();
            }
          }
        }

        // 2b. Render Homing Missiles & Glowing Exhaust Ribbons in 3D Space
        for (const m of this.missiles3D) {
          if (m.trail.length > 1) {
            ctx.beginPath();
            let started = false;
            for (const tp of m.trail) {
              const tLoc = this.worldToShipLocal(tp);
              if (tLoc.z > 15) {
                const sc = fov / tLoc.z;
                const tx = cx + tLoc.x * sc;
                const ty = cy - tLoc.y * sc;
                if (!started) { ctx.moveTo(tx, ty); started = true; }
                else ctx.lineTo(tx, ty);
              }
            }
            if (started) {
              ctx.strokeStyle = 'rgba(255, 215, 0, 0.72)';
              ctx.lineWidth = 3;
              ctx.stroke();
            }
          }
          const mLoc = this.worldToShipLocal(m.pos);
          if (mLoc.z > 15) {
            const sc = fov / mLoc.z;
            const mx = cx + mLoc.x * sc;
            const my = cy - mLoc.y * sc;
            const mr = Math.max(3.5, 16 * sc);
            const mg = ctx.createRadialGradient(mx, my, 1, mx, my, mr * 2.2);
            mg.addColorStop(0, '#ffffff');
            mg.addColorStop(0.4, '#ffd700');
            mg.addColorStop(1, 'rgba(255, 0, 85, 0)');
            ctx.fillStyle = mg;
            ctx.beginPath();
            ctx.arc(mx, my, mr * 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 2c. Render Destructible Sector Asteroids (3D-Shaded Cratered Boulders with Mineral Veins, Depth-Sorted)
        if (this.asteroids3D && this.asteroids3D.length > 0) {
          const visAsts = [];
          for (const ast of this.asteroids3D) {
            const loc = this.worldToShipLocal(ast.pos);
            if (loc.z > 30 && loc.z < 3000) {
              visAsts.push({ ast, loc });
            }
          }
          visAsts.sort((a, b) => b.loc.z - a.loc.z);

          for (const { ast, loc } of visAsts) {
            const sc = fov / loc.z;
            const sx = cx + loc.x * sc;
            const sy = cy - loc.y * sc;
            const rr = Math.max(5, ast.radius * sc);
            if (sx > -120 && sx < w + 120 && sy > -120 && sy < h + 120) {
              const verts = ast.verts || [1, 0.85, 1.05, 0.8, 1.02, 0.84, 0.96, 0.82, 1.04, 0.88, 0.94];
              const vLen = verts.length;

              ctx.save();
              ctx.translate(sx, sy);

              // Subtle atmospheric rim glow for crystal or ore-rich boulders
              if (ast.crystal || (ast.hasVeins && rr > 14)) {
                const rim = ctx.createRadialGradient(0, 0, rr * 0.55, 0, 0, rr * 1.38);
                rim.addColorStop(0, (ast.veinColor || '#38bdf8') + '26');
                rim.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = rim;
                ctx.beginPath();
                ctx.arc(0, 0, rr * 1.38, 0, Math.PI * 2);
                ctx.fill();
              }

              // Build sculpted jagged rock silhouette
              ctx.save();
              ctx.rotate(ast.rot);
              ctx.beginPath();
              for (let k = 0; k < vLen; k++) {
                const a = (Math.PI * 2 * k) / vLen;
                const jr = rr * verts[k];
                const vx = Math.cos(a) * jr;
                const vy = Math.sin(a) * jr;
                if (k === 0) ctx.moveTo(vx, vy);
                else ctx.lineTo(vx, vy);
              }
              ctx.closePath();

              // 3D directional lighting gradient (sunlit top-left to deep shadow bottom-right)
              const rockGrad = ctx.createRadialGradient(-rr * 0.34, -rr * 0.34, rr * 0.08, 0, 0, rr * 1.15);
              if (ast.crystal) {
                rockGrad.addColorStop(0, '#bae6fd');
                rockGrad.addColorStop(0.32, '#0284c7');
                rockGrad.addColorStop(0.72, '#1e3a5f');
                rockGrad.addColorStop(1, '#082032');
              } else {
                rockGrad.addColorStop(0, '#94a3b8');
                rockGrad.addColorStop(0.32, '#475569');
                rockGrad.addColorStop(0.72, '#1e293b');
                rockGrad.addColorStop(1, '#090d16');
              }
              ctx.fillStyle = rockGrad;
              ctx.fill();

              // Clip interior details (craters, mineral veins & fracture lines) cleanly inside the boulder
              ctx.save();
              ctx.clip();

              // Shaded impact craters with lit crescent rims
              if (rr > 10 && ast.craters) {
                for (const cr of ast.craters) {
                  const crX = cr.x * rr;
                  const crY = cr.y * rr;
                  const crR = Math.max(2, cr.r * rr);
                  ctx.fillStyle = ast.crystal ? 'rgba(8, 47, 73, 0.55)' : 'rgba(9, 13, 22, 0.62)';
                  ctx.beginPath();
                  ctx.arc(crX, crY, crR, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.strokeStyle = ast.crystal ? 'rgba(186, 230, 253, 0.4)' : 'rgba(203, 213, 225, 0.28)';
                  ctx.lineWidth = Math.max(0.8, 1.3 * sc);
                  ctx.beginPath();
                  ctx.arc(crX, crY, crR, Math.PI * 0.15, Math.PI * 1.15);
                  ctx.stroke();
                }
              }

              // Glowing ore veins (brighten when damaged!)
              if (rr > 11 && ast.hasVeins) {
                const dmgRatio = 1 - Math.max(0, ast.hp / Math.max(1, ast.maxHp));
                ctx.strokeStyle = ast.veinColor || '#f59e0b';
                ctx.globalAlpha = 0.45 + dmgRatio * 0.5;
                ctx.lineWidth = Math.max(1.0, (1.4 + dmgRatio * 1.6) * sc);
                ctx.beginPath();
                ctx.moveTo(-rr * 0.42, -rr * 0.12);
                ctx.lineTo(-rr * 0.06, rr * 0.08);
                ctx.lineTo(rr * 0.36, -rr * 0.18);
                ctx.moveTo(-rr * 0.06, rr * 0.08);
                ctx.lineTo(rr * 0.16, rr * 0.42);
                ctx.stroke();
                ctx.globalAlpha = 1.0;
              }
              ctx.restore(); // end clip

              // Crisp sunlit rim stroke
              ctx.strokeStyle = ast.crystal ? 'rgba(125, 211, 252, 0.85)' : 'rgba(148, 163, 184, 0.62)';
              ctx.lineWidth = Math.max(1.1, 2.0 * sc);
              ctx.stroke();
              ctx.restore(); // end rotate

              // Compact HP bar when damaged
              if (ast.hp < ast.maxHp && rr > 12) {
                const bw = Math.min(54, Math.max(22, rr * 1.2));
                const pct = Math.max(0, ast.hp / Math.max(1, ast.maxHp));
                ctx.fillStyle = 'rgba(0,0,0,0.65)';
                ctx.fillRect(-bw / 2, -rr - 9, bw, 4);
                ctx.fillStyle = ast.veinColor || '#f59e0b';
                ctx.fillRect(-bw / 2, -rr - 9, bw * pct, 4);
              }

              ctx.restore();
            }
          }
        }

        // 2d. Render 3D Power-Up Orbs (Overcharge / Shield / Missile / Warp Slow)
        if (this.powerups3D && this.powerups3D.length > 0) {
          const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 160);
          for (const pu of this.powerups3D) {
            const loc = this.worldToShipLocal(pu.pos);
            if (loc.z > 25 && loc.z < 2800) {
              const sc = fov / loc.z;
              const sx = cx + loc.x * sc;
              const sy = cy - loc.y * sc;
              const rr = Math.max(10, 34 * sc);
              ctx.save();
              ctx.translate(sx, sy);
              ctx.strokeStyle = pu.color;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(0, 0, rr * (1.1 + pulse * 0.25), 0, Math.PI * 2);
              ctx.stroke();
              ctx.fillStyle = 'rgba(4, 10, 24, 0.82)';
              ctx.beginPath();
              ctx.arc(0, 0, rr, 0, Math.PI * 2);
              ctx.fill();
              ctx.font = `${Math.max(11, Math.round(rr * 1.15))}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(pu.icon, 0, 1);
              ctx.fillStyle = pu.color;
              ctx.font = 'bold 9px monospace';
              ctx.fillText(pu.label, 0, rr + 11);
              ctx.restore();
            }
          }
        }

        // 2e. Render Incoming Enemy Homing Missiles (Red Lock-On Threat!)
        if (this.enemyMissiles3D && this.enemyMissiles3D.length > 0) {
          for (const em of this.enemyMissiles3D) {
            if (em.trail.length > 1) {
              ctx.beginPath();
              let started = false;
              for (const tp of em.trail) {
                const tLoc = this.worldToShipLocal(tp);
                if (tLoc.z > 15) {
                  const sc = fov / tLoc.z;
                  const tx = cx + tLoc.x * sc;
                  const ty = cy - tLoc.y * sc;
                  if (!started) { ctx.moveTo(tx, ty); started = true; }
                  else ctx.lineTo(tx, ty);
                }
              }
              if (started) {
                ctx.strokeStyle = 'rgba(255, 0, 85, 0.85)';
                ctx.lineWidth = 3.2;
                ctx.stroke();
              }
            }
            const mLoc = this.worldToShipLocal(em.pos);
            if (mLoc.z > 15) {
              const sc = fov / mLoc.z;
              const mx = cx + mLoc.x * sc;
              const my = cy - mLoc.y * sc;
              const mr = Math.max(5, 22 * sc);
              const mg = ctx.createRadialGradient(mx, my, 1, mx, my, mr * 2.4);
              mg.addColorStop(0, '#ffffff');
              mg.addColorStop(0.35, '#ff0055');
              mg.addColorStop(1, 'rgba(255, 0, 85, 0)');
              ctx.fillStyle = mg;
              ctx.beginPath();
              ctx.arc(mx, my, mr * 2.4, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // 3. Sort & Render 3D Enemy Starfighters + Off-Screen Directional Arrows
        const nowMs = performance.now();
        const lockTarget = this.getMissileLockTarget();
        const missileReady = this.lastMissileTime === 0 || (nowMs - this.lastMissileTime >= this.missileCooldownMs);
        const sortedEnemies = this.enemies3D.map(e => ({
          enemy: e,
          local: this.worldToShipLocal(e.pos)
        })).sort((a, b) => b.local.z - a.local.z);

        for (const item of sortedEnemies) {
          const e = item.enemy;
          const loc = item.local;
          const dist = Math.hypot(loc.x, loc.y, loc.z);

          if (loc.z > 30) {
            const scale = fov / loc.z;
            const sx = cx + loc.x * scale;
            const sy = cy - loc.y * scale;
            const projRadius = Math.max(8, e.radius * scale);

            // Check if visible inside viewport
            if (sx > -90 && sx < w + 90 && sy > -90 && sy < h + 90) {
              // True 3D Projected Faceted Polyhedron Enemy Starship (oriented along its real 3D velocity!)
              this.renderEnemyMesh3D(ctx, e, (pt) => this.worldToShipLocal(pt), fov, cx, cy, nowMs);

              // Shielded Cruiser / Boss Energy Shield Bubble
              if (e.enemyShield > 0 && e.maxEnemyShield > 0) {
                ctx.save();
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
                ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(sx, sy, projRadius * 1.25, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
              }

              // Weekly Rift Mothership 30s 3D Invulnerability Shield Dome
              if (e.isRiftCarrier && e.invulnerableUntil && nowMs < e.invulnerableUntil) {
                const remSec = Math.max(1, Math.ceil((e.invulnerableUntil - nowMs) / 1000));
                const domeR = projRadius * 1.48;
                const spin = nowMs * 0.0012;
                ctx.save();
                const domeGrad = ctx.createRadialGradient(sx, sy, domeR * 0.18, sx, sy, domeR);
                domeGrad.addColorStop(0, 'rgba(168, 85, 247, 0.34)');
                domeGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.12)');
                domeGrad.addColorStop(1, 'rgba(168, 85, 247, 0.02)');
                ctx.fillStyle = domeGrad;
                ctx.beginPath();
                ctx.arc(sx, sy, domeR, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = 'rgba(192, 132, 252, 0.92)';
                ctx.lineWidth = 2.4;
                ctx.setLineDash([9, 6]);
                ctx.beginPath();
                ctx.arc(sx, sy, domeR, spin, spin + Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);

                ctx.strokeStyle = 'rgba(103, 232, 249, 0.55)';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.ellipse(sx, sy, domeR * 0.98, domeR * 0.38, spin * 0.5, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.ellipse(sx, sy, domeR * 0.42, domeR * 0.98, -spin * 0.4, 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = '#f0abfc';
                ctx.font = '900 10px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(`🛡️ RIFT SHIELD ${remSec}s`, sx, sy - domeR - 18);
                ctx.restore();
              }

              // Sniper Frigate Red Lock-On Telegraph Beam
              if (e.archetype === 'sniper' && (e.sniperCharge || 0) > 0.15) {
                const chargePct = Math.min(1, e.sniperCharge / 1.35);
                ctx.save();
                ctx.strokeStyle = `rgba(255, 45, 120, ${0.25 + chargePct * 0.7})`;
                ctx.lineWidth = 1 + chargePct * 2.5;
                ctx.setLineDash([8, 6]);
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(cx, cy + 40);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.restore();
              }

              // Command Boss Telegraphed Plasma Nova Charge Ring
              if (e.isBoss && (e.bossNovaCharge || 0) > 0) {
                const nPct = Math.min(1, e.bossNovaCharge / 1.7);
                const pulseR = projRadius * (1.75 - nPct * 0.55);
                ctx.save();
                ctx.strokeStyle = `rgba(255, 215, 0, ${0.45 + nPct * 0.55})`;
                ctx.lineWidth = 2 + nPct * 3.5;
                ctx.setLineDash([7, 5]);
                ctx.beginPath();
                ctx.arc(sx, sy, pulseR, nowMs * 0.004, nowMs * 0.004 + Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle = '#ffd700';
                ctx.font = '900 10px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(`⚡ NOVA ${Math.round(nPct * 100)}%`, sx, sy + projRadius + 24);
                ctx.restore();
              }

              ctx.save();
              ctx.translate(sx, sy);

              // Tactical Target Lock Bracket, Animated Missile Lock-On Diamond & HP Bar
              const bSize = Math.max(16, projRadius + 10);
              const isLocked = lockTarget && lockTarget.id === e.id;
              if (isLocked) {
                ctx.save();
                ctx.rotate(nowMs * (missileReady ? 0.0025 : 0.001));
                const dSize = bSize + (missileReady ? 7 + Math.sin(nowMs * 0.01) * 2.5 : 4);
                ctx.strokeStyle = missileReady ? '#ffd700' : 'rgba(251, 146, 60, 0.75)';
                ctx.lineWidth = missileReady ? 2.2 : 1.3;
                ctx.beginPath();
                ctx.moveTo(0, -dSize);
                ctx.lineTo(dSize, 0);
                ctx.lineTo(0, dSize);
                ctx.lineTo(-dSize, 0);
                ctx.closePath();
                ctx.stroke();
                ctx.restore();

                ctx.fillStyle = missileReady ? '#ffd700' : '#fb923c';
                ctx.font = '900 9px monospace';
                ctx.textAlign = 'center';
                ctx.fillText(missileReady ? '🔒 MISSILE LOCK' : '⏳ LOCKED', 0, bSize + 13);
              }
              ctx.strokeStyle = isLocked && missileReady ? '#ffd700' : 'rgba(0, 240, 255, 0.55)';
              ctx.lineWidth = isLocked && missileReady ? 1.8 : 1.1;
              // Corner brackets instead of plain box
              const corner = Math.max(5, bSize * 0.32);
              ctx.beginPath();
              ctx.moveTo(-bSize, -bSize + corner); ctx.lineTo(-bSize, -bSize); ctx.lineTo(-bSize + corner, -bSize);
              ctx.moveTo(bSize - corner, -bSize); ctx.lineTo(bSize, -bSize); ctx.lineTo(bSize, -bSize + corner);
              ctx.moveTo(bSize, bSize - corner); ctx.lineTo(bSize, bSize); ctx.lineTo(bSize - corner, bSize);
              ctx.moveTo(-bSize + corner, bSize); ctx.lineTo(-bSize, bSize); ctx.lineTo(-bSize, bSize - corner);
              ctx.stroke();

              // Pulsing Gold Auto-Lock Diamond when Missile is Ready
              if (isLocked && missileReady) {
                const lockPulse = 1 + 0.1 * Math.sin(nowMs / 130);
                const dR = (bSize + 6) * lockPulse;
                ctx.save();
                ctx.rotate(Math.PI / 4);
                ctx.strokeStyle = 'rgba(255, 215, 0, 0.85)';
                ctx.lineWidth = 1.4;
                ctx.strokeRect(-dR * 0.7, -dR * 0.7, dR * 1.4, dR * 1.4);
                ctx.restore();

                ctx.fillStyle = '#ffd700';
                ctx.font = 'bold 9px monospace';
                ctx.textAlign = 'center';
                ctx.fillText('🎯 MISSILE LOCK [SPACE]', 0, -bSize - 17);
              }

              // HP Bar above enemy
              const hpW = Math.max(36, bSize * 1.8);
              const hpPct = Math.max(0, e.hp / e.maxHp);
              ctx.fillStyle = 'rgba(0,0,0,0.75)';
              ctx.fillRect(-hpW / 2, -bSize - 11, hpW, 5);
              ctx.fillStyle = e.isBoss ? '#c084fc' : '#00ff88';
              ctx.fillRect(-hpW / 2, -bSize - 11, hpW * hpPct, 5);

              ctx.restore();
              continue;
            }
          }

          // Off-Screen Enemy Indicator Arrow around circular HUD perimeter
          const dirAngle = Math.atan2(-loc.y, loc.x);
          const indicatorR = Math.min(w, h) * 0.36;
          const ix = cx + Math.cos(dirAngle) * indicatorR;
          const iy = cy + Math.sin(dirAngle) * indicatorR;

          if (e.isRiftCarrier || e.isBoss) {
            const isShieldedRift = !!(e.isRiftCarrier && e.invulnerableUntil && nowMs < e.invulnerableUntil);
            const arrowColor = e.isRiftCarrier ? '#e879f9' : '#ffd700';
            ctx.save();
            ctx.translate(ix, iy);
            ctx.rotate(dirAngle);
            ctx.shadowColor = arrowColor;
            ctx.shadowBlur = 10;
            ctx.fillStyle = arrowColor;
            ctx.beginPath();
            ctx.moveTo(19, 0);
            ctx.lineTo(-10, -10);
            ctx.lineTo(-5, 0);
            ctx.lineTo(-10, 10);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(11, 0);
            ctx.lineTo(-4, -4.5);
            ctx.lineTo(-4, 4.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            const remSec = isShieldedRift ? Math.max(1, Math.ceil((e.invulnerableUntil - nowMs) / 1000)) : 0;
            const distTag = isShieldedRift ? `🛡️${remSec}s` : `🛸${(dist / 1000).toFixed(1)}k`;
            const tx = cx + Math.cos(dirAngle) * (indicatorR - 24);
            const ty = cy + Math.sin(dirAngle) * (indicatorR - 24);
            ctx.save();
            ctx.fillStyle = arrowColor;
            ctx.font = '900 9px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(distTag, tx, ty);
            ctx.restore();
          } else {
            ctx.save();
            ctx.translate(ix, iy);
            ctx.rotate(dirAngle);
            ctx.fillStyle = e.color;
            ctx.beginPath();
            ctx.moveTo(12, 0);
            ctx.lineTo(-8, -7);
            ctx.lineTo(-8, 7);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }

        // 4. Render 3D Explosions
        for (const ex of this.explosions3D) {
          const loc = this.worldToShipLocal(ex.pos);
          if (loc.z > 15) {
            const scale = fov / loc.z;
            const sx = cx + loc.x * scale;
            const sy = cy - loc.y * scale;
            ctx.fillStyle = ex.color;
            ctx.globalAlpha = Math.max(0, ex.life);
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(2, 16 * scale), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1.0;

        // 4b. Render Floating 3D Damage / Crit / Kill Popups
        if (this.damagePopups3D && this.damagePopups3D.length > 0) {
          ctx.save();
          ctx.textAlign = 'center';
          for (const dp of this.damagePopups3D) {
            const loc = this.worldToShipLocal(dp.pos);
            if (loc.z > 20 && loc.z < 3400) {
              const scale = fov / loc.z;
              const sx = cx + loc.x * scale;
              const sy = cy - loc.y * scale;
              ctx.globalAlpha = Math.max(0, Math.min(1, dp.life / dp.maxLife));
              ctx.font = dp.isBig ? '900 15px monospace' : '800 12px monospace';
              ctx.fillStyle = '#000';
              ctx.fillText(dp.text, sx + 1, sy + 1);
              ctx.fillStyle = dp.color;
              ctx.fillText(dp.text, sx, sy);
            }
          }
          ctx.restore();
        }

        // 5. Render Player 3D Starfighter in Foreground (Positioned cleanly above the 3D Mini-Radar)
        this.renderPlayer3DShip(cx, Math.max(cy + 40, h - 208));

        // 5b. Active Power-Up Vignette & Incoming Enemy Missile Lock Alert
        if ((this.warpSlowTimer || 0) > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
          ctx.lineWidth = 14;
          ctx.strokeRect(0, 0, w, h);
          ctx.restore();
        }
        if ((this.overchargeTimer || 0) > 0 || (this.warpSlowTimer || 0) > 0) {
          const pills = [];
          if (this.overchargeTimer > 0) pills.push(`⚡ OVERCHARGE ${this.overchargeTimer.toFixed(1)}s`);
          if (this.warpSlowTimer > 0) pills.push(`⏱️ WARP SLOW ${this.warpSlowTimer.toFixed(1)}s`);
          ctx.save();
          ctx.font = '900 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(4, 10, 24, 0.78)';
          ctx.fillRect(cx - 140, 62, 280, 22);
          ctx.fillStyle = '#ffd700';
          ctx.fillText(pills.join('  •  '), cx, 77);
          ctx.restore();
        }
        if (this.enemyMissiles3D && this.enemyMissiles3D.length > 0) {
          const blink = Math.floor(nowMs / 160) % 2 === 0;
          ctx.save();
          ctx.fillStyle = blink ? 'rgba(255, 0, 85, 0.88)' : 'rgba(136, 19, 55, 0.85)';
          ctx.strokeStyle = '#ffd700';
          ctx.lineWidth = 2;
          const bw = Math.min(390, w - 24);
          ctx.fillRect(cx - bw / 2, 92, bw, 28);
          ctx.strokeRect(cx - bw / 2, 92, bw, 28);
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 12px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`🚨 MISSILE LOCK (${this.enemyMissiles3D.length}) — ROLL [SHIFT / 🌀] TO EVADE!`, cx, 110);
          ctx.restore();
        }

        // 6. Render Center Aiming Crosshair, Hitmarker Flash & Mouse Vector Guide
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp Arcade Hitmarker (×) on Laser / Missile / Kill Impact
        if (this.hitmarker) {
          const hmAge = nowMs - this.hitmarker.time;
          if (hmAge < 190) {
            const alpha = 1 - (hmAge / 190);
            const hmX = (!this.isTouchDevice && !this.useKeyboardSteer) ? this.mouseX : cx;
            const hmY = (!this.isTouchDevice && !this.useKeyboardSteer) ? this.mouseY : cy;
            const inner = this.hitmarker.isKill ? 9 : 6;
            const outer = this.hitmarker.isKill ? 20 : (this.hitmarker.isCrit ? 16 : 13);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = this.hitmarker.isKill ? '#00ff88' : (this.hitmarker.isCrit ? '#ffd700' : '#ffffff');
            ctx.lineWidth = this.hitmarker.isKill || this.hitmarker.isCrit ? 2.6 : 1.8;
            ctx.beginPath();
            ctx.moveTo(hmX - outer, hmY - outer); ctx.lineTo(hmX - inner, hmY - inner);
            ctx.moveTo(hmX + outer, hmY - outer); ctx.lineTo(hmX + inner, hmY - inner);
            ctx.moveTo(hmX - outer, hmY + outer); ctx.lineTo(hmX - inner, hmY + inner);
            ctx.moveTo(hmX + outer, hmY + outer); ctx.lineTo(hmX + inner, hmY + inner);
            ctx.stroke();
            ctx.restore();
          } else {
            this.hitmarker = null;
          }
        }

        if (!this.isTouchDevice && !this.useKeyboardSteer) {
          ctx.strokeStyle = '#00ff88';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(this.mouseX, this.mouseY, 12, 0, Math.PI * 2);
          ctx.moveTo(this.mouseX - 18, this.mouseY);
          ctx.lineTo(this.mouseX + 18, this.mouseY);
          ctx.moveTo(this.mouseX, this.mouseY - 18);
          ctx.lineTo(this.mouseX, this.mouseY + 18);
          ctx.stroke();
        }

        // 7. Render 360° 3D Tactical Combat Mini-Radar Scope (Bottom-Center, below Player Ship)
        this.render3DCombatMiniRadar(cx, h - 72);

        // 8. Render Picture-in-Picture Missile-Cam Viewport (Top-Right when missile active or just impacted)
        this.renderMissileCamPiP(w, h, nowMs);

        // 9. Render Floating Virtual Flight Stick on Mobile Touch
        if (this.touchStick && this.touchStick.active) {
          ctx.save();
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
          ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(this.touchStick.originX, this.touchStick.originY, 62, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = 'rgba(0, 240, 255, 0.72)';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(this.touchStick.curX, this.touchStick.curY, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // 10. Cockpit Damage Vignette Flash (Red on Direct Hull / Collision Hit, Cyan on Shield Hit)
        if ((this.hullHitFlash || 0) > 0.01) {
          ctx.save();
          const grad = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.25, cx, cy, Math.max(w, h) * 0.72);
          grad.addColorStop(0, 'rgba(255, 0, 50, 0)');
          grad.addColorStop(1, `rgba(255, 20, 40, ${Math.min(0.62, this.hullHitFlash)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        } else if ((this.shieldHitFlash || 0) > 0.01) {
          ctx.save();
          const grad = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.35, cx, cy, Math.max(w, h) * 0.75);
          grad.addColorStop(0, 'rgba(0, 240, 255, 0)');
          grad.addColorStop(1, `rgba(0, 220, 255, ${Math.min(0.32, this.shieldHitFlash)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        }
      }

      // True 3D Projected Faceted Polyhedron Enemy Starships (Oriented Along Real 3D Flight Vector)
      renderEnemyMesh3D(ctx, e, toCamLocal, fov, cx, cy, nowMs) {
        // Build enemy's local 3D orientation basis (eFwd along its velocity)
        const eFwd = this.vecNorm(e.vel.x || e.vel.y || e.vel.z ? e.vel : { x: 0, y: 0, z: -1 });
        const refUp = Math.abs(eFwd.y) > 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
        const eRight = this.vecNorm(this.vecCross(eFwd, refUp));
        const eUp = this.vecNorm(this.vecCross(eRight, eFwd));

        const s = e.radius;
        const toWorld = (lx, ly, lz) => ({
          x: e.pos.x + eRight.x * lx * s + eUp.x * ly * s + eFwd.x * lz * s,
          y: e.pos.y + eRight.y * lx * s + eUp.y * ly * s + eFwd.y * lz * s,
          z: e.pos.z + eRight.z * lx * s + eUp.z * ly * s + eFwd.z * lz * s
        });

        let verts = [];
        let faces = []; // [i0, i1, i2, fillColor, strokeColor]

        if (e.isSingularityBoss) {
          // SYSTEM #50 FINAL BOSS: Colossal Imperial Singularity Leviathan Mothership
          verts = [
            [0, 0.04, 1.55],     // 0: central singularity prow
            [0.62, 0.16, 1.38],  // 1: starboard plasma mandible tip
            [-0.62, 0.16, 1.38], // 2: port plasma mandible tip
            [0.48, 0.34, 0.45],  // 3: starboard upper citadel hull
            [-0.48, 0.34, 0.45], // 4: port upper citadel hull
            [0.48, -0.30, 0.45], // 5: starboard lower hull
            [-0.48, -0.30, 0.45],// 6: port lower hull
            [1.95, 0.10, -0.15], // 7: colossal starboard crescent wingtip
            [-1.95, 0.10, -0.15],// 8: colossal port crescent wingtip
            [1.28, 0.28, -0.78], // 9: starboard rear wing barb
            [-1.28, 0.28, -0.78],// 10: port rear wing barb
            [0, 0.78, -0.15],    // 11: imperial crown spire apex
            [0, -0.62, -0.18],   // 12: lower singularity keel
            [0.68, 0.26, -1.28], // 13: stern starboard upper
            [-0.68, 0.26, -1.28],// 14: stern port upper
            [0.68, -0.24, -1.28],// 15: stern starboard lower
            [-0.68, -0.24, -1.28],// 16: stern port lower
            [1.15, 0.0, 0.55],   // 17: starboard forward wing shoulder
            [-1.15, 0.0, 0.55]   // 18: port forward wing shoulder
          ];
          faces = [
            // Twin Forward Mandibles & Prow
            [0, 1, 3, '#3b0764', '#ffd700'],
            [0, 4, 2, '#3b0764', '#ffd700'],
            [0, 3, 4, '#581c87', '#00f0ff'],
            [0, 6, 5, '#1e0538', '#c084fc'],
            [0, 5, 1, '#2e1065', '#ffd700'],
            [0, 2, 6, '#2e1065', '#ffd700'],
            [1, 17, 3, '#4c1d95', '#ffd700'],
            [2, 4, 18, '#4c1d95', '#ffd700'],
            // Imperial Crown Spire
            [3, 11, 4, '#6b21a8', '#ffd700'],
            [3, 13, 11, '#3b0764', '#e879f9'],
            [4, 11, 14, '#3b0764', '#e879f9'],
            [11, 13, 14, '#581c87', '#ffd700'],
            // Colossal Starboard Crescent Wing
            [3, 17, 7, '#1e1b4b', '#00f0ff'],
            [3, 7, 9, '#312e81', '#ffd700'],
            [3, 9, 13, '#2e1065', '#c084fc'],
            [5, 7, 17, '#0f172a', '#00f0ff'],
            [5, 9, 7, '#17153b', '#a855f7'],
            [5, 15, 9, '#0f172a', '#c084fc'],
            // Colossal Port Crescent Wing
            [4, 8, 18, '#1e1b4b', '#00f0ff'],
            [4, 10, 8, '#312e81', '#ffd700'],
            [4, 14, 10, '#2e1065', '#c084fc'],
            [6, 18, 8, '#0f172a', '#00f0ff'],
            [6, 8, 10, '#17153b', '#a855f7'],
            [6, 10, 16, '#0f172a', '#c084fc'],
            // Ventral Keel & Armored Belly
            [5, 6, 12, '#140b2d', '#a855f7'],
            [5, 12, 15, '#090d1f', '#c084fc'],
            [6, 16, 12, '#090d1f', '#c084fc'],
            [12, 16, 15, '#1e0538', '#ffd700'],
            // Radiant Stern Reactor Bay
            [13, 15, 16, '#ffd700', '#00f0ff'],
            [13, 16, 14, '#e879f9', '#ffd700']
          ];
        } else if (e.isBoss && e.bossType === 'carrier') {
          // ASTEROID BELT BOSS: Heavy Armored Twin-Bay Carrier Mothership (28 triangles)
          verts = [
            [0.62, 0.24, 1.42],   // 0: bow starboard upper prow
            [-0.62, 0.24, 1.42],  // 1: bow port upper prow
            [0.62, -0.24, 1.38],  // 2: bow starboard lower prow
            [-0.62, -0.24, 1.38], // 3: bow port lower prow
            [1.72, 0.20, 0.42],   // 4: starboard flight deck front
            [-1.72, 0.20, 0.42],  // 5: port flight deck front
            [1.72, 0.20, -0.96],  // 6: starboard flight deck rear
            [-1.72, 0.20, -0.96], // 7: port flight deck rear
            [1.48, -0.28, 0.25],  // 8: starboard belly bay front
            [-1.48, -0.28, 0.25], // 9: port belly bay front
            [1.48, -0.28, -0.82], // 10: starboard belly bay rear
            [-1.48, -0.28, -0.82],// 11: port belly bay rear
            [0.36, 0.72, 0.08],   // 12: command tower front starboard
            [-0.36, 0.72, 0.08],  // 13: command tower front port
            [0.34, 0.78, -0.58],  // 14: command tower rear starboard
            [-0.34, 0.78, -0.58], // 15: command tower rear port
            [0, 1.05, -0.35],     // 16: dorsal sensor mast apex
            [0.72, 0.24, -1.32],  // 17: stern starboard upper
            [-0.72, 0.24, -1.32], // 18: stern port upper
            [0.72, -0.24, -1.32], // 19: stern starboard lower
            [-0.72, -0.24, -1.32] // 20: stern port lower
          ];
          faces = [
            [0, 1, 12, '#78350f', '#fbbf24'],
            [1, 13, 12, '#92400e', '#fde047'],
            [0, 2, 3, '#451a03', '#f59e0b'],
            [0, 3, 1, '#451a03', '#f59e0b'],
            [12, 13, 16, '#b45309', '#fde047'],
            [12, 16, 14, '#78350f', '#fbbf24'],
            [13, 15, 16, '#78350f', '#fbbf24'],
            [14, 16, 15, '#92400e', '#fde047'],
            [0, 4, 6, '#334155', '#fbbf24'],
            [0, 6, 17, '#1e293b', '#f59e0b'],
            [1, 7, 5, '#334155', '#fbbf24'],
            [1, 18, 7, '#1e293b', '#f59e0b'],
            [4, 8, 10, '#f59e0b', '#fde047'], // Glowing starboard drone hangar bay
            [4, 10, 6, '#fbbf24', '#fde047'],
            [5, 11, 9, '#f59e0b', '#fde047'], // Glowing port drone hangar bay
            [5, 7, 11, '#fbbf24', '#fde047'],
            [0, 2, 8, '#1c1917', '#f59e0b'],
            [0, 8, 4, '#292524', '#fbbf24'],
            [1, 9, 3, '#1c1917', '#f59e0b'],
            [1, 5, 9, '#292524', '#fbbf24'],
            [2, 10, 8, '#0f172a', '#f59e0b'],
            [3, 9, 11, '#0f172a', '#f59e0b'],
            [2, 19, 10, '#0f172a', '#f59e0b'],
            [3, 11, 20, '#0f172a', '#f59e0b'],
            [14, 17, 6, '#451a03', '#fbbf24'],
            [15, 7, 18, '#451a03', '#fbbf24'],
            [17, 19, 20, '#fbbf24', '#fde047'],
            [17, 20, 18, '#f59e0b', '#fde047']
          ];
        } else if (e.isBoss && e.bossType === 'twins') {
          // ION NEBULA BOSS: Razor Forward-Swept Twin Phantom Ace (24 triangles)
          const accent = e.color || '#e879f9';
          verts = [
            [0, 0, 1.62],         // 0: needle prow
            [0.32, 0.24, 0.55],   // 1: forward canopy right
            [-0.32, 0.24, 0.55],  // 2: forward canopy left
            [0.38, 0.30, -0.18],  // 3: rear canopy right
            [-0.38, 0.30, -0.18], // 4: rear canopy left
            [0, -0.24, 0.28],     // 5: forward ventral spine
            [0, -0.22, -0.68],    // 6: rear ventral keel
            [1.68, 0.10, 0.78],   // 7: forward-swept starboard blade tip
            [-1.68, 0.10, 0.78],  // 8: forward-swept port blade tip
            [1.08, 0.14, 0.08],   // 9: starboard inner blade elbow
            [-1.08, 0.14, 0.08],  // 10: port inner blade elbow
            [0.98, 0.04, -0.82],  // 11: starboard wing root
            [-0.98, 0.04, -0.82], // 12: port wing root
            [0.46, 0.68, -0.98],  // 13: starboard twin tail fin
            [-0.46, 0.68, -0.98], // 14: port twin tail fin
            [0, 0.04, -1.24]      // 15: central thruster core
          ];
          faces = [
            [0, 1, 2, '#6b21a8', accent],
            [1, 3, 4, '#7e22ce', '#ffffff'],
            [1, 4, 2, '#581c87', accent],
            [0, 5, 1, '#1e1b4b', accent],
            [0, 2, 5, '#1e1b4b', accent],
            [1, 9, 3, '#3b0764', accent],
            [2, 4, 10, '#3b0764', accent],
            [9, 7, 11, '#4c1d95', accent],
            [3, 9, 11, '#312e81', accent],
            [10, 12, 8, '#4c1d95', accent],
            [4, 12, 10, '#312e81', accent],
            [5, 11, 7, '#0f172a', accent],
            [5, 6, 11, '#020617', accent],
            [5, 8, 12, '#0f172a', accent],
            [5, 12, 6, '#020617', accent],
            [3, 11, 13, '#581c87', '#ffffff'],
            [4, 14, 12, '#581c87', '#ffffff'],
            [3, 13, 15, '#312e81', accent],
            [4, 15, 14, '#312e81', accent],
            [3, 15, 4, '#4c1d95', '#ffffff'],
            [13, 14, 15, accent, '#ffffff'],
            [6, 15, 11, '#1e1b4b', accent],
            [6, 12, 15, '#1e1b4b', accent],
            [6, 13, 14, '#3b0764', accent]
          ];
        } else if (e.isBoss && e.bossType === 'juggernaut') {
          // DEEP VOID RIFT BOSS: Octahedral Shielded Void Juggernaut Fortress (28 triangles)
          verts = [
            [0, 0, 1.45],         // 0: front core prism
            [0, 0, -1.45],        // 1: rear core prism
            [0, 1.05, 0.08],      // 2: top shield spire apex
            [0, -1.05, 0.08],     // 3: bottom shield spire apex
            [1.28, 0, 0.25],      // 4: starboard outer emitter wing
            [-1.28, 0, 0.25],     // 5: port outer emitter wing
            [0.62, 0.48, 0.58],   // 6: front upper-right armor bevel
            [-0.62, 0.48, 0.58],  // 7: front upper-left armor bevel
            [0.62, -0.48, 0.58],  // 8: front lower-right armor bevel
            [-0.62, -0.48, 0.58], // 9: front lower-left armor bevel
            [0.78, 0.62, -0.48],  // 10: rear upper-right armor plate
            [-0.78, 0.62, -0.48], // 11: rear upper-left armor plate
            [0.78, -0.62, -0.48], // 12: rear lower-right armor plate
            [-0.78, -0.62, -0.48] // 13: rear lower-left armor plate
          ];
          faces = [
            [0, 6, 7, '#06b6d4', '#cffafe'],
            [0, 8, 6, '#0891b2', '#22d3ee'],
            [0, 7, 9, '#0891b2', '#22d3ee'],
            [0, 9, 8, '#0c4a6e', '#38bdf8'],
            [6, 2, 7, '#0e7490', '#67e8f9'],
            [8, 9, 3, '#082f49', '#38bdf8'],
            [6, 4, 2, '#083344', '#00f0ff'],
            [7, 2, 5, '#083344', '#00f0ff'],
            [8, 3, 4, '#0c4a6e', '#38bdf8'],
            [9, 5, 3, '#0c4a6e', '#38bdf8'],
            [6, 8, 4, '#00f0ff', '#ffffff'],
            [7, 5, 9, '#00f0ff', '#ffffff'],
            [2, 10, 4, '#155e75', '#22d3ee'],
            [2, 5, 11, '#155e75', '#22d3ee'],
            [3, 4, 12, '#0f172a', '#00f0ff'],
            [3, 13, 5, '#0f172a', '#00f0ff'],
            [2, 11, 10, '#164e63', '#67e8f9'],
            [3, 12, 13, '#082f49', '#38bdf8'],
            [4, 10, 12, '#0284c7', '#bae6fd'],
            [5, 13, 11, '#0284c7', '#bae6fd'],
            [1, 10, 2, '#164e63', '#00f0ff'],
            [1, 2, 11, '#164e63', '#00f0ff'],
            [1, 4, 10, '#00f0ff', '#ffffff'],
            [1, 11, 5, '#00f0ff', '#ffffff'],
            [1, 12, 4, '#083344', '#38bdf8'],
            [1, 5, 13, '#083344', '#38bdf8'],
            [1, 3, 12, '#0c4a6e', '#00f0ff'],
            [1, 13, 3, '#0c4a6e', '#00f0ff']
          ];
        } else if (e.isBoss) {
          // SOLAR CORONA BOSS: Fiery Solar Siege Dreadnought (28 triangles)
          verts = [
            [0, 0.04, 1.48],      // 0: bow ram prow
            [0.44, 0.14, 1.32],   // 1: starboard solar artillery muzzle
            [-0.44, 0.14, 1.32],  // 2: port solar artillery muzzle
            [0.68, 0.28, 0.42],   // 3: front-right upper citadel
            [-0.68, 0.28, 0.42],  // 4: front-left upper citadel
            [0.68, -0.28, 0.42],  // 5: front-right lower hull
            [-0.68, -0.28, 0.42], // 6: front-left lower hull
            [1.62, 0.06, 0.05],   // 7: starboard solar wingtip front
            [-1.62, 0.06, 0.05],  // 8: port solar wingtip front
            [1.38, 0.06, -0.68],  // 9: starboard solar wingtip rear
            [-1.38, 0.06, -0.68], // 10: port solar wingtip rear
            [0, 0.68, -0.18],     // 11: upper command spire
            [0, -0.52, -0.22],    // 12: ventral reactor keel
            [0.62, 0.24, -1.22],  // 13: stern right upper
            [-0.62, 0.24, -1.22], // 14: stern left upper
            [0.62, -0.24, -1.22], // 15: stern right lower
            [-0.62, -0.24, -1.22] // 16: stern left lower
          ];
          faces = [
            [0, 1, 3, '#9a3412', '#fde047'],
            [0, 4, 2, '#9a3412', '#fde047'],
            [0, 3, 4, '#c2410c', '#fb923c'],
            [0, 6, 5, '#431407', '#f97316'],
            [0, 5, 1, '#7c2d12', '#fb923c'],
            [0, 2, 6, '#7c2d12', '#fb923c'],
            [1, 5, 3, '#ea580c', '#fde047'],
            [2, 4, 6, '#ea580c', '#fde047'],
            [3, 11, 4, '#ea580c', '#fde047'],
            [5, 6, 12, '#431407', '#f97316'],
            [3, 7, 9, '#7c2d12', '#fb923c'],
            [3, 9, 11, '#9a3412', '#fdba74'],
            [4, 10, 8, '#7c2d12', '#fb923c'],
            [4, 11, 10, '#9a3412', '#fdba74'],
            [3, 5, 7, '#431407', '#f97316'],
            [5, 9, 7, '#1c1917', '#f97316'],
            [4, 8, 6, '#431407', '#f97316'],
            [6, 8, 10, '#1c1917', '#f97316'],
            [11, 9, 13, '#7c2d12', '#fb923c'],
            [11, 14, 10, '#7c2d12', '#fb923c'],
            [11, 13, 14, '#ea580c', '#fde047'],
            [12, 15, 9, '#1c1917', '#f97316'],
            [12, 10, 16, '#1c1917', '#f97316'],
            [12, 5, 9, '#292524', '#fb923c'],
            [12, 10, 6, '#292524', '#fb923c'],
            [12, 16, 15, '#431407', '#fb923c'],
            [13, 15, 16, '#fde047', '#fb923c'],
            [13, 16, 14, '#fb923c', '#fde047']
          ];
        } else if (e.archetype === 'swarm') {
          // SWARM DRONE: High-Speed Split-Mandible Bio-Dart (18 triangles)
          const acc = e.color || '#34d399';
          verts = [
            [0.24, 0.04, 1.38],   // 0: starboard mandible tip
            [-0.24, 0.04, 1.38],  // 1: port mandible tip
            [0, 0.16, 0.72],      // 2: central nose bridge
            [0.34, 0.26, 0.15],   // 3: upper canopy right
            [-0.34, 0.26, 0.15],  // 4: upper canopy left
            [0, -0.22, 0.20],     // 5: ventral keel
            [1.32, 0.14, -0.22],  // 6: starboard swept blade tip
            [-1.32, 0.14, -0.22], // 7: port swept blade tip
            [0.72, -0.10, -0.78], // 8: starboard rear wing barb
            [-0.72, -0.10, -0.78],// 9: port rear wing barb
            [0, 0.52, -0.68],     // 10: dorsal razor fin
            [0, 0.02, -1.08]      // 11: glowing tail thruster
          ];
          faces = [
            [0, 2, 3, '#065f46', acc],
            [1, 4, 2, '#065f46', acc],
            [2, 4, 3, '#10b981', '#a7f3d0'],
            [0, 5, 2, '#022c22', acc],
            [1, 2, 5, '#022c22', acc],
            [0, 3, 6, '#0f172a', acc],
            [1, 7, 4, '#0f172a', acc],
            [3, 6, 8, '#1e293b', acc],
            [4, 9, 7, '#1e293b', acc],
            [5, 8, 6, '#020617', acc],
            [5, 7, 9, '#020617', acc],
            [3, 10, 4, '#047857', '#a7f3d0'],
            [3, 8, 10, '#0f172a', acc],
            [4, 10, 9, '#0f172a', acc],
            [10, 8, 11, acc, '#ffffff'],
            [10, 11, 9, acc, '#ffffff'],
            [5, 11, 8, '#022c22', acc],
            [5, 9, 11, '#022c22', acc]
          ];
        } else if (e.archetype === 'sniper') {
          // SNIPER FRIGATE: Long-Barrel Twin-Railgun Lance (24 triangles)
          verts = [
            [0.14, 0.06, 1.82],   // 0: starboard railgun muzzle
            [-0.14, 0.06, 1.82],  // 1: port railgun muzzle
            [0.18, -0.06, 1.52],  // 2: lower railgun barrel right
            [-0.18, -0.06, 1.52], // 3: lower railgun barrel left
            [0.36, 0.24, 0.42],   // 4: cockpit upper right
            [-0.36, 0.24, 0.42],  // 5: cockpit upper left
            [0.36, -0.22, 0.42],  // 6: hull lower right
            [-0.36, -0.22, 0.42], // 7: hull lower left
            [1.48, 0.04, -0.18],  // 8: starboard stabilizer vane tip
            [-1.48, 0.04, -0.18], // 9: port stabilizer vane tip
            [0.85, 0.22, -0.92],  // 10: starboard rear radiator
            [-0.85, 0.22, -0.92], // 11: port rear radiator
            [0, 0.56, -0.35],     // 12: targeting optic mast
            [0, -0.44, -0.35],    // 13: ventral capacitor keel
            [0.34, 0.06, -1.18],  // 14: stern thruster right
            [-0.34, 0.06, -1.18]  // 15: stern thruster left
          ];
          faces = [
            [0, 4, 5, '#881337', '#fda4af'],
            [0, 5, 1, '#9f1239', '#fda4af'],
            [0, 2, 6, '#4c0519', '#f43f5e'],
            [0, 6, 4, '#334155', '#f43f5e'],
            [1, 7, 3, '#4c0519', '#f43f5e'],
            [1, 5, 7, '#334155', '#f43f5e'],
            [2, 3, 7, '#0f172a', '#f43f5e'],
            [2, 7, 6, '#0f172a', '#f43f5e'],
            [4, 12, 5, '#be123c', '#fda4af'],
            [4, 8, 10, '#1e293b', '#f43f5e'],
            [6, 10, 8, '#0f172a', '#f43f5e'],
            [5, 11, 9, '#1e293b', '#f43f5e'],
            [7, 9, 11, '#0f172a', '#f43f5e'],
            [4, 10, 12, '#334155', '#fb7185'],
            [5, 12, 11, '#334155', '#fb7185'],
            [6, 13, 7, '#1e293b', '#f43f5e'],
            [6, 14, 13, '#0f172a', '#f43f5e'],
            [7, 13, 15, '#0f172a', '#f43f5e'],
            [12, 10, 14, '#4c0519', '#f43f5e'],
            [12, 15, 11, '#4c0519', '#f43f5e'],
            [12, 14, 15, '#f43f5e', '#fde047'],
            [13, 14, 15, '#881337', '#fda4af'],
            [10, 6, 14, '#1e293b', '#f43f5e'],
            [11, 15, 7, '#1e293b', '#f43f5e']
          ];
        } else if (e.archetype === 'shielded') {
          // SHIELD CRUISER: Broad Armored Hex-Pylon Aegis Cruiser (26 triangles)
          verts = [
            [0, 0.08, 1.38],      // 0: armored bow tip
            [0.54, 0.24, 0.72],   // 1: forward cheek right
            [-0.54, 0.24, 0.72],  // 2: forward cheek left
            [0.54, -0.24, 0.72],  // 3: lower cheek right
            [-0.54, -0.24, 0.72], // 4: lower cheek left
            [1.36, 0.14, 0.10],   // 5: starboard shield pylon front
            [-1.36, 0.14, 0.10],  // 6: port shield pylon front
            [1.24, 0.14, -0.78],  // 7: starboard shield pylon rear
            [-1.24, 0.14, -0.78], // 8: port shield pylon rear
            [0, 0.62, 0.05],      // 9: dorsal shield emitter dome
            [0, -0.50, 0.05],     // 10: ventral shield emitter keel
            [0.58, 0.26, -1.08],  // 11: stern upper right
            [-0.58, 0.26, -1.08], // 12: stern upper left
            [0.58, -0.24, -1.08], // 13: stern lower right
            [-0.58, -0.24, -1.08] // 14: stern lower left
          ];
          faces = [
            [0, 1, 2, '#0369a1', '#7dd3fc'],
            [0, 3, 1, '#0c4a6e', '#38bdf8'],
            [0, 2, 4, '#0c4a6e', '#38bdf8'],
            [0, 4, 3, '#082f49', '#38bdf8'],
            [1, 9, 2, '#0284c7', '#bae6fd'],
            [3, 4, 10, '#082f49', '#38bdf8'],
            [1, 5, 7, '#1e293b', '#38bdf8'],
            [1, 7, 9, '#0c4a6e', '#7dd3fc'],
            [2, 8, 6, '#1e293b', '#38bdf8'],
            [2, 9, 8, '#0c4a6e', '#7dd3fc'],
            [3, 7, 5, '#0f172a', '#38bdf8'],
            [3, 10, 7, '#082f49', '#0ea5e9'],
            [4, 6, 8, '#0f172a', '#38bdf8'],
            [4, 8, 10, '#082f49', '#0ea5e9'],
            [5, 1, 3, '#38bdf8', '#e0f2fe'],
            [6, 4, 2, '#38bdf8', '#e0f2fe'],
            [9, 7, 11, '#0369a1', '#7dd3fc'],
            [9, 12, 8, '#0369a1', '#7dd3fc'],
            [9, 11, 12, '#0284c7', '#bae6fd'],
            [10, 13, 7, '#0f172a', '#38bdf8'],
            [10, 8, 14, '#0f172a', '#38bdf8'],
            [10, 14, 13, '#082f49', '#38bdf8'],
            [7, 13, 11, '#1e293b', '#38bdf8'],
            [8, 12, 14, '#1e293b', '#38bdf8'],
            [11, 13, 14, '#38bdf8', '#ffffff'],
            [11, 14, 12, '#0ea5e9', '#bae6fd']
          ];
        } else if (e.archetype === 'missile') {
          // MISSILE GUNSHIP: Twin-Pod Armored Ordnance Platform (24 triangles)
          verts = [
            [0, 0.04, 1.32],      // 0: heavy nose prow
            [0.44, 0.28, 0.45],   // 1: cockpit right
            [-0.44, 0.28, 0.45],  // 2: cockpit left
            [0.44, -0.24, 0.45],  // 3: chin right
            [-0.44, -0.24, 0.45], // 4: chin left
            [1.18, 0.34, 0.55],   // 5: starboard missile pod front-top
            [-1.18, 0.34, 0.55],  // 6: port missile pod front-top
            [1.18, -0.18, 0.55],  // 7: starboard missile pod front-bot
            [-1.18, -0.18, 0.55], // 8: port missile pod front-bot
            [1.26, 0.28, -0.78],  // 9: starboard missile pod rear
            [-1.26, 0.28, -0.78], // 10: port missile pod rear
            [0, 0.52, -0.45],     // 11: dorsal ammo spine
            [0, -0.36, -0.45],    // 12: ventral keel
            [0.52, 0.16, -1.12],  // 13: stern thruster right
            [-0.52, 0.16, -1.12]  // 14: stern thruster left
          ];
          faces = [
            [0, 1, 2, '#9a3412', '#fdba74'],
            [0, 3, 1, '#7c2d12', '#f97316'],
            [0, 2, 4, '#7c2d12', '#f97316'],
            [0, 4, 3, '#431407', '#f97316'],
            [1, 11, 2, '#c2410c', '#fde047'],
            [1, 5, 9, '#334155', '#f97316'],
            [2, 10, 6, '#334155', '#f97316'],
            [5, 7, 9, '#f97316', '#fde047'], // Glowing starboard missile rack
            [6, 10, 8, '#f97316', '#fde047'], // Glowing port missile rack
            [1, 3, 7, '#1e293b', '#f97316'],
            [1, 7, 5, '#431407', '#fdba74'],
            [2, 8, 4, '#1e293b', '#f97316'],
            [2, 6, 8, '#431407', '#fdba74'],
            [3, 9, 7, '#0f172a', '#f97316'],
            [4, 8, 10, '#0f172a', '#f97316'],
            [1, 9, 11, '#7c2d12', '#fb923c'],
            [2, 11, 10, '#7c2d12', '#fb923c'],
            [3, 12, 4, '#1c1917', '#f97316'],
            [3, 13, 12, '#0f172a', '#f97316'],
            [4, 12, 14, '#0f172a', '#f97316'],
            [11, 9, 13, '#431407', '#f97316'],
            [11, 14, 10, '#431407', '#f97316'],
            [11, 13, 14, '#f97316', '#fde047'],
            [12, 14, 13, '#7c2d12', '#fb923c']
          ];
        } else if (e.color === '#f59e0b') {
          // WAVE 2: Heavy 3D Twin-Boom Armored Raider (22 triangles)
          verts = [
            [0, 0.02, 1.32],      // 0: nose
            [0.42, 0.26, 0.30],   // 1: cockpit right
            [-0.42, 0.26, 0.30],  // 2: cockpit left
            [0, -0.28, 0.25],     // 3: belly
            [1.36, 0.10, -0.32],  // 4: right wingtip
            [-1.36, 0.10, -0.32], // 5: left wingtip
            [0.68, 0.18, 0.92],   // 6: right forward boom
            [-0.68, 0.18, 0.92],  // 7: left forward boom
            [0.52, 0.14, -1.08],  // 8: right engine rear
            [-0.52, 0.14, -1.08], // 9: left engine rear
            [0, 0.48, -0.45],     // 10: dorsal ridge
            [0, -0.34, -0.58],    // 11: ventral stabilizer
            [0.88, -0.08, -0.78], // 12: starboard nacelle pod
            [-0.88, -0.08, -0.78] // 13: port nacelle pod
          ];
          faces = [
            [0, 1, 2, '#92400e', '#fde047'],
            [0, 3, 1, '#451a03', '#f59e0b'],
            [0, 2, 3, '#451a03', '#f59e0b'],
            [1, 10, 2, '#b45309', '#fde047'],
            [1, 6, 4, '#292524', '#fbbf24'],
            [1, 4, 12, '#1c1917', '#f59e0b'],
            [1, 12, 8, '#334155', '#f59e0b'],
            [2, 5, 7, '#292524', '#fbbf24'],
            [2, 13, 5, '#1c1917', '#f59e0b'],
            [2, 9, 13, '#334155', '#f59e0b'],
            [3, 4, 6, '#0f172a', '#f59e0b'],
            [3, 12, 4, '#0f172a', '#f59e0b'],
            [3, 7, 5, '#0f172a', '#f59e0b'],
            [3, 5, 13, '#0f172a', '#f59e0b'],
            [10, 1, 8, '#78350f', '#fbbf24'],
            [10, 9, 2, '#78350f', '#fbbf24'],
            [10, 8, 9, '#f59e0b', '#fde047'],
            [3, 11, 12, '#1c1917', '#f59e0b'],
            [3, 13, 11, '#1c1917', '#f59e0b'],
            [11, 8, 12, '#451a03', '#fbbf24'],
            [11, 13, 9, '#451a03', '#fbbf24'],
            [11, 9, 8, '#78350f', '#fde047']
          ];
        } else {
          // WAVE 1: Sleek 3D Crimson Predator Interceptor (22 triangles)
          verts = [
            [0, 0, 1.48],         // 0: needle nose
            [0.28, 0.22, 0.45],   // 1: forward canopy right
            [-0.28, 0.22, 0.45],  // 2: forward canopy left
            [0.36, 0.28, -0.15],  // 3: rear canopy right
            [-0.36, 0.28, -0.15], // 4: rear canopy left
            [0, -0.24, 0.15],     // 5: ventral keel
            [0.82, 0.04, 0.55],   // 6: starboard forward canard
            [-0.82, 0.04, 0.55],  // 7: port forward canard
            [1.42, -0.06, -0.62], // 8: starboard swept wingtip
            [-1.42, -0.06, -0.62],// 9: port swept wingtip
            [0, 0.62, -0.82],     // 10: dorsal vertical tail fin
            [0.38, 0.06, -1.02],  // 11: right thruster nozzle
            [-0.38, 0.06, -1.02], // 12: left thruster nozzle
            [0, -0.22, -0.82]     // 13: rear ventral strake
          ];
          faces = [
            [0, 1, 2, '#9f1239', '#fda4af'],
            [1, 3, 4, '#be123c', '#fda4af'],
            [1, 4, 2, '#881337', '#ff4d79'],
            [0, 5, 1, '#4c0519', '#ff0055'],
            [0, 2, 5, '#4c0519', '#ff0055'],
            [1, 6, 3, '#334155', '#ff4d79'],
            [2, 4, 7, '#334155', '#ff4d79'],
            [3, 6, 8, '#1e293b', '#ff0055'],
            [3, 8, 11, '#0f172a', '#ff0055'],
            [4, 9, 7, '#1e293b', '#ff0055'],
            [4, 12, 9, '#0f172a', '#ff0055'],
            [5, 8, 6, '#0f172a', '#ff0055'],
            [5, 11, 8, '#020617', '#ff0055'],
            [5, 7, 9, '#0f172a', '#ff0055'],
            [5, 9, 12, '#020617', '#ff0055'],
            [3, 10, 4, '#334155', '#ff4d79'],
            [3, 11, 10, '#1e293b', '#ff0055'],
            [4, 10, 12, '#1e293b', '#ff0055'],
            [10, 11, 12, '#ff0055', '#fde047'],
            [5, 13, 11, '#1e293b', '#ff0055'],
            [5, 12, 13, '#1e293b', '#ff0055'],
            [13, 12, 11, '#4c0519', '#ff4d79']
          ];
        }

        // Project all 3D vertices into camera space
        const proj = verts.map(([lx, ly, lz]) => {
          const loc = toCamLocal(toWorld(lx, ly, lz));
          if (loc.z <= 12) return null;
          const sc = fov / loc.z;
          return { x: cx + loc.x * sc, y: cy - loc.y * sc, z: loc.z };
        });

        // Painter's algorithm: sort faces back-to-front by average Z depth
        const drawable = [];
        for (const [i0, i1, i2, fill, stroke] of faces) {
          const p0 = proj[i0], p1 = proj[i1], p2 = proj[i2];
          if (!p0 || !p1 || !p2) continue;
          const avgZ = (p0.z + p1.z + p2.z) / 3;
          drawable.push({ p0, p1, p2, avgZ, fill, stroke });
        }
        drawable.sort((a, b) => b.avgZ - a.avgZ);

        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineWidth = e.isBoss ? 1.5 : 1.15;
        for (const f of drawable) {
          ctx.fillStyle = f.fill;
          ctx.strokeStyle = f.stroke;
          ctx.beginPath();
          ctx.moveTo(f.p0.x, f.p0.y);
          ctx.lineTo(f.p1.x, f.p1.y);
          ctx.lineTo(f.p2.x, f.p2.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Boss 3D Rotating Energy Halo Rings (projected in true 3D around the ship!)
        if (e.isSingularityBoss) {
          // Outer Golden Accretion Halo Ring
          const rot1 = nowMs / 850;
          ctx.strokeStyle = 'rgba(255, 215, 0, 0.9)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          let started1 = false;
          for (let k = 0; k <= 24; k++) {
            const a = (k / 24) * Math.PI * 2 + rot1;
            const loc = toCamLocal(toWorld(Math.cos(a) * 1.75, Math.sin(a) * 0.45, Math.sin(a) * 0.85));
            if (loc.z > 12) {
              const sc = fov / loc.z;
              const rx = cx + loc.x * sc;
              const ry = cy - loc.y * sc;
              if (!started1) { ctx.moveTo(rx, ry); started1 = true; }
              else ctx.lineTo(rx, ry);
            }
          }
          if (started1) ctx.stroke();

          // Inner Counter-Rotating Cyan/Violet Quantum Ring
          const rot2 = -nowMs / 620;
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.85)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          let started2 = false;
          for (let k = 0; k <= 20; k++) {
            const a = (k / 20) * Math.PI * 2 + rot2;
            const loc = toCamLocal(toWorld(Math.cos(a) * 1.38, -Math.sin(a) * 0.78, Math.sin(a) * 0.55));
            if (loc.z > 12) {
              const sc = fov / loc.z;
              const rx = cx + loc.x * sc;
              const ry = cy - loc.y * sc;
              if (!started2) { ctx.moveTo(rx, ry); started2 = true; }
              else ctx.lineTo(rx, ry);
            }
          }
          if (started2) ctx.stroke();

          // Central Glowing Singularity Event Horizon Core suspended between Mandibles
          const coreLoc = toCamLocal(toWorld(0, 0.04, 0.55));
          if (coreLoc.z > 12) {
            const sc = fov / coreLoc.z;
            const sxCore = cx + coreLoc.x * sc;
            const syCore = cy - coreLoc.y * sc;
            const cr = Math.max(8, 42 * sc);
            const cg = ctx.createRadialGradient(sxCore, syCore, cr * 0.18, sxCore, syCore, cr);
            cg.addColorStop(0, '#02000a');
            cg.addColorStop(0.38, '#581c87');
            cg.addColorStop(0.65, '#00f0ff');
            cg.addColorStop(0.84, 'rgba(255, 215, 0, 0.85)');
            cg.addColorStop(1, 'rgba(255, 215, 0, 0)');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.arc(sxCore, syCore, cr, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (e.isBoss) {
          const rot = nowMs / 900;
          ctx.strokeStyle = 'rgba(232, 121, 249, 0.78)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          let started = false;
          for (let k = 0; k <= 16; k++) {
            const a = (k / 16) * Math.PI * 2 + rot;
            const loc = toCamLocal(toWorld(Math.cos(a) * 1.45, Math.sin(a) * 0.55, Math.sin(a) * 0.65));
            if (loc.z > 12) {
              const sc = fov / loc.z;
              const rx = cx + loc.x * sc;
              const ry = cy - loc.y * sc;
              if (!started) { ctx.moveTo(rx, ry); started = true; }
              else ctx.lineTo(rx, ry);
            }
          }
          if (started) ctx.stroke();
        }

        // Glowing Rear Engine Exhaust Core (visible especially when enemies bank/flank past you!)
        const engLoc = toCamLocal(toWorld(0, 0, -1.05));
        if (engLoc.z > 12) {
          const sc = fov / engLoc.z;
          const ex = cx + engLoc.x * sc;
          const ey = cy - engLoc.y * sc;
          const er = Math.max(3, (e.isBoss ? 22 : 12) * sc);
          const eg = ctx.createRadialGradient(ex, ey, 1, ex, ey, er);
          eg.addColorStop(0, '#ffffff');
          eg.addColorStop(0.45, e.color);
          eg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = eg;
          ctx.beginPath();
          ctx.arc(ex, ey, er, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Detailed Multi-Layered 3D Enemy Starships (Shared by Main View & Missile-Cam)
      drawEnemyShip3D(ctx, e, r, nowMs) {
        const pulse = 0.5 + 0.5 * Math.sin(nowMs / 180);

        if (e.isBoss) {
          // WAVE 3: Armored Capital Dreadnought with Rotating Energy Ring & Singularity Core
          const rot = nowMs / 1400;

          // Outer Violet Shield Aura
          const aura = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r * 1.35);
          aura.addColorStop(0, 'rgba(192, 132, 252, 0.25)');
          aura.addColorStop(0.7, 'rgba(168, 85, 247, 0.10)');
          aura.addColorStop(1, 'rgba(168, 85, 247, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
          ctx.fill();

          // Rotating Outer Battle Ring
          ctx.save();
          ctx.rotate(rot);
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.75)';
          ctx.lineWidth = Math.max(1.5, r * 0.06);
          ctx.setLineDash([r * 0.35, r * 0.18]);
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.12, r * 0.72, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // Heavy Armored Dreadnought Main Hull
          const hullG = ctx.createLinearGradient(-r, -r * 0.6, r, r * 0.6);
          hullG.addColorStop(0, '#1e1b4b');
          hullG.addColorStop(0.5, '#312e81');
          hullG.addColorStop(1, '#0f172a');
          ctx.fillStyle = hullG;
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = Math.max(1.6, r * 0.05);
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.55);
          ctx.lineTo(r * 0.45, -r * 0.42);
          ctx.lineTo(r * 1.05, -r * 0.08);
          ctx.lineTo(r * 0.85, r * 0.38);
          ctx.lineTo(r * 0.35, r * 0.55);
          ctx.lineTo(-r * 0.35, r * 0.55);
          ctx.lineTo(-r * 0.85, r * 0.38);
          ctx.lineTo(-r * 1.05, -r * 0.08);
          ctx.lineTo(-r * 0.45, -r * 0.42);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Armored Deck Plates & 4 Turret Hardpoints
          ctx.strokeStyle = 'rgba(255, 215, 0, 0.7)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-r * 0.72, 0); ctx.lineTo(r * 0.72, 0);
          ctx.moveTo(-r * 0.35, -r * 0.35); ctx.lineTo(-r * 0.35, r * 0.35);
          ctx.moveTo(r * 0.35, -r * 0.35); ctx.lineTo(r * 0.35, r * 0.35);
          ctx.stroke();

          for (const [tx, ty] of [[-0.58, -0.18], [0.58, -0.18], [-0.52, 0.24], [0.52, 0.24]]) {
            ctx.fillStyle = '#ffd700';
            ctx.beginPath();
            ctx.arc(r * tx, r * ty, Math.max(2, r * 0.075), 0, Math.PI * 2);
            ctx.fill();
          }

          // Pulsing Singularity Core
          const coreG = ctx.createRadialGradient(0, 0, 1, 0, 0, r * (0.28 + pulse * 0.06));
          coreG.addColorStop(0, '#ffffff');
          coreG.addColorStop(0.45, '#e879f9');
          coreG.addColorStop(1, 'rgba(168, 85, 247, 0)');
          ctx.fillStyle = coreG;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.color === '#f59e0b') {
          // WAVE 2: Heavy Raider Twin-Boom Armored Gunship
          // Twin Engine Glows
          for (const ex of [-0.52, 0.52]) {
            const eg = ctx.createRadialGradient(r * ex, r * 0.22, 1, r * ex, r * 0.22, r * 0.36);
            eg.addColorStop(0, '#fef08a');
            eg.addColorStop(0.5, 'rgba(245, 158, 11, 0.7)');
            eg.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = eg;
            ctx.beginPath();
            ctx.arc(r * ex, r * 0.22, r * 0.36, 0, Math.PI * 2);
            ctx.fill();
          }

          // Heavy Twin-Boom Armored Wings
          const hullG = ctx.createLinearGradient(0, -r * 0.6, 0, r * 0.6);
          hullG.addColorStop(0, '#451a03');
          hullG.addColorStop(0.5, '#1e293b');
          hullG.addColorStop(1, '#0f172a');
          ctx.fillStyle = hullG;
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = Math.max(1.4, r * 0.06);
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.52);
          ctx.lineTo(r * 0.32, -r * 0.28);
          ctx.lineTo(r * 0.55, -r * 0.62);  // Right forward boom
          ctx.lineTo(r * 1.05, -r * 0.12);  // Outer wing
          ctx.lineTo(r * 0.88, r * 0.45);
          ctx.lineTo(r * 0.34, r * 0.28);
          ctx.lineTo(0, r * 0.42);
          ctx.lineTo(-r * 0.34, r * 0.28);
          ctx.lineTo(-r * 0.88, r * 0.45);
          ctx.lineTo(-r * 1.05, -r * 0.12);
          ctx.lineTo(-r * 0.55, -r * 0.62); // Left forward boom
          ctx.lineTo(-r * 0.32, -r * 0.28);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Cockpit Slit & Energy Vents
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.22);
          ctx.lineTo(r * 0.22, -r * 0.02);
          ctx.lineTo(0, r * 0.10);
          ctx.lineTo(-r * 0.22, -r * 0.02);
          ctx.closePath();
          ctx.fill();
        } else {
          // WAVE 1: Crimson Predator Scout Interceptor
          // Glowing Engine Aura Behind Wings
          for (const ex of [-0.36, 0.36]) {
            const eg = ctx.createRadialGradient(r * ex, r * 0.12, 1, r * ex, r * 0.12, r * 0.32);
            eg.addColorStop(0, '#ffffff');
            eg.addColorStop(0.4, '#ff0055');
            eg.addColorStop(1, 'rgba(255, 0, 85, 0)');
            ctx.fillStyle = eg;
            ctx.beginPath();
            ctx.arc(r * ex, r * 0.12, r * 0.32, 0, Math.PI * 2);
            ctx.fill();
          }

          // Swept Predator Wings + Forward Mandibles
          const hullG = ctx.createLinearGradient(0, -r * 0.65, 0, r * 0.55);
          hullG.addColorStop(0, '#3f0a1d');
          hullG.addColorStop(0.45, '#1e293b');
          hullG.addColorStop(1, '#0f172a');
          ctx.fillStyle = hullG;
          ctx.strokeStyle = '#ff0055';
          ctx.lineWidth = Math.max(1.4, r * 0.06);
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.55);          // Nose crest
          ctx.lineTo(r * 0.24, -r * 0.18);
          ctx.lineTo(r * 1.12, -r * 0.38);   // Swept upper blade wing
          ctx.lineTo(r * 0.82, r * 0.12);
          ctx.lineTo(r * 0.98, r * 0.44);    // Lower stabilizer fin
          ctx.lineTo(r * 0.28, r * 0.22);
          ctx.lineTo(0, r * 0.48);           // Ventral keel
          ctx.lineTo(-r * 0.28, r * 0.22);
          ctx.lineTo(-r * 0.98, r * 0.44);
          ctx.lineTo(-r * 0.82, r * 0.12);
          ctx.lineTo(-r * 1.12, -r * 0.38);
          ctx.lineTo(-r * 0.24, -r * 0.18);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Neon Wing Ribs
          ctx.strokeStyle = 'rgba(255, 77, 121, 0.85)';
          ctx.lineWidth = Math.max(1, r * 0.04);
          ctx.beginPath();
          ctx.moveTo(r * 0.22, -r * 0.05); ctx.lineTo(r * 0.88, -r * 0.26);
          ctx.moveTo(-r * 0.22, -r * 0.05); ctx.lineTo(-r * 0.88, -r * 0.26);
          ctx.stroke();

          // Menacing Crimson-Gold Cockpit Visor
          ctx.fillStyle = '#ff4d79';
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.26);
          ctx.lineTo(r * 0.19, 0);
          ctx.lineTo(0, r * 0.14);
          ctx.lineTo(-r * 0.19, 0);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(0, -r * 0.04, Math.max(2, r * (0.09 + pulse * 0.02)), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Picture-in-Picture Homing Missile Nose-Camera Viewport
      renderMissileCamPiP(w, h, nowMs) {
        const activeMissile = this.missiles3D && this.missiles3D.length > 0 ? this.missiles3D[this.missiles3D.length - 1] : null;
        const recentImpact = this.missileCamImpact && (nowMs - this.missileCamImpact.time < 1250) ? this.missileCamImpact : null;
        if (!activeMissile && !recentImpact) return;

        const ctx = this.ctx;
        const isSmall = w < 640;
        const pw = isSmall ? Math.min(240, Math.round(w * 0.56)) : Math.min(390, Math.round(w * 0.30));
        const ph = Math.round(pw * 0.62);
        const px = w - pw - (isSmall ? 8 : 16);
        const py = isSmall ? 64 : 74;

        ctx.save();
        // Outer Tactical Frame
        ctx.fillStyle = 'rgba(3, 10, 22, 0.94)';
        ctx.strokeStyle = recentImpact ? '#ff0055' : '#ffd700';
        ctx.lineWidth = 2;
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeRect(px, py, pw, ph);

        // Clip inside PiP Viewport
        ctx.beginPath();
        ctx.rect(px + 2, py + 2, pw - 4, ph - 4);
        ctx.clip();

        const cx = px + pw / 2;
        const cy = py + ph / 2;

        if (activeMissile) {
          // Compute Missile 3D Forward/Right/Up Camera Basis
          const mFwd = this.vecNorm(activeMissile.vel);
          const worldUp = Math.abs(mFwd.y) > 0.92 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
          const mRight = this.vecNorm(this.vecCross(mFwd, worldUp));
          const mUp = this.vecNorm(this.vecCross(mRight, mFwd));
          const mFov = Math.round(pw * 0.96);

          const toMissileLocal = (pt) => {
            const dx = pt.x - activeMissile.pos.x;
            const dy = pt.y - activeMissile.pos.y;
            const dz = pt.z - activeMissile.pos.z;
            return {
              x: dx * mRight.x + dy * mRight.y + dz * mRight.z,
              y: dx * mUp.x + dy * mUp.y + dz * mUp.z,
              z: dx * mFwd.x + dy * mFwd.y + dz * mFwd.z
            };
          };

          // Subtle night-vision/tactical dark green-blue tint
          ctx.fillStyle = '#031116';
          ctx.fillRect(px, py, pw, ph);

          // Speed streaks in missile cam
          ctx.strokeStyle = 'rgba(255, 215, 0, 0.35)';
          ctx.lineWidth = 1;
          for (let i = 0; i < this.spaceDust3D.length; i += 3) {
            const loc = toMissileLocal(this.spaceDust3D[i]);
            if (loc.z > 20 && loc.z < 1400) {
              const sc = mFov / loc.z;
              const sx = cx + loc.x * sc;
              const sy = cy - loc.y * sc;
              const ps = mFov / (loc.z + 70);
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(cx + loc.x * ps, cy - loc.y * ps);
              ctx.stroke();
            }
          }

          // Project & Draw Enemies from Missile Nose Perspective
          let targetDist = null;
          let targetName = 'ACQUIRING...';
          for (const e of this.enemies3D) {
            const loc = toMissileLocal(e.pos);
            if (loc.z > 12) {
              const sc = mFov / loc.z;
              const sx = cx + loc.x * sc;
              const sy = cy - loc.y * sc;
              const pr = Math.max(6, Math.min(72, e.radius * sc));

              this.renderEnemyMesh3D(ctx, e, toMissileLocal, mFov, cx, cy, nowMs);

              if (e.id === activeMissile.targetId) {
                targetDist = Math.round(Math.hypot(loc.x, loc.y, loc.z));
                targetName = e.name;
                // Pulsing Red/Gold Lock Reticle on Target
                ctx.strokeStyle = '#ff0055';
                ctx.lineWidth = 1.4;
                const rr = Math.max(12, pr + 6);
                ctx.strokeRect(sx - rr, sy - rr, rr * 2, rr * 2);
              }
            }
          }

          // Missile Cam Center Crosshair
          ctx.strokeStyle = 'rgba(0, 255, 136, 0.45)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx - 16, cy); ctx.lineTo(cx + 16, cy);
          ctx.moveTo(cx, cy - 16); ctx.lineTo(cx, cy + 16);
          ctx.stroke();

          // Top & Bottom Telemetry Overlay
          ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
          ctx.fillRect(px, py, pw, 20);
          ctx.fillRect(px, py + ph - 20, pw, 20);

          ctx.fillStyle = '#00ff88';
          ctx.font = 'bold 10px monospace';
          ctx.textAlign = 'left';
          ctx.fillText('● MISSILE CAM • LIVE', px + 8, py + 14);

          ctx.fillStyle = '#ffd700';
          ctx.textAlign = 'right';
          ctx.fillText(targetDist !== null ? `DIST: ${targetDist}m` : 'SEEKING', px + pw - 8, py + 14);

          ctx.fillStyle = '#e2e8f0';
          ctx.textAlign = 'left';
          ctx.fillText(`🎯 ${targetName.slice(0, 26)}`, px + 8, py + ph - 6);
        } else if (recentImpact) {
          // Dramatic Impact / Kill Flash
          const age = (nowMs - recentImpact.time) / 1250;
          ctx.fillStyle = `rgba(255, 80, 20, ${Math.max(0.08, 0.45 * (1 - age))})`;
          ctx.fillRect(px, py, pw, ph);

          ctx.fillStyle = recentImpact.killed ? '#00ff88' : '#ffd700';
          ctx.font = 'bold 15px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(recentImpact.killed ? '💥 TARGET DESTROYED!' : '💥 DIRECT HIT!', cx, cy - 4);

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px monospace';
          ctx.fillText(`-${recentImpact.dmg} DMG • ${recentImpact.targetName.slice(0, 22)}`, cx, cy + 16);
        }

        // Subtle CRT Scanlines
        ctx.fillStyle = 'rgba(0, 255, 136, 0.06)';
        for (let sy = py; sy < py + ph; sy += 4) {
          ctx.fillRect(px, sy, pw, 1);
        }

        ctx.restore();
      }

      renderPlayer3DShip(sx, sy) {
        const ctx = this.ctx;
        const p = this.player3D;
        const accent = (this.rarityBonus && this.rarityBonus.pct > 0 && this.rarityBonus.color) ? this.rarityBonus.color : '#00f0ff';
        const isOvercharged = (this.overchargeTimer || 0) > 0;
        const now = performance.now();
        const pulse = 0.85 + 0.15 * Math.sin(now * 0.028);

        ctx.save();
        ctx.translate(sx, sy - p.pitchRate * 18);
        ctx.rotate(p.rollBank + (p.rollAnimAngle || 0));

        // Glowing Phase-Evade Aura during Barrel Roll (or Shield Hit Shimmer)
        if (p.evadeTimer > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.9)';
          ctx.fillStyle = 'rgba(0, 240, 255, 0.16)';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(0, 0, 78, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if ((this.shieldHitFlash || 0) > 0.05) {
          ctx.save();
          ctx.strokeStyle = `rgba(56, 189, 248, ${Math.min(0.85, this.shieldHitFlash)})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(0, 0, 76, 48, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Animated Twin Plasma Afterburner Plumes (behind engine nozzles)
        const plumeLen = (p.evadeTimer > 0 ? 44 : (isOvercharged ? 36 : 26)) * pulse;
        const plumeColor = isOvercharged ? '#ffd700' : accent;
        [-13, 13].forEach((nx) => {
          const pGrad = ctx.createLinearGradient(nx, 16, nx, 16 + plumeLen);
          pGrad.addColorStop(0, '#ffffff');
          pGrad.addColorStop(0.35, plumeColor);
          pGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
          ctx.fillStyle = pGrad;
          ctx.beginPath();
          ctx.moveTo(nx - 6, 16);
          ctx.lineTo(nx + 6, 16);
          ctx.lineTo(nx, 16 + plumeLen);
          ctx.closePath();
          ctx.fill();
        });

        // Outer Swept Delta Wings with Metallic Gradient
        const wingGrad = ctx.createLinearGradient(-72, 0, 72, 26);
        wingGrad.addColorStop(0, '#091124');
        wingGrad.addColorStop(0.5, '#1e293b');
        wingGrad.addColorStop(1, '#091124');
        ctx.fillStyle = wingGrad;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -28);
        ctx.lineTo(24, -4);
        ctx.lineTo(74, 16);
        ctx.lineTo(66, 26);
        ctx.lineTo(44, 24);
        ctx.lineTo(18, 16);
        ctx.lineTo(-18, 16);
        ctx.lineTo(-44, 24);
        ctx.lineTo(-66, 26);
        ctx.lineTo(-74, 16);
        ctx.lineTo(-24, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner Armored Wing Strakes (beveled detail)
        ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 1.2;
        [-1, 1].forEach((side) => {
          ctx.beginPath();
          ctx.moveTo(side * 16, -6);
          ctx.lineTo(side * 54, 15);
          ctx.lineTo(side * 42, 21);
          ctx.lineTo(side * 16, 11);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });

        // Wing-Mounted Plasma Cannons (Twin or Quad at Turret Lvl 25+)
        const cannonXs = this.turretLevel >= 25 ? [-50, -30, 30, 50] : [-38, 38];
        const cannonTipCol = isOvercharged ? '#ffd700' : (this.turretLevel >= 40 ? '#ffd700' : accent);
        cannonXs.forEach((cx) => {
          ctx.fillStyle = '#334155';
          ctx.fillRect(cx - 2, -6, 4, 18);
          ctx.fillStyle = cannonTipCol;
          ctx.beginPath();
          ctx.arc(cx, -7, 2.4, 0, Math.PI * 2);
          ctx.fill();
        });

        // Sculpted Central Fuselage Nose & Dorsal Ridge
        const bodyGrad = ctx.createLinearGradient(0, -44, 0, 22);
        bodyGrad.addColorStop(0, '#334155');
        bodyGrad.addColorStop(0.55, '#1e293b');
        bodyGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -44);
        ctx.lineTo(13, -8);
        ctx.lineTo(18, 18);
        ctx.lineTo(9, 22);
        ctx.lineTo(-9, 22);
        ctx.lineTo(-18, 18);
        ctx.lineTo(-13, -8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glossy Cockpit Canopy + Specular Highlight
        const canopyGrad = ctx.createLinearGradient(0, -24, 0, 2);
        canopyGrad.addColorStop(0, '#bae6fd');
        canopyGrad.addColorStop(0.45, '#0284c7');
        canopyGrad.addColorStop(1, '#082f49');
        ctx.fillStyle = canopyGrad;
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.lineTo(7, -6);
        ctx.lineTo(5, 4);
        ctx.lineTo(-5, 4);
        ctx.lineTo(-7, -6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Twin Angled Vertical Stabilizer Tail Fins (react subtly to yaw)
        const finTilt = Math.max(-5, Math.min(5, -p.yawRate * 3));
        [-1, 1].forEach((side) => {
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = accent;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(side * 14, 2);
          ctx.lineTo(side * 24 + finTilt, -12);
          ctx.lineTo(side * 20 + finTilt * 0.5, 19);
          ctx.lineTo(side * 12, 19);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });

        // Wingtip Navigation Strobes (Port Crimson / Starboard Emerald)
        ctx.fillStyle = '#ff0055';
        ctx.beginPath();
        ctx.arc(-71, 18, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#00ff88';
        ctx.beginPath();
        ctx.arc(71, 18, 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Glowing Twin Engine Nozzle Cores
        [-13, 13].forEach((nx) => {
          const coreGrad = ctx.createRadialGradient(nx, 18, 1, nx, 18, 9);
          coreGrad.addColorStop(0, '#ffffff');
          coreGrad.addColorStop(0.45, plumeColor);
          coreGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.arc(nx, 18, 9, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.restore();
      }

      // 360° 3D Spherical Combat Mini-Radar with Elevation Stems (Front/Rear/Above/Below)
      render3DCombatMiniRadar(rx, ry) {
        const ctx = this.ctx;
        const rad = 56;
        const maxRange = 2200;

        ctx.save();
        ctx.translate(rx, ry);

        // Glass Radar Dome
        ctx.fillStyle = 'rgba(4, 12, 28, 0.88)';
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner Range Ring & Forward Field-of-View Cone
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, rad * 0.5, 0, Math.PI * 2);
        ctx.moveTo(-rad, 0);
        ctx.lineTo(rad, 0);
        ctx.moveTo(0, -rad);
        ctx.lineTo(0, rad);
        ctx.stroke();

        // Forward Firing Cone Wedge (Top half = In Front of Ship, Bottom half = Behind Ship)
        ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, rad, -Math.PI * 0.72, -Math.PI * 0.28);
        ctx.closePath();
        ctx.fill();

        // Center Player Icon
        ctx.fillStyle = '#00ff88';
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Plot every 3D Enemy with X (left/right), Z (front/behind), and Y (elevation stem above/below)
        for (const e of this.enemies3D) {
          const loc = this.worldToShipLocal(e.pos);
          const bx = Math.max(-rad + 6, Math.min(rad - 6, (loc.x / maxRange) * rad));
          // On radar: Up (-Y on canvas) is Forward (+Z in ship space); Down (+Y on canvas) is Behind (-Z)
          const bz = Math.max(-rad + 6, Math.min(rad - 6, -(loc.z / maxRange) * rad));
          const elevStem = Math.max(-18, Math.min(18, -(loc.y / 900) * 18));

          // Vertical 3D Elevation Stem
          ctx.strokeStyle = e.color;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(bx, bz);
          ctx.lineTo(bx, bz + elevStem);
          ctx.stroke();

          // Base plane shadow dot
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(bx - 1, bz - 1, 2, 2);

          // Enemy 3D Blip at tip of elevation stem
          ctx.fillStyle = e.color;
          ctx.beginPath();
          ctx.arc(bx, bz + elevStem, e.isBoss ? 5.5 : 3.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Mini-Radar Labels
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 8.5px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('FRONT', 0, -rad - 5);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillText('3D RADAR (REAR)', 0, rad + 11);

        ctx.restore();
      }

      // --------------------------------------------------------------------------
      // 6. MAIN ANIMATION LOOP
      // --------------------------------------------------------------------------
      startLoop() {
        if (this._loopRunning) return;
        this._loopRunning = true;
        this.lastFrameTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
      }

      loop(now) {
        if (this.paused) {
          this._loopRunning = false;
          return;
        }
        const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
        this.lastFrameTime = now;

        if (this.mode === 'galaxy') {
          this.updateGalaxy2D(dt);
          if (this._isFullscreen) {
            this.renderGalaxy2D();
          }
        } else {
          this.updateCombat3D(dt);
          this.renderCombat3D();
        }

        requestAnimationFrame((t) => this.loop(t));
      }
    }

  window.PolySpaceGalaxy = {
    instance: null,
    mount(hostEl) {
      if (!hostEl) hostEl = document.getElementById('space-galaxy-host');
      if (!hostEl) return;

      if (!document.getElementById('psg-style')) {
        const styleEl = document.createElement('style');
        styleEl.id = 'psg-style';
        styleEl.textContent = PSG_CSS;
        document.head.appendChild(styleEl);
      }

      if (!this.instance) {
        hostEl.innerHTML = '<div id="psg-root">' + PSG_HTML + '</div>';
        // Register passive touchstart/wheel stopPropagation on HUD overlays (avoids non-passive scroll-blocking violations)
        ['psg-left-shortcuts', 'psg-chat-panel'].forEach((oid) => {
          const oel = document.getElementById(oid);
          if (oel) {
            oel.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
            if (oid === 'psg-chat-panel') {
              oel.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
            }
          }
        });
        // Teleport modals to document.body so they NEVER clip inside the 320px radar box
        ['rank-modal', 'trade-modal', 'tactical-duel-modal', 'refinery-modal', 'moon-market-modal', 'hangar-station-modal', 'fleet-command-modal', 'ops-hub-modal'].forEach((mid) => {
          const el = document.getElementById(mid);
          if (el && el.parentElement !== document.body) {
            el.style.display = 'none';
            document.body.appendChild(el);
            el.addEventListener('click', (ev) => {
              if (ev.target === el) {
                if (mid === 'tactical-duel-modal' && window.PolySpaceGalaxy.instance) {
                  window.PolySpaceGalaxy.instance.closeTacticalDuel();
                } else {
                  el.style.display = 'none';
                }
              }
            });
          }
        });
        window.addEventListener('keydown', (ev) => {
          if (ev.key === 'Escape') {
            ['rank-modal', 'trade-modal', 'refinery-modal', 'moon-market-modal', 'hangar-station-modal', 'fleet-command-modal', 'ops-hub-modal'].forEach((mid) => {
              const el = document.getElementById(mid);
              if (el) el.style.display = 'none';
            });
            if (window.PolySpaceGalaxy.instance) window.PolySpaceGalaxy.instance.closeTacticalDuel();
          }
        });
        this.instance = new Plan023StandaloneDemo();
        this.instance.paused = false;
        this.instance.startLoop();
        this.instance.initGalaxyChatUI();
        this.instance.loadGalaxyChatHistory();
        this.instance.setFullscreen(false);
        this.instance.loadGalaxyProfileFromDB();
        this.instance.loadTradeBeaconsFromDB();
        this.instance.loadWorldBossFromDB();
        this.instance.connectRealtimeGalaxy();
        this.instance.pollMyDuels();
        setTimeout(() => { if (this.instance && !this.instance.paused) this.instance.scanForGalacticGifts(false); }, 900);
      } else {
        this.instance.paused = false;
        this.instance.startLoop();
        this.instance.updateUpgrades();
        this.instance.loadGalaxyProfileFromDB();
        this.instance.loadTradeBeaconsFromDB();
        this.instance.loadWorldBossFromDB();
        this.instance.connectRealtimeGalaxy();
        this.instance.pollMyDuels();
        setTimeout(() => { if (this.instance && !this.instance.paused) this.instance.scanForGalacticGifts(false); }, 900);
        if (this.instance.mode === 'galaxy') {
          this.instance.setFullscreen(false);
        }
      }
    },
    renderBackdropOnRadar(ctx, baseX, baseY, zoom) {
      const inst = this.instance;
      if (!inst || inst.paused || inst.mode !== 'galaxy' || inst._isFullscreen) return;
      ctx.save();
      ctx.translate(baseX, baseY);

      // 1. Milky Way Spiral Core Glow (clean deep-space indigo/cyan nebula, matches fullscreen)
      const coreGrad = ctx.createRadialGradient(0, 0, 40, 0, 0, 3200);
      coreGrad.addColorStop(0, 'rgba(56, 189, 248, 0.06)');
      coreGrad.addColorStop(0.18, 'rgba(99, 102, 241, 0.07)');
      coreGrad.addColorStop(0.45, 'rgba(56, 189, 248, 0.04)');
      coreGrad.addColorStop(1, 'rgba(2, 4, 10, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 3200, 0, Math.PI * 2);
      ctx.fill();

      // Concentric Galactic Rings + ±10,000 Sector Perimeter
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.09)';
      ctx.lineWidth = 1 / zoom;
      [280, 1000, 1800, 2600, 3200, 6000, 10000].forEach(r => {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      });

      const B = inst.galaxyBound || 10000;
      const nwGap = 280;
      ctx.strokeStyle = 'rgba(255, 0, 85, 0.45)';
      ctx.lineWidth = 2.2 / zoom;
      ctx.setLineDash([28 / zoom, 18 / zoom]);
      ctx.beginPath();
      // Top edge (leaves a hidden 280u breach at the NW corner)
      ctx.moveTo(-B + nwGap, -B); ctx.lineTo(B, -B);
      // Right edge
      ctx.lineTo(B, B);
      // Bottom edge
      ctx.lineTo(-B, B);
      // Left edge (stops 280u short of the NW corner)
      ctx.lineTo(-B, -B + nwGap);
      ctx.stroke();
      ctx.setLineDash([]);
      // Subtle cyan anomaly flicker at the NW breach
      ctx.strokeStyle = `rgba(0, 240, 255, ${0.22 + 0.18 * Math.sin(Date.now() * 0.004)})`;
      ctx.lineWidth = 1.6 / zoom;
      ctx.beginPath();
      ctx.moveTo(-B + nwGap, -B);
      ctx.lineTo(-B, -B + nwGap);
      ctx.stroke();

      // Spiral & Outer Deep-Space Stars
      for (const st of inst.galaxyStars) {
        ctx.fillStyle = st.color;
        ctx.globalAlpha = st.alpha;
        ctx.fillRect(st.x, st.y, st.size * 1.5, st.size * 1.5);
      }
      ctx.globalAlpha = 1.0;
      ctx.restore();
    },
    renderOutpostHub(ctx, x, y, showCoords = false) {
      const fn = (this.instance && typeof this.instance.renderOutpostHub === 'function')
        ? this.instance.renderOutpostHub.bind(this.instance)
        : (Plan023StandaloneDemo && Plan023StandaloneDemo.prototype && Plan023StandaloneDemo.prototype.renderOutpostHub);
      if (typeof fn === 'function') {
        fn(ctx, x, y, Date.now(), showCoords);
        return true;
      }
      return false;
    },
    renderForegroundOnRadar(ctx, baseX, baseY, zoom) {
      const inst = this.instance;
      if (!inst || inst.paused || inst.mode !== 'galaxy' || inst._isFullscreen) return;
      ctx.save();
      ctx.translate(baseX, baseY);

      // 50 Solar Systems (Exact same 2× 3D-Shaded Procedural Planets as Fullscreen!)
      const nowPlanet = Date.now();
      for (const sys of inst.solarSystems) {
        inst.renderSolarSystemPlanet(ctx, sys, nowPlanet);
      }

      // Deep-Space Scanner Search Radius Rings & Discovered/Revealed Gifts on Embedded Radar
      inst.drawGiftScannerOverlay2D(ctx, zoom);
      inst.drawHiddenGifts2D(ctx, zoom);

      // Open Map Resource Trade Beacons
      if (inst.tradeBeacons) {
        const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 280);
        const bScale = Math.max(0.85, 1.05 / Math.sqrt(zoom));
        for (const tb of inst.tradeBeacons) {
          ctx.save();
          ctx.translate(tb.x, tb.y);
          ctx.strokeStyle = tb.isMine ? `rgba(0,240,255,${0.4 + pulse * 0.45})` : `rgba(0,255,136,${0.4 + pulse * 0.45})`;
          ctx.lineWidth = 2 / zoom;
          ctx.beginPath();
          ctx.arc(0, 0, (16 + pulse * 6) * bScale, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = tb.isMine ? 'rgba(6,30,52,0.92)' : 'rgba(4,34,24,0.92)';
          ctx.strokeStyle = tb.isMine ? '#00f0ff' : '#00ff88';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 13 * bScale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = `${Math.round(13 * bScale)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🤝', 0, 1);
          ctx.restore();
        }
      }

      // Forge Prime (Refinery Planet) & Bazaar Moon (All Player Trades) + Aegis Shipyard (Hangar & Upgrades) + Fleet Mining Planets & Ships + Quantum Leviathan World Boss
      inst.drawTradeHub2D(ctx, zoom);
      inst.drawHangarStation2D(ctx, zoom);
      inst.drawHomePlanet2D(ctx, zoom);
      inst.drawStakingStation2D(ctx, zoom);
      inst.drawOpsHub2D(ctx, zoom);
      inst.drawMiningFleet2D(ctx, zoom);
      inst.drawWorldBoss2D(ctx, zoom);

      // Other Live Pilots (renders their real on-chain NFT Starship if equipped!)
      if (inst.otherPilots) {
        const pScale = Math.max(0.75, 1.0 / Math.sqrt(zoom));
        for (const pl of inst.otherPilots) {
          ctx.save();
          ctx.translate(pl.x, pl.y);
          ctx.rotate(pl.angle);
          ctx.scale(pScale, pScale);
          const plMoving = Math.hypot((pl.targetX ?? pl.x) - pl.x, (pl.targetY ?? pl.y) - pl.y) > 4;
          if (!pl.isBot && pl.dna && window.PolyHangar && typeof window.PolyHangar.renderProceduralShip === 'function') {
            window.PolyHangar.renderProceduralShip(ctx, 0, 0, pl.dna, 0.30, 0, Date.now() / 300, plMoving);
          } else {
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = pl.color;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(13, 0); ctx.lineTo(-4, -10); ctx.lineTo(-9, -7); ctx.lineTo(-6, 0); ctx.lineTo(-9, 7); ctx.lineTo(-4, 10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
          if (zoom > 0.22) {
            ctx.fillStyle = pl.color;
            ctx.font = `bold ${Math.max(9, Math.round(10 / Math.sqrt(zoom)))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(`🛸 ${pl.name}`, pl.x, pl.y - (pl.dna ? 22 : 14) * pScale);
          }
        }
      }

      // Player Waypoint + Real Equipped On-Chain NFT Flagship!
      const s = inst.ship2D;
      if (s.targetX !== null && s.targetY !== null) {
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1.5 / zoom;
        ctx.setLineDash([6 / zoom, 6 / zoom]);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.targetX, s.targetY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Thruster Trail + Cosmetic 2D Fun Plasma Lasers on embedded radar
      for (const tr of s.trail) {
        const r = Math.max(1.2, tr.life * 4.2);
        ctx.fillStyle = `rgba(0, 240, 255, ${tr.life * 0.55})`;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      inst.renderFunLasers2D(ctx, zoom);

      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      const shipScale = Math.max(0.95, 1.3 / Math.sqrt(zoom));
      ctx.scale(shipScale, shipScale);
      const _psShip = (window.polySpace && typeof window.polySpace.getEquippedStarshipMultiplier === 'function')
        ? window.polySpace.getEquippedStarshipMultiplier() : null;
      if (_psShip && _psShip.ship && _psShip.ship.dna && window.PolyHangar && typeof window.PolyHangar.renderProceduralShip === 'function') {
        window.PolyHangar.renderProceduralShip(ctx, 0, 0, _psShip.ship.dna, 0.34, 0, Date.now() / 300, s.targetX !== null || Boolean(s._isManualThrust));
      } else {
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(20, 0); ctx.lineTo(-10, -14); ctx.lineTo(-6, 0); ctx.lineTo(-10, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    },
    handleWorldClick(wx, wy, zoom) {
      const inst = this.instance;
      if (!inst || inst.paused || inst.mode !== 'galaxy') return;
      const oldZoom = inst.camZoom;
      inst.camZoom = zoom || oldZoom;
      // Reuse the exact galaxy click resolution against world coords (wx, wy)
      const B = inst.galaxyBound || 10000;
      for (const g of inst.hiddenGifts) {
        const distToShip = Math.hypot(inst.ship2D.x - g.x, inst.ship2D.y - g.y);
        const distClick = Math.hypot(wx - g.x, wy - g.y);
        if (distClick <= Math.max(46, 65 / inst.camZoom)) {
          if (g.claimed) {
            const gName = g.name || g.title || 'Galactic Cache';
            const gReward = Math.round(Number(g.reward_pgt || (g.isEasterEgg || g.is_easter_egg ? 1000 : 100)));
            inst.showToast(`✅ Discovered: ${gName} (+${gReward.toLocaleString()} PGT) at (${g.x}, ${g.y})`);
            return;
          }
          if (distToShip <= 320) {
            inst.claimGalacticGift(g);
            return;
          }
        }
      }
      if (inst.tradeBeacons) {
        for (const tb of inst.tradeBeacons) {
          if (Math.hypot(wx - tb.x, wy - tb.y) <= Math.max(44, 28 / inst.camZoom)) {
            inst.ship2D.targetX = tb.x;
            inst.ship2D.targetY = tb.y;
            inst.followShip2D = true;
            inst.openInspectTradeBeacon(tb);
            return;
          }
        }
      }
      if (inst.otherPilots) {
        let clickedPilot = null;
        for (const pl of inst.otherPilots) {
          if (Math.hypot(wx - pl.x, wy - pl.y) <= Math.max(42, 26 / inst.camZoom)) {
            clickedPilot = pl;
            break;
          }
        }
        if (clickedPilot) {
          const hasObjUnder = inst._hasInteractiveObjectAt(wx, wy);
          inst._overlapClickPreferObject = hasObjUnder ? !inst._overlapClickPreferObject : false;
          if (!hasObjUnder || !inst._overlapClickPreferObject) {
            inst.ship2D.targetX = Math.round(clickedPilot.x);
            inst.ship2D.targetY = Math.round(clickedPilot.y);
            inst.followShip2D = true;
            inst.showPilotHailCard(clickedPilot);
            return;
          }
        }
      }
      if (inst.tradeHub) {
        const moon = inst.getTradeMoonPos();
        if (Math.hypot(wx - moon.x, wy - moon.y) <= Math.max(inst.tradeHub.moonRadius + 18, 42 / inst.camZoom)) {
          inst.openMoonMarketModal();
          return;
        }
        if (Math.hypot(wx - inst.tradeHub.x, wy - inst.tradeHub.y) <= Math.max(inst.tradeHub.planetRadius + 18, 48 / inst.camZoom)) {
          inst.openRefineryModal();
          return;
        }
      }
      if (inst.hangarStation) {
        if (Math.hypot(wx - inst.hangarStation.x, wy - inst.hangarStation.y) <= Math.max(inst.hangarStation.planetRadius + 18, 48 / inst.camZoom)) {
          inst.openHangarStationModal();
          return;
        }
      }
      if (inst.opsHub) {
        if (Math.hypot(wx - inst.opsHub.x, wy - inst.opsHub.y) <= Math.max(inst.opsHub.radius + 18, 48 / inst.camZoom)) {
          inst.openOpsHubModal();
          return;
        }
      }
      if (inst.homePlanet) {
        if (Math.hypot(wx - inst.homePlanet.x, wy - inst.homePlanet.y) <= Math.max(inst.homePlanet.planetRadius + 18, 48 / inst.camZoom)) {
          inst.openMyShipStatsModal('stats');
          return;
        }
      }
      if (inst.stakingStation) {
        if (Math.hypot(wx - inst.stakingStation.x, wy - inst.stakingStation.y) <= Math.max(inst.stakingStation.planetRadius + 18, 48 / inst.camZoom)) {
          inst.openStakingStationModal();
          return;
        }
      }
      if (inst.handleMiningFleetClick(wx, wy)) {
        return;
      }
      if (inst.worldBoss) {
        const wb = inst.worldBoss;
        const bRad = inst._getBossRadius();
        if (Math.hypot(wx - wb.x, wy - wb.y) <= Math.max(bRad + 26, 56 / inst.camZoom)) {
          const dShip = Math.hypot(inst.ship2D.x - wb.x, inst.ship2D.y - wb.y);
          const orbitDist = bRad + 145;
          if (dShip > orbitDist + 40) {
            const ang = Math.atan2(inst.ship2D.y - wb.y, inst.ship2D.x - wb.x);
            inst.ship2D.targetX = Math.round(wb.x + Math.cos(ang) * orbitDist);
            inst.ship2D.targetY = Math.round(wb.y + Math.sin(ang) * orbitDist);
            inst.followShip2D = true;
          }
          inst.showWorldBossCard();
          return;
        }
      }
      for (const sys of inst.solarSystems) {
        if (Math.hypot(wx - sys.x, wy - sys.y) <= Math.max(sys.radius + 14, 28 / inst.camZoom)) {
          inst.ship2D.targetX = sys.x;
          inst.ship2D.targetY = sys.y;
          inst.selectedSystemId = sys.id;
          inst.followShip2D = true;
          inst.showSystemBriefing(sys);
          return;
        }
      }
      const clamped = inst.clampGalaxyPos(Math.round(wx), Math.round(wy), inst.ship2D.x, inst.ship2D.y);
      inst.ship2D.targetX = clamped.x;
      inst.ship2D.targetY = clamped.y;
      inst.followShip2D = true;
    },
    handleWorldHover(wx, wy, zoom, clientX, clientY) {
      const inst = this.instance;
      if (!inst || inst.paused || inst.mode !== 'galaxy') return false;
      return inst.updateBossHoverTooltip(wx, wy, zoom, clientX, clientY);
    },
    hideBossHover() {
      if (this.instance) this.instance.hideBossHoverTooltip();
    },
    pause() {
      if (this.instance) {
        this.instance.paused = true;
        if (typeof this.instance.setFullscreen === 'function') {
          this.instance.setFullscreen(false);
        }
      }
    }
  };
})();
