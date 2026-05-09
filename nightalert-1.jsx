// ============================================================
// © 2026 — Night Alert
// Auteur : [Votre Nom Falémé/ Pseudo]
// Tous droits réservés. Toute reproduction ou diffusion
// sans autorisation écrite de l'auteur est interdite.
// Créé le : 06/05/2026
// ============================================================

import { useState, useEffect, useRef, useCallback } from "react";

const DESCRIPTIONS = [
  "Phare avant gauche éteint",
  "Phare avant droit défaillant",
  "Les deux phares très faibles",
  "Phare arrière cassé",
  "Feux de position seulement",
  "Phare clignotant de manière anormale",
];

function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}min`;
  return `${Math.floor(s / 3600)}h`;
}

function StarField() {
  const stars = useRef(Array.from({ length: 55 }, (_, i) => ({
    id: i, x: Math.random() * 100, y: Math.random() * 100,
    size: Math.random() * 2 + 0.5, delay: Math.random() * 4,
  }))).current;
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }}>
      {stars.map((s) => (
        <div key={s.id} style={{
          position: "absolute", left: `${s.x}%`, top: `${s.y}%`,
          width: s.size, height: s.size, borderRadius: "50%",
          background: "white", opacity: 0.35,
          animation: `twinkle 3s ${s.delay}s infinite alternate`,
        }} />
      ))}
    </div>
  );
}

function GpsMap({ alerts, userPos, onMapClick }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const SPAN = 0.03;

  const getBounds = useCallback(() => {
    if (!userPos) return { latMin: 48.83, latMax: 48.89, lngMin: 2.31, lngMax: 2.40 };
    return {
      latMin: userPos.lat - SPAN,
      latMax: userPos.lat + SPAN,
      lngMin: userPos.lng - SPAN * 1.5,
      lngMax: userPos.lng + SPAN * 1.5,
    };
  }, [userPos]);

  function toCanvas(lat, lng, w, h, bounds) {
    const x = ((lng - bounds.lngMin) / (bounds.lngMax - bounds.lngMin)) * w;
    const y = h - ((lat - bounds.latMin) / (bounds.latMax - bounds.latMin)) * h;
    return { x, y };
  }

  function fromCanvas(cx, cy, w, h, bounds) {
    const lng = (cx / w) * (bounds.lngMax - bounds.lngMin) + bounds.lngMin;
    const lat = bounds.latMin + ((h - cy) / h) * (bounds.latMax - bounds.latMin);
    return { lat, lng };
  }

  useEffect(() => {
    let t = 0;
    function draw() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const W = canvas.width, H = canvas.height;
      const bounds = getBounds();
      t += 0.04;

      ctx.clearRect(0, 0, W, H);

      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#080c18");
      bg.addColorStop(1, "#0c1422");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = "rgba(255,180,0,0.04)";
      ctx.lineWidth = 1;
      for (let i = 0; i < W; i += 36) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, H); ctx.stroke(); }
      for (let j = 0; j < H; j += 36) { ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(W, j); ctx.stroke(); }

      const center = userPos || { lat: (bounds.latMin + bounds.latMax) / 2, lng: (bounds.lngMin + bounds.lngMax) / 2 };
      const roads = [
        [[center.lat - 0.02, center.lng - 0.025], [center.lat + 0.02, center.lng + 0.025]],
        [[center.lat + 0.015, center.lng - 0.025], [center.lat - 0.015, center.lng + 0.025]],
        [[center.lat - 0.02, center.lng], [center.lat + 0.02, center.lng + 0.005]],
        [[center.lat, center.lng - 0.025], [center.lat + 0.005, center.lng + 0.025]],
        [[center.lat - 0.01, center.lng - 0.025], [center.lat - 0.008, center.lng + 0.025]],
      ];
      roads.forEach(([[la1, ln1], [la2, ln2]]) => {
        const p1 = toCanvas(la1, ln1, W, H, bounds);
        const p2 = toCanvas(la2, ln2, W, H, bounds);
        ctx.strokeStyle = "rgba(255,200,80,0.14)";
        ctx.lineWidth = 7; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        ctx.strokeStyle = "rgba(255,240,120,0.06)";
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 9]);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        ctx.setLineDash([]);
      });

      alerts.forEach((a) => {
        const { x, y } = toCanvas(a.lat, a.lng, W, H, bounds);
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) return;
        const fresh = Date.now() - a.time < 300000;
        const pulse = (Math.sin(t * 2.5) + 1) / 2;
        if (fresh) {
          ctx.beginPath();
          ctx.arc(x, y, 16 + pulse * 12, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,60,60,${0.35 * (1 - pulse)})`;
          ctx.lineWidth = 2; ctx.stroke();
        }
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 22);
        glow.addColorStop(0, fresh ? "rgba(255,70,70,0.6)" : "rgba(255,170,0,0.4)");
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.fillStyle = fresh ? "#ff3c3c" : "#ffb830"; ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("⚠", x, y + 1);
      });

      if (userPos) {
        const { x, y } = toCanvas(userPos.lat, userPos.lng, W, H, bounds);
        const p2 = (Math.sin(t * 1.5) + 1) / 2;
        ctx.beginPath();
        ctx.arc(x, y, 28 + p2 * 8, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(68,200,255,${0.15 * (1 - p2)})`;
        ctx.lineWidth = 2; ctx.stroke();
        const ug = ctx.createRadialGradient(x, y, 0, x, y, 18);
        ug.addColorStop(0, "rgba(68,180,255,0.6)");
        ug.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = ug;
        ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#44aaff"; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff"; ctx.fill();
        ctx.fillStyle = "rgba(68,180,255,0.9)";
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        ctx.fillText("VOUS", x, y - 16);
      }

      ctx.fillStyle = "rgba(255,180,0,0.2)";
      ctx.font = "10px monospace";
      ctx.textAlign = "left";
      ctx.fillText("N ↑", 10, 20);

      animRef.current = requestAnimationFrame(draw);
    }
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [alerts, userPos, getBounds]);

  function handleClick(e) {
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top) * scaleY;
    const bounds = getBounds();
    const { lat, lng } = fromCanvas(cx, cy, canvasRef.current.width, canvasRef.current.height, bounds);
    onMapClick(lat, lng);
  }

  return (
    <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", border: "1px solid rgba(255,180,0,0.2)" }}>
      <canvas ref={canvasRef} width={520} height={300} onClick={handleClick}
        style={{ display: "block", cursor: "crosshair", width: "100%", height: "auto" }} />
      {userPos && (
        <div style={{
          position: "absolute", top: 10, right: 12,
          background: "rgba(8,12,24,0.88)", border: "1px solid rgba(68,180,255,0.3)",
          borderRadius: 6, padding: "4px 8px", fontSize: 9,
          color: "rgba(68,180,255,0.8)", fontFamily: "monospace", letterSpacing: 1,
        }}>
          📍 {userPos.lat.toFixed(4)}, {userPos.lng.toFixed(4)}
        </div>
      )}
      <div style={{
        position: "absolute", bottom: 10, right: 12, fontSize: 9,
        color: "rgba(255,180,0,0.4)", fontFamily: "monospace", letterSpacing: 1,
      }}>CLIQUEZ POUR SIGNALER</div>
    </div>
  );
}

export default function NightAlert() {
  const [screen, setScreen] = useState("login");
  const [pseudo, setPseudo] = useState("");
  const [inputPseudo, setInputPseudo] = useState("");
  const [alerts, setAlerts] = useState([]);
  const [tab, setTab] = useState("map");
  const [showForm, setShowForm] = useState(false);
  const [formDesc, setFormDesc] = useState(DESCRIPTIONS[0]);
  const [pendingCoords, setPendingCoords] = useState(null);
  const [flash, setFlash] = useState(null);
  const [voted, setVoted] = useState([]);
  const [userPos, setUserPos] = useState(null);
  const [gpsStatus, setGpsStatus] = useState("idle");
  const watchRef = useRef(null);

  function doFlash(msg, color = "#ffb830") {
    setFlash({ msg, color });
    setTimeout(() => setFlash(null), 2800);
  }

  function startGps() {
    if (!navigator.geolocation) {
      setGpsStatus("denied");
      doFlash("❌ GPS non supporté", "#ff4444");
      loadFallbackAlerts();
      return;
    }
    setGpsStatus("loading");
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setUserPos({ lat, lng });
        setGpsStatus("ok");
        setAlerts(prev => prev.length === 0 ? [
          { id: 1, pseudo: "RouteVigie", lat: lat + 0.008, lng: lng + 0.012, time: Date.now() - 120000, desc: "Phare avant gauche éteint", votes: 4 },
          { id: 2, pseudo: "NocturneDrive", lat: lat - 0.005, lng: lng + 0.018, time: Date.now() - 300000, desc: "Les deux phares très faibles", votes: 2 },
          { id: 3, pseudo: "AlexK75", lat: lat + 0.012, lng: lng - 0.008, time: Date.now() - 600000, desc: "Phare arrière cassé", votes: 7 },
        ] : prev);
      },
      () => {
        setGpsStatus("denied");
        doFlash("⚠ GPS refusé — mode manuel activé", "#ff8844");
        loadFallbackAlerts();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
  }

  function loadFallbackAlerts() {
    setAlerts([
      { id: 1, pseudo: "RouteVigie", lat: 48.8566, lng: 2.3522, time: Date.now() - 120000, desc: "Phare avant gauche éteint", votes: 4 },
      { id: 2, pseudo: "NocturneDrive", lat: 48.861, lng: 2.365, time: Date.now() - 300000, desc: "Les deux phares très faibles", votes: 2 },
      { id: 3, pseudo: "AlexK75", lat: 48.845, lng: 2.340, time: Date.now() - 600000, desc: "Phare arrière cassé", votes: 7 },
    ]);
  }

  function handleLogin() {
    if (!inputPseudo.trim()) return;
    setPseudo(inputPseudo.trim());
    setScreen("main");
    startGps();
  }

  useEffect(() => {
    return () => { if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current); };
  }, []);

  function signalAtMyPos() {
    setPendingCoords(userPos || { lat: 48.86, lng: 2.35 });
    if (!userPos) doFlash("⚠ GPS indisponible — position approximative", "#ff8844");
    setShowForm(true);
  }

  function submitAlert() {
    if (!pendingCoords) return;
    setAlerts(prev => [{
      id: Date.now(), pseudo,
      lat: pendingCoords.lat + (Math.random() - 0.5) * 0.0004,
      lng: pendingCoords.lng + (Math.random() - 0.5) * 0.0004,
      time: Date.now(), desc: formDesc, votes: 0,
    }, ...prev]);
    setShowForm(false);
    setPendingCoords(null);
    doFlash("✅ Alerte signalée avec succès !", "#44ff88");
  }

  function vote(id) {
    if (voted.includes(id)) return doFlash("Déjà confirmé.", "#ff8844");
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, votes: a.votes + 1 } : a));
    setVoted(v => [...v, id]);
    doFlash("👍 Merci, alerte confirmée !");
  }

  const s = {
    app: {
      minHeight: "100vh", background: "#080c18",
      fontFamily: "'Courier New', monospace", color: "#e8d5a0",
      display: "flex", flexDirection: "column", alignItems: "center",
      justifyContent: "center", padding: "16px", position: "relative", overflow: "hidden",
    },
    card: {
      background: "rgba(8,14,30,0.97)", border: "1px solid rgba(255,180,0,0.2)",
      borderRadius: 20, padding: "26px 22px", width: "100%", maxWidth: 560,
      position: "relative", zIndex: 1,
      boxShadow: "0 0 80px rgba(255,140,0,0.06)",
    },
    input: {
      width: "100%", background: "rgba(255,180,0,0.05)", border: "1px solid rgba(255,180,0,0.2)",
      borderRadius: 8, padding: "10px 14px", color: "#e8d5a0",
      fontFamily: "'Courier New', monospace", fontSize: 14, outline: "none", boxSizing: "border-box",
    },
    btn: {
      background: "rgba(255,180,0,0.07)", border: "1px solid rgba(255,180,0,0.25)",
      color: "#ffb830", borderRadius: 8, padding: "9px 16px",
      cursor: "pointer", fontFamily: "'Courier New', monospace", fontSize: 11, letterSpacing: 1,
    },
    btnPrimary: {
      background: "#ffb830", border: "none", color: "#080c18",
      borderRadius: 8, padding: "11px 22px", cursor: "pointer",
      fontFamily: "'Courier New', monospace", fontSize: 13, fontWeight: "bold", letterSpacing: 1,
    },
    tab: (active) => ({
      flex: 1, padding: "9px 0", textAlign: "center", cursor: "pointer", fontSize: 11, letterSpacing: 2,
      color: active ? "#ffb830" : "rgba(255,180,0,0.28)",
      borderBottom: active ? "2px solid #ffb830" : "2px solid transparent",
    }),
  };

  const gpsColors = { idle: "#555", loading: "#ffb830", ok: "#44ff88", denied: "#ff6644" };
  const gpsLabels = { idle: "GPS —", loading: "GPS…", ok: "GPS ●", denied: "GPS ✕" };

  if (screen === "login") return (
    <div style={s.app}>
      <style>{`
        @keyframes twinkle { from{opacity:.15}to{opacity:.65} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)} }
      `}</style>
      <StarField />
      <div style={{ ...s.card, maxWidth: 370, animation: "fadeUp 0.5s ease" }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: 44, marginBottom: 10 }}>🌙</div>
          <div style={{ fontSize: 26, fontWeight: "bold", letterSpacing: 5, color: "#ffb830", textShadow: "0 0 24px rgba(255,184,48,0.5)" }}>NIGHT ALERT</div>
          <div style={{ fontSize: 10, color: "rgba(255,180,0,0.35)", letterSpacing: 3, marginTop: 5 }}>RÉSEAU DE VIGILANCE NOCTURNE</div>
        </div>
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 10, color: "rgba(255,180,0,0.45)", letterSpacing: 2 }}>PSEUDO</label>
          <input style={{ ...s.input, marginTop: 6 }} placeholder="ex: RouteVigie"
            value={inputPseudo} onChange={e => setInputPseudo(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleLogin()} />
        </div>
        <div style={{
          background: "rgba(68,180,255,0.05)", border: "1px solid rgba(68,180,255,0.18)",
          borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 11,
          color: "rgba(68,180,255,0.65)", lineHeight: 1.6,
        }}>
          📍 La carte se centrera automatiquement sur votre <strong style={{ color: "#44aaff" }}>position GPS réelle</strong>.
        </div>
        <button style={{ ...s.btnPrimary, width: "100%" }} onClick={handleLogin}>
          REJOINDRE LE RÉSEAU →
        </button>
        <div style={{ textAlign: "center", marginTop: 14, fontSize: 10, color: "rgba(255,180,0,0.2)", letterSpacing: 1 }}>
          SIGNALEMENT COLLABORATIF · SÉCURITÉ ROUTIÈRE
        </div>
      </div>
    </div>
  );

  return (
    <div style={s.app}>
      <style>{`
        @keyframes twinkle { from{opacity:.15}to{opacity:.65} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)} }
        @keyframes slideDown { from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)} }
        @keyframes flashPop { 0%{opacity:0;transform:translateX(-50%) translateY(-14px)} 15%{opacity:1;transform:translateX(-50%) translateY(0)} 80%{opacity:1} 100%{opacity:0} }
        select option { background: #0a0e1a; }
        ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-track{background:transparent} ::-webkit-scrollbar-thumb{background:rgba(255,180,0,0.2);border-radius:2px}
      `}</style>
      <StarField />

      {flash && (
        <div style={{
          position: "fixed", top: 18, left: "50%",
          background: "rgba(8,14,30,0.97)", border: `1px solid ${flash.color}`,
          color: flash.color, padding: "9px 22px", borderRadius: 30, fontSize: 12,
          zIndex: 200, animation: "flashPop 2.8s ease forwards", letterSpacing: 1,
          boxShadow: `0 0 24px ${flash.color}44`, whiteSpace: "nowrap",
        }}>{flash.msg}</div>
      )}

      <div style={{ ...s.card, animation: "fadeUp 0.4s ease" }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <span style={{ fontSize: 15, color: "#ffb830", letterSpacing: 3, fontWeight: "bold" }}>🌙 NIGHT ALERT</span>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 10, color: gpsColors[gpsStatus], letterSpacing: 1 }}>{gpsLabels[gpsStatus]}</span>
            <span style={{ fontSize: 10, color: "rgba(255,180,0,0.4)" }}>
              <span style={{ color: "#44ff88", marginRight: 4 }}>●</span>{pseudo}
            </span>
          </div>
        </div>

        {/* GPS status bar */}
        {gpsStatus === "ok" && userPos && (
          <div style={{
            background: "rgba(68,180,255,0.05)", border: "1px solid rgba(68,180,255,0.15)",
            borderRadius: 7, padding: "6px 12px", marginBottom: 12, fontSize: 10,
            color: "rgba(68,180,255,0.6)", display: "flex", alignItems: "center", gap: 8,
          }}>
            <span style={{ color: "#44ff88" }}>●</span>
            Position GPS active · {userPos.lat.toFixed(5)}, {userPos.lng.toFixed(5)}
          </div>
        )}
        {gpsStatus === "denied" && (
          <div style={{
            background: "rgba(255,100,50,0.04)", border: "1px solid rgba(255,100,50,0.18)",
            borderRadius: 7, padding: "6px 12px", marginBottom: 12, fontSize: 10,
            color: "rgba(255,120,60,0.65)",
          }}>
            ⚠ GPS refusé — cliquez sur la carte pour situer manuellement
          </div>
        )}
        {gpsStatus === "loading" && (
          <div style={{
            background: "rgba(255,180,0,0.04)", border: "1px solid rgba(255,180,0,0.15)",
            borderRadius: 7, padding: "6px 12px", marginBottom: 12, fontSize: 10,
            color: "rgba(255,180,0,0.5)",
          }}>
            ⏳ Acquisition du signal GPS…
          </div>
        )}

        {/* Stats */}
        <div style={{
          display: "flex", gap: 10, marginBottom: 14,
          padding: "9px 12px", background: "rgba(255,180,0,0.03)",
          borderRadius: 10, border: "1px solid rgba(255,180,0,0.08)",
        }}>
          {[
            { val: alerts.length, label: "ALERTES", color: "#ffb830" },
            { val: alerts.filter(a => Date.now() - a.time < 300000).length, label: "RÉCENTES", color: "#ff4444" },
            { val: alerts.reduce((s, a) => s + a.votes, 0), label: "CONFIRMÉS", color: "#44aaff" },
          ].map((stat, i) => (
            <div key={i} style={{ flex: 1, textAlign: "center" }}>
              <div style={{ fontSize: 20, color: stat.color, fontWeight: "bold", lineHeight: 1 }}>{stat.val}</div>
              <div style={{ fontSize: 8, color: "rgba(255,180,0,0.3)", letterSpacing: 1, marginTop: 3 }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", borderBottom: "1px solid rgba(255,180,0,0.08)", marginBottom: 14 }}>
          <div style={s.tab(tab === "map")} onClick={() => setTab("map")}>🗺 CARTE GPS</div>
          <div style={s.tab(tab === "list")} onClick={() => setTab("list")}>📋 LISTE</div>
        </div>

        {tab === "map" && (
          <div style={{ animation: "fadeUp 0.3s ease" }}>
            <GpsMap alerts={alerts} userPos={userPos} onMapClick={(lat, lng) => { setPendingCoords({ lat, lng }); setShowForm(true); }} />
            <div style={{ marginTop: 8, fontSize: 9, color: "rgba(255,180,0,0.25)", textAlign: "center", letterSpacing: 1 }}>
              <span style={{ color: "#44aaff" }}>● </span>vous &nbsp;
              <span style={{ color: "#ff4444" }}>● </span>récent (−5min) &nbsp;
              <span style={{ color: "#ffb830" }}>● </span>ancien
            </div>
          </div>
        )}

        {tab === "list" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 285, overflowY: "auto", animation: "fadeUp 0.3s ease" }}>
            {alerts.length === 0 && (
              <div style={{ textAlign: "center", color: "rgba(255,180,0,0.22)", padding: 30, fontSize: 12 }}>
                Aucune alerte pour le moment
              </div>
            )}
            {alerts.map((a) => {
              const fresh = Date.now() - a.time < 300000;
              const dist = userPos
                ? Math.round(Math.sqrt(Math.pow((a.lat - userPos.lat) * 111000, 2) + Math.pow((a.lng - userPos.lng) * 80000, 2)))
                : null;
              return (
                <div key={a.id} style={{
                  background: "rgba(255,180,0,0.03)",
                  border: `1px solid ${fresh ? "rgba(255,60,60,0.22)" : "rgba(255,180,0,0.09)"}`,
                  borderRadius: 10, padding: "10px 12px",
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                }}>
                  <div>
                    <div style={{ fontSize: 12, color: fresh ? "#ff8888" : "#dfc880", marginBottom: 4 }}>
                      {fresh && "🔴 "}{a.desc}
                    </div>
                    <div style={{ fontSize: 9, color: "rgba(255,180,0,0.32)", letterSpacing: 0.5 }}>
                      {a.pseudo} · {timeAgo(a.time)}
                      {dist !== null && ` · ~${dist < 1000 ? dist + " m" : (dist / 1000).toFixed(1) + " km"}`}
                    </div>
                  </div>
                  <button onClick={() => vote(a.id)} style={{
                    ...s.btn, fontSize: 10, padding: "5px 9px", flexShrink: 0, marginLeft: 8,
                    borderColor: voted.includes(a.id) ? "rgba(68,255,136,0.3)" : "rgba(255,180,0,0.2)",
                    color: voted.includes(a.id) ? "#44ff88" : "#ffb830",
                  }}>
                    👍 {a.votes}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* CTA */}
        <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
          <button style={{ ...s.btn, flex: 1 }} onClick={() => { setPendingCoords(userPos || { lat: 48.86, lng: 2.35 }); setShowForm(true); }}>
            🗺 Sur la carte
          </button>
          <button style={{ ...s.btnPrimary, flex: 2 }} onClick={signalAtMyPos}>
            ⚠ {userPos ? "Signaler ici (GPS)" : "Signaler un phare"}
          </button>
        </div>
      </div>

      {/* Modal */}
      {showForm && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, padding: 16,
        }}>
          <div style={{ ...s.card, maxWidth: 370, animation: "slideDown 0.3s ease" }}>
            <div style={{ fontSize: 14, color: "#ffb830", marginBottom: 14, letterSpacing: 2 }}>⚠ NOUVEAU SIGNALEMENT</div>
            {pendingCoords && (
              <div style={{
                background: "rgba(68,180,255,0.05)", border: "1px solid rgba(68,180,255,0.18)",
                borderRadius: 7, padding: "6px 11px", marginBottom: 12, fontSize: 10,
                color: "rgba(68,180,255,0.65)",
              }}>
                📍 {pendingCoords.lat.toFixed(5)}, {pendingCoords.lng.toFixed(5)}
                {userPos && pendingCoords.lat === userPos.lat && " · votre position GPS"}
              </div>
            )}
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 10, color: "rgba(255,180,0,0.45)", letterSpacing: 2 }}>TYPE DE DÉFAUT</label>
              <select style={{ ...s.input, marginTop: 6 }} value={formDesc} onChange={e => setFormDesc(e.target.value)}>
                {DESCRIPTIONS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 10, color: "rgba(255,180,0,0.45)", letterSpacing: 2 }}>SIGNALÉ PAR</label>
              <div style={{ ...s.input, marginTop: 6, opacity: 0.5, fontSize: 13 }}>{pseudo}</div>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button style={{ ...s.btn, flex: 1 }} onClick={() => setShowForm(false)}>ANNULER</button>
              <button style={{ ...s.btnPrimary, flex: 2 }} onClick={submitAlert}>ENVOYER →</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
