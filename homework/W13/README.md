# Lean 邏輯證明 Demo（W13）

> 用 Lean 4 實際證明「為什麼那樣就算證明完畢」：命題是型別、證明是程式，通過 kernel 型別檢查、沒有 `sorry`、公理清單乾淨，才算證完。

本專案是一個**自包含的 Lean 4 邏輯證明日誌**，不依賴 Mathlib 或 minilib，只需要 Lean 本體（`leanprover/lean4:v4.36.0`）。整份 `LogicDemo.lean` 可一行命令驗證，也能直接貼到 Lean 線上遊樂場執行。

## 線上開啟

- **瀏覽專案說明**：上傳到 GitHub 後，這個 `README.md` 會自動渲染成專案首頁，任何人免安裝即可閱讀。
- **線上跑證明**：開啟 [Lean 4 Live](https://live.lean-lang.org/)，把 `LogicDemo.lean` 全文貼上即可執行，不需要安裝 Lean。
- **完整教學**：見 [`Lean證明教學書.md`](./Lean證明教學書.md)，從零開始逐節解釋每個定理。

## 功能特色

- **零依賴、免安裝**：不使用 Mathlib / minilib，只需 `lean` 指令即可檢查全部證明。
- **兩種寫法對照**：同一證明同時示範 tactic 版（`chain_tactic`）與 term 版（`chain_term`）。
- **公理稽核**：檔尾以 `#print axioms` 自查，明確區分哪些定理需要排中律 `em`、哪些完全不需要。
- **由淺入深**：從最簡單的 `and_swap`（連公理都不用）一路到反證法、德摩根律、`¬∀ ↔ ∃¬` 與 Russell 悖論。
- **教學導向**：原始碼逐行中文註解，並附完整教學書與練習題。

## 證明清單

| 定理 | 內容 | 需要 `em`？ |
|---|---|---|
| `and_swap` | `P ∧ Q → Q ∧ P` | 否 |
| `imp_trans` | 蘊含傳遞 `(p → q) → (q → r) → p → r` | 否 |
| `chain_tactic` / `chain_term` | 鏈式推理的 tactic / term 兩種寫法 | 否 |
| `by_contra` | 反證法：`(¬p → False) → p` | 是 |
| `dne` | 雙重否定消去：`¬¬p → p` | 是 |
| `not_not` | `¬¬p ↔ p`（其中 `p → ¬¬p` 不需公理） | 是（單向） |
| `contraposition` | 逆否命題：`(p → q) → ¬q → ¬p` | 否 |
| `demorgan_or` | 德摩根析取版：`¬(p ∨ q) ↔ ¬p ∧ ¬q` | 否 |
| `demorgan_and` | 德摩根合取版：`¬(p ∧ q) ↔ ¬p ∨ ¬q` | 是 |
| `not_forall` | `¬(∀ x, p x) ↔ ∃ x, ¬ p x` | 是 |
| `russell` | 關係版 Russell 悖論：不存在 `s` 使 `∀x, r x s ↔ ¬ r x x` | 否 |

全檔唯一宣告的公理是排中律：

```lean
axiom em (p : Prop) : p ∨ ¬ p
```

其餘全部以 `theorem` 從既有定義推導而來，沒有 `sorry`。

## 檔案結構

```
W13/
├── README.md              # 本專案首頁與功能介紹
├── LogicDemo.lean         # 全部 Lean 證明與公理稽核（自包含）
├── Lean證明教學書.md       # 完整觀念教學與練習
└── lean-toolchain         # 固定 Lean 版本 v4.36.0
```

## 本機驗證

需要 Lean 4（`elan` 會依 `lean-toolchain` 自動下載對應版本）：

```powershell
lean LogicDemo.lean
```

- 沒有輸出 = 全部證明通過、無錯誤。
- 有錯誤 = 證明有洞或版本不符。
- 第一次執行會下載工具鏈（數百 MB），超過 120 秒屬正常。

也可以查看公理依賴：

```lean
#print axioms by_contra
#print axioms demorgan_and
#print axioms russell
```

預期 `by_contra`、`dne`、`demorgan_and` 只依賴 `[W13Demo.em]`，而 `and_swap`、`imp_trans`、`chain_term`、`russell` 不依賴任何公理。

## 上傳 GitHub 後如何讓別人線上開啟

1. 在 GitHub 建立新 repository，把此資料夾的檔案推上去。
2. 開啟 repository 首頁，GitHub 會自動渲染 `README.md`，任何人可直接線上閱讀。
3. 想直接線上執行證明，點上方 [Lean 4 Live](https://live.lean-lang.org/) 連結貼上 `LogicDemo.lean` 即可。
4. 若想把說明書變成獨立網站，可在 repository 的 **Settings → Pages** 啟用 GitHub Pages 並選擇文件來源分支。

## 參考

- [ccc-lean/lean-minilib](https://github.com/ccc-lean/lean-minilib)（`Minilib/Logic.lean` v1.165）
- [Lean minilib 邏輯教材](https://ccc-lean.github.io/lean-minilib-books/html/logic/)
- [Lean 安裝](https://lean-lang.org/install/) ・ [Lean 4 Live](https://live.lean-lang.org/)
