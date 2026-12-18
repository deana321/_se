"use strict";

// 配菜與冰箱共用同一份名稱表。只有完整名稱或別名吻合時才改名。
const pantry = (() => {
  const groups = {
    肉類: "雞肉 雞翅 雞胸肉 雞腿肉 雞絞肉 豬肉 五花肉 豬絞肉 豬里肌 豬排 排骨 牛肉 牛排 牛腱 牛絞肉 羊肉 鴨肉 香腸 火腿 培根",
    海鮮: "白蝦 蝦仁 鮭魚 鱈魚 鯖魚 鱸魚 鯛魚 虱目魚 鮪魚 魚丸 蛤蜊 牡蠣 花枝 透抽 干貝 蟹肉 鮑魚 章魚",
    蔬菜: "高麗菜 青江菜 菠菜 空心菜 地瓜葉 小白菜 大白菜 油菜 萵苣 花椰菜 番茄 小黃瓜 紅蘿蔔 白蘿蔔 茄子 洋蔥 青椒 甜椒 南瓜 玉米 冬瓜 絲瓜 苦瓜 櫛瓜 秋葵 蘆筍 四季豆 豆芽菜 竹筍 蓮藕 山藥 芹菜 紫菜 海帶",
    蛋豆: "雞蛋 皮蛋 鹹蛋 板豆腐 嫩豆腐 雞蛋豆腐 豆干 豆皮 毛豆 黃豆 紅豆 綠豆 豆漿 牛奶 起司 優格",
    菇類: "金針菇 香菇 蘑菇 杏鮑菇 鴻喜菇 雪白菇 秀珍菇 木耳 銀耳",
    主食: "白米 白飯 糙米 馬鈴薯 地瓜 芋頭 麵條 烏龍麵 義大利麵 米粉 冬粉 吐司 燕麥 麵粉 水餃 年糕",
    辛香料: "蒜頭 薑 青蔥 紅蔥頭 辣椒 乾辣椒 九層塔 香菜 韭菜 黑胡椒 白芝麻 熟花生",
    調味: "鹽 糖 醬油 醋 香油 油 奶油 太白粉 米酒 蠔油 沙茶醬 番茄醬 咖哩塊 味噌 沙拉醬",
    水果: "蘋果 香蕉 檸檬 柳橙 鳳梨 芒果 草莓 酪梨 水梨 奇異果"
  };
  const common = "雞翅 雞腿肉 雞胸肉 豬肉 排骨 牛肉 蝦仁 雞蛋 板豆腐 番茄 高麗菜 花椰菜 青江菜 洋蔥 馬鈴薯 小黃瓜 玉米 紅蘿蔔 金針菇 紫菜 蒜頭 薑 青蔥".split(" ");
  const category = new Map();
  for (const [group, foods] of Object.entries(groups)) {
    for (const name of foods.split(" ")) category.set(name, group);
  }
  const aliases = new Map();
  for (const [food, names] of Object.entries({
    番茄: "蕃茄 西紅柿 西红柿 牛番茄 tomato tomatoes", 雞蛋: "蛋 雞卵 鸡蛋 egg eggs",
    高麗菜: "甘藍 包菜 捲心菜 卷心菜 圓白菜 cabbage", 馬鈴薯: "洋芋 马铃薯 potato potatoes",
    花椰菜: "青花菜 綠花椰菜 綠花菜 西蘭花 西兰花 broccoli", 青江菜: "青江白菜 青梗菜",
    小黃瓜: "小黄瓜 花胡瓜 cucumber", 紅蘿蔔: "胡蘿蔔 胡萝卜 紅蘿卜 carrot carrots",
    洋蔥: "洋葱 onion onions", 青椒: "青辣椒", 茄子: "eggplant aubergine", 菠菜: "spinach",
    地瓜: "番薯 蕃薯 甘薯", 南瓜: "pumpkin", 空心菜: "蕹菜 通菜", 玉米: "玉米棒 corn",
    青蔥: "蔥 葱 青葱 蔥花 香蔥 scallion scallions", 蒜頭: "大蒜 蒜 蒜末 蒜瓣 garlic", 薑: "生薑 老薑 姜 ginger",
    板豆腐: "豆腐 傳統豆腐 老豆腐 北豆腐 tofu", 嫩豆腐: "絹豆腐", 豆干: "豆乾", 起司: "芝士 乳酪 cheese",
    豬肉: "豬肉片 豬肉絲 豬肉條 猪肉 pork", 豬絞肉: "豬肉末 絞肉 豬肉餡", 排骨: "豬排骨 肋排",
    牛肉: "牛肉片 牛肉絲 牛肉條 牛肉塊 beef", 雞胸肉: "雞胸 去皮雞胸 雞胸肉片 鸡胸肉",
    雞肉: "鸡肉 chicken", 雞腿肉: "雞腿 去骨雞腿 去骨雞腿肉 鸡腿肉", 雞翅: "雞翅膀 雞中翅 鸡翅", 蝦仁: "虾仁 去殼蝦仁",
    白蝦: "鮮蝦 蝦子 蝦 白虾", 鮭魚: "三文魚 鮭魚排 salmon", 蛤蜊: "蛤蠣 蛤仔", 牡蠣: "蚵仔 鮮蚵",
    蘑菇: "洋菇 白蘑菇 mushroom mushrooms", 香菇: "鮮香菇 shiitake", 金針菇: "金针菇 enoki",
    麵條: "麵 面条 noodles", 白米: "米 生米 大米", 白飯: "飯 米飯 剩飯", 牛奶: "鮮奶 milk", 奶油: "butter",
    鹽: "食鹽 salt", 糖: "砂糖 白糖 sugar", 油: "食用油 沙拉油 oil", 醬油: "酱油"
  })) {
    for (const name of names.split(" ")) aliases.set(name, food);
  }
  function canonical(value) {
    const name = value.normalize("NFKC").trim();
    return aliases.get(name.toLowerCase()) || name;
  }

  function classify(food) {
    if (category.has(food)) return category.get(food);
    if (/菜$/.test(food)) return "可能是蔬菜";
    if (/[魚蝦蟹貝]$/.test(food)) return "可能是海鮮";
    if (/菇$/.test(food)) return "可能是菇類";
    if (/肉$/.test(food)) return "可能是肉類";
    if (/麵$/.test(food)) return "可能是主食";
    return "其他";
  }

  function uses(dish, name) {
    if (Object.hasOwn(dish.ingredients, name)) return true;
    return name === "雞肉" && ["雞胸肉", "雞腿肉", "雞翅"].some(part => Object.hasOwn(dish.ingredients, part));
  }

  const amount = "(?:\\d+(?:\\.\\d+)?|[一二兩三四五六七八九十半]+)\\s*(?:公斤|公克|毫升|台斤|kg|ml|[g克顆份個根包條片支把塊盒斤瓣朵隻尾杯瓶棵張罐粒])";
  const quantity = new RegExp(`^${amount}\\s*|\\s*${amount}$`, "gi");
  function recognize(text) {
    const found = new Map();
    for (const raw of text.normalize("NFKC").split(/[,、;，；。\n+]+|還有|以及|加上|(?<=\S)和(?!牛)/)) {
      const phrase = raw.trim().replace(/^(?:我有|家裡有|冰箱有|一些)/, "").replace(quantity, "").trim();
      if (!phrase) continue;
      const parts = phrase.split(/\s+/);
      const items = parts.every(word => category.has(canonical(word))) ? parts : [phrase];
      for (const name of items) {
        const food = canonical(name);
        if (food) found.set(food, classify(food));
      }
    }
    return found;
  }

  function picker(chosen) {
    const foods = new Set([...category.keys(), ...chosen]);
    const tags = ["常用", ...Object.keys(groups), "其他"];
    return `<div class="food-picker">
      <div class="food-groups" role="group" aria-label="食材分類">${tags.map(tag =>
        `<button type="button" data-group="${tag}" aria-pressed="${tag === "常用"}">${tag === "其他" ? icon("plus") : ""}${tag}</button>`).join("")}</div>
      <div class="other-food" hidden>
        <div><input type="text" aria-label="其他食材" maxlength="160" placeholder="例：西紅柿、2 顆蛋、櫛瓜" autocomplete="off">
        <button type="button" data-add-food>加入</button></div>
        <p role="status">用逗號分隔多種食材，辨識不到的名稱也能保留。</p>
      </div>
      <div class="options">${[...foods].map(name => `<button type="button" data-option="${esc(name)}" aria-pressed="${chosen.has(name)}"
        ${common.includes(name) ? "" : "hidden"}>${icon("check")}${esc(name)}</button>`).join("")}</div>
      <div class="food-chosen" aria-live="polite"></div>
    </div>`;
  }

  function mount(container) {
    const root = container.querySelector(".food-picker");
    const options = root.querySelector(".options");
    const other = root.querySelector(".other-food");
    const input = other.querySelector("input");
    const message = other.querySelector("p");
    const hint = message.textContent;
    const buttons = new Map([...options.children].map(button => [button.dataset.option, button]));
    function update() {
      const selected = [...selection(root)];
      root.querySelector(".food-chosen").innerHTML = `<strong>已選 ${selected.length} 種</strong>` + selected.map(name =>
        `<button type="button" data-remove-food="${esc(name)}" aria-label="移除${esc(name)}">${esc(name)}${icon("close")}</button>`).join("");
    }
    function add() {
      const foods = recognize(input.value);
      if (!foods.size) return;
      for (const name of foods.keys()) {
        if (!buttons.has(name)) {
          const button = document.createElement("button");
          button.type = "button";
          button.dataset.option = name;
          button.innerHTML = icon("check") + esc(name);
          buttons.set(name, button);
          options.append(button);
        }
        buttons.get(name).setAttribute("aria-pressed", "true");
      }
      input.value = "";
      message.textContent = `已選取：${[...foods.keys()].join("、")}`;
      update();
    }
    input.addEventListener("input", () => {
      const result = [...recognize(input.value)].map(([name, group]) => `${name}（${group}）`);
      message.textContent = result.length ? `辨識結果：${result.join("、")}` : hint;
    });
    input.addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.isComposing) {
        event.preventDefault();
        add();
      }
    });
    root.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button) return;
      const { group, option, removeFood, addFood } = button.dataset;
      if (group) {
        if (!other.hidden) add();
        root.querySelectorAll("[data-group]").forEach(tag => tag.setAttribute("aria-pressed", tag === button));
        other.hidden = group !== "其他";
        for (const [name, item] of buttons) {
          item.hidden = group === "常用" ? !common.includes(name) : (category.get(name) || "其他") !== group;
        }
        if (!other.hidden) input.focus();
      } else if (addFood !== undefined) {
        add();
        input.focus();
      } else {
        if (removeFood) buttons.get(removeFood).setAttribute("aria-pressed", "false");
        if (option) button.setAttribute("aria-pressed", button.getAttribute("aria-pressed") !== "true");
        update();
      }
    });
    container.querySelector("[data-clear]")?.addEventListener("click", () => {
      buttons.forEach(button => button.setAttribute("aria-pressed", "false"));
      input.value = "";
      message.textContent = hint;
      update();
    });
    update();
  }

  return { category, canonical, classify, recognize, uses, picker, mount };
})();
