package dictionary

import (
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"lexfold/internal/storage"
)

const sampleXML = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE JMdict [
<!ENTITY n "noun">
<!ENTITY v1 'Ichidan verb'>
]>
<JMdict>
<entry>
  <ent_seq>1</ent_seq>
  <k_ele><keb>決定</keb></k_ele>
  <k_ele><keb>決め</keb></k_ele>
  <r_ele><reb>けってい</reb><re_restr>決定</re_restr></r_ele>
  <r_ele><reb>きめ</reb><re_nokanji/></r_ele>
  <sense><stagk>決定</stagk><stagr>けってい</stagr><pos>&n;</pos><gloss>decision</gloss></sense>
  <sense><gloss xml:lang="ger" g_type="lit">Beschluss</gloss></sense>
</entry>
<entry>
  <ent_seq>2</ent_seq>
  <k_ele><keb>決定</keb></k_ele>
  <r_ele><reb>きめさだめ</reb></r_ele>
  <sense><pos>&v1;</pos><gloss>test sense</gloss></sense>
</entry>
</JMdict>`

func TestImportJMdictPreservesVocabularyData(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	db := openTestDB(t, dir)

	first, err := ImportJMdict(ctx, db.DB, writeXML(t, dir, "first.xml", sampleXML))
	if err != nil {
		t.Fatal(err)
	}
	if first.Entries != 2 || first.AlreadyImported {
		t.Fatalf("unexpected first import: %+v", first)
	}

	var body, labels string
	if err := db.QueryRow("SELECT payload_json FROM dictionary_entries WHERE release_id = ? AND entry_id = 1", first.ReleaseID).Scan(&body); err != nil {
		t.Fatal(err)
	}
	var word entry
	if err := json.Unmarshal([]byte(body), &word); err != nil {
		t.Fatal(err)
	}
	if word.Readings[0].Surfaces[0] != "決定" || !word.Readings[1].NoKanji ||
		word.Senses[0].Readings[0] != "けってい" || word.Senses[0].Surfaces[0] != "決定" ||
		word.Senses[0].Glosses[0].Language != "eng" || word.Senses[1].Glosses[0].Language != "ger" ||
		word.Senses[1].POS[0] != "n" {
		t.Fatalf("unexpected word payload: %s", body)
	}
	if err := db.QueryRow("SELECT labels_json FROM dictionary_releases WHERE id = ?", first.ReleaseID).Scan(&labels); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(labels, `"v1":"Ichidan verb"`) {
		t.Fatalf("missing entity label: %s", labels)
	}

	queries := []struct {
		sql   string
		input string
		want  int
	}{
		{"SELECT count(*) FROM dictionary_forms WHERE release_id = ? AND form = ?", "決定", 2},
		{"SELECT count(*) FROM dictionary_forms WHERE release_id = ? AND form = ?", "けってい", 1},
		{"SELECT count(*) FROM dictionary_kanji WHERE release_id = ? AND kanji = ?", "定", 2},
	}
	for _, query := range queries {
		var got int
		if err := db.QueryRow(query.sql, first.ReleaseID, query.input).Scan(&got); err != nil {
			t.Fatal(err)
		}
		if got != query.want {
			t.Fatalf("%s: expected %d matches, got %d", query.input, query.want, got)
		}
	}

}

func openTestDB(t *testing.T, dir string) *storage.DB {
	t.Helper()
	db, err := storage.Open(filepath.Join(dir, "lexfold.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	if err := db.RunMigrations("../../migrations"); err != nil {
		t.Fatal(err)
	}
	return db
}

func writeXML(t *testing.T, dir, filename, content string) string {
	t.Helper()
	path := filepath.Join(dir, filename)
	if err := os.WriteFile(path, []byte(content), 0600); err != nil {
		t.Fatal(err)
	}
	return path
}
