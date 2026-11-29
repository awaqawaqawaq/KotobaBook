package dictionary

import (
	"encoding/xml"
	"fmt"
	"io"
	"regexp"
)

type entry struct {
	XMLName  xml.Name  `xml:"entry" json:"-"`
	ID       int64     `xml:"ent_seq" json:"entryId"`
	Surfaces []surface `xml:"k_ele" json:"surfaces,omitempty"`
	Readings []reading `xml:"r_ele" json:"readings"`
	Senses   []sense   `xml:"sense" json:"senses"`
}

type surface struct {
	Text     string   `xml:"keb" json:"text"`
	Info     []string `xml:"ke_inf" json:"info,omitempty"`
	Priority []string `xml:"ke_pri" json:"priority,omitempty"`
}

type reading struct {
	Text     string    `xml:"reb" json:"text"`
	NoKanji  xmlMarker `xml:"re_nokanji" json:"noKanji,omitempty"`
	Surfaces []string  `xml:"re_restr" json:"surfaces,omitempty"`
	Info     []string  `xml:"re_inf" json:"info,omitempty"`
	Priority []string  `xml:"re_pri" json:"priority,omitempty"`
}

type xmlMarker bool

func (marker *xmlMarker) UnmarshalXML(decoder *xml.Decoder, _ xml.StartElement) error {
	*marker = true
	return decoder.Skip()
}

type sense struct {
	Surfaces []string `xml:"stagk" json:"surfaces,omitempty"`
	Readings []string `xml:"stagr" json:"readings,omitempty"`
	POS      []string `xml:"pos" json:"pos,omitempty"`
	Refs     []string `xml:"xref" json:"refs,omitempty"`
	Antonyms []string `xml:"ant" json:"antonyms,omitempty"`
	Fields   []string `xml:"field" json:"fields,omitempty"`
	Misc     []string `xml:"misc" json:"misc,omitempty"`
	Info     []string `xml:"s_inf" json:"info,omitempty"`
	Dialects []string `xml:"dial" json:"dialects,omitempty"`
	Glosses  []gloss  `xml:"gloss" json:"glosses,omitempty"`
}

type gloss struct {
	Text     string   `xml:",chardata" json:"text"`
	Language string   `xml:"http://www.w3.org/XML/1998/namespace lang,attr" json:"language"`
	Type     string   `xml:"g_type,attr" json:"type,omitempty"`
	Gender   string   `xml:"g_gend,attr" json:"gender,omitempty"`
	Priority []string `xml:"pri" json:"priority,omitempty"`
}

var entityDeclaration = regexp.MustCompile(`<!ENTITY\s+([a-zA-Z_][\w.:-]*)\s+(?:"([^"]*)"|'([^']*)')\s*>`)

func decodeJMdict(input io.Reader, save func(entry) error) (int, map[string]string, error) {
	decoder := xml.NewDecoder(input)
	decoder.Entity = make(map[string]string)
	labels := make(map[string]string)
	opened := false
	count := 0

	for {
		token, err := decoder.Token()
		if err != nil {
			return 0, nil, fmt.Errorf("decode JMdict XML: %w", err)
		}

		switch token := token.(type) {
		case xml.Directive:
			// JMdict uses named DTD entities for codes such as &v1; and &adj-i;.
			// Keep the codes in the payload and store the supplied labels with the release.
			for _, match := range entityDeclaration.FindAllStringSubmatch(string(token), -1) {
				code, label := match[1], match[2]+match[3]
				decoder.Entity[code] = code
				labels[code] = label
			}
		case xml.StartElement:
			if !opened {
				if token.Name.Local != "JMdict" {
					return 0, nil, fmt.Errorf("expected JMdict root, got %s", token.Name.Local)
				}
				opened = true
				continue
			}
			var word entry
			if err := decoder.DecodeElement(&word, &token); err != nil {
				return 0, nil, fmt.Errorf("decode entry %d: %w", count+1, err)
			}
			word.applyDefaults()
			if err := save(word); err != nil {
				return 0, nil, fmt.Errorf("save entry %d: %w", word.ID, err)
			}
			count++
		case xml.EndElement:
			if count == 0 {
				return 0, nil, fmt.Errorf("JMdict has no entries")
			}
			return count, labels, nil
		}
	}
}

func (word *entry) applyDefaults() {
	var previousPOS []string
	for i := range word.Senses {
		sense := &word.Senses[i]
		if len(sense.POS) == 0 {
			sense.POS = previousPOS
		}
		previousPOS = sense.POS
		for j := range sense.Glosses {
			if sense.Glosses[j].Language == "" {
				sense.Glosses[j].Language = "eng"
			}
		}
	}
}
