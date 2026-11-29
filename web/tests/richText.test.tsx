import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { RichText } from "../src/features/reader/blocks/RichText";

test("中文和日文标点旁的粗体可包含注音，代码和转义星号按原文显示", () => {
  const html = renderToStaticMarkup(
    <RichText
      content={{ words: new Map(), grammars: new Map(), examples: new Map(), exercises: new Map() }}
      markdown={'在句末加上终助词**「か」**，如**「:ruby[本]{reading=ほん}」**所示。 `**示例**` 和 \\*\\*。'}
    />,
  );
  expect(html).toContain("<strong>「か」</strong>");
  expect(html).toMatch(/<strong>「<ruby[^>]*>本<rt>ほん<\/rt><\/ruby>」<\/strong>/);
  expect(html).toContain("<code>**示例**</code> 和 **。");
});
