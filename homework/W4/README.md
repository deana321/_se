# W4：分支、合併、Fork、Pull Request 紀錄

這份文件說明為了得到下面三個連結，每一步做了什麼。
看完你會知道分支、合併、Fork、Pull Request 是怎麼做出來的。

需要準備的東西：
1. 一個 GitHub 帳號，而且已經登入。
2. 電腦有安裝 git。
3. 可以上網打開 GitHub。

三個連結：
1. 母專案：https://github.com/se-test-examples/git-examples/commits/main/
   點進去會看到 main 這條線的所有紀錄。
2. 分支：https://github.com/se-test-examples/git-examples/commits/developGitBranch
   點進去會看到 developGitBranch 這條線的紀錄，內容和 main 不完全一樣。
3. 子專案：https://github.com/ccckmit/git-examples/commits/main/
   帳號是 ccckmit。頁面上方會寫 forked from se-test-examples/git-examples，表示它是複製來的。

---

## 1. 分支：怎麼做出 developGitBranch

分支就是一個名字，指著一串紀錄。
main 是一個名字，developGitBranch 是另一個名字。
開分支的意思就是多一個名字，讓你可以獨立記錄，不會直接動到 main。

### 步驟

第一步，把母專案下載到電腦：

```bash
git clone https://github.com/se-test-examples/git-examples.git
cd git-examples
```

第二步，看現在有哪些分支：

```bash
git branch
```

一開始只會看到 main。

第三步，開新分支並且跳過去：

```bash
git checkout -b developGitBranch
```

這行可以拆開理解：
- `git checkout` 是跳到某個分支。
- `-b` 是如果沒有這個分支就先開一個。
- 合起來就是開一個叫 developGitBranch 的分支並且跳過去。

第四步，在這個分支上做修改。
例如新增檔案或修改檔案後，先存檔，再執行：

```bash
git add .
git commit -m "說明你改了什麼"
```

第五步，把這個分支送上 GitHub：

```bash
git push -u origin developGitBranch
```

`-u` 是記住位置的意思，第一次送上去要加，之後在這個分支要送上去，打 `git push` 就可以了。

### 也可以在網頁上開

1. 打開母專案 https://github.com/se-test-examples/git-examples
2. 左上方看到 main 的下拉選單，點開。
3. 輸入 developGitBranch。
4. 按 Create branch: developGitBranch from main。
5. 效果和打指令一樣。

### 怎麼確認成功

1. 打 `git branch -a`，會同時看到 main 和 developGitBranch。
2. 在 GitHub 網頁的分支下拉選單可以切換到 developGitBranch。
3. 第二個連結 https://github.com/se-test-examples/git-examples/commits/developGitBranch 點得開，而且裡面有這條分支的紀錄。

### 常見問題

如果 push 的時候出現沒有權限，代表你不是這個專案的成員，不能直接推分支上去。
這是正常的，後面第 3 節 Fork 就是解決這個問題的方法。

---

## 2. 合併：怎麼把分支收進 main

合併就是把 developGitBranch 上多出來的紀錄，接到 main 的後面。
成功之後，母專案的 main 會多一筆合併紀錄。

### 用指令合併

第一步，先回到 main：

```bash
git checkout main
```

第二步，先更新到最新，避免你的資料太舊：

```bash
git pull origin main
```

第三步，把分支合進來：

```bash
git merge developGitBranch -m "merge developGitBranch into main"
```

第四步，送上 GitHub：

```bash
git push origin main
```

### 合併時可能看到的訊息

1. `Already up to date`：表示兩條已經一樣，不用合。
2. 出現衝突：git 會告訴你哪一個檔案有問題。
   打開檔案會看到 `<<<<<<<`、`=======`、`>>>>>>>` 符號。
   把檔案改成你要的最後版本，存檔後再做一次：
   ```bash
   git add 有衝突的檔案
   git commit -m "解決衝突"
   git push origin main
   ```

### 用網頁合併

1. 在 GitHub 按 Pull requests，再按 New pull request。
2. 左邊 base 選 main，右邊 compare 選 developGitBranch。
3. 下面會顯示兩邊差了哪些檔案，檢查沒有問題。
4. 按 Create pull request。
5. 按 Merge pull request，再按 Confirm merge。

### 怎麼確認成功

1. 第一個連結 https://github.com/se-test-examples/git-examples/commits/main/ 會多一筆合併紀錄。
2. 在電腦上打：
   ```bash
   git log --oneline --graph --all -10
   ```
   會看到本來分開的線又合在一起。
3. 打 `git diff main developGitBranch`，如果沒有顯示差異，表示已經同步。

---

## 3. Fork：怎麼做出 ccckmit/git-examples

Fork 不是指令，是 GitHub 網頁上的一個按鈕。
按下去就會在你指定的帳號下，多一個內容一模一樣的專案。
子專案 https://github.com/ccckmit/git-examples/commits/main/ 上方寫的 forked from se-test-examples/git-examples，就是複製來的證明。

### 步驟

1. 打開母專案 https://github.com/se-test-examples/git-examples，確認已經登入 GitHub。
2. 右上角按 Fork。
3. Owner 選擇 ccckmit。
4. Repository name 保持 git-examples 不用改。
5. 按 Create fork。
6. 等幾秒，網址會變成 https://github.com/ccckmit/git-examples，這樣就完成了。
7. 檢查頁面上方有沒有 forked from se-test-examples/git-examples，有就是成功。

### 抓到自己電腦

把自己這一份下載回來：

```bash
git clone https://github.com/ccckmit/git-examples.git
cd git-examples
git remote -v
```

這時會看到 origin 是 ccckmit 的網址。
再把原專案的位置也記起來，取一個名字叫 upstream：

```bash
git remote add upstream https://github.com/se-test-examples/git-examples.git
git remote -v
```

記法：
- origin：自己的子專案，可以 push。
- upstream：原來的母專案，只能抓下來看，不能直接 push。

以後母專案有更新，可以用下面指令把原專案的新東西抓下來：

```bash
git fetch upstream
```

### 為什麼需要 Fork

直接抓母專案下來改，改完 push 會被拒絕，因為你沒有寫入權限。
Fork 之後推到自己的子專案，就有權限了。
這就是第 4 節 Pull Request 要解決的事。

---

## 4. Pull Request：請母專案收下修改

Pull Request 就是送出一份申請，寫你改了什麼，請原專案檢查。
原作者按 Merge 之後才會真的合進去。
母專案會出現一筆紀錄：Merge pull request #1 from ccckmit/main。
意思就是收下了 ccckmit 的 main。

### 步驟

第一步，先在自己的子專案改完並送上去：

```bash
git checkout main
# 改檔案，存檔
git add .
git commit -m "寫清楚你改了什麼"
git push origin main
```

這時子專案有新東西，母專案還沒有，兩邊不一樣是正常的。

第二步，打開子專案頁 https://github.com/ccckmit/git-examples。

第三步，按 Contribute，再按 Open pull request。
如果沒有看到 Contribute，就按 Pull requests，再按 New pull request。

第四步，選對方向，很重要：
- 左邊 base repository：se-test-examples/git-examples，base：main。
  左邊是要收東西的人。
- 右邊 head repository：ccckmit/git-examples，compare：main。
  右邊是有新東西的人。

第五步，下面會顯示多了哪些檔案，改了哪些行，檢查一次。

第六步，按 Create pull request。
標題寫清楚，內容寫改了什麼和為什麼要改。

第七步，回到母專案的 Pull Request 頁面。
原作者檢查沒有問題後，按 Merge pull request，再按 Confirm merge。

### 怎麼確認成功

1. 母專案 main 會多一筆 Merge pull request #1 from ccckmit/main。
2. 第一和第三個連結點開，紀錄會變得很像，表示已經同步。
3. 在子專案的 Pull Request 頁面會顯示 Merged，表示已經被收下。

---

## 5. 這是哪一種 Git 流程的做法

參考阮一峰的文章，常見的有兩種：

1. Git flow：
   - 有 main 和 develop 兩條長期存在的線。
   - develop 負責平常開發，main 只放確定可以用的版本。
   - 完整版還有 release、hotfix，規定比較多，適合要發版本的軟體。

2. GitHub flow：
   - 只有 main 是主要的。
   - 要改就開一個小分支，改完發 Pull Request，檢查完馬上合併馬上用。
   - 沒有長期 develop，步驟比較少，速度比較快。
   - Fork 就是 GitHub flow 給沒有寫入權限的人用的方法。先複製到自己帳號，改完再發 PR 回去。

對照這次作業：

1. 有一條長期分支 developGitBranch，名字和想法是從 Git flow 來的。
2. ccckmit 沒有母專案的寫入權限，只能先 Fork 再發 PR，這是 GitHub flow 的 Fork 做法。
3. 沒有用到 release 和 hotfix，所以不是完整 Git flow。

結論：這次是 GitHub flow 裡面的 Fork 協作方式，分支取名參考 Git flow。

---

## 參考資料

- 阮一峰 Git 工作流程：https://www.ruanyifeng.com/blog/2015/12/git-workflow.html
- ByteByteGo How does Git work：https://bytebytego.com/guides/how-does-git-work/
