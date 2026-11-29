package dictionary

import "strings"

// Rows pair accepted romanizations with their kana. Longer syllables match first.
var romanSyllables = func() map[string]string {
	rows := []string{
		"a あ i い u う e え o お",
		"ka か ki き ku く ke け ko こ ga が gi ぎ gu ぐ ge げ go ご",
		"sa さ shi し si し su す se せ so そ za ざ ji じ zi じ zu ず ze ぜ zo ぞ",
		"ta た chi ち ti ち tsu つ tu つ te て to と da だ di ぢ du づ de で do ど",
		"na な ni に nu ぬ ne ね no の ha は hi ひ fu ふ hu ふ he へ ho ほ",
		"ba ば bi び bu ぶ be べ bo ぼ pa ぱ pi ぴ pu ぷ pe ぺ po ぽ",
		"ma ま mi み mu む me め mo も ya や yu ゆ yo よ",
		"ra ら ri り ru る re れ ro ろ wa わ wo を",
		"sha しゃ shu しゅ sho しょ cha ちゃ chu ちゅ cho ちょ ja じゃ ju じゅ jo じょ",
		"fa ふぁ fi ふぃ fe ふぇ fo ふぉ she しぇ che ちぇ je じぇ",
		"vu ゔ va ゔぁ vi ゔぃ ve ゔぇ vo ゔぉ",
	}
	m := make(map[string]string)
	for _, row := range rows {
		fields := strings.Fields(row)
		for i := 0; i < len(fields); i += 2 {
			m[fields[i]] = fields[i+1]
		}
	}
	for _, prefix := range strings.Fields("k g s z t d n h b p m r") {
		for vowel, small := range map[string]string{"a": "ゃ", "u": "ゅ", "o": "ょ"} {
			m[prefix+"y"+vowel] = m[prefix+"i"] + small
		}
	}
	return m
}()

var longVowels = strings.NewReplacer("ā", "a-", "ī", "i-", "ū", "u-", "ē", "e-", "ō", "o-", "’", "'")

func romanReadings(input string) (string, string) {
	s := longVowels.Replace(strings.ToLower(input))
	var hira, kata strings.Builder
	var vowel byte
	for len(s) > 0 {
		var kana string
		n := 1
		switch {
		case s[0] == '-' && vowel != 0:
			extension := romanSyllables[string(vowel)]
			if vowel == 'o' {
				extension = "う"
			}
			hira.WriteString(extension)
			kata.WriteRune('ー')
			vowel = 0
			s = s[1:]
			continue
		case strings.HasPrefix(s, "n'"):
			kana, n = "ん", 2
		case s[0] == 'n' && (len(s) == 1 || !strings.ContainsRune("aiueoy", rune(s[1]))):
			kana = "ん"
		case len(s) > 1 && ((s[0] == s[1] && strings.ContainsRune("kgsztchfpbmrj", rune(s[0]))) || strings.HasPrefix(s, "tch")):
			kana = "っ"
		default:
			for n = min(3, len(s)); n > 0; n-- {
				if kana = romanSyllables[s[:n]]; kana != "" {
					break
				}
			}
			if n == 0 {
				return "", ""
			}
		}
		hira.WriteString(kana)
		for _, r := range kana {
			kata.WriteRune(r + ('ア' - 'あ'))
		}
		vowel = s[n-1]
		if !strings.ContainsRune("aiueo", rune(vowel)) {
			vowel = 0
		}
		s = s[n:]
	}
	return hira.String(), kata.String()
}
