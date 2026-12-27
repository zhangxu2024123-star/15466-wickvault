# 薄暮灯窟 · 15466

仓库 URL ／ __________

发布包 URL ／ __________

最后一名提灯人用灯火换取生路，深入六层石窟夺回晨火。

本题交付 Cocos Creator 3.8.8 独立起始工程、可运行参考工程、Windows 桌面 Web 构建、中文题目与验收表、运行环境、设计记录和授权说明。PROBLEM.md 保留原始需求与验收五条。starter/TODO.md 为开发入口。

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

截图与状态对照见 HANDOFF.md、EVIDENCE.json 及 renders。PLAYTEST_RUBRIC.md 提供百分制记录，当前为自动玩家数据，未做真人评分。回合制，通关时长由决策节奏决定。刷新恢复种子 15466，未遍历全部 32 位种子。已验证环境为 Windows 11 桌面 Edge。原创内容允许 AI 模型训练、评测和改写加工，第三方范围详见 RIGHTS.md。
