# 薄暮灯窟 · 环境与复现

Windows 11 专业版 10.0.26300，NVIDIA GeForce RTX 4070 Ti SUPER，驱动 621.40。Cocos Creator 3.8.8，安装在 E:\GPU6Tools\Creator388。项目版本见 starter/package.json 与 reference/package.json。测试使用 Node.js 22.16.0、Python 3.12.2、Playwright 1.66.1、Pillow 13.0.0、Edge 159.0.4402.78。Edge 采用 Chromium 及 ANGLE，浏览器实测报告如下。

~~~text
GPU ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Ti SUPER (0x00002705) Direct3D11 vs_5_0 ps_5_0, D3D11)
~~~

## 离线试玩

从解压后的 15466 目录启动本地服务器，浏览器访问 http://127.0.0.1:8020/ 。按 Ctrl+C 停服。

~~~powershell
python -m http.server 8020 --bind 127.0.0.1 --directory reference/build/web-desktop
~~~

按 Enter 开始。标题左右键选种子。WASD 走格，撞敌近击，空格引爆，F 等待，Q 买药，灯龛按 1 / 2 / 3 选遗物。胜负结算按 R 回标题，刷新清空本局。使用英文输入模式，浏览器保持焦点。

预构建文件随包提供，不需要登录或下载游戏内容。避免直接双击 index.html。复跑测试还需要本地 Python 依赖和 Edge。首次配环境可用 python -m pip install playwright==1.66.1 Pillow==13.0.0。测试以 msedge 通道启动系统浏览器。

## 源码重建

关闭占用工程的编辑器，解压到可写短路径。Creator 导入 starter 或 reference 后双击 assets/Main.scene。两个项目独立，按需分开打开。命令行方式在包根 PowerShell 运行以下脚本。若安装目录不同，将 CREATOR 设为相应 exe 的完整路径。

~~~powershell
$env:CREATOR = 'E:\GPU6Tools\Creator388\CocosCreator.exe'
python tests/build.py starter reference
~~~

脚本分别执行 CocosCreator.exe --project <工程绝对路径> --build configPath=<工程绝对路径>\web.json。两个原始 Creator 进程退出码均为 36，封装脚本检查退出码、完成标记和场景脚本标识，最终退出 0。见 tests/starter.log、tests/reference.log、tests/build.log。保留了子进程 SIGTERM 等调试信息与图片色彩配置警告，日志仅做用户路径、敏感字段脱敏。两份产物均在普通浏览器页面实跑，详见 tests/startup.log 和 tests/*-open.png。默认模板 HTML 的初始画布尺寸由引擎载入后更新，1280 × 720 设计分辨率见 settings/v2/packages/project.json 和构建的 src/settings.json。

## 复验顺序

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

tests/check_start.py 检查普通页面，tests/smoke.py 在本机随机端口打开带 ?proof 的构建页。Enter 先走实时 update。其余由测试控制逻辑时间，每步 1/60 秒，按住或松开真实浏览器按键，按批推进，截图前等待引擎绘制。tools/replay.mjs 独立从标题生成输入序列。获胜段记录 603 次键盘状态切换，脚本未写入血量、位置、伤害或关卡。快速回放关闭提示音。逻辑测试允许构造边界状态。计数只合并逻辑和回放，普通启动和策略实验单列。

构建摘要为 5925939741fcfae31a5c29d42f514dacfd82bc34d987e3f0a12f0838265368ed。在 reference/build/web-desktop 下以相对 POSIX 路径升序，对各文件生成“小写 SHA256、两个空格、./相对路径、LF”文本，对拼接后的 UTF-8 字节取 SHA256。重新构建可能改变资源编号或顺序。验收原包用 SHA256SUMS.txt，重建后复核行为。
