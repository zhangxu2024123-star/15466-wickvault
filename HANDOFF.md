# 薄暮灯窟 · 复核交接

最后一名提灯人用灯火换取生路，深入六层石窟夺回晨火。 Cocos Creator 3.8.8 的 starter 与 reference 均可按 ENVIRONMENT.md 重建。构建路径分别为 starter/build/web-desktop、reference/build/web-desktop。

从解压后的 15466 目录启动本地服务器，浏览器访问 http://127.0.0.1:8020/ 。按 Ctrl+C 停服。

~~~powershell
python -m http.server 8020 --bind 127.0.0.1 --directory reference/build/web-desktop
~~~

按 Enter 开始。标题左右键选种子。WASD 走格，撞敌近击，空格引爆，F 等待，Q 买药，灯龛按 1 / 2 / 3 选遗物。胜负结算按 R 回标题，刷新清空本局。使用英文输入模式，浏览器保持焦点。

在包的工作副本根目录依次执行。复跑会重写截图和部分 JSON，先在原包核对 SHA256SUMS.txt。

~~~powershell
node --no-warnings --experimental-strip-types tests/logic.mjs
python tests/check_start.py
python tests/smoke.py
node --no-warnings --experimental-strip-types tools/trials.mjs
node --no-warnings --experimental-strip-types tools/distribution.mjs
node --no-warnings --experimental-strip-types tools/inspect.mjs
node --no-warnings --experimental-strip-types tools/timing.mjs
~~~

逻辑 34/34，浏览器 13/13，10 张实机 PNG。自动路线完成种子 15466，六层，296 回合，击杀 42，剩余 24 点生命，得分 3280。失败路线得分 0。胜负两端都按 R 返回标题。检查 tests/logic.log、startup.log、browser.log、browser.json 和 simulation.log。以相同的 64 个种子比较提灯、盲冲和原地等待，再用 512 个种子检查生成频率。

## 原单五条验收映射

| 原条 | 复核步骤 | 最低通过条件与证据 |
|---|---|---|
| 1 | 核对PROBLEM.md 原文及两个项目，打开各自的 assets/Main.scene | starter 仅有 Boot 提示和 TODO，reference 含完整游戏。两个 package.json 的 creator.version 均为 3.8.8。ENVIRONMENT.md 覆盖构建、运行和重置。 |
| 2 | 按 README 启动 Web 桌面版，执行 tests/check_start.py 和 tests/smoke.py | 正常页开局，胜败各一次，R 均可重置。题面专项条件全过。至少 5 张不同的 1280 × 720 引擎 PNG，含标题、核心玩法、难点与结算。 |
| 3 | 执行 tests/logic.mjs 和 tests/smoke.py，另按 PLAYTEST_RUBRIC.md 试玩 | 逻辑至少 20 项，浏览器至少 8 项，零失败且测试脚本退出 0。另提供六项共 100 分的独立试玩方案，执行评分须达到 80 且无否决项。 |
| 4 | 逐项核对设计数值、专项验收、tests/logic.log 和 tests/browser.json | 通过数等于总数。截图逐张与状态和 SHA-256 对应。自动数据与真人评分分开。 |
| 5 | 审核 RIGHTS.md、licenses/、SHA256SUMS.txt | 原创内容允许训练、评测与改写，第三方运行组件附许可，包内无个人资料与密钥。逐文件校验零差异。 |

## 截图与实际状态

| 文件 | 状态 | HP | 分数 | 字节 |
|---|---|---:|---:|---:|
| [01_title.png](renders/01_title.png) | title | 24 | 0 | 172233 |
| [02_lose.png](renders/02_lose.png) | lose | 0 | 0 | 177771 |
| [03_explore.png](renders/03_explore.png) | play | 24 | 0 | 151413 |
| [04_danger.png](renders/04_danger.png) | play | 24 | 0 | 152175 |
| [05_flare.png](renders/05_flare.png) | play | 24 | 25 | 152554 |
| [06_fork.png](renders/06_fork.png) | play | 24 | 135 | 145273 |
| [07_elite.png](renders/07_elite.png) | play | 24 | 135 | 152833 |
| [08_cache.png](renders/08_cache.png) | cache | 24 | 295 | 162910 |
| [09_boss.png](renders/09_boss.png) | play | 24 | 2075 | 149961 |
| [10_win.png](renders/10_win.png) | win | 24 | 3280 | 182495 |

## 限制

回合制，通关时长由决策节奏决定。刷新恢复种子 15466，未遍历全部 32 位种子。仅验证 Windows 桌面键盘与 Edge。没有真人评分、移动端适配或主机平台验证。原始 Creator 构建日志含调试信息，详见 ENVIRONMENT.md。真人或独立 Agent 请按 rubric 另行记录。
