-- W13 邏輯證明 Demo：自包含，不依賴 Mathlib / minilib
-- 內容逐字對應 ccc-lean/lean-minilib 的 Minilib/Logic.lean
-- 用法（需 Lean v4.36.0）：lean LogicDemo.lean
-- 若出現 "no errors" 即表示全部證明通過。

set_option autoImplicit false

namespace W13Demo

-- 整個檔案唯一的公理：排中律（對應 Minilib.em）
axiom em (p : Prop) : p ∨ ¬ p

-- 0. 入門：合取交換（最適合新手的第一個證明，對照同學 cyhua 的 and_swap）
-- 要證 P ∧ Q → Q ∧ P：先 intro 拿到 h，再用 constructor 拆目標，
-- 最後用 h.right / h.left 分別交卷。
theorem and_swap {P Q : Prop} (h : P ∧ Q) : Q ∧ P :=
  ⟨h.right, h.left⟩

-- 0.1 入門：蘊含傳遞（ch03 imp_trans，白話：A→B、B→C 則 A→C）
theorem imp_trans {p q r : Prop} (h1 : p → q) (h2 : q → r) : p → r :=
  fun hp => h2 (h1 hp)

-- 0.2 入門：鏈式推理的兩種寫法（對照同學 Naro 的 chain_example）
-- Tactic 版：一步步消滅目標，Infoview 會從 ⊢ C 變成 No goals
theorem chain_tactic (A B C D : Prop)
    (hAB : A → B) (hBDC : B → D → C) (hA : A) (hD : D) : C := by
  have hB : B := hAB hA
  exact hBDC hB hD

-- Term 版：同一證明其實就是一行函式呼叫，不需要 by
-- 注意括號：(hAB hA) 先組出 B，再餵給 hBDC；若寫 hBDC hAB hA hD 會因參數數量對不上而報錯
theorem chain_term (A B C D : Prop)
    (hAB : A → B) (hBDC : B → D → C) (hA : A) (hD : D) : C :=
  hBDC (hAB hA) hD

-- 反證法：¬p 會導致矛盾，則 p 成立。
-- 重點：cases (em p) 把「非真即假」攤開成兩個分支，
-- 兩邊都給出 p，Lean 核心檢查到兩個分支型別都對，才算過關。
theorem by_contra {p : Prop} (h : ¬ p → False) : p := by
  cases em p with
  | inl hp => exact hp
  | inr hnp => exact absurd hnp h

-- 雙重否定消去：¬¬p → p（需要排中律，透過 by_contra）
theorem dne {p : Prop} (h : ¬ ¬ p) : p := by
  refine by_contra fun hn => h ?_
  exact fun hp => hn hp

-- ¬¬p ↔ p，其中反方向 p → ¬¬p 不需要排中律
theorem not_not {p : Prop} : ¬ ¬ p ↔ p :=
  ⟨dne, fun h hn => hn h⟩

-- 逆否命題：不需要排中律，直覺主義也可證
theorem contraposition {p q : Prop} (h : p → q) : ¬ q → ¬ p :=
  fun hnq hp => hnq (h hp)

-- 德摩根律（析取版）：直覺主義可證
theorem demorgan_or {p q : Prop} : ¬ (p ∨ q) ↔ ¬ p ∧ ¬ q :=
  ⟨fun h => ⟨fun hp => h (Or.inl hp), fun hq => h (Or.inr hq)⟩,
   fun h hpq => by
    cases hpq with
    | inl hp => exact h.left hp
    | inr hq => exact h.right hq⟩

-- 德摩根律（合取版）：需要排中律（注意 cases em (¬ p) 那一行）
theorem demorgan_and {p q : Prop} : ¬ (p ∧ q) ↔ ¬ p ∨ ¬ q :=
  ⟨fun h => by
    cases em (¬ p) with
    | inl hnp => exact Or.inl hnp
    | inr hnp =>
      exact Or.inr fun hq =>
        h ⟨dne fun hnpp => hnp fun hp => hnpp hp, hq⟩,
   fun h hpq => by
    cases h with
    | inl hnp => exact hnp hpq.left
    | inr hnq => exact hnq hpq.right⟩

-- ¬∀ 與 ∃¬ 的等價：需要排中律
theorem not_forall {α : Sort _} {p : α → Prop} :
    ¬ (∀ x, p x) ↔ ∃ x, ¬ p x :=
  ⟨fun h => by
    cases em (∃ x, ¬ p x) with
    | inl hex => exact hex
    | inr hnex =>
      exact absurd (fun x => dne fun hnp => hnex ⟨x, hnp⟩) h,
   fun ⟨x, hnp⟩ hall => hnp (hall x)⟩

-- Russell 悖論（理髮師形式）：不需要排中律
-- 對任何關係 r，不存在 s 使得 ∀ x, r x s ↔ ¬ r x x
theorem russell {α : Type} (r : α → α → Prop) :
    ¬ ∃ s, ∀ x, r x s ↔ ¬ r x x := by
  intro ⟨s, hs⟩
  have h := hs s
  have hn : ¬ r s s := fun hr => h.mp hr hr
  exact hn (h.mpr hn)

-- 檢查：本檔案應該只依賴我們自己宣告的 em，沒有 sorry，沒有其他公理
-- 在 Lean 中執行 `#print axioms` 會列出每個定理用到的公理。
-- 預期輸出（可對照同學 yuan / Naro 的稽核寫法）：
--   'W13Demo.by_contra' depends on axioms: [W13Demo.em]
--   'W13Demo.dne' depends on axioms: [W13Demo.em]
--   'W13Demo.demorgan_and' depends on axioms: [W13Demo.em]
--   'W13Demo.russell' does not depend on any axioms
--   'W13Demo.and_swap' / 'chain_term' / 'imp_trans' does not depend on any axioms
#print axioms by_contra
#print axioms dne
#print axioms demorgan_and
#print axioms russell
#print axioms and_swap
#print axioms imp_trans
#print axioms chain_term

end W13Demo
