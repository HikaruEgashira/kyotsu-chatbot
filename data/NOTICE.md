# Primary FAQ data notice

`primary-faqs.json` contains Japanese-language question and answer text extracted from current Digital Agency MyNumber FAQ pages. The source page URL, Digital Agency attribution, page update date, per-answer update markers, and applicable license metadata are retained on every record.

The Digital Agency copyright policy states that its web content is subject to the Public Data License, Version 1.0 (PDL1.0), unless otherwise specified. This project extracts and structures the page content; the resulting data is not an unmodified Digital Agency publication and is not an official government service. The source pages and PDL1.0 terms are linked in the dataset metadata.

The dataset [`matsuxr/JaGovFaqs-22k`](https://huggingface.co/datasets/matsuxr/JaGovFaqs-22k) is licensed CC-BY-4.0 and was used solely as a source-page URL inventory at commit [`a9fd35ae0f7d984cef7c054cfa6ae68bc7b5d354`](https://huggingface.co/datasets/matsuxr/JaGovFaqs-22k/tree/a9fd35ae0f7d984cef7c054cfa6ae68bc7b5d354). No question or answer text from that dataset is included.

The generator fetches only pages on `www.digital.go.jp`. It does not retrieve external pages or PDF content. The text presented as answer content is extracted from the visible HTML of each cited source page.
