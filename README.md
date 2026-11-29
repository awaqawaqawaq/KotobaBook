# KotobaBook

面向中文读者的开源日语教材与在线阅读器，覆盖五十音、语法、词汇、注音例句与练习。[在线阅读](https://jp.rtrd.lol/)

> 教材正文、例句、词表与练习**完全由 LLM 生成**。

## 参与贡献

欢迎提 Issue 或 PR：

- **教材内容**：纠错读音、译文、语法说明，或补充例句与练习。[教材源稿](content/) · [课程清单](content/curriculum.yaml)
- **UI / UX**：优化排版、目录导航、主题配色与移动端阅读体验。[阅读器](web/src/features/reader/) · [主题](web/src/styles/themes.ts)
- **Accessibility**：通过交互与工具降低学习门槛，例如单词卡、遮罩自测、查词联动、复习机制等。

## 本地运行

需要 Bun 和 Go（版本见 [go.mod](server/go.mod)）。在仓库根目录启动后端（载入示例教材）：

```sh
(cd web && bun install)
make migrate
make import
make dev-server
```

另开终端运行 `make dev-web`，打开 [http://localhost:3000](http://localhost:3000)。

修改 `content/` 下的正式教材后，重新构建并导入课程包：

```sh
bun web/scripts/curriculum/cli.mjs build --manifest content/curriculum.yaml --out build/japanese-expression
(cd server && go run ./cmd/admin import -file ../build/japanese-expression/curriculum.json -schema ../contracts/curriculum.schema.json -db data/lexfold.db)
```

## 授权

本项目代码与教材内容均采用 **[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/deed.zh-hans)** 开源，可自由复制、修改、分发与商用。提交贡献即表示同意以相同协议公开。

第三方词典数据沿用各自许可：JMdict 由 EDRDG 提供（[许可](https://www.edrdg.org/edrdg/licence.html)），Tomoshi 中文释义采用 CC BY-SA 4.0（[许可](https://github.com/tomoshi-app/tomoshi-dict-data/blob/main/LICENSE.md)）。
