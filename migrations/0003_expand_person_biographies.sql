ALTER TABLE people ADD COLUMN wikidata_id TEXT;
ALTER TABLE people ADD COLUMN biography_quality TEXT NOT NULL DEFAULT 'editorially-reviewed';
ALTER TABLE people ADD COLUMN source_language TEXT DEFAULT 'fa';
ALTER TABLE people ADD COLUMN birth_place TEXT;
ALTER TABLE people ADD COLUMN death_place TEXT;
ALTER TABLE people ADD COLUMN citizenship TEXT;
ALTER TABLE people ADD COLUMN occupation TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_people_wikidata_id ON people(wikidata_id);

CREATE TABLE IF NOT EXISTS biography_sections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  heading TEXT NOT NULL,
  body TEXT NOT NULL,
  source_url TEXT,
  UNIQUE(person_id, position)
);

CREATE TABLE IF NOT EXISTS person_aliases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  alias TEXT NOT NULL,
  language TEXT DEFAULT 'fa',
  UNIQUE(person_id, alias)
);

CREATE TABLE IF NOT EXISTS person_relations (
  person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  related_person_id INTEGER NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  relation_type TEXT NOT NULL,
  note TEXT DEFAULT '',
  PRIMARY KEY(person_id, related_person_id, relation_type),
  CHECK(person_id <> related_person_id)
);

CREATE INDEX IF NOT EXISTS idx_biography_sections_person ON biography_sections(person_id, position);
CREATE INDEX IF NOT EXISTS idx_person_aliases_alias ON person_aliases(alias);
CREATE INDEX IF NOT EXISTS idx_person_relations_related ON person_relations(related_person_id);
