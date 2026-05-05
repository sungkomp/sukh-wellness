/**
 * SukhApp v2 — Production React + Supabase
 * ─────────────────────────────────────────
 * Features:
 *  ✅ Supabase Auth (Email + Google OAuth)
 *  ✅ Real-time wellness log persistence
 *  ✅ Ritual completions per day
 *  ✅ Knowledge Base with AI context injection
 *  ✅ Chat history saved to DB
 *  ✅ Herb database from Supabase
 *  ✅ Dashboard with live charts
 *
 * Env vars needed (.env):
 *  VITE_SUPABASE_URL=https://xxxx.supabase.co
 *  VITE_SUPABASE_ANON_KEY=eyJ...
 */

import { useState, useEffect, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  LineChart, Line, BarChart, Bar, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from "recharts";

/* ─── Supabase client ────────────────────────────────────── */
const supabase = createClient(
  import.meta.env?.VITE_SUPABASE_URL  || "https://YOUR_PROJECT.supabase.co",
  import.meta.env?.VITE_SUPABASE_ANON_KEY || "YOUR_ANON_KEY"
);

/* ─── Theme ──────────────────────────────────────────────── */
const C = {
  bg:"#0a1510", bg2:"#0f1e16", bg3:"#142318",
  card:"rgba(255,255,255,0.04)", cardH:"rgba(255,255,255,0.07)",
  border:"rgba(200,230,200,0.1)", borderB:"rgba(200,230,200,0.18)",
  gold:"#c9a84c", goldL:"#e8c96a",
  green:"#3d7a52", greenL:"#5aaf78", greenD:"#2a5438", greenXL:"#8fd4a8",
  text:"#e8e0d0", textM:"#a89e88", textD:"#6b6358",
  amber:"#e67e22", violet:"#7b5ea7", teal:"#2a7a6a", red:"#c0392b",
};

/* ─── Static data ────────────────────────────────────────── */
const RITUALS = [
  { time:"05:30", name:"ตื่นนอนพร้อมดวงอาทิตย์", en:"Sunrise Wake",    icon:"🌅", dur:5,  cat:"morning",   desc:"Circadian rhythm optimization" },
  { time:"05:35", name:"น้ำอุ่นขิง-มะนาว",        en:"Ginger Water",   icon:"🫖", dur:5,  cat:"morning",   desc:"Liver detox + metabolism activation" },
  { time:"05:40", name:"อานาปานสติ 20 นาที",      en:"Breath Meditation", icon:"🧘", dur:20, cat:"morning", desc:"Cortisol reduction, HRV improvement" },
  { time:"06:00", name:"ท่าฤๅษีดัดตน",             en:"Reusi Dat Ton",  icon:"🤸", dur:30, cat:"morning",   desc:"Sen line activation, Thai yoga" },
  { time:"07:00", name:"อาหารเช้า anti-aging",    en:"Longevity Breakfast", icon:"🥗", dur:20, cat:"morning", desc:"Protein + good fats + herbs" },
  { time:"12:00", name:"หยุดพัก + เดิน",           en:"Movement Break", icon:"🚶", dur:10, cat:"afternoon", desc:"Post-lunch glucose control" },
  { time:"12:15", name:"ชาสมุนไพร",               en:"Herbal Tea",     icon:"🍵", dur:10, cat:"afternoon", desc:"ขมิ้น หรือ กระชาย" },
  { time:"17:00", name:"ออกกำลังกาย",              en:"Resistance Training", icon:"💪", dur:45, cat:"afternoon", desc:"Muscle mass = #1 longevity marker" },
  { time:"18:30", name:"นวดเส้น self-massage",     en:"Sen Massage",    icon:"🤲", dur:20, cat:"evening",   desc:"เส้นพลังงาน + lymphatic drainage" },
  { time:"19:00", name:"อาหารเย็นมื้อเบา",         en:"Light Dinner",   icon:"🍲", dur:30, cat:"evening",   desc:"Time-restricted eating (TRE)" },
  { time:"20:00", name:"เมตตาภาวนา",              en:"Metta Meditation", icon:"💚", dur:15, cat:"evening",  desc:"HRV↑, longevity cytokines↑" },
  { time:"21:00", name:"อ่าน / ลดแสง",             en:"Wind Down",      icon:"📖", dur:60, cat:"evening",   desc:"Melatonin production" },
  { time:"22:00", name:"นอนหลับ",                  en:"Sleep",          icon:"😴", dur:0,  cat:"evening",   desc:"HGH หลั่ง, DNA repair" },
];

const QUICK_ASKS = [
  "สมุนไพรไทยที่ดีที่สุดสำหรับ anti-aging คืออะไร?",
  "เส้นสิบ (Sen lines) คืออะไร และช่วย longevity ได้อย่างไร?",
  "Autophagy คืออะไร? อาหารไทยช่วยกระตุ้นได้ไหม?",
  "วิปัสสนาช่วยยืด telomere จริงไหม? มีงานวิจัยอะไรบ้าง?",
  "ขอ daily protocol สำหรับคนอายุ 30+ ที่อยากอายุยืน",
  "NAD+ กับสมุนไพรไทย มีความสัมพันธ์กันอย่างไร?",
];

const AI_SYSTEM = (knowledgeContext, profile) => `You are SukhAI — the expert wellness advisor for SUKH (สุข), a Thai Traditional Wellness & Longevity platform.

User context: ${profile ? `${profile.name}, goals: ${(profile.goals || []).join(", ")}` : "new user"}

Your expertise spans:
- Thai Traditional Medicine (แพทย์แผนไทย): herbs (สมุนไพร), Sen lines (เส้นสิบ), Reusi Dat Ton, Thai massage
- Longevity science: telomeres, autophagy, AMPK, sirtuins, NAD+, senescent cells, mitochondrial health
- Thai longevity diet: anti-inflammatory foods, time-restricted eating, fermented foods
- Thai meditation traditions: Vipassana (วิปัสสนา), Anapanasati (อานาปานสติ), Metta (เมตตาภาวนา)

Response style:
- Warm, expert, bilingual Thai-English naturally mixed
- 2–4 concise paragraphs
- Always bridge ancient Thai wisdom ↔ modern longevity science
- Include Thai terms with translations in parentheses
- End with "💊 Protocol" or "🌿 วิธีปฏิบัติ" — a concrete, actionable tip
${knowledgeContext ? `\n\n📚 User's Personal Knowledge Base:\n${knowledgeContext.slice(0, 3000)}` : ""}`;

/* ─── DB helpers (inline, no separate file needed for demo) ── */
const db = {
  async getProfile(uid)     { const {data} = await supabase.from("profiles").select("*").eq("id",uid).single(); return data; },
  async updateProfile(uid,u){ const {data} = await supabase.from("profiles").update(u).eq("id",uid).select().single(); return data; },
  async getLogs(uid)        { const {data} = await supabase.from("wellness_logs").select("*").eq("user_id",uid).order("log_date",{ascending:false}).limit(30); return data||[]; },
  async upsertLog(uid,log)  { const {data} = await supabase.from("wellness_logs").upsert({user_id:uid,...log},{onConflict:"user_id,log_date"}).select().single(); return data; },
  async getRituals(uid)     { const today=new Date().toISOString().split("T")[0]; const {data} = await supabase.from("ritual_completions").select("ritual_key,completed").eq("user_id",uid).eq("log_date",today); return Object.fromEntries((data||[]).map(r=>[r.ritual_key,r.completed])); },
  async toggleRitual(uid,key,val) { const today=new Date().toISOString().split("T")[0]; await supabase.from("ritual_completions").upsert({user_id:uid,log_date:today,ritual_key:key,completed:val},{onConflict:"user_id,log_date,ritual_key"}); },
  async getKnowledge(uid)   { const {data} = await supabase.from("knowledge_items").select("*").eq("user_id",uid).eq("is_active",true).order("created_at",{ascending:false}); return data||[]; },
  async addKnowledge(uid,o) { const {data} = await supabase.from("knowledge_items").insert({user_id:uid,...o}).select().single(); return data; },
  async deleteKnowledge(id) { await supabase.from("knowledge_items").update({is_active:false}).eq("id",id); },
  async saveChat(uid,sid,o) { await supabase.from("chat_history").insert({user_id:uid,session_id:sid,...o}); },
  async getHerbs()          { const {data} = await supabase.from("herbs").select("*").order("name_en"); return data||[]; },
};

/* ─── Hooks ─────────────────────────────────────────────── */
function useAuth() {
  const [user, setUser]       = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) { const p = await db.getProfile(u.id); setProfile(p); }
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_e, session) => {
        const u = session?.user ?? null;
        setUser(u);
        if (u) { const p = await db.getProfile(u.id); setProfile(p); }
        else setProfile(null);
      }
    );
    return () => subscription.unsubscribe();
  }, []);

  return { user, profile, setProfile, loading };
}

/* ─── MAIN APP ───────────────────────────────────────────── */
export default function SukhApp() {
  const { user, profile, setProfile, loading: authLoading } = useAuth();
  const [tab, setTab]   = useState("dashboard");
  const [sideOpen, setSideOpen] = useState(true);
  const [toasts, setToasts] = useState([]);

  // Data states
  const [logs, setLogs]             = useState([]);
  const [rituals, setRituals]       = useState({});
  const [knowledge, setKnowledge]   = useState([]);
  const [herbs, setHerbs]           = useState([]);
  const [chatMsgs, setChatMsgs]     = useState([]);
  const [sessionId]                 = useState(() => crypto.randomUUID());

  // Load on user
  useEffect(() => {
    if (!user) return;
    Promise.all([
      db.getLogs(user.id).then(setLogs),
      db.getRituals(user.id).then(setRituals),
      db.getKnowledge(user.id).then(setKnowledge),
      db.getHerbs().then(setHerbs),
    ]);
  }, [user]);

  const toast = (msg, type = "success") => {
    const id = Date.now();
    setToasts(p => [...p, { id, msg, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 3000);
  };

  // Knowledge context for AI
  const knowledgeCtx = knowledge.map(k => `### ${k.title}\n${k.content}`).join("\n\n---\n\n");

  if (authLoading) return <Splash />;
  if (!user)       return <AuthScreen toast={toast} />;

  const TABS = [
    { id:"dashboard", icon:"📊", label:"Dashboard" },
    { id:"chat",      icon:"🤖", label:"AI Advisor" },
    { id:"tracker",   icon:"📋", label:"Tracker" },
    { id:"herbs",     icon:"🌿", label:"Herb DB" },
    { id:"ritual",    icon:"☯️", label:"Daily Ritual" },
    { id:"knowledge", icon:"📚", label:"Knowledge" },
    { id:"settings",  icon:"⚙️", label:"Settings" },
  ];

  return (
    <div style={S.root}>
      <style>{CSS}</style>

      {/* Toast notifications */}
      <div style={S.toastStack}>
        {toasts.map(t => (
          <div key={t.id} className="toast" style={{ ...S.toast, background: t.type==="error" ? "#c0392b" : C.green }}>
            {t.type === "success" ? "✓" : "✕"} {t.msg}
          </div>
        ))}
      </div>

      {/* Sidebar */}
      <aside style={{ ...S.side, width: sideOpen ? 224 : 60 }}>
        <div style={S.sideHead}>
          <button onClick={() => setSideOpen(o=>!o)} style={S.menuBtn}>☰</button>
          {sideOpen && <span style={S.brand}>สุข <span style={S.brandEn}>SUKH</span></span>}
        </div>

        {sideOpen && profile && (
          <div style={S.userChip}>
            <div style={S.ava}>{(profile.name||"U")[0].toUpperCase()}</div>
            <div style={{ overflow:"hidden" }}>
              <div style={S.uName}>{profile.name}</div>
              <div style={S.uEmail}>{user.email}</div>
            </div>
          </div>
        )}

        <nav style={S.nav}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{ ...S.navBtn, background: tab===t.id ? `${C.green}28` : "transparent",
                borderLeft: `2px solid ${tab===t.id ? C.green : "transparent"}` }}>
              <span style={{ fontSize:18, lineHeight:1 }}>{t.icon}</span>
              {sideOpen && <span style={{ color: tab===t.id ? C.greenL : C.textM, fontSize:13 }}>{t.label}</span>}
            </button>
          ))}
        </nav>

        {sideOpen && (
          <>
            <div style={S.sideDivider} />
            <button onClick={async () => { await supabase.auth.signOut(); }} style={S.signOutBtn}>
              ↩ ออกจากระบบ
            </button>
            <div style={S.sideFoot}>
              <div style={{ fontSize:10, color:C.textD }}>Claude AI × Supabase</div>
              <div style={{ fontSize:10, color:C.textD }}>v2.0 · Production</div>
            </div>
          </>
        )}
      </aside>

      {/* Main */}
      <main style={S.main}>
        {tab==="dashboard" && (
          <DashboardTab logs={logs} rituals={rituals} knowledge={knowledge} profile={profile} />
        )}
        {tab==="chat" && (
          <ChatTab
            msgs={chatMsgs} setMsgs={setChatMsgs}
            profile={profile} knowledge={knowledgeCtx}
            userId={user.id} sessionId={sessionId}
            toast={toast}
          />
        )}
        {tab==="tracker" && (
          <TrackerTab
            logs={logs} userId={user.id}
            onSave={async (logData) => {
              const today = new Date().toISOString().split("T")[0];
              const saved = await db.upsertLog(user.id, {
                log_date: today,
                sleep_hrs: parseFloat(logData.sleep)||null,
                water_glasses: parseInt(logData.water)||null,
                meditation_min: parseInt(logData.meditation)||null,
                exercise_min: parseInt(logData.exercise)||null,
                mood_score: parseInt(logData.mood)||null,
                herbs_taken: logData.herbs ? logData.herbs.split(",").map(h=>h.trim()) : [],
                notes: logData.notes||null,
              });
              setLogs(p => { const i=p.findIndex(l=>l.log_date===today); return i>=0 ? p.map((l,idx)=>idx===i?saved:l) : [saved,...p]; });
              toast("บันทึกสำเร็จ! 💪");
            }}
          />
        )}
        {tab==="herbs" && (
          <HerbsTab herbs={herbs}
            onAskAI={(h) => {
              setTab("chat");
              setChatMsgs(p => [...p, { role:"user", content:`บอกรายละเอียดเกี่ยวกับ ${h.name_th} (${h.name_en}) และ longevity mechanism` }]);
            }}
          />
        )}
        {tab==="ritual" && (
          <RitualTab rituals={RITUALS} checked={rituals}
            onToggle={async (key) => {
              const next = !rituals[key];
              setRituals(p => ({ ...p, [key]: next }));
              await db.toggleRitual(user.id, key, next);
            }}
          />
        )}
        {tab==="knowledge" && (
          <KnowledgeTab items={knowledge}
            onAdd={async (title, content, tags) => {
              const saved = await db.addKnowledge(user.id, { title, content, tags });
              setKnowledge(p => [saved, ...p]);
              toast("เพิ่ม Knowledge เรียบร้อย! 📚");
            }}
            onDelete={async (id) => {
              await db.deleteKnowledge(id);
              setKnowledge(p => p.filter(k => k.id !== id));
              toast("ลบแล้ว");
            }}
          />
        )}
        {tab==="settings" && (
          <SettingsTab profile={profile} userId={user.id}
            onSave={async (updates) => {
              const saved = await db.updateProfile(user.id, updates);
              setProfile(saved);
              toast("บันทึกโปรไฟล์แล้ว ✓");
            }}
          />
        )}
      </main>
    </div>
  );
}

/* ─── SPLASH ─────────────────────────────────────────────── */
function Splash() {
  return (
    <div style={{ ...S.authRoot, justifyContent:"center", alignItems:"center", display:"flex", flexDirection:"column", gap:16 }}>
      <div style={{ fontSize:48 }}>🌿</div>
      <div style={{ fontSize:22, color:C.gold, fontWeight:700 }}>สุข · SUKH</div>
      <div style={S.spinner} />
    </div>
  );
}

/* ─── AUTH SCREEN ────────────────────────────────────────── */
function AuthScreen({ toast }) {
  const [mode, setMode]   = useState("login");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    setLoading(true);
    try {
      if (mode === "register") {
        const { error } = await supabase.auth.signUp({
          email: fd.get("email"), password: fd.get("password"),
          options: { data: { name: fd.get("name") } },
        });
        if (error) throw error;
        toast("ส่งอีเมลยืนยันแล้ว! กรุณาตรวจสอบ inbox ครับ");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: fd.get("email"), password: fd.get("password"),
        });
        if (error) throw error;
      }
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/` },
    });
  };

  return (
    <div style={S.authRoot}>
      <div style={S.authLeft}>
        <div style={S.authTagCloud}>
          {["สมุนไพรไทย","Longevity","วิปัสสนา","Autophagy","เส้นสิบ","Anti-aging","Telomeres","สมดุล"].map((t,i) => (
            <span key={t} style={{ ...S.tagFloat, animationDelay:`${i*0.4}s`, top:`${8+i*10}%`, left:`${5+((i*17)%70)}%` }}>{t}</span>
          ))}
        </div>
        <div style={S.authLeftContent}>
          <div style={{ fontSize:56 }}>🌿</div>
          <div style={S.heroTitle}>สุข</div>
          <div style={S.heroSub}>Thai Wellness Longevity Platform</div>
          <div style={S.heroDesc}>ผสาน ภูมิปัญญาแพทย์แผนไทย กับ วิทยาศาสตร์ Longevity สมัยใหม่ เพื่อชีวิตที่ยืนยาวและมีสุขภาพดี</div>
        </div>
      </div>

      <div style={S.authRight}>
        <div style={S.authCard}>
          <h2 style={S.authTitle}>{mode === "login" ? "เข้าสู่ระบบ" : "สร้างบัญชีใหม่"}</h2>

          <button onClick={handleGoogle} style={S.googleBtn}>
            <span>G</span> Continue with Google
          </button>

          <div style={S.orDivider}><span>หรือ</span></div>

          <form onSubmit={handleSubmit} style={{ display:"flex", flexDirection:"column", gap:12 }}>
            {mode === "register" && (
              <input name="name" placeholder="ชื่อของคุณ / Name" required style={S.inp} />
            )}
            <input name="email" type="email" placeholder="อีเมล / Email" required style={S.inp} />
            <input name="password" type="password" placeholder="รหัสผ่าน / Password" required style={S.inp} minLength={6} />
            <button type="submit" disabled={loading} style={S.authBtn}>
              {loading ? "กำลังโหลด..." : mode === "login" ? "เข้าสู่ระบบ →" : "เริ่มต้นการเดินทาง →"}
            </button>
          </form>

          <div style={S.authSwitch}>
            {mode === "login" ? "ยังไม่มีบัญชี?" : "มีบัญชีแล้ว?"}
            {" "}<button onClick={() => setMode(m => m==="login"?"register":"login")} style={S.switchBtn}>
              {mode === "login" ? "สมัครสมาชิกฟรี" : "เข้าสู่ระบบ"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── DASHBOARD ──────────────────────────────────────────── */
const RADAR_BASE = [
  {s:"สมุนไพร"},{s:"สมาธิ"},{s:"นวด"},{s:"อาหาร"},{s:"ออกกำลัง"},{s:"นอนหลับ"},
];

function DashboardTab({ logs, rituals, knowledge, profile }) {
  const todayScore = logs[0]?.score || 0;
  const avg7 = logs.slice(0,7).length ? Math.round(logs.slice(0,7).reduce((a,b)=>a+(b.score||0),0)/Math.min(logs.slice(0,7).length,7)) : 0;
  const streak = logs.filter((l,i)=>i<7&&(l.score||0)>=60).length;

  const chartData = logs.slice(0,7).reverse().map(l => ({
    day: new Date(l.log_date).toLocaleDateString("th-TH",{weekday:"short"}),
    score: l.score||0, sleep: l.sleep_hrs||0, mood: l.mood_score||0,
  }));

  const radarData = RADAR_BASE.map((r,i) => ({
    ...r, A: [
      logs[0]?.herbs_taken?.length>0?85:40,
      logs[0]?.meditation_min>=20?80:50,
      55, 70,
      logs[0]?.exercise_min>=30?78:45,
      logs[0]?.sleep_hrs>=7?88:55,
    ][i]
  }));

  return (
    <div style={S.page}>
      <div style={S.pageHeader}>
        <div>
          <h1 style={S.pageTitle}>สวัสดีครับ {profile?.name?.split(" ")[0] || ""} 🙏</h1>
          <p style={S.pageSub}>ภาพรวมสุขภาพของคุณวันนี้</p>
        </div>
        <div style={S.dateChip}>{new Date().toLocaleDateString("th-TH",{weekday:"long",day:"numeric",month:"long"})}</div>
      </div>

      {/* KPIs */}
      <div style={S.kpiRow}>
        {[
          { label:"Today Score", v: todayScore||"—", u:"/100", icon:"⭐", color:C.gold },
          { label:"7-Day Avg",   v: avg7||"—",       u:"pts",  icon:"📈", color:C.greenL },
          { label:"Win Streak",  v: streak,           u:"days", icon:"🔥", color:C.amber },
          { label:"Knowledge",   v: knowledge.reduce((a,k)=>a+(k.word_count||0),0)||0, u:"words", icon:"📚", color:C.violet },
        ].map(k => (
          <div key={k.label} style={S.kpiCard}>
            <div style={S.kpiIcon}>{k.icon}</div>
            <div style={{ ...S.kpiVal, color:k.color }}>{k.v}<span style={S.kpiU}>{k.u}</span></div>
            <div style={S.kpiLbl}>{k.label}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div style={S.chartGrid}>
        <div style={{ ...S.card, padding:"18px" }}>
          <div style={S.cardTitle}>📈 Wellness Score (7 วัน)</div>
          <ResponsiveContainer width="100%" height={150}>
            <LineChart data={chartData}>
              <CartesianGrid stroke={C.border} strokeDasharray="3 3" />
              <XAxis dataKey="day" tick={{ fill:C.textM, fontSize:11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0,100]} tick={{ fill:C.textM, fontSize:10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background:C.bg2, border:`1px solid ${C.border}`, borderRadius:8, color:C.text, fontSize:12 }} />
              <Line type="monotone" dataKey="score" stroke={C.green} strokeWidth={2.5} dot={{ fill:C.green, r:4 }} activeDot={{ r:6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div style={{ ...S.card, padding:"18px" }}>
          <div style={S.cardTitle}>🧬 Wellness Radar</div>
          <ResponsiveContainer width="100%" height={150}>
            <RadarChart data={radarData} cx="50%" cy="50%" outerRadius={55}>
              <PolarGrid stroke={C.border} />
              <PolarAngleAxis dataKey="s" tick={{ fill:C.textM, fontSize:10 }} />
              <Radar dataKey="A" stroke={C.greenL} fill={C.green} fillOpacity={0.25} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{ ...S.card, padding:"18px", marginBottom:12 }}>
        <div style={S.cardTitle}>💤 Sleep & 😊 Mood (7 วัน)</div>
        <ResponsiveContainer width="100%" height={120}>
          <BarChart data={chartData} barGap={4}>
            <CartesianGrid stroke={C.border} strokeDasharray="3 3" />
            <XAxis dataKey="day" tick={{ fill:C.textM, fontSize:11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill:C.textM, fontSize:10 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background:C.bg2, border:`1px solid ${C.border}`, borderRadius:8, color:C.text, fontSize:12 }} />
            <Bar dataKey="sleep" fill={C.teal} radius={[4,4,0,0]} name="Sleep hrs" />
            <Bar dataKey="mood"  fill={C.amber} radius={[4,4,0,0]} name="Mood /10" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div style={S.insightCard}>
        <span style={{ fontSize:28 }}>🔬</span>
        <div>
          <div style={S.insightTitle}>Longevity Insight</div>
          <div style={S.insightTxt}>นอนหลับ 7–9 ชั่วโมง + วิปัสสนา 20 นาที/วัน ลดระดับ inflammatory markers ได้ถึง 30% และช่วยยืด telomere — งานวิจัยจาก <em>UCSF, 2023</em></div>
        </div>
      </div>
    </div>
  );
}

/* ─── CHAT ───────────────────────────────────────────────── */
function ChatTab({ msgs, setMsgs, profile, knowledge, userId, sessionId, toast }) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);

  useEffect(() => { if(ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [msgs, loading]);

  const send = async (text) => {
    const msg = text || input.trim();
    if (!msg) return;
    setInput("");
    const updated = [...msgs, { role:"user", content:msg }];
    setMsgs(updated);
    setLoading(true);

    // Save user message
    db.saveChat(userId, sessionId, { role:"user", content:msg });

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514", max_tokens:1000,
          system: AI_SYSTEM(knowledge, profile),
          messages: updated,
        }),
      });
      const data = await res.json();
      const reply = data.content?.[0]?.text || "เกิดข้อผิดพลาด กรุณาลองใหม่";
      setMsgs([...updated, { role:"assistant", content:reply }]);
      db.saveChat(userId, sessionId, { role:"assistant", content:reply, tokens_used: data.usage?.output_tokens });
    } catch (e) {
      toast("AI ไม่ตอบสนอง กรุณาลองใหม่", "error");
      setMsgs([...updated, { role:"assistant", content:"⚠️ เกิดข้อผิดพลาดในการเชื่อมต่อ" }]);
    }
    setLoading(false);
  };

  return (
    <div style={S.page}>
      <div style={S.pageHeader}>
        <div>
          <h1 style={S.pageTitle}>🤖 SukhAI Advisor</h1>
          <p style={S.pageSub}>Thai Wellness × Longevity Science · {knowledge ? `📚 ${knowledge.split(" ").length} words knowledge loaded` : "ไม่มี knowledge base"}</p>
        </div>
      </div>

      <div style={S.chatBox}>
        <div ref={ref} style={S.chatMsgs}>
          {msgs.length === 0 && (
            <div style={S.chatWelcome}>
              <div style={{ fontSize:44, marginBottom:14 }}>🌺</div>
              <div style={{ fontSize:20, color:C.gold, fontWeight:700, marginBottom:8 }}>สวัสดีครับ, ฉันคือ SukhAI</div>
              <div style={{ fontSize:13, color:C.textM, lineHeight:1.9, marginBottom:20 }}>
                ถามฉันได้เกี่ยวกับ สมุนไพรไทย · เส้นสิบ · อาหาร Longevity<br/>
                Autophagy · Telomeres · Vipassana · และทุกเรื่อง Wellness ครับ
              </div>
              <div style={S.quickGrid}>
                {QUICK_ASKS.map(q => (
                  <button key={q} onClick={() => send(q)} style={S.quickBtn}>{q}</button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m,i) => (
            <div key={i} style={{ ...S.msgRow, justifyContent: m.role==="user"?"flex-end":"flex-start" }}>
              {m.role==="assistant" && <span style={S.msgAva}>🌿</span>}
              <div style={{ ...S.bub, ...(m.role==="user" ? S.uBub : S.aBub) }}>{m.content}</div>
            </div>
          ))}
          {loading && (
            <div style={{ ...S.msgRow, justifyContent:"flex-start" }}>
              <span style={S.msgAva}>🌿</span>
              <div style={{ ...S.bub, ...S.aBub }}><span className="thinking">กำลังคิด</span></div>
            </div>
          )}
        </div>
        <div style={S.chatBar}>
          <input value={input} onChange={e=>setInput(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&send()}
            placeholder="ถามเกี่ยวกับ Thai Wellness & Longevity..." style={S.chatInp} disabled={loading} />
          <button onClick={()=>send()} disabled={loading||!input.trim()} style={S.sendBtn}>ส่ง ✦</button>
        </div>
      </div>
    </div>
  );
}

/* ─── TRACKER ────────────────────────────────────────────── */
function TrackerTab({ logs, onSave }) {
  const [form, setForm] = useState({ sleep:"", water:"", meditation:"", exercise:"", mood:"", herbs:"", notes:"" });
  const [saving, setSaving] = useState(false);

  const score = (() => {
    let s = 0;
    if (parseFloat(form.sleep)>=7)        s+=20;
    if (parseInt(form.water)>=8)          s+=15;
    if (parseInt(form.meditation)>=20)    s+=20;
    if (parseInt(form.exercise)>=30)      s+=20;
    if (parseInt(form.mood)>=7)           s+=15;
    if (form.herbs.trim())                s+=10;
    return s;
  })();

  const scoreColor = score>=80?C.greenL:score>=60?C.gold:C.amber;

  const handleSave = async () => {
    setSaving(true);
    try { await onSave(form); setForm({ sleep:"", water:"", meditation:"", exercise:"", mood:"", herbs:"", notes:"" }); }
    finally { setSaving(false); }
  };

  const FIELDS = [
    { key:"sleep",      label:"💤 นอนหลับ",        ph:"ชั่วโมง เช่น 7.5", type:"number" },
    { key:"water",      label:"💧 ดื่มน้ำ",          ph:"แก้ว เช่น 8",      type:"number" },
    { key:"meditation", label:"🧘 สมาธิ",            ph:"นาที เช่น 20",     type:"number" },
    { key:"exercise",   label:"💪 ออกกำลังกาย",     ph:"นาที เช่น 45",     type:"number" },
    { key:"mood",       label:"😊 อารมณ์ (1-10)",   ph:"เช่น 8",           type:"number" },
    { key:"herbs",      label:"🌿 สมุนไพรวันนี้",    ph:"เช่น ขมิ้น, กระชาย", type:"text" },
  ];

  return (
    <div style={S.page}>
      <div style={S.pageHeader}>
        <div>
          <h1 style={S.pageTitle}>📋 Wellness Tracker</h1>
          <p style={S.pageSub}>บันทึกสุขภาพประจำวัน — sync กับ Supabase ทันที</p>
        </div>
      </div>

      <div style={S.trackerGrid}>
        {FIELDS.map(f => (
          <div key={f.key} style={S.tfCard}>
            <label style={S.tfLabel}>{f.label}</label>
            <input type={f.type} placeholder={f.ph} value={form[f.key]}
              onChange={e=>setForm(p=>({...p,[f.key]:e.target.value}))} style={S.tfInput} />
          </div>
        ))}
      </div>

      <div style={S.tfCard}>
        <label style={S.tfLabel}>📝 บันทึกเพิ่มเติม</label>
        <textarea placeholder="อาการ, ความรู้สึก, สิ่งที่สังเกต..." value={form.notes}
          onChange={e=>setForm(p=>({...p,notes:e.target.value}))} style={{ ...S.tfInput, height:80, resize:"none" }} />
      </div>

      <div style={S.scoreRow}>
        <div style={S.scoreBox}>
          <span style={{ color:C.textM, fontSize:13 }}>Score Preview</span>
          <span style={{ ...S.scoreNum, color:scoreColor }}>{score}<span style={{ fontSize:14, fontWeight:400 }}>/100</span></span>
        </div>
        <button onClick={handleSave} disabled={saving||!form.sleep} style={S.saveBtn}>
          {saving ? "กำลังบันทึก..." : "💾 บันทึกวันนี้"}
        </button>
      </div>

      {logs.length > 0 && (
        <div style={{ marginTop:24 }}>
          <div style={S.cardTitle}>📅 ประวัติล่าสุด</div>
          <div style={{ display:"flex", flexDirection:"column", gap:6, marginTop:10 }}>
            {logs.slice(0,7).map((l,i) => (
              <div key={i} style={S.logRow}>
                <span style={S.logDate}>{new Date(l.log_date).toLocaleDateString("th-TH",{day:"numeric",month:"short"})}</span>
                <div style={S.logPills}>
                  {l.sleep_hrs && <span style={S.pill}>💤 {l.sleep_hrs}h</span>}
                  {l.water_glasses && <span style={S.pill}>💧 {l.water_glasses}</span>}
                  {l.meditation_min && <span style={S.pill}>🧘 {l.meditation_min}m</span>}
                  {l.exercise_min && <span style={S.pill}>💪 {l.exercise_min}m</span>}
                  {l.mood_score && <span style={S.pill}>😊 {l.mood_score}</span>}
                  {l.herbs_taken?.length > 0 && <span style={S.pill}>🌿 {l.herbs_taken.length}</span>}
                </div>
                <span style={{ fontSize:16, fontWeight:700, color: l.score>=80?C.greenL:l.score>=60?C.gold:C.amber }}>{l.score}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── HERBS ──────────────────────────────────────────────── */
function HerbsTab({ herbs, onAskAI }) {
  const [search, setSearch] = useState("");
  const [cat, setCat]       = useState("all");
  const [sel, setSel]       = useState(null);

  const cats = ["all", ...new Set(herbs.map(h=>h.category).filter(Boolean))];
  const filtered = herbs.filter(h =>
    (cat==="all" || h.category===cat) &&
    (h.name_th?.includes(search) || h.name_en?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div style={S.page}>
      <div style={S.pageHeader}>
        <div>
          <h1 style={S.pageTitle}>🌿 Herb Database</h1>
          <p style={S.pageSub}>สมุนไพรไทยเพื่อ Longevity — {herbs.length} ชนิด จาก Supabase</p>
        </div>
      </div>

      <input placeholder="🔍 ค้นหาสมุนไพร..." value={search} onChange={e=>setSearch(e.target.value)} style={{ ...S.inp, width:"100%", boxSizing:"border-box", marginBottom:12 }} />

      <div style={S.catRow}>
        {cats.map(c => (
          <button key={c} onClick={()=>setCat(c)}
            style={{ ...S.catBtn, background:cat===c?C.green:"transparent", color:cat===c?"#fff":C.textM, border:`1px solid ${cat===c?C.green:C.border}` }}>
            {c==="all"?"ทั้งหมด":c}
          </button>
        ))}
      </div>

      <div style={S.herbGrid}>
        {filtered.map(h => (
          <div key={h.id} onClick={()=>setSel(sel?.id===h.id?null:h)}
            style={{ ...S.herbCard, borderColor: sel?.id===h.id?C.green:C.border }}>
            <span style={{ fontSize:26 }}>{h.icon||"🌿"}</span>
            <div style={S.hName}>{h.name_th}</div>
            <div style={S.hEn}>{h.name_en}</div>
            <div style={S.hSci}><em>{h.scientific}</em></div>
            <div style={S.hBenefit}>{h.benefit}</div>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:8 }}>
              <span style={S.catTag}>{h.category}</span>
              <span style={{ ...S.catTag, background:`${C.amber}20`, color:C.amber }}>{h.evidence_level}</span>
            </div>
          </div>
        ))}
      </div>

      {sel && (
        <div style={S.herbDetail}>
          <button onClick={()=>setSel(null)} style={S.closeBtn}>✕</button>
          <div style={{ display:"flex", gap:16, alignItems:"center", marginBottom:16 }}>
            <span style={{ fontSize:48 }}>{sel.icon||"🌿"}</span>
            <div>
              <div style={{ fontSize:22, fontWeight:700, color:C.gold }}>{sel.name_th}</div>
              <div style={{ fontSize:13, color:C.textM }}>{sel.name_en} · <em>{sel.scientific}</em></div>
            </div>
          </div>
          {[
            ["🔬 Longevity Mechanism", sel.longevity_mech],
            ["💊 Recommended Dose",    sel.dose],
            ["🍲 วิธีบริโภค",          sel.recipe],
            sel.contraindications && ["⚠️ ข้อควรระวัง", sel.contraindications],
          ].filter(Boolean).map(([lbl,txt]) => (
            <div key={lbl} style={{ marginBottom:10 }}>
              <div style={{ fontSize:11, fontWeight:700, color:C.greenL, textTransform:"uppercase", letterSpacing:"0.06em" }}>{lbl}</div>
              <div style={{ fontSize:13, color:C.textM, lineHeight:1.75, marginTop:3 }}>{txt}</div>
            </div>
          ))}
          <button onClick={()=>onAskAI(sel)} style={S.askBtn}>🤖 ถาม SukhAI เพิ่มเติม →</button>
        </div>
      )}
    </div>
  );
}

/* ─── RITUAL ─────────────────────────────────────────────── */
function RitualTab({ rituals, checked, onToggle }) {
  const done  = Object.values(checked).filter(Boolean).length;
  const total = rituals.length;
  const CATS  = [["morning","🌅 ตอนเช้า"],["afternoon","☀️ ตอนบ่าย"],["evening","🌙 ตอนเย็น"]];

  return (
    <div style={S.page}>
      <div style={S.pageHeader}>
        <div>
          <h1 style={S.pageTitle}>☯️ Daily Ritual Planner</h1>
          <p style={S.pageSub}>กิจวัตร Longevity ประจำวัน — sync กับ Supabase รายวัน</p>
        </div>
        <div style={{ textAlign:"right" }}>
          <div style={{ fontSize:22, fontWeight:700, color: done===total?C.greenL:C.gold }}>{done}/{total}</div>
          <div style={{ fontSize:11, color:C.textM }}>เสร็จแล้ว</div>
        </div>
      </div>

      <div style={S.progBar}><div style={{ ...S.progFill, width:`${(done/total)*100}%` }} /></div>

      {CATS.map(([cat,label]) => (
        <div key={cat} style={{ marginBottom:24 }}>
          <div style={S.catHeader}>{label}</div>
          {rituals.filter(r=>r.cat===cat).map((r,i) => {
            const key = `${cat}_${i}`;
            const done = !!checked[key];
            return (
              <div key={key} onClick={()=>onToggle(key)}
                style={{ ...S.ritRow, background: done?`${C.green}18`:C.card, opacity: done?0.65:1 }}>
                <div style={{ ...S.ritCheck, borderColor:done?C.green:C.border, background:done?C.green:"transparent" }}>
                  {done && <span style={{ fontSize:11, color:"#fff", fontWeight:700 }}>✓</span>}
                </div>
                <span style={{ fontSize:22 }}>{r.icon}</span>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={S.ritName}>{r.name} <span style={S.ritEn}>{r.en}</span></div>
                  <div style={S.ritDesc}>{r.desc}</div>
                </div>
                <div style={{ textAlign:"right", flexShrink:0 }}>
                  <div style={{ fontSize:12, color:C.gold, fontWeight:600 }}>{r.time}</div>
                  {r.dur > 0 && <div style={{ fontSize:11, color:C.textD }}>{r.dur}m</div>}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/* ─── KNOWLEDGE ──────────────────────────────────────────── */
function KnowledgeTab({ items, onAdd, onDelete }) {
  const [title,   setTitle]   = useState("");
  const [content, setContent] = useState("");
  const [tags,    setTags]    = useState("");
  const [saving,  setSaving]  = useState(false);

  const handleAdd = async () => {
    if (!content.trim()) return;
    setSaving(true);
    try {
      await onAdd(title||"Untitled", content, tags.split(",").map(t=>t.trim()).filter(Boolean));
      setTitle(""); setContent(""); setTags("");
    } finally { setSaving(false); }
  };

  const totalWords = items.reduce((a,k)=>a+(k.word_count||0),0);

  return (
    <div style={S.page}>
      <div style={S.pageHeader}>
        <div>
          <h1 style={S.pageTitle}>📚 Knowledge Base</h1>
          <p style={S.pageSub}>เพิ่มความรู้ให้ AI — {items.length} items · {totalWords.toLocaleString()} words ใน Supabase</p>
        </div>
      </div>

      <div style={S.card}>
        <div style={S.knowHint}>
          💡 วางงานวิจัย, protocol ส่วนตัว, บทความ, หรือบันทึกจากแพทย์ — SukhAI จะใช้ข้อมูลนี้ตอบคำถามของคุณได้แม่นยำขึ้น
        </div>
        <input placeholder="📌 หัวข้อ / Title" value={title} onChange={e=>setTitle(e.target.value)} style={{ ...S.inp, marginBottom:10 }} />
        <textarea placeholder={`วางข้อความที่นี่...\n\nตัวอย่าง:\n- งานวิจัยสมุนไพรไทย\n- Protocol longevity ส่วนตัว\n- บันทึกจากแพทย์\n- บทความ anti-aging`}
          value={content} onChange={e=>setContent(e.target.value)} style={{ ...S.inp, height:140, resize:"vertical", width:"100%", boxSizing:"border-box" }} rows={8} />
        <input placeholder="🏷️ Tags (คั่นด้วยคอมม่า): turmeric, longevity, research" value={tags}
          onChange={e=>setTags(e.target.value)} style={{ ...S.inp, marginTop:10 }} />
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:12 }}>
          <span style={{ fontSize:11, color:C.textD }}>{content.split(/\s+/).filter(Boolean).length} words</span>
          <button onClick={handleAdd} disabled={saving||!content.trim()} style={S.saveBtn}>
            {saving ? "กำลังบันทึก..." : "📥 เพิ่มใน Knowledge Base"}
          </button>
        </div>
      </div>

      {items.length > 0 && (
        <div style={{ marginTop:20 }}>
          <div style={S.cardTitle}>📂 Knowledge Items ({items.length})</div>
          <div style={{ display:"flex", flexDirection:"column", gap:8, marginTop:10 }}>
            {items.map(k => (
              <div key={k.id} style={{ ...S.card, padding:"14px 16px", display:"flex", gap:12, alignItems:"flex-start" }}>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:14, fontWeight:600, color:C.text, marginBottom:4 }}>{k.title}</div>
                  <div style={{ fontSize:12, color:C.textD, lineHeight:1.6 }}>{k.content.slice(0,120)}...</div>
                  <div style={{ display:"flex", gap:6, marginTop:8, flexWrap:"wrap" }}>
                    <span style={{ fontSize:10, color:C.textD }}>{k.word_count} words</span>
                    <span style={{ fontSize:10, color:C.textD }}>·</span>
                    <span style={{ fontSize:10, color:C.textD }}>{new Date(k.created_at).toLocaleDateString("th-TH")}</span>
                    {k.tags?.map(t => <span key={t} style={{ fontSize:10, color:C.greenL, background:`${C.green}20`, padding:"1px 7px", borderRadius:8 }}>{t}</span>)}
                  </div>
                </div>
                <button onClick={()=>onDelete(k.id)} style={{ background:"transparent", border:"none", color:C.textD, cursor:"pointer", fontSize:16, padding:"2px 6px" }}>🗑</button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ ...S.card, marginTop:16 }}>
        <div style={S.cardTitle}>🗺️ Roadmap: pgvector Semantic Search</div>
        <div style={{ fontSize:12, color:C.textM, lineHeight:1.8, marginTop:8 }}>
          ในเวอร์ชัน Pro: ระบบจะ embed ทุก knowledge item ด้วย OpenAI embeddings → เก็บใน Supabase pgvector → เมื่อ user ถาม AI จะ semantic search หา context ที่เกี่ยวข้องมากที่สุด แล้ว inject เข้า prompt อัตโนมัติ (RAG pipeline)
        </div>
      </div>
    </div>
  );
}

/* ─── SETTINGS ───────────────────────────────────────────── */
function SettingsTab({ profile, userId, onSave }) {
  const [form, setForm] = useState({ name: profile?.name||"", bio: profile?.bio||"", timezone: profile?.timezone||"Asia/Bangkok" });
  const [saving, setSaving] = useState(false);

  const GOALS = ["longevity","stress","weight","sleep","strength","immunity","mindfulness"];

  const toggleGoal = (g) => {
    const current = form.goals || profile?.goals || [];
    const next = current.includes(g) ? current.filter(x=>x!==g) : [...current, g];
    setForm(p=>({...p, goals:next}));
  };

  const handleSave = async () => {
    setSaving(true);
    try { await onSave(form); } finally { setSaving(false); }
  };

  const currentGoals = form.goals || profile?.goals || [];

  return (
    <div style={S.page}>
      <div style={S.pageHeader}>
        <div>
          <h1 style={S.pageTitle}>⚙️ Settings</h1>
          <p style={S.pageSub}>โปรไฟล์และการตั้งค่า — sync กับ Supabase</p>
        </div>
      </div>

      <div style={S.card}>
        <div style={S.cardTitle}>👤 โปรไฟล์</div>
        <div style={{ display:"flex", flexDirection:"column", gap:12, marginTop:14 }}>
          <div>
            <label style={S.tfLabel}>ชื่อ / Name</label>
            <input value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} style={S.inp} />
          </div>
          <div>
            <label style={S.tfLabel}>Bio</label>
            <textarea value={form.bio} onChange={e=>setForm(p=>({...p,bio:e.target.value}))} style={{ ...S.inp, height:80, resize:"none" }} />
          </div>
          <div>
            <label style={S.tfLabel}>Timezone</label>
            <select value={form.timezone} onChange={e=>setForm(p=>({...p,timezone:e.target.value}))} style={{ ...S.inp, cursor:"pointer" }}>
              <option value="Asia/Bangkok">Asia/Bangkok (UTC+7)</option>
              <option value="Asia/Singapore">Asia/Singapore (UTC+8)</option>
              <option value="UTC">UTC</option>
            </select>
          </div>
        </div>
      </div>

      <div style={{ ...S.card, marginTop:16 }}>
        <div style={S.cardTitle}>🎯 Wellness Goals</div>
        <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginTop:12 }}>
          {GOALS.map(g => (
            <button key={g} onClick={()=>toggleGoal(g)}
              style={{ fontSize:12, padding:"6px 14px", borderRadius:20, cursor:"pointer", fontFamily:"inherit",
                background: currentGoals.includes(g)?C.green:"transparent",
                color: currentGoals.includes(g)?"#fff":C.textM,
                border: `1px solid ${currentGoals.includes(g)?C.green:C.border}` }}>
              {g}
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginTop:16 }}>
        <button onClick={handleSave} disabled={saving} style={S.saveBtn}>
          {saving ? "กำลังบันทึก..." : "💾 บันทึกการตั้งค่า"}
        </button>
      </div>

      <div style={{ ...S.card, marginTop:16 }}>
        <div style={S.cardTitle}>🔐 Supabase Account</div>
        <div style={{ fontSize:12, color:C.textM, marginTop:8, lineHeight:1.8 }}>
          User ID: <code style={{ color:C.greenL, fontSize:11 }}>{userId}</code><br/>
          Auth Provider: Supabase Email / Google OAuth<br/>
          Data Storage: Supabase PostgreSQL + Row Level Security<br/>
          AI: Anthropic Claude Sonnet API
        </div>
      </div>
    </div>
  );
}

/* ─── STYLES ─────────────────────────────────────────────── */
const S = {
  root: { display:"flex", minHeight:"100vh", background:C.bg, fontFamily:"'Noto Serif Thai','Cormorant Garamond',Georgia,serif", color:C.text, overflow:"hidden" },

  // Sidebar
  side: { background:C.bg2, borderRight:`1px solid ${C.border}`, display:"flex", flexDirection:"column", transition:"width 0.2s", flexShrink:0, overflow:"hidden" },
  sideHead: { display:"flex", alignItems:"center", gap:10, padding:"16px 14px", borderBottom:`1px solid ${C.border}` },
  menuBtn: { background:"transparent", border:"none", color:C.textM, fontSize:18, cursor:"pointer", padding:4, flexShrink:0 },
  brand: { fontSize:20, fontWeight:700, color:C.gold, letterSpacing:"0.08em" },
  brandEn: { fontSize:11, color:C.textM, letterSpacing:"0.2em", fontWeight:400 },
  userChip: { display:"flex", alignItems:"center", gap:10, padding:"12px 14px", borderBottom:`1px solid ${C.border}` },
  ava: { width:34, height:34, borderRadius:"50%", background:C.green, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontWeight:700, fontSize:15, flexShrink:0 },
  uName: { fontSize:13, fontWeight:600, color:C.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" },
  uEmail: { fontSize:10, color:C.textM, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" },
  nav: { flex:1, padding:"8px 0" },
  navBtn: { width:"100%", display:"flex", alignItems:"center", gap:12, padding:"10px 16px", border:"none", cursor:"pointer", transition:"all 0.15s", color:C.textM, fontFamily:"inherit", fontSize:13 },
  sideDivider: { height:1, background:C.border, margin:"4px 0" },
  signOutBtn: { background:"transparent", border:"none", color:C.textD, cursor:"pointer", fontFamily:"inherit", fontSize:12, padding:"8px 16px", textAlign:"left", width:"100%" },
  sideFoot: { padding:"10px 16px", marginTop:"auto" },

  // Main
  main: { flex:1, overflowY:"auto", background:`radial-gradient(ellipse at 80% 0%, ${C.greenD}18 0%, transparent 60%)` },
  page: { padding:"28px 32px", maxWidth:980, margin:"0 auto" },
  pageHeader: { display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:24 },
  pageTitle: { fontSize:22, fontWeight:700, color:C.text, marginBottom:4 },
  pageSub: { fontSize:12, color:C.textM },
  dateChip: { fontSize:12, color:C.textM, background:C.card, border:`1px solid ${C.border}`, padding:"6px 14px", borderRadius:20 },

  // Auth
  authRoot: { minHeight:"100vh", background:`radial-gradient(160deg, ${C.greenD}35 0%, ${C.bg} 60%)`, display:"grid", gridTemplateColumns:"1fr 1fr", fontFamily:"'Noto Serif Thai',Georgia,serif" },
  authLeft: { position:"relative", overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center", padding:40 },
  tagFloat: { position:"absolute", fontSize:12, color:`${C.greenL}60`, fontWeight:600, animation:"floatTag 8s ease-in-out infinite", pointerEvents:"none" },
  authLeftContent: { textAlign:"center", zIndex:2, position:"relative" },
  heroTitle: { fontSize:72, fontWeight:700, color:C.gold, letterSpacing:"0.1em", lineHeight:1 },
  heroSub: { fontSize:14, color:C.textM, letterSpacing:"0.2em", textTransform:"uppercase", marginBottom:16 },
  heroDesc: { fontSize:14, color:C.textM, lineHeight:1.9, maxWidth:360, margin:"0 auto" },
  authRight: { display:"flex", alignItems:"center", justifyContent:"center", padding:40, background:"rgba(0,0,0,0.2)" },
  authCard: { width:"100%", maxWidth:380, background:C.bg2, border:`1px solid ${C.borderB}`, borderRadius:24, padding:"36px 32px" },
  authTitle: { fontSize:20, fontWeight:700, color:C.text, textAlign:"center", marginBottom:20 },
  googleBtn: { width:"100%", background:"rgba(255,255,255,0.08)", border:`1px solid ${C.border}`, borderRadius:12, padding:"11px", color:C.text, fontSize:14, cursor:"pointer", fontFamily:"inherit", display:"flex", alignItems:"center", justifyContent:"center", gap:10 },
  orDivider: { textAlign:"center", color:C.textD, fontSize:12, margin:"16px 0", position:"relative" },
  inp: { width:"100%", background:"rgba(255,255,255,0.06)", border:`1px solid ${C.border}`, borderRadius:10, padding:"10px 14px", color:C.text, fontSize:13, fontFamily:"inherit", outline:"none", boxSizing:"border-box" },
  authBtn: { width:"100%", background:`linear-gradient(135deg, ${C.green}, ${C.greenD})`, border:"none", borderRadius:12, padding:"12px", color:"#fff", fontSize:14, fontWeight:700, cursor:"pointer", fontFamily:"inherit", marginTop:4 },
  authSwitch: { textAlign:"center", fontSize:13, color:C.textM, marginTop:16 },
  switchBtn: { background:"transparent", border:"none", color:C.greenL, cursor:"pointer", fontFamily:"inherit", fontSize:13, textDecoration:"underline" },

  // Shared
  card: { background:C.card, border:`1px solid ${C.border}`, borderRadius:14 },
  cardTitle: { fontSize:13, color:C.textM, fontWeight:700, letterSpacing:"0.05em" },
  saveBtn: { background:`linear-gradient(135deg, ${C.green}, ${C.greenD})`, border:"none", borderRadius:10, padding:"11px 24px", color:"#fff", fontSize:14, cursor:"pointer", fontFamily:"inherit", fontWeight:700 },

  // KPI
  kpiRow: { display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:16 },
  kpiCard: { ...{}, background:C.card, border:`1px solid ${C.border}`, borderRadius:14, padding:"16px 12px", textAlign:"center" },
  kpiIcon: { fontSize:22, marginBottom:6 },
  kpiVal: { fontSize:26, fontWeight:700 },
  kpiU: { fontSize:11, color:C.textM, marginLeft:3, fontWeight:400 },
  kpiLbl: { fontSize:11, color:C.textM, marginTop:2 },

  // Charts
  chartGrid: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 },
  insightCard: { background:`${C.green}14`, border:`1px solid ${C.green}35`, borderRadius:14, padding:"16px", display:"flex", gap:14 },
  insightTitle: { fontSize:13, fontWeight:700, color:C.greenL, marginBottom:4 },
  insightTxt: { fontSize:12, color:C.textM, lineHeight:1.8 },

  // Chat
  chatBox: { background:C.card, border:`1px solid ${C.border}`, borderRadius:18, overflow:"hidden" },
  chatMsgs: { minHeight:380, maxHeight:460, overflowY:"auto", padding:"18px" },
  chatWelcome: { textAlign:"center", padding:"20px 12px" },
  quickGrid: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 },
  quickBtn: { background:`${C.green}18`, border:`1px solid ${C.green}40`, borderRadius:10, padding:"8px 12px", color:C.greenL, fontSize:12, cursor:"pointer", fontFamily:"inherit", textAlign:"left" },
  msgRow: { display:"flex", gap:8, marginBottom:12, alignItems:"flex-end" },
  msgAva: { fontSize:18, flexShrink:0 },
  bub: { maxWidth:"78%", padding:"10px 14px", borderRadius:14, fontSize:13, lineHeight:1.8 },
  uBub: { background:`${C.green}28`, border:`1px solid ${C.green}45`, color:"#e8f5e9", borderBottomRightRadius:4 },
  aBub: { background:"rgba(255,255,255,0.07)", border:`1px solid ${C.border}`, color:C.text, borderBottomLeftRadius:4 },
  chatBar: { display:"flex", gap:8, padding:"12px 16px", borderTop:`1px solid ${C.border}` },
  chatInp: { flex:1, background:"rgba(255,255,255,0.05)", border:`1px solid ${C.border}`, borderRadius:10, padding:"10px 14px", color:C.text, fontSize:13, fontFamily:"inherit", outline:"none" },
  sendBtn: { background:`linear-gradient(135deg, ${C.green}, ${C.greenD})`, border:"none", borderRadius:10, padding:"10px 20px", color:"#fff", fontFamily:"inherit", fontSize:13, cursor:"pointer", fontWeight:700 },

  // Tracker
  trackerGrid: { display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:10, marginBottom:12 },
  tfCard: { background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:"13px" },
  tfLabel: { display:"block", fontSize:12, color:C.textM, fontWeight:700, marginBottom:7 },
  tfInput: { width:"100%", background:"transparent", border:`1px solid ${C.border}`, borderRadius:8, padding:"8px 10px", color:C.text, fontSize:13, fontFamily:"inherit", outline:"none", boxSizing:"border-box" },
  scoreRow: { display:"flex", alignItems:"center", justifyContent:"space-between", gap:12, marginBottom:12, padding:"14px 16px", background:C.card, border:`1px solid ${C.border}`, borderRadius:12 },
  scoreBox: { display:"flex", flexDirection:"column", gap:2 },
  scoreNum: { fontSize:28, fontWeight:700 },
  logRow: { display:"flex", alignItems:"center", gap:10, padding:"10px 14px", background:C.card, border:`1px solid ${C.border}`, borderRadius:10 },
  logDate: { fontSize:12, color:C.textM, flexShrink:0, width:60 },
  logPills: { display:"flex", gap:5, flex:1, flexWrap:"wrap" },
  pill: { fontSize:11, color:C.textM, background:`${C.border}40`, padding:"2px 8px", borderRadius:10 },

  // Herbs
  catRow: { display:"flex", flexWrap:"wrap", gap:6, marginBottom:16 },
  catBtn: { fontSize:11, padding:"4px 12px", borderRadius:20, cursor:"pointer", fontFamily:"inherit", transition:"all 0.15s" },
  herbGrid: { display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:16 },
  herbCard: { background:C.card, border:"1.5px solid", borderRadius:13, padding:"13px 12px", cursor:"pointer", transition:"all 0.15s" },
  hName: { fontSize:14, fontWeight:700, color:C.gold, marginTop:6, marginBottom:2 },
  hEn: { fontSize:11, color:C.textM, marginBottom:1 },
  hSci: { fontSize:10, color:C.textD, marginBottom:6 },
  hBenefit: { fontSize:11, color:C.text, lineHeight:1.55 },
  catTag: { fontSize:10, padding:"2px 8px", borderRadius:10, fontWeight:600, background:`${C.green}20`, color:C.greenL },
  herbDetail: { background:C.bg3, border:`1px solid ${C.green}`, borderRadius:16, padding:"20px", position:"relative" },
  closeBtn: { position:"absolute", top:12, right:14, background:"transparent", border:"none", color:C.textM, fontSize:16, cursor:"pointer" },
  askBtn: { background:`${C.green}20`, border:`1px solid ${C.green}50`, borderRadius:10, padding:"10px 18px", color:C.greenL, fontSize:13, cursor:"pointer", fontFamily:"inherit", marginTop:10 },

  // Ritual
  progBar: { height:6, background:`${C.border}50`, borderRadius:3, overflow:"hidden", marginBottom:20 },
  progFill: { height:"100%", background:`linear-gradient(90deg,${C.green},${C.greenL})`, borderRadius:3, transition:"width 0.4s ease" },
  catHeader: { fontSize:14, fontWeight:700, color:C.gold, marginBottom:10 },
  ritRow: { display:"flex", alignItems:"center", gap:12, padding:"11px 14px", borderRadius:12, border:`1px solid ${C.border}`, marginBottom:6, cursor:"pointer", transition:"all 0.15s" },
  ritCheck: { width:22, height:22, borderRadius:"50%", border:"2px solid", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, transition:"all 0.2s" },
  ritName: { fontSize:13, fontWeight:600, color:C.text, marginBottom:2 },
  ritEn: { fontSize:10, color:C.textD, fontWeight:400 },
  ritDesc: { fontSize:11, color:C.textM },

  // Knowledge
  knowHint: { fontSize:12, color:C.textM, background:`${C.green}14`, border:`1px solid ${C.green}28`, borderRadius:8, padding:"10px 12px", marginBottom:14, lineHeight:1.75 },

  // Toast
  toastStack: { position:"fixed", top:20, right:20, zIndex:9999, display:"flex", flexDirection:"column", gap:8 },
  toast: { borderRadius:10, padding:"10px 18px", color:"#fff", fontSize:13, fontWeight:600, boxShadow:"0 4px 20px rgba(0,0,0,0.4)", animation:"slideIn 0.3s ease" },

  // Spinner
  spinner: { width:32, height:32, borderRadius:"50%", border:`3px solid ${C.green}30`, borderTop:`3px solid ${C.green}`, animation:"spin 0.8s linear infinite" },
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+Thai:wght@300;400;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&display=swap');
  * { box-sizing:border-box; margin:0; padding:0; }
  ::-webkit-scrollbar { width:4px; }
  ::-webkit-scrollbar-track { background:transparent; }
  ::-webkit-scrollbar-thumb { background:#3d7a5255; border-radius:2px; }
  input::placeholder,textarea::placeholder { color:#6b6358; }
  select option { background:#0f1e16; }
  @keyframes spin      { to { transform:rotate(360deg); } }
  @keyframes slideIn   { from{opacity:0;transform:translateX(20px)} to{opacity:1;transform:translateX(0)} }
  @keyframes floatTag  { 0%,100%{transform:translateY(0) rotate(-2deg);opacity:0.4} 50%{transform:translateY(-12px) rotate(2deg);opacity:0.7} }
  @keyframes fadeUp    { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
  @keyframes blink     { 0%,100%{opacity:0.25} 50%{opacity:1} }
  .thinking::after     { content:'●●●'; animation:blink 1.2s infinite; margin-left:6px; font-size:10px; color:#3d7a52; }
`;
