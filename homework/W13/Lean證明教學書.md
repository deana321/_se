# Lean 證明教學書：從零到看懂 LogicDemo

> 給完全沒碰過 Lean 的你。這本書讀完，你會自己解釋「Lean 在證明什麼」以及「為何那樣就算證明完畢」。
> 對照實作：`LogicDemo.lean`（本目錄，自包含，不需 Mathlib）。

---

## 第 0 章：Lean 是什麼？一句話建立心智模型

Lean 同時是三件事：

1. **程式語言**：長得像函數式語言，可以寫 `def`、`fun`、函式呼叫。
2. **證明助理**：你可以寫 `theorem`，它幫你檢查證明有沒有洞。
3. **可信核心（kernel）**：最後把關的型別檢查器，很小、很嚴、不講人情。

記住一句話，後面全部圍繞它：

> **命題就是型別，證明就是住在裡面的程式。**

- `p : Prop`：`p` 是一個命題。
- `h : p`：`h` 是 `p` 的證明，也就是一個型別為 `p` 的程式。
- 證 `p → q`：寫一個函數，吃 `p` 的證明，吐 `q` 的證明。

傳統數學證明是說服人，Lean 證明是說服 kernel。

---

## 第 1 章：環境——先能跑，再談懂

你只需要三樣東西：

| 工具 | 用途 |
|---|---|
| `elan` | Lean 工具鏈管理器，會照 `lean-toolchain` 自動下載對應版本 |
| Lean 本體 | 真正的編譯器與 kernel，本作業用 `leanprover/lean4:v4.36.0` |
| VS Code + Lean4 擴充 | 看 Infoview（證明狀態視窗），或用免安裝版代替 |

```powershell
# 本目錄已自包含，不需 lake、不需下載 minilib
elan toolchain list
lean LogicDemo.lean
# 無輸出 = 全部通過；有 error = 證明有洞
```

- 第一次跑會下載約數百 MB，卡住超過 120 秒是正常的。
- 沒環境時去 `https://live.lean-lang.org/`，貼上程式就能玩。
- VS Code 使用法：游標停在證明中間，右邊 Infoview 會顯示「已知什麼（Context）」與「還欠什麼（Goal，`⊢` 後面）」。游標往下走，你會親眼看到目標一個個消失，直到 `No goals`。

---

## 第 2 章：第一個證明——`and_swap`

不要從反證法開始。從最簡單的開始：

```lean
theorem and_swap {P Q : Prop} (h : P ∧ Q) : Q ∧ P := ⟨h.right, h.left⟩
```

拆開讀：

- `theorem and_swap`：宣告一個定理（也就是宣告一個函數）。
- `{P Q : Prop}`：任意兩個命題。
- `(h : P ∧ Q)`：已知條件，`P` 且 `Q` 都成立，名字叫 `h`。
- `: Q ∧ P`：要證的結論。
- `⟨h.right, h.left⟩`：證明本體。`h.right` 是 `Q` 的證明，`h.left` 是 `P` 的證明，包成一對就是 `Q ∧ P` 的證明。

白話：已知「有上課且有考試」，要證「有考試且有上課」。就只是把兩份證據換順序。

用 tactic 版寫是一樣的事：

```lean
example {P Q : Prop} (h : P ∧ Q) : Q ∧ P := by
  constructor        -- 目標 Q ∧ P 拆成兩個子目標：Q 和 P
  · exact h.right    -- 第一個目標用 Q 的證據交卷
  · exact h.left     -- 第二個目標用 P 的證據交卷
```

學會的三個 tactic：

- `intro h`：把 `→` 前面的假設拿進來取名。
- `constructor`：目標是 `∧` 或 `↔` 時拆開。
- `exact h`：手上剛好有目標要的東西，直接交卷。

**重點：這個證明完全沒用到任何公理。** `#print axioms and_swap` 會顯示 `does not depend on any axioms`。

### 練習 2-1

不看答案，自己寫 `imp_trans`：

```lean
theorem imp_trans {p q r : Prop} (h1 : p → q) (h2 : q → r) : p → r := ?
```

提示：吃一個 `hp : p`，先餵給 `h1` 得到 `q`，再餵給 `h2` 得到 `r`。答案是 `fun hp => h2 (h1 hp)`。`LogicDemo.lean` 裡有。

---

## 第 3 章：Tactic 與 Term——同一證明的兩種長相

新手最困惑的是：為何有時用 `by`，有時不用？答案：**它們是同一回事。**

```lean
-- Tactic 版：看著 Infoview 一步步消滅目標
theorem chain_tactic (A B C D : Prop)
    (hAB : A → B) (hBDC : B → D → C) (hA : A) (hD : D) : C := by
  have hB : B := hAB hA
  exact hBDC hB hD

-- Term 版：直接寫出最後的程式
theorem chain_term (A B C D : Prop)
    (hAB : A → B) (hBDC : B → D → C) (hA : A) (hD : D) : C :=
  hBDC (hAB hA) hD
```

- `by` 區塊只是「幫你組程式的腳本」，最後都會被 elaborator 變成一個 term。
- kernel 只看最後的 term，不看你用什麼 tactic 寫出來。所以 tactic 再花俏也騙不了 kernel。
- 常見坑：`hBDC hAB hA hD` 會報錯，因為 Lean 用空白施用函數，這樣會被讀成傳三個參數。一定要先 `(hAB hA)` 組出 `B`，再餵進去。

記住對應表，看到 tactic 就能翻成函數：

| tactic | 背後的意思 |
|---|---|
| `intro hp` | `fun hp => ...`（蘊含引入） |
| `exact hAB hA` | 函數施用 `hAB hA`（蘊含消去） |
| `constructor` / `⟨_, _⟩` | `And.intro`（合取引入） |
| `cases h with \| inl \| inr` | 對 `∨` 分兩種世界討論 |
| `have hB := ...` | 先命名一個中間結果 |

---

## 第 4 章：否定、False 與反證法

Lean 的否定是定義，不是魔法：

```lean
¬ p  ≡  p → False
```

- `False` 是沒有任何構造子的型別，不可能被造出來。
- `¬ p` 的意思是「給我 `p` 的證明，我就給你矛盾」。
- 爆炸原理：從 `False` 可以變出任何東西（`False.elim` / `absurd`）。

**反證法 `by_contra`（全檔唯一的推理轉折點）：**

```lean
axiom em (p : Prop) : p ∨ ¬ p

theorem by_contra {p : Prop} (h : ¬ p → False) : p := by
  cases em p with
  | inl hp => exact hp
  | inr hnp => exact absurd hnp h
```

白話：要證 `p`，先攤開公理 `em p`。世界只有兩種：`p` 成立直接交卷；`¬ p` 成立就餵給 `h` 得到 `False`，再從矛盾變出 `p`。

`cases em ...` 那一行就是「這裡用了排中律」的現場證據。以後看到 `cases em`，就知道這條定理是古典的，直覺主義者不買單。

由此立刻得到雙重否定：

```lean
theorem dne {p : Prop} (h : ¬ ¬ p) : p := by
  refine by_contra fun hn => h ?_
  exact fun hp => hn hp
```

而反方向 `p → ¬¬p` 連 `em` 都不用：`fun h hn => hn h`。

### 練習 4-1

自己寫逆否命題，不准用 `by`：

```lean
theorem contraposition {p q : Prop} (h : p → q) : ¬ q → ¬ p := ?
```

答案：`fun hnq hp => hnq (h hp)`。`LogicDemo.lean` 裡有。

---

## 第 5 章：德摩根兩兄弟——為何一個要 `em`、一個不要？

這是本作業最值得背的對比：

```lean
-- 析取版：直覺主義可證，不用 em
theorem demorgan_or {p q : Prop} : ¬ (p ∨ q) ↔ ¬ p ∧ ¬ q

-- 合取版：需要 em
theorem demorgan_and {p q : Prop} : ¬ (p ∧ q) ↔ ¬ p ∨ ¬ q :=
  ⟨fun h => by
    cases em (¬ p) with   -- ← 就是這一行
    ...
```

- 析取版：`¬(p∨q)` 要推出兩個否定，直接 `fun hp => h (Or.inl hp)` 各包一次即可，不用分世界。
- 合取版：`¬(p∧q)` 要變出「至少一假」，必須對 `¬ p` 分世界：若 `¬ p` 成立交左邊；若 `¬¬p` 成立，先用 `dne` 拿回 `p`，再跟 `¬(p∧q)` 拼出矛盾。分世界就是用 `em`。

同理 `¬∀ ↔ ∃¬` 也要 `em`：從「非全真」變出具體反例，必須分世界。

### 練習 5-1

看著 `LogicDemo.lean` 的 `demorgan_and`，遮住證明，只看 statement，自己說出「為何這裡非用 `em` 不可」。說得出來就算懂了。

---

## 第 6 章：Russell——Lean 如何避開集合炸彈

樸素集合論允許「任何性質定義集合」，取 `R = {x | x ∉ x}`，問 `R ∈ R` 嗎？進出都是矛盾。

Lean 不跟你辯論，它讓你連寫都寫不出來：

- Lean 的「集合」是某型別上的謂詞 `α → Prop`，元素必須先有型別，沒有「一切東西的型別」。
- 所以定理寫成關係版：

```lean
theorem russell {α : Type} (r : α → α → Prop) :
    ¬ ∃ s, ∀ x, r x s ↔ ¬ r x x := by
  intro ⟨s, hs⟩
  have h := hs s
  have hn : ¬ r s s := fun hr => h.mp hr hr
  exact hn (h.mpr hn)
```

- 證明只用 `intro` + 自己打自己：假設有那個 `s`，代 `x = s` 得到 `r s s ↔ ¬ r s s`，左右互打即矛盾。
- 全程沒用 `em`。`#print axioms russell` 顯示不依賴任何公理。

一句話：**不讓那個 `s` 被造出來，就沒有悖論。**

---

## 第 7 章：為何那樣就算證明完畢？

三個條件，缺一不可。記住口訣：

> **證明完畢 = 無 sorry + 型別對 + 公理清單只有你承認的那幾條。**

1. **型別對（kernel 把關）。** tactic 只是腳本，最後都要變成 term 交給 kernel 做型別檢查。分支漏了、型別接錯，編譯就失敗。`No goals` 就是所有目標歸零。

2. **無 `sorry`。** `sorry` 是草稿後門，會偷渡 `sorryAx`。有 `sorry` 的不叫證明，叫欠條。AI 可以先寫 `sorry` 佔位，但收尾必須消掉。

3. **公理乾淨。** 本檔只有一個 `axiom em`。檔尾 `#print axioms` 就是自查表：
   - `by_contra`、`dne`、`demorgan_and` 依賴 `[em]`。
   - `and_swap`、`imp_trans`、`chain_term`、`russell` 不依賴任何公理。

全庫（minilib 約 201 模組、2,276 定理）是同一契約的放大版：白名單只有 Lean 標準三條（`propext`、`Quot.sound`、`Classical.choice`）加實數三條加 `em`，`lake build` 通過加上自動稽核即全庫驗收。

### 誠實的邊界（必讀，避免過度宣稱）

- 只證「若公理成立則定理成立」，不自證公理一致（Gödel）。
- statement 寫錯，證得再漂亮也是證了別的東西，仍需人審。
- Lean 只檢查不給靈感。分工是：AI 猜草稿，Lean 當裁判，人承認公理。

---

## 第 8 章：學習路徑與下一步

照邏輯書 ch01–ch08 的順序（`https://ccc-lean.github.io/lean-minilib-books/html/logic/`，注意舊 `/book/html/Logic.html` 已 404）：

1. ch01 命題語言 → 2. ch02 否定與 `em` → 3. ch03 蘊含（`imp_trans`、逆否）→ 4. ch04 合取析取（德摩根兩版對比）→ 5. ch05 量詞（`¬∀ ↔ ∃¬`）→ 6. ch06 自然數歸納（`Nat.rec`）→ 7. ch07 Russell → 8. ch08 地圖（Gödel、不完全性）。

下一步建議：

- 把本書每個 `?` 練習自己寫一遍，再對 `LogicDemo.lean`。
- 在 VS Code 逐行移動游標，看 Infoview 的 Goal 如何變化。
- 跑 `lean LogicDemo.lean`，確認無輸出，再故意加一個 `sorry` 看它如何被抓包。
- 想挑戰全庫，去讀 `Minilib/Logic.lean` 原檔，對照本書第 4–6 章。

---

## 參考

- `https://github.com/ccc-lean/lean-minilib`（`Minilib/Logic.lean`，v1.165）
- `https://ccc-lean.github.io/lean-minilib-books/html/logic/`
- `https://lean-lang.org/install/`、`https://live.lean-lang.org/`
