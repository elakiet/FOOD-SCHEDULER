import { useState, useEffect, useRef } from "react";

const MEALS = ["Breakfast", "Lunch", "Snack", "Dinner"];

const FOOD_SUGGESTIONS = {
  Breakfast: ["Avocado Toast", "Greek Yogurt & Berries", "Oatmeal", "Scrambled Eggs", "Smoothie Bowl", "Pancakes", "Granola"],
  Lunch: ["Grilled Chicken Salad", "Quinoa Bowl", "Veggie Wrap", "Tomato Soup", "Sushi Roll", "Caesar Salad", "Pasta Primavera"],
  Snack: ["Apple & Peanut Butter", "Trail Mix", "Hummus & Veggies", "Rice Cakes", "Cheese & Crackers", "Banana", "Dark Chocolate"],
  Dinner: ["Salmon & Asparagus", "Stir Fry", "Tacos", "Grilled Steak", "Pasta Bolognese", "Curry & Rice", "Roasted Veggie Bowl"],
};

const DEFAULT_TIMES = { Breakfast: "08:00", Lunch: "12:30", Snack: "15:30", Dinner: "19:00" };
const MEAL_EMOJIS = { Breakfast: "🌅", Lunch: "☀️", Snack: "🍎", Dinner: "🌙" };
const MEAL_COLORS = {
  Breakfast: { bg: "#FFF8E7", accent: "#F4A833", text: "#7A4F00" },
  Lunch: { bg: "#E8F5E9", accent: "#4CAF50", text: "#1B5E20" },
  Snack: { bg: "#FFF3E0", accent: "#FF7043", text: "#7A2500" },
  Dinner: { bg: "#EDE7F6", accent: "#7C4DFF", text: "#311B92" },
};
const TOTAL_CALORIES = { Breakfast: 380, Lunch: 520, Snack: 180, Dinner: 640 };

const storage = {
  get: (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set: (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} },
};

const notifSupported = typeof window !== "undefined" && "Notification" in window;
const getNotifPerm = () => (notifSupported ? Notification.permission : "denied");

function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.value = freq; osc.type = "sine";
      const t = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.3, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.start(t); osc.stop(t + 0.4);
    });
  } catch {}
}

function formatTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${(h % 12) || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

function getMinutesUntil(timeStr) {
  if (!timeStr) return 999;
  try {
    const now = new Date();
    const [h, m] = timeStr.split(":").map(Number);
    const target = new Date(); target.setHours(h, m, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);
    return Math.round((target - now) / 60000);
  } catch { return 999; }
}

function buildDefaultSchedules() {
  return MEALS.reduce((acc, meal) => ({ ...acc, [meal]: { food: FOOD_SUGGESTIONS[meal][0], time: DEFAULT_TIMES[meal], notifyBefore: 10 } }), {});
}

function Toast({ toasts, removeToast }) {
  return (
    <div style={{ position: "fixed", top: 16, right: 16, left: 16, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8, pointerEvents: "none" }}>
      {toasts.map(t => (
        <div key={t.id} style={{ background: "#1a1a2e", color: "#fff", borderRadius: 16, padding: "14px 18px", display: "flex", alignItems: "center", gap: 12, boxShadow: "0 8px 32px rgba(0,0,0,0.35)", fontSize: 14, fontFamily: "'Nunito',sans-serif", animation: "slideIn 0.3s ease", pointerEvents: "all", borderLeft: `4px solid ${MEAL_COLORS[t.meal]?.accent || "#F4A833"}`, maxWidth: 480, margin: "0 auto", width: "100%" }}>
          <span style={{ fontSize: 22 }}>{MEAL_EMOJIS[t.meal] || "🍽"}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, marginBottom: 2 }}>{t.title}</div>
            <div style={{ opacity: 0.75, fontSize: 13 }}>{t.body}</div>
          </div>
          <button onClick={() => removeToast(t.id)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", fontSize: 22, opacity: 0.5, padding: "4px 8px", WebkitTapHighlightColor: "transparent" }}>×</button>
        </div>
      ))}
    </div>
  );
}

function MealCard({ meal, schedule, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [tempFood, setTempFood] = useState(schedule.food);
  const [tempTime, setTempTime] = useState(schedule.time);
  const colors = MEAL_COLORS[meal];
  const minutesLeft = getMinutesUntil(schedule.time);
  const isUpcoming = minutesLeft <= 60;

  useEffect(() => { setTempFood(schedule.food); setTempTime(schedule.time); }, [schedule.food, schedule.time]);

  return (
    <div style={{ background: colors.bg, borderRadius: 20, padding: "18px 20px", boxShadow: isUpcoming ? `0 0 0 2px ${colors.accent}, 0 8px 24px rgba(0,0,0,0.08)` : "0 4px 16px rgba(0,0,0,0.07)", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: -20, right: -20, width: 80, height: 80, borderRadius: "50%", background: colors.accent, opacity: 0.1 }} />
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
        <div>
          <span style={{ fontSize: 26 }}>{MEAL_EMOJIS[meal]}</span>
          <span style={{ display: "block", fontFamily: "'Playfair Display',serif", fontSize: 20, fontWeight: 700, color: colors.text, marginTop: 2 }}>{meal}</span>
        </div>
        {isUpcoming && <span style={{ background: colors.accent, color: "#fff", borderRadius: 20, padding: "4px 10px", fontSize: 11, fontWeight: 800, textTransform: "uppercase" }}>{minutesLeft <= 5 ? "Now!" : `${minutesLeft}m`}</span>}
      </div>
      {editing ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <label style={{ fontSize: 12, fontWeight: 700, color: colors.text }}>TIME</label>
          <input type="time" value={tempTime} onChange={e => setTempTime(e.target.value)} style={{ border: `2px solid ${colors.accent}`, borderRadius: 10, padding: "10px 12px", fontSize: 16, background: "#fff", color: "#333", outline: "none", width: "100%" }} />
          <label style={{ fontSize: 12, fontWeight: 700, color: colors.text }}>FOOD</label>
          <input value={tempFood} onChange={e => setTempFood(e.target.value)} placeholder="Enter food or choose below" style={{ border: `2px solid ${colors.accent}`, borderRadius: 10, padding: "10px 12px", fontSize: 15, background: "#fff", color: "#333", outline: "none", width: "100%" }} />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
            {FOOD_SUGGESTIONS[meal].map(f => (
              <button key={f} onClick={() => setTempFood(f)} style={{ background: tempFood === f ? colors.accent : "#fff", color: tempFood === f ? "#fff" : colors.text, border: `1.5px solid ${colors.accent}`, borderRadius: 20, padding: "6px 12px", fontSize: 12, cursor: "pointer", fontWeight: 600, WebkitTapHighlightColor: "transparent", touchAction: "manipulation" }}>{f}</button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
            <button onClick={() => { onUpdate(meal, { food: tempFood, time: tempTime }); setEditing(false); }} style={{ flex: 1, background: colors.accent, color: "#fff", border: "none", borderRadius: 12, padding: "12px", fontSize: 14, fontWeight: 700, cursor: "pointer", WebkitTapHighlightColor: "transparent", touchAction: "manipulation" }}>Save</button>
            <button onClick={() => { setTempFood(schedule.food); setTempTime(schedule.time); setEditing(false); }} style={{ flex: 1, background: "#fff", color: colors.text, border: `1.5px solid ${colors.accent}`, borderRadius: 12, padding: "12px", fontSize: 14, fontWeight: 700, cursor: "pointer", WebkitTapHighlightColor: "transparent", touchAction: "manipulation" }}>Cancel</button>
          </div>
        </div>
      ) : (
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#222" }}>{schedule.food}</div>
              <div style={{ fontSize: 14, color: "#888", marginTop: 3 }}>🕐 {formatTime(schedule.time)}</div>
            </div>
            <button onClick={() => setEditing(true)} style={{ background: "#fff", border: `1.5px solid ${colors.accent}`, color: colors.accent, borderRadius: 10, padding: "8px 16px", fontSize: 13, cursor: "pointer", fontWeight: 700, WebkitTapHighlightColor: "transparent", touchAction: "manipulation" }}>Edit</button>
          </div>
          <div style={{ marginTop: 10, background: "#fff", borderRadius: 10, padding: "6px 12px", fontSize: 12, color: "#888", display: "inline-flex", alignItems: "center", gap: 6 }}>🔔 Notify {schedule.notifyBefore} min before</div>
        </div>
      )}
    </div>
  );
}

export default function FoodScheduler() {
  const [schedules, setSchedules] = useState(() => {
    const saved = storage.get("foodSchedules");
    if (saved && typeof saved === "object" && MEALS.every(m => saved[m])) return saved;
    return buildDefaultSchedules();
  });
  const [toasts, setToasts] = useState([]);
  const [notifPerm, setNotifPerm] = useState(getNotifPerm);
  const [activeTab, setActiveTab] = useState("today");
  const [swReady, setSwReady] = useState(false);
  const timersRef = useRef({});
  const toastIdRef = useRef(0);
  const isPWA = typeof window !== "undefined" && window.matchMedia("(display-mode: standalone)").matches;

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready.then(() => setSwReady(true)).catch(() => {});
    }
  }, []);

  useEffect(() => { storage.set("foodSchedules", schedules); }, [schedules]);

  const addToast = (meal, title, body) => {
    playChime();
    const id = ++toastIdRef.current;
    setToasts(prev => [...prev, { id, meal, title, body }]);
    setTimeout(() => setToasts(prev => prev.filter(x => x.id !== id)), 6000);
  };

  const removeToast = (id) => setToasts(prev => prev.filter(x => x.id !== id));

  const requestNotifPermission = async () => {
    if (!notifSupported) {
      addToast("Breakfast", "iOS tip 📱", "Add to Home Screen, then open from there for the best experience!");
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotifPerm(perm);
      if (perm === "granted") addToast("Breakfast", "Notifications enabled! 🎉", "You'll get reminders before each meal.");
      else addToast("Breakfast", "Permission denied", "Go to Settings → Safari → Notifications to enable.");
    } catch { addToast("Breakfast", "Couldn't enable", "Try Settings → Safari → Notifications."); }
  };

  const scheduleNotification = (meal, time, notifyBefore, food) => {
    if (timersRef.current[meal]) clearTimeout(timersRef.current[meal]);
    try {
      const [h, m] = time.split(":").map(Number);
      const now = new Date();
      const target = new Date(); target.setHours(h, m, 0, 0);
      if (target <= now) target.setDate(target.getDate() + 1);
      const delay = new Date(target.getTime() - notifyBefore * 60000) - now;
      if (delay > 0 && delay < 86400000) {
        timersRef.current[meal] = setTimeout(() => {
          addToast(meal, `${MEAL_EMOJIS[meal]} Time for ${meal}!`, `${food} is up in ${notifyBefore} minutes`);
          if (notifSupported && Notification.permission === "granted") {
            try { new Notification(`Time for ${meal}! ${MEAL_EMOJIS[meal]}`, { body: `${food} in ${notifyBefore} min` }); } catch {}
          }
        }, delay);
        // Tell service worker — fires even when app is backgrounded (PWA only)
        if (swReady && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: "SCHEDULE_NOTIFICATION", meal, food, delayMs: delay, notifyBefore });
        }
      }
    } catch {}
  };

  useEffect(() => {
    MEALS.forEach(meal => { const s = schedules[meal]; if (s) scheduleNotification(meal, s.time, s.notifyBefore, s.food); });
    return () => Object.values(timersRef.current).forEach(clearTimeout);
  }, [schedules, notifPerm, swReady]);

  const handleUpdate = (meal, updates) => {
    setSchedules(prev => ({ ...prev, [meal]: { ...prev[meal], ...updates } }));
    const merged = { ...schedules[meal], ...updates };
    addToast(meal, `${meal} updated!`, `${merged.food} at ${formatTime(merged.time)}`);
  };

  const totalCals = MEALS.reduce((s, m) => s + TOTAL_CALORIES[m], 0);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=Nunito:wght@400;600;700;800&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html { -webkit-text-size-adjust: 100%; }
        body { background: #f5f0eb; font-family: 'Nunito', sans-serif; overscroll-behavior-y: contain; }
        input, select, button { font-family: 'Nunito', sans-serif; }
        @keyframes slideIn { from { transform: translateY(-20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .card-anim { animation: fadeUp 0.4s ease both; }
        .card-anim:nth-child(1){animation-delay:0.05s} .card-anim:nth-child(2){animation-delay:0.1s} .card-anim:nth-child(3){animation-delay:0.15s} .card-anim:nth-child(4){animation-delay:0.2s}
      `}</style>
      <Toast toasts={toasts} removeToast={removeToast} />
      <div style={{ minHeight: "100dvh", background: "#f5f0eb", paddingBottom: 48 }}>
        {!isPWA && (
          <div style={{ background: "#F4A833", padding: "10px 16px", textAlign: "center", fontSize: 13, fontWeight: 700, color: "#fff" }}>
            📲 Tap Share → "Add to Home Screen" for background notifications!
          </div>
        )}
        <div style={{ background: "#1a1a2e", paddingTop: "max(env(safe-area-inset-top,0px),20px)", paddingBottom: 20, paddingLeft: 20, paddingRight: 20, position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: -30, right: -30, width: 120, height: 120, borderRadius: "50%", background: "#F4A833", opacity: 0.15 }} />
          <div style={{ position: "absolute", bottom: -20, left: -20, width: 80, height: 80, borderRadius: "50%", background: "#7C4DFF", opacity: 0.2 }} />
          <div style={{ maxWidth: 500, margin: "0 auto", position: "relative" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <h1 style={{ fontFamily: "'Playfair Display',serif", fontSize: 26, color: "#fff", fontWeight: 900 }}>Nourish 🍽</h1>
                <p style={{ color: "#aaa", fontSize: 13, marginTop: 2 }}>{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
              </div>
              {notifPerm !== "granted"
                ? <button onClick={requestNotifPermission} style={{ background: "#F4A833", color: "#fff", border: "none", borderRadius: 12, padding: "10px 14px", fontSize: 12, fontWeight: 800, cursor: "pointer", WebkitTapHighlightColor: "transparent", touchAction: "manipulation" }}>🔔 Enable Alerts</button>
                : <div style={{ color: "#4CAF50", fontSize: 13, fontWeight: 700 }}>✓ Alerts on</div>}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 16, background: "rgba(255,255,255,0.07)", borderRadius: 16, padding: "12px 16px" }}>
              {MEALS.map(meal => (
                <div key={meal} style={{ flex: 1, textAlign: "center" }}>
                  <div style={{ fontSize: 18 }}>{MEAL_EMOJIS[meal]}</div>
                  <div style={{ fontSize: 10, color: "#aaa", marginTop: 2 }}>{meal.slice(0, 3)}</div>
                  <div style={{ fontSize: 13, color: MEAL_COLORS[meal].accent, fontWeight: 800 }}>{TOTAL_CALORIES[meal]}</div>
                </div>
              ))}
              <div style={{ flex: 1, textAlign: "center", borderLeft: "1px solid rgba(255,255,255,0.1)", paddingLeft: 8 }}>
                <div style={{ fontSize: 18 }}>🔥</div>
                <div style={{ fontSize: 10, color: "#aaa", marginTop: 2 }}>Total</div>
                <div style={{ fontSize: 13, color: "#fff", fontWeight: 800 }}>{totalCals}</div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ maxWidth: 500, margin: "0 auto", padding: "16px 16px 0" }}>
          <div style={{ display: "flex", background: "#fff", borderRadius: 14, padding: 4, boxShadow: "0 2px 10px rgba(0,0,0,0.06)" }}>
            {["today", "notify"].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{ flex: 1, padding: "10px 0", border: "none", cursor: "pointer", borderRadius: 10, fontWeight: 700, fontSize: 13, transition: "all 0.2s", background: activeTab === tab ? "#1a1a2e" : "transparent", color: activeTab === tab ? "#fff" : "#888", WebkitTapHighlightColor: "transparent", touchAction: "manipulation" }}>
                {tab === "today" ? "📅 Today's Meals" : "🔔 Notifications"}
              </button>
            ))}
          </div>
        </div>

        <div style={{ maxWidth: 500, margin: "0 auto", padding: "16px" }}>
          {activeTab === "today" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {MEALS.map(meal => <div key={meal} className="card-anim"><MealCard meal={meal} schedule={schedules[meal]} onUpdate={handleUpdate} /></div>)}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ background: "#fff", borderRadius: 20, padding: "18px 20px", boxShadow: "0 4px 16px rgba(0,0,0,0.07)" }}>
                <h3 style={{ fontFamily: "'Playfair Display',serif", fontSize: 18, marginBottom: 4, color: "#1a1a2e" }}>Notification Settings</h3>
                <p style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>Set how many minutes before each meal you'd like a reminder.</p>
                {MEALS.map(meal => {
                  const colors = MEAL_COLORS[meal];
                  return (
                    <div key={meal} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid #f0f0f0" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: 22 }}>{MEAL_EMOJIS[meal]}</span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 15, color: "#1a1a2e" }}>{meal}</div>
                          <div style={{ fontSize: 12, color: "#888" }}>{formatTime(schedules[meal].time)}</div>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 12, color: "#888" }}>Notify</span>
                        <select value={schedules[meal].notifyBefore} onChange={e => handleUpdate(meal, { notifyBefore: Number(e.target.value) })} style={{ border: `2px solid ${colors.accent}`, borderRadius: 10, padding: "8px 10px", fontSize: 14, fontWeight: 700, color: colors.text, background: colors.bg, cursor: "pointer", outline: "none" }}>
                          {[5, 10, 15, 20, 30].map(n => <option key={n} value={n}>{n} min</option>)}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ background: "#1a1a2e", borderRadius: 20, padding: "18px 20px", color: "#fff" }}>
                <div style={{ fontFamily: "'Playfair Display',serif", fontSize: 16, marginBottom: 10 }}>🔔 Status</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[
                    { label: "Push Notifications", ok: notifPerm === "granted", okText: "✓ On", failText: notifSupported ? "Off" : "iOS limited" },
                    { label: "Service Worker", ok: swReady, okText: "✓ Active", failText: "Loading..." },
                    { label: "Installed as App", ok: isPWA, okText: "✓ Yes", failText: "Add to Home Screen" },
                  ].map(row => (
                    <div key={row.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(255,255,255,0.07)", borderRadius: 12, padding: "12px 16px" }}>
                      <span style={{ fontSize: 13, color: "#ccc" }}>{row.label}</span>
                      <span style={{ padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 800, background: row.ok ? "#4CAF50" : "#F4A833", color: "#fff" }}>{row.ok ? row.okText : row.failText}</span>
                    </div>
                  ))}
                </div>
                {!isPWA && (
                  <div style={{ marginTop: 12, background: "rgba(244,168,51,0.15)", borderRadius: 12, padding: "12px 14px", fontSize: 13, color: "#F4A833", lineHeight: 1.6 }}>
                    📲 <strong>iPhone:</strong> Tap Share → "Add to Home Screen" → open from there to get background notifications.
                  </div>
                )}
                {notifPerm !== "granted" && notifSupported && (
                  <button onClick={requestNotifPermission} style={{ width: "100%", marginTop: 12, background: "#F4A833", color: "#fff", border: "none", borderRadius: 12, padding: "14px", fontSize: 14, fontWeight: 700, cursor: "pointer", WebkitTapHighlightColor: "transparent", touchAction: "manipulation" }}>
                    Enable Push Notifications
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
