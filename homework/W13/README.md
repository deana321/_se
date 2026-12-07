# W13：我看懂了 Lean 在證明什麼？為何那樣就算證明完畢？

> 一句話：Lean 把「命題」當成「型別」，把「證明」當成「住在那個型別裡的程式」。
> 證明完畢 = 交出型別正確的程式，通過 kernel 型別檢查，且沒有 `sorry`、公理乾淨。

本目錄有兩個檔案：`README.md`（本文件，講觀念）與 `LogicDemo.lean`（自包含實作，不依賴 Mathlib，只需 Lean 本體，`lean-toolchain` 為 `v4.36.0`，對應 minilib `v1.165` 的 `Minilib/Logic.lean`）。

## 1. Lean 到底在證明什麼？

傳統證明是寫給人看的自然語言。Lean 證明是寫給機器檢查的**項（term）**：

| 數學寫法 | Lean 寫法 | 意思 |
|---|---|---|
| 命題 `p` | `p : Prop` | `Prop` 是命題的型別 |
| `¬ p` | `p → False` | 假設 `p` 會推出矛盾 |
| `p → q` | 函數 `p → q` | 蘊含就是函數，modus ponens 就是函數施用 |
| 證明 `p` | 交出 `h : p` | 證明就是佔有該型別的一個值 |

所以「寫證明」就是「寫程式」。看三個例子（都在 `LogicDemo.lean`）：

**最簡單：`and_swap`，連公理都不用。**

```lean
theorem and_swap {P Q : Prop} (h : P ∧ Q) : Q ∧ P := ⟨h.right, h.left⟩
```

白話：已知「有上課且有考試」，要證「有考試且有上課」。`h.right` 拿出考試，`h.left` 拿出上課，包成一對就交卷。tactic 版只是換個寫法：`intro h` → `constructor` 拆成兩個子目標 → `exact h.right` / `exact h.left`。

**同一證明兩種寫法：`chain_tactic` vs `chain_term`。**

```lean
theorem chain_tactic (A B C D : Prop)
    (hAB : A → B) (hBDC : B → D → C) (hA : A) (hD : D) : C := by
  have hB : B := hAB hA
  exact hBDC hB hD

theorem chain_term (A B C D : Prop)
    (hAB : A → B) (hBDC : B → D → C) (hA : A) (hD : D) : C :=
  hBDC (hAB hA) hD
```

兩者完全等價。`by` 只是幫你組裝程式的腳本，最後都變成 `hBDC (hAB hA) hD` 一行函式呼叫。括號不能省：`(hAB hA)` 先組出 `B` 再餵給 `hBDC`。看懂這裡，Curry-Howard 就不是口號了。

**需要公理的：`by_contra`。**

```lean
axiom em (p : Prop) : p ∨ ¬ p

theorem by_contra {p : Prop} (h : ¬ p → False) : p := by
  cases em p with
  | inl hp => exact hp
  | inr hnp => exact absurd hnp h
```

要證 `p`，先把 `em p` 攤開：世界只有兩種，`p` 成立直接交卷；`¬ p` 成立就餵給 `h` 得到 `False`，再從矛盾變出 `p`。`cases em ...` 那一行，就是「這裡用了排中律」的現場證據。

同理：`dne` 是對 `¬ p` 用一次反證法；`contraposition` 只是 `fun hnq hp => hnq (h hp)` 兩層函數，連 `em` 都不用；`demorgan_and` 合取版要 `cases em (¬ p)` 所以要 `em`，析取版直接拆 `cases` 所以不要；`russell` 只是自己打自己，完全不用 `em`。

## 2. 為何那樣就算「證明完畢」？

三個條件，缺一不可：

**1. kernel 只認型別。** `by` 後面的 `intro`、`cases`、`exact`、`refine` 都只是「產生程式的腳本」。最後 Lean 核心把產生的項拿去型別檢查：型別對不對、分支有沒有漏。`No goals` 的意思就是所有待證目標歸零。所以「Lean 說 OK」不是老師覺得 OK，是型別檢查器算過 OK。

**2. 沒有 `sorry`。** `sorry` 是留給草稿的後門，會引入 `sorryAx` 讓任何命題看似被證。minilib 零容忍，有 `sorry` 就不算完。AI 可以先寫 `sorry` 佔位，但收尾一定要消掉。

**3. 公理透明。** `theorem` 只能從已有的東西推出來，`axiom` 才是憑空假設。本檔全檔只有一個 `axiom em`，其餘全是 `theorem`。檔尾用 `#print axioms` 自查：

```
'W13Demo.by_contra' depends on axioms: [W13Demo.em]
'W13Demo.dne' depends on axioms: [W13Demo.em]
'W13Demo.demorgan_and' depends on axioms: [W13Demo.em]
'W13Demo.russell' does not depend on any axioms
'W13Demo.and_swap' does not depend on any axioms
```

背起來就是：**證明完畢 = 無 sorry + 型別對 + 公理清單只有你承認的那幾條。**

哪些要 `em`、哪些不要，是本作業最值得背的一張表：

| 定理 | 需 `em`？ | 理由 |
|---|---|---|
| `by_contra`、`¬¬p → p` | 要 | 反證法本身就是排中律的包裝 |
| `p → ¬¬p`、逆否命題、`and_swap` | 不要 | 純函數組合 |
| 德摩根析取版 | 不要 | 直接拆 `cases` |
| 德摩根合取版、`¬∀ ↔ ∃¬` | 要 | 要從「非全真」變出反例，需 `cases em` |
| `russell` | 不要 | 矛盾來自自我指涉，不來自真值 |

## 3. Russell 那節在講什麼？

樸素集合論說任何性質都定義集合，取 `R = {x | x ∉ x}` 就會炸。Lean 的解法是讓你連寫都寫不出來：集合是某型別上的謂詞 `α → Prop`，沒有「一切東西的型別」。所以定理寫成關係版 `¬ ∃ s, ∀ x, r x s ↔ ¬ r x x`，證明只是取 `x = s` 代入左右互打，完全不用 `em`。重點是「那個 `s` 造不出來」。

## 4. 如何驗證

```powershell
lean LogicDemo.lean
# 無輸出 = 全部通過；有 error = 證明有洞
```

第一次跑會觸發工具鏈下載（約數百 MB），超過 120 秒屬正常。免安裝可用 `https://live.lean-lang.org/` 貼上 `chain_term`，看 Infoview 從 `⊢ C` 走到 `No goals`，跟本機驗證是同一件事。

## 5. 誠實的邊界

- 只證「若 `em` 成立則定理成立」，不自證公理一致（Gödel）。
- 若 statement 寫錯，證得再漂亮也只是證了別的東西，仍需人審。
- Lean 只檢查不給靈感。AI 負責猜草稿，Lean 負責判對錯，人負責承認公理。

## 參考

- `https://github.com/ccc-lean/lean-minilib`（`Minilib/Logic.lean`，v1.165）
- `https://ccc-lean.github.io/lean-minilib-books/html/logic/`（ch01–ch08，舊 `/book/html/Logic.html` 已 404）
- `https://lean-lang.org/install/`、`https://live.lean-lang.org/`
