PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS topics (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS people (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name_fa TEXT NOT NULL,
  name_en TEXT,
  birth_year INTEGER,
  death_year INTEGER,
  era TEXT,
  region TEXT,
  summary TEXT NOT NULL,
  biography TEXT DEFAULT '',
  image_url TEXT,
  topic_id TEXT REFERENCES topics(id),
  featured INTEGER NOT NULL DEFAULT 0,
  editorial_status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title_fa TEXT NOT NULL,
  title_en TEXT,
  start_year INTEGER,
  end_year INTEGER,
  calendar TEXT DEFAULT 'gregorian',
  region TEXT,
  category TEXT,
  summary TEXT NOT NULL,
  details TEXT DEFAULT '',
  editorial_status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  person_id INTEGER REFERENCES people(id) ON DELETE CASCADE,
  event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  publisher TEXT,
  url TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'secondary',
  accessed_at TEXT,
  notes TEXT,
  CHECK (person_id IS NOT NULL OR event_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  person_id INTEGER REFERENCES people(id) ON DELETE CASCADE,
  event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
  media_url TEXT NOT NULL,
  caption TEXT,
  credit TEXT,
  license TEXT,
  archive_url TEXT,
  CHECK (person_id IS NOT NULL OR event_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS person_events (
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  role TEXT,
  PRIMARY KEY (person_id, event_id)
);

CREATE INDEX IF NOT EXISTS idx_people_name_fa ON people(name_fa);
CREATE INDEX IF NOT EXISTS idx_people_topic ON people(topic_id);
CREATE INDEX IF NOT EXISTS idx_people_status ON people(editorial_status);
CREATE INDEX IF NOT EXISTS idx_events_year ON events(start_year);
CREATE INDEX IF NOT EXISTS idx_events_region ON events(region);
CREATE INDEX IF NOT EXISTS idx_sources_person ON sources(person_id);
CREATE INDEX IF NOT EXISTS idx_sources_event ON sources(event_id);

INSERT OR IGNORE INTO topics(id,title,slug,description) VALUES
('politics','سیاست و حکومت','politics','حکومت‌ها، رهبران، جنبش‌ها و اندیشه سیاسی'),
('science','علم و فناوری','science','دانشمندان، پزشکان، مهندسان و نوآوران'),
('arts','هنر و ادبیات','arts','هنرمندان، نویسندگان و موسیقی‌دانان'),
('thought','فلسفه و اندیشه','thought','فیلسوفان، نظریه‌پردازان و مصلحان'),
('history','تاریخ و تمدن','history','تمدن‌ها، تاریخ‌نگاران و شخصیت‌های تاریخی'),
('religion','ادیان و مذاهب','religion','شخصیت‌ها و جریان‌های دینی در بستر تاریخی');
