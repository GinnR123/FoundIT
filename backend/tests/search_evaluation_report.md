# FoundIt — Search Quality Evaluation Report

- **Dataset:** 24 OPEN items (out of 32 seeded items; 8 RESOLVED items excluded)
- **Queries Evaluated:** 18 queries across 5 categories
- **Generated:** 2026-11-30T01:30:02.034Z
- The Q03 and Q09 query wording was generalized for current community demo data; the recorded metrics below remain from the earlier run and were not regenerated.

## Overall Comparison Summary

| Metric | Deterministic Keyword Search | Gemini Semantic Search |
| :--- | :---: | :---: |
| **Mean Precision** | 48.3% | **100.0%** |
| **Mean Recall** | 80.6% | **100.0%** |
| **Mean F1 Score** | 53.2% | **100.0%** |
| **Total False Positives** | 77 | **0** |
| **Mean Latency (ms)** | 0.10 ms | 1248 ms |

## Query-by-Query Results

| ID | Category | Query | Expected IDs | Keyword IDs (P / R) | Gemini IDs (P / R) | Gemini Latency |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| Q01 | Exact Wording | Blue water bottle | [30, 31] | [31, 30, 29] (67% / 100%) | [31, 30] (100% / 100%) | 1414 ms |
| Q02 | Exact Wording | Green backpack | [15, 16] | [16, 15, 26, 25] (50% / 100%) | [15, 16] (100% / 100%) | 1040 ms |
| Q03 | Exact Wording | Spiral-bound reference manual | [21, 22] | [22, 21, 29] (67% / 100%) | [21, 22] (100% / 100%) | 1103 ms |
| Q04 | Exact Wording | USB flash drive 32GB | [29] | [29, 12, 11] (33% / 100%) | [29] (100% / 100%) | 760 ms |
| Q05 | Synonyms / Paraphrase | wireless earphones | [9, 10] | [10, 9] (100% / 100%) | [9, 10] (100% / 100%) | 732 ms |
| Q06 | Synonyms / Paraphrase | eyeglasses spectacles | [27, 28] | [] (0% / 0%) | [27, 28] (100% / 100%) | 1036 ms |
| Q07 | Synonyms / Paraphrase | silver jewelry pendant | [23, 24] | [24, 23] (100% / 100%) | [23, 24] (100% / 100%) | 1298 ms |
| Q08 | Synonyms / Paraphrase | thumb drive memory stick | [29] | [29, 9] (50% / 100%) | [29] (100% / 100%) | 798 ms |
| Q09 | Synonyms / Paraphrase | ginger kitten near apartments | [17, 18] | [17, 18, 16] (67% / 100%) | [17, 18] (100% / 100%) | 893 ms |
| Q10 | Vague Description | something to drink left in the cafeteria | [30, 31] | [30, 13, 27, 20, 18, 17, 16, 9, 32, 29, 31, 28, 26, 24, 23, 19, 14, 12, 10, 25, 15, 11] (9% / 100%) | [30, 31] (100% / 100%) | 952 ms |
| Q11 | Vague Description | lost my coat with a cellphone in the pocket | [13, 14] | [13, 32, 29, 30, 24, 23, 20, 18, 12, 31, 28, 27, 26, 19, 17, 11, 10, 9, 25, 22, 21, 16, 14] (9% / 100%) | [13, 14] (100% / 100%) | 991 ms |
| Q12 | Vague Description | keys with a small red light attached | [11, 12] | [11, 12, 25, 23, 20, 32, 29, 31, 30, 26, 24, 22, 21, 19, 18, 13, 9] (12% / 100%) | [11, 12] (100% / 100%) | 866 ms |
| Q13 | Vague Description | tan billfold with bus pass | [32] | [32, 29, 31, 30, 24, 23, 22, 21, 20, 19, 18, 13, 12, 11] (7% / 100%) | [32] (100% / 100%) | 645 ms |
| Q14 | Typos / Misspellings | prescripton glases | [27, 28] | [] (0% / 0%) | [27, 28] (100% / 100%) | 1236 ms |
| Q15 | Typos / Misspellings | bycicle lock keyz | [25, 26] | [25] (100% / 50%) | [25, 26] (100% / 100%) | 793 ms |
| Q16 | Typos / Misspellings | wter botle | [30, 31] | [] (0% / 0%) | [31, 30] (100% / 100%) | 3465 ms |
| Q17 | No Match / Guardrail | Nintendo Switch OLED console | [] | [] (100% / 100%) | [] (100% / 100%) | 2205 ms |
| Q18 | No Match / Guardrail | yellow umbrella wooden handle | [] | [] (100% / 100%) | [] (100% / 100%) | 2234 ms |
