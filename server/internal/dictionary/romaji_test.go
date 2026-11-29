package dictionary

import "testing"

func TestRomanReadings(t *testing.T) {
	for _, tc := range [][3]string{
		{"YOTEI", "よてい", "ヨテイ"}, {"gakkou", "がっこう", "ガッコウ"},
		{"shin'you", "しんよう", "シンヨウ"}, {"Tōkyō", "とうきょう", "トーキョー"},
		{"matcha", "まっちゃ", "マッチャ"}, {"kōhī", "こうひい", "コーヒー"},
		{"DVD", "", ""}, {"予定", "", ""},
	} {
		h, k := romanReadings(tc[0])
		if h != tc[1] || k != tc[2] {
			t.Errorf("%s: got %s, %s", tc[0], h, k)
		}
	}
}
