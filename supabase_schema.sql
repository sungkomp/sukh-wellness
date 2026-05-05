-- ============================================================
--  SUKH WELLNESS APP — Supabase Database Schema
--  Version: 1.0.0
--  Run this in: Supabase Dashboard > SQL Editor
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";          -- pgvector for Knowledge search

-- ============================================================
--  TABLE: profiles
--  Extends auth.users with app-specific data
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL DEFAULT '',
  avatar_url    TEXT,
  bio           TEXT,
  goals         TEXT[],                           -- ['longevity','stress','weight']
  dob           DATE,
  gender        TEXT,
  timezone      TEXT DEFAULT 'Asia/Bangkok',
  language      TEXT DEFAULT 'th',
  onboarded     BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
--  TABLE: wellness_logs
--  Daily health tracking entries
-- ============================================================
CREATE TABLE IF NOT EXISTS public.wellness_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  log_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  sleep_hrs     NUMERIC(4,1),                     -- e.g. 7.5
  water_glasses SMALLINT,
  meditation_min SMALLINT,
  exercise_min  SMALLINT,
  mood_score    SMALLINT CHECK (mood_score BETWEEN 1 AND 10),
  herbs_taken   TEXT[],                           -- ['turmeric','ginger']
  notes         TEXT,
  score         SMALLINT GENERATED ALWAYS AS (   -- auto-computed wellness score
    CASE WHEN sleep_hrs >= 7       THEN 20 ELSE 0 END +
    CASE WHEN water_glasses >= 8   THEN 15 ELSE 0 END +
    CASE WHEN meditation_min >= 20 THEN 20 ELSE 0 END +
    CASE WHEN exercise_min >= 30   THEN 20 ELSE 0 END +
    CASE WHEN mood_score >= 7      THEN 15 ELSE 0 END +
    CASE WHEN array_length(herbs_taken, 1) > 0 THEN 10 ELSE 0 END
  ) STORED,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, log_date)
);

CREATE INDEX idx_wellness_user_date ON public.wellness_logs(user_id, log_date DESC);

-- ============================================================
--  TABLE: ritual_completions
--  Tracks daily ritual checkbox state
-- ============================================================
CREATE TABLE IF NOT EXISTS public.ritual_completions (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  log_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  ritual_key    TEXT NOT NULL,                    -- e.g. 'morning_0', 'evening_2'
  completed     BOOLEAN DEFAULT TRUE,
  completed_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, log_date, ritual_key)
);

CREATE INDEX idx_ritual_user_date ON public.ritual_completions(user_id, log_date DESC);

-- ============================================================
--  TABLE: knowledge_items
--  User-imported knowledge for AI context injection
-- ============================================================
CREATE TABLE IF NOT EXISTS public.knowledge_items (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title         TEXT NOT NULL DEFAULT 'Untitled',
  content       TEXT NOT NULL,
  word_count    INTEGER GENERATED ALWAYS AS (
    array_length(string_to_array(trim(content), ' '), 1)
  ) STORED,
  source_url    TEXT,
  tags          TEXT[],
  embedding     vector(1536),                     -- OpenAI / Supabase embeddings
  is_active     BOOLEAN DEFAULT TRUE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_knowledge_user ON public.knowledge_items(user_id, created_at DESC);
CREATE INDEX idx_knowledge_embedding ON public.knowledge_items
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- ============================================================
--  TABLE: chat_history
--  Persisted AI conversation threads
-- ============================================================
CREATE TABLE IF NOT EXISTS public.chat_history (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id    UUID NOT NULL DEFAULT uuid_generate_v4(),
  role          TEXT NOT NULL CHECK (role IN ('user','assistant','system')),
  content       TEXT NOT NULL,
  tokens_used   INTEGER,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_chat_user_session ON public.chat_history(user_id, session_id, created_at);

-- ============================================================
--  TABLE: herbs
--  Seeded reference data — Thai medicinal plants
-- ============================================================
CREATE TABLE IF NOT EXISTS public.herbs (
  id            SERIAL PRIMARY KEY,
  name_th       TEXT NOT NULL,
  name_en       TEXT NOT NULL,
  scientific    TEXT,
  icon          TEXT DEFAULT '🌿',
  benefit       TEXT,
  longevity_mech TEXT,
  dose          TEXT,
  recipe        TEXT,
  category      TEXT,
  evidence_level TEXT DEFAULT 'traditional',     -- 'traditional'|'preliminary'|'strong'
  contraindications TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
--  TABLE: user_herb_logs
--  Which herbs user takes, frequency tracking
-- ============================================================
CREATE TABLE IF NOT EXISTS public.user_herb_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  herb_id       INTEGER REFERENCES public.herbs(id),
  log_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  quantity      TEXT,
  notes         TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
--  FUNCTIONS & TRIGGERS
-- ============================================================

-- Auto-create profile on new auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-update updated_at on profiles
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Function: get weekly wellness summary
CREATE OR REPLACE FUNCTION public.get_weekly_summary(p_user_id UUID, p_days INT DEFAULT 7)
RETURNS TABLE (
  log_date DATE, score SMALLINT, sleep_hrs NUMERIC,
  meditation_min SMALLINT, mood_score SMALLINT, exercise_min SMALLINT
) LANGUAGE sql STABLE AS $$
  SELECT log_date, score, sleep_hrs, meditation_min, mood_score, exercise_min
  FROM public.wellness_logs
  WHERE user_id = p_user_id
    AND log_date >= CURRENT_DATE - (p_days || ' days')::INTERVAL
  ORDER BY log_date DESC;
$$;

-- Function: semantic search on knowledge items (pgvector)
CREATE OR REPLACE FUNCTION public.search_knowledge(
  p_user_id UUID, query_embedding vector(1536), match_count INT DEFAULT 5
)
RETURNS TABLE (id UUID, title TEXT, content TEXT, similarity FLOAT)
LANGUAGE sql STABLE AS $$
  SELECT id, title, content,
    1 - (embedding <=> query_embedding) AS similarity
  FROM public.knowledge_items
  WHERE user_id = p_user_id AND is_active = TRUE
    AND embedding IS NOT NULL
  ORDER BY embedding <=> query_embedding
  LIMIT match_count;
$$;

-- ============================================================
--  ROW LEVEL SECURITY (RLS)
-- ============================================================

ALTER TABLE public.profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wellness_logs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ritual_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_history      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_herb_logs    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.herbs             ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY "Users see own profile"     ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile"  ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- wellness_logs
CREATE POLICY "Users own wellness logs"   ON public.wellness_logs FOR ALL USING (auth.uid() = user_id);

-- ritual_completions
CREATE POLICY "Users own rituals"         ON public.ritual_completions FOR ALL USING (auth.uid() = user_id);

-- knowledge_items
CREATE POLICY "Users own knowledge"       ON public.knowledge_items FOR ALL USING (auth.uid() = user_id);

-- chat_history
CREATE POLICY "Users own chat"            ON public.chat_history FOR ALL USING (auth.uid() = user_id);

-- user_herb_logs
CREATE POLICY "Users own herb logs"       ON public.user_herb_logs FOR ALL USING (auth.uid() = user_id);

-- herbs (public read-only)
CREATE POLICY "Anyone reads herbs"        ON public.herbs FOR SELECT USING (TRUE);

-- ============================================================
--  SEED DATA: Thai Herbs
-- ============================================================
INSERT INTO public.herbs
  (name_th, name_en, scientific, icon, benefit, longevity_mech, dose, recipe, category, evidence_level)
VALUES
  ('ขมิ้นชัน','Turmeric','Curcuma longa','🟡',
   'Anti-inflammatory, antioxidant, liver support',
   'Curcumin suppresses NF-κB, activates Nrf2, protects telomeres via TERT upregulation',
   '500–2000 mg curcumin/day with black pepper (piperine ↑absorption 2000%)',
   'น้ำขมิ้นมะนาวพริกไทย, แกงเหลือง, ทองหล่อ',
   'anti-inflammatory','strong'),

  ('กระชาย','Fingerroot','Boesenbergia rotunda','🫚',
   'Antiviral, anti-aging, male vitality',
   'Panduratin A activates SIRT1 (longevity gene), inhibits ACE2, anti-sarcopenia',
   '2–3 rhizomes fresh/day or 300 mg extract',
   'แกงเขียวหวาน, ต้มข่า, ผัดกระชาย',
   'anti-aging','preliminary'),

  ('ฟ้าทะลายโจร','Andrographis','Andrographis paniculata','🌿',
   'Immune booster, antiviral, hepatoprotective',
   'Andrographolide → NF-κB inhibition, autophagy induction, IL-6 suppression',
   '400–1200 mg andrographolide/day',
   'ชาฟ้าทะลายโจรอุ่น, แคปซูล',
   'immune','strong'),

  ('ใบบัวบก','Gotu Kola','Centella asiatica','🍃',
   'Brain health, wound healing, collagen synthesis',
   'Asiaticoside → neuroplasticity, BDNF↑, collagen cross-link prevention (skin aging)',
   '1–4 g dried herb/day or 60 mg extract',
   'น้ำใบบัวบกเย็น, สลัดบัวบก',
   'brain','strong'),

  ('ขิง','Ginger','Zingiber officinale','🫚',
   'Anti-nausea, circulation, anti-inflammatory',
   '6-gingerol activates AMPK (cellular energy sensor), mitochondrial biogenesis',
   '2–4 g fresh ginger/day',
   'ชาขิงน้ำผึ้งมะนาว, ต้มยำ, น้ำขิง',
   'circulation','strong'),

  ('ตะไคร้','Lemongrass','Cymbopogon citratus','🌾',
   'Anti-anxiety, antimicrobial, digestive',
   'Citral protects mitochondrial membrane integrity, reduces oxidative stress markers',
   '1–2 stalks/day in food or tea',
   'ต้มยำ, ชาตะไคร้, น้ำตะไคร้ใบเตย',
   'anti-stress','preliminary'),

  ('กะเพรา','Holy Basil','Ocimum tenuiflorum','🌱',
   'Adaptogen, anti-stress, blood sugar control',
   'Eugenol regulates cortisol-HPA axis, ursolic acid → muscle preservation, telomere protection',
   '300–600 mg extract/day',
   'ผัดกะเพราไข่ดาว, ชากะเพรา',
   'adaptogen','strong'),

  ('มะขามป้อม','Amla','Phyllanthus emblica','🫐',
   'Highest natural Vitamin C, liver tonic, hair health',
   'Emblicanin A&B: ORAC score 3x blueberry, telomerase activation, glycation prevention',
   '1–3 g powder/day',
   'น้ำมะขามป้อม, แยม, ลูกอม, smoothie',
   'antioxidant','strong'),

  ('กระเจี๊ยบแดง','Roselle','Hibiscus sabdariffa','🌺',
   'Lowers blood pressure, kidney support, liver protection',
   'Anthocyanins → endothelial protection, ACE inhibition (natural BP drug), vascular aging↓',
   '1.5–3 g dried calyx/day',
   'น้ำกระเจี๊ยบเย็น, ชากระเจี๊ยบ',
   'cardiovascular','strong'),

  ('มะรุม','Moringa','Moringa oleifera','🥬',
   'Complete amino acids, anti-inflammatory, blood sugar',
   'Isothiocyanates activate Nrf2 (antioxidant gene master switch), reduce senescent cells',
   '2–6 g leaf powder/day',
   'แกงมะรุม, ผงมะรุมใน smoothie',
   'nutrition','preliminary'),

  ('ใบเตย','Pandan','Pandanus amaryllifolius','💚',
   'Antioxidant, blood sugar control, fragrance therapy',
   '2-AP compound prevents glycation (AGE formation = major aging cause)',
   '2–3 leaves/day in cooking or tea',
   'ข้าวมะพร้าวใบเตย, ชาใบเตย, ขนมไทย',
   'anti-aging','preliminary'),

  ('พลับพลึง','Crinum','Crinum asiaticum','🌸',
   'Traditional Thai wound healing, anti-tumor',
   'Lycorine alkaloids → apoptosis in senescent cells, anti-proliferative',
   'Traditional topical use only — consult practitioner',
   'ตำรับยาไทยโบราณ (external)',
   'traditional','traditional');
