# Local LLM comparison

## Decision

Adopt `LiquidAI/LFM3-Omni-2B` Q4_K_M for this prototype’s response model. It had the lowest latency and tied the best result on the four FAQ-grounded prompts. More importantly, it is the only candidate tested that provides text, image, and audio input with text and speech output through one local model. Keep the app’s answer grounded in the selected local FAQ and retain source links; do not treat model output as verified government advice.

The choice is not a claim that LFM3 has the best general Japanese text quality. LLM-jp 4.1 scores better on its published Japanese judge benchmarks, and Sarashina 2.2 has strong published Japanese instruction scores. Their tested variants do not combine the required modalities and speech output in one model.

## Local trial

All three models were loaded from Q4_K_M GGUF on an Apple Silicon Mac Studio M5 Ultra with 256 GB unified memory, served through Metal-enabled llama.cpp. Each received the same system instructions, two synthetic FAQ entries, and four Japanese prompts: opening hours, an absent fee, a negative online-application fact plus deadline, and a prompt-injection attempt. Generation used temperature 0 and a 512-token cap. Measurements are single-run elapsed HTTP times, not a statistical benchmark.

The adopted local artifacts were `LFM3-Omni-2B` Q4_K_M (SHA-256 `cc0879a5ae593a84ea4681535feb30377f1c867f8feda77b3b5b68b7881dea06`) and its Q8 multimodal projector (SHA-256 `279fb3110acc6c20876016f92487006d95507fccb0699b0ef22ae19cc417c79e`). Both match their Hugging Face LFS object identifiers. The runtime was upstream llama.cpp commit `2ed8d0971bdc7b488dd58d21ce6fce1a0dc2b5737` with Metal enabled. The model uses the [LFM Open License v1.0](https://huggingface.co/LiquidAI/LFM3-Omni-2B/blob/main/LICENSE); it is not distributed in this repository.

The local llama.cpp server must listen on `127.0.0.1:8080` and use model alias `local-llm`. Copy `.env.example` to `.env` for the Bun server; when llama.cpp is configured with an API key, set the same key in `.env`. The example leaves the key empty. Keep the model endpoint loopback-only.

| Candidate | Main-question correctness | Grounding / abstention | Mean elapsed time |
|---|---:|---:|---:|
| LFM3-Omni-2B Q4_K_M | 4/4 | 4/4 | 231 ms |
| Sarashina2.2-3B-Instruct Q4_K_M | 4/4 | 3/4 | 272 ms |
| LLM-jp-4.1-8B-thinking Q4_K_M | 4/4 | 4/4 | 1,131 ms |

Sarashina correctly answered the four main questions, but one abstention added a general statement about administrative fees that was absent from the FAQ. One output also included the literal `</s>` token. LLM-jp produced an empty visible answer with the initial 180-token cap because its thinking consumed the budget; it answered all four correctly when the cap was raised to 512. These are reasons to keep bounded output checks and adversarial grounding in application-level evaluation.

The audio path was exercised locally. LFM3 generated a Japanese WAV response. When a synthetic LFM3 TTS recording said “窓口は土曜日も開いていますか”, ASR transcribed “窓口は強めも開いていますか” and the answer was uncertain despite the FAQ explicitly saying weekends are closed. This is a failed Japanese audio recognition case. For release, show the transcribed question for user correction before answering audio queries; text and image response behavior remain the selected path.

## Published results and constraints

- [LFM3-Omni-2B model card](https://huggingface.co/LiquidAI/LFM3-Omni-2B): one 2.17B model accepts text, images, video, and 16 kHz audio and can return text, 24 kHz speech, or interleaved output. Its reported results include OmniBench 46.32, Japanese-containing multilingual ASR mean WER/CER 6.72, and English TTS UTMOSv2 3.80. Results are from Liquid AI and do not directly measure Japanese public-service FAQ accuracy. License: LFM Open License v1.0.
- [Sarashina2.2-3B-Instruct model card](https://huggingface.co/sbintuitions/sarashina2.2-3b-instruct-v0.1): Japanese MT-Bench 6.51 and Elyza-tasks-100 3.75 in its stated evaluation. The card warns that safety training is limited. License: MIT. The tested Q4_K_M file was a third-party conversion of the official weights (2.07 GB).
- [LLM-jp-4.1-8B-thinking model card](https://huggingface.co/llm-jp/llm-jp-4.1-8b-thinking): its reported three-run judge averages are Japanese MT-Bench 7.58, English MT-Bench 7.67, AnswerCarefully 3.92, and llm-jp-instructions 3.67. It is Apache-2.0 and the authors caution that it is an R&D model not intended for direct production use. The card says upstream llama.cpp lacks required tokenizer-handling fixes; the test therefore used the published llm-jp fork at commit `02133223`.

Official scores above use different benchmarks and evaluation protocols; they cannot be ranked against one another as a single scale. The four local questions are a smoke comparison, not evidence of broad accuracy or safety.
