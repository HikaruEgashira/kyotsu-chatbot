# Kyotsu Chatbot

![質問からFAQの回答をたどり、情報源を確認する流れを描いたイラスト](assets/readme-mv.png)

## Mobile use

390 × 844 viewport, browsing My Number FAQs by topic.

<img src="assets/mobile-usage.png" alt="スマートフォンで分野からFAQの質問を選ぶ画面" width="320">

## Intent

A local-only, independently written FAQ-chat reference prototype. It is not an official government service or approved for public-service advice. It includes attributed FAQ extracts from Digital Agency primary sources, but no Govbot code, FAQ text, or assets. New code is MIT-licensed; Govbot's terms are not an open-source license.

## Resources

- [MIC Govbot information](https://www.soumu.go.jp/main_sosiki/hyouka/soudan_n/kyotsucb_top.html)
- [MIC Govbot FAQ data (Excel)](https://www.soumu.go.jp/main_content/001102261.xlsx)
- [Digital Agency MyNumber FAQs](https://www.digital.go.jp/policies/mynumber/faq)
- [Hugging Face JaGovFaqs-22k (source URL inventory only)](https://huggingface.co/datasets/matsuxr/JaGovFaqs-22k)
- [Public Data License 1.0](https://www.digital.go.jp/resources/open_data/public_data_license_v1.0)
- [Govbot service and terms](https://www.govbot.go.jp/#/)
- [America.gov](https://america.gov/) and [how it works](https://america.gov/how-it-works)
- [Digital Agency Design System](https://design.digital.go.jp/dads/) and [design tokens](https://github.com/digital-go-jp/design-tokens)
- [TLA-ts](https://github.com/aidenybai/tla-ts)
- [pstack statechart skill](https://github.com/cursor/plugins/tree/main/pstack/skills/statechart)
- [Bun](https://bun.sh/)
- [LFM3-Omni-2B](https://huggingface.co/LiquidAI/LFM3-Omni-2B)
- [llama.cpp](https://github.com/ggml-org/llama.cpp)
- [Local model evaluation](docs/model-evaluation.md)
- [FAQ data rights](docs/data-rights.md)
- [Usability testing](docs/usability-testing.md)

## Token report

Task token usage at the previous local handoff: 3,762,317. The repository-creation, suggestion-feature and final Luna round that followed ran in later sessions whose exact token counters were not exposed, so they are not included in that figure.
