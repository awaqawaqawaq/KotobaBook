package dictionary

import (
	"context"
	"path/filepath"
	"strings"
	"testing"

	"lexfold/internal/storage"
)

func TestImportTomoshiMatchesReorderedSensesWithoutGuessing(t *testing.T) {
	ctx := context.Background()
	dir := t.TempDir()
	db := openTestDB(t, dir)
	baseXML := strings.Replace(sampleXML, `<gloss>decision</gloss></sense>`, `<gloss>changed meaning</gloss></sense>
  <sense><gloss>duplicate meaning</gloss></sense>
  <sense><gloss>decision</gloss><gloss>determination</gloss></sense>
  <sense><gloss>duplicate meaning</gloss></sense>`, 1)
	base, err := ImportJMdict(ctx, db.DB, writeXML(t, dir, "base.xml", baseXML))
	if err != nil {
		t.Fatal(err)
	}

	path := filepath.Join(dir, "tomoshi.db")
	source, err := storage.Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer source.Close()
	if _, err := source.Exec(`
		CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);
		CREATE TABLE entries (id TEXT PRIMARY KEY, data TEXT);
		CREATE TABLE zh_defs (entry_id TEXT, locale TEXT, data TEXT);
		INSERT INTO meta VALUES ('exported_at', '2026-11-15T16:14:59+0900');
		INSERT INTO entries VALUES ('1', '{"senses":[
		  {"glosses":[{"text":"determination","lang":"eng"},{"text":"decision","lang":"eng"}]},
		  {"glosses":[{"text":"old meaning","lang":"eng"}]},
		  {"glosses":[{"text":"duplicate meaning","lang":"eng"}]}
		]}');
		INSERT INTO zh_defs VALUES ('1', 'zh-CN', '{"senses":{
		  "0":{"glosses":[{"text":"决定"}]},
		  "1":{"glosses":[{"text":"旧释义"}]},
		  "2":{"glosses":[{"text":"有歧义"}]}
		}}');
	`); err != nil {
		t.Fatal(err)
	}

	for range 2 {
		result, err := ImportTomoshi(ctx, db.DB, path)
		if err != nil {
			t.Fatal(err)
		}
		if result.ReleaseID != base.ReleaseID || result.Entries != 1 || result.Senses != 1 || result.UnmatchedSenses != 2 {
			t.Fatalf("unexpected result: %+v", result)
		}
	}

	page, err := Search(ctx, db.DB, "決定", 10, 0)
	if err != nil {
		t.Fatal(err)
	}
	if len(page.Items) != 2 || page.Items[0].Gloss == nil ||
		page.Items[0].Gloss.Text != "决定" || page.Items[0].Gloss.Language != chineseGlossLanguage ||
		page.Items[1].Gloss == nil || page.Items[1].Gloss.Language != "eng" {
		t.Fatalf("unexpected search items: %+v", page.Items)
	}

	detail, err := Detail(ctx, db.DB, 1)
	if err != nil {
		t.Fatal(err)
	}
	senses := detail.Entry.Senses
	if detail.ChineseExportedAt != "2026-11-15T16:14:59+0900" ||
		len(senses[0].Glosses) != 1 || len(senses[1].Glosses) != 1 || len(senses[3].Glosses) != 1 ||
		len(senses[2].Glosses) != 3 || senses[2].Glosses[0].Text != "决定" || senses[2].Glosses[1].Text != "decision" {
		t.Fatalf("unexpected detail: %+v", detail)
	}

	if _, err := source.Exec(`UPDATE zh_defs SET data = '{"senses":{"1":{"glosses":[{"text":"旧释义"}]}}}'`); err != nil {
		t.Fatal(err)
	}
	if _, err := ImportTomoshi(ctx, db.DB, path); err == nil {
		t.Fatal("expected an import with no matched senses to fail")
	}
	detail, err = Detail(ctx, db.DB, 1)
	if err != nil {
		t.Fatal(err)
	}
	if detail.Entry.Senses[2].Glosses[0].Text != "决定" {
		t.Fatal("failed import removed the existing translation")
	}
}
