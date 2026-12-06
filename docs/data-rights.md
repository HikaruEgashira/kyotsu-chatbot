# FAQ Data Rights

The application includes 175 Japanese FAQs extracted from nine current [Digital Agency MyNumber FAQ pages](https://www.digital.go.jp/policies/mynumber/faq). Each record retains its source URL, agency attribution, page update date, answer update markers when shown, and PDL 1.0 metadata. See [`data/NOTICE.md`](../data/NOTICE.md) and [`data/primary-faqs.json`](../data/primary-faqs.json).

The pages state that Digital Agency content follows [Public Data License 1.0 (PDL 1.0)](https://www.digital.go.jp/resources/open_data/public_data_license_v1.0), subject to third-party rights. The generator fetches only the nine Digital Agency HTML pages and extracts their visible Q&A text; it does not fetch linked PDFs or external pages. Re-run `bun scripts/generate-primary-faqs.ts` to refresh the dataset from those primary sources.

The [MIC Govbot FAQ workbook](https://www.soumu.go.jp/main_content/001102261.xlsx) is not included. It contains material attributed to third parties, and its publication page does not establish that those rights are cleared. A Hugging Face FAQ dataset was consulted only as a URL inventory; none of its question or answer text is included. The pinned dataset and extraction details are in [`data/NOTICE.md`](../data/NOTICE.md).
