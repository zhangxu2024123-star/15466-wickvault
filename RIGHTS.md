# 薄暮灯窟 · 作品来源与许可范围

本题独立创作，使用生成式 AI 辅助编写与迭代。角色、场景、界面、玩法、数值、文本和自动玩家可追溯至 reference/assets/Game.ts。Boot.ts 驱动 Cocos Graphics、Label 与键盘，提示音来自 Web Audio 振荡器和增益包络。起始工程、题面扩写、校验脚本和测试记录随题制作。引擎适配和测试框架可在同系列题包间共用。题面中的原始需求及验收五条由委托方提供，保留原文。

## 使用范围

在交付方享有并有权许可的范围内，允许接收方及其指定的模型开发与评测人员复制、运行、存储、分析、改写、加工、组合、训练和评测本题原创代码、文本、美术与音效生成规则、截图和自动运行数据，制作衍生版本并用于 AI 模型训练、验证和评测。原始委托文本沿用委托方授权。第三方组件保留原许可与署名，未对第三方工具、商标或字体授予额外权利。

## 依赖与保留声明

| 范围 | 来源与许可原文 |
|---|---|
| Web 引擎和模板 | 官方 Cocos Creator 3.8.8 导出的 Web Desktop 运行时。引擎目录 resources/resources/3d/engine 下的 MIT 许可原文见 licenses/LICENSE.md。编辑器未打包，随附 licenses/EDITOR_license_and_terms_zh.txt 与英文版供查阅。 |
| 模块载入与兼容代码 | 构建工具随附 SystemJS、core-js 3.6.5 和 regenerator 兼容代码。licenses/systemjs.txt、core-js.txt、regenerator-runtime.txt 为 npm 官方 registry 对应发行包的 MIT 文本。许可取自 systemjs 6.12.1、core-js 3.6.5、regenerator-runtime 0.13.5，载入器和 regenerator 的嵌入版本未单独标号。 |
| 字体与测试软件 | Microsoft YaHei 由 Windows 提供，其他系统可回退至本机字体。未打包字体文件。Edge、Python、Pillow、Node.js 与 Playwright 仅在本机运行，版本见 ENVIRONMENT.md。 |
| 资产与数据 | 未导入商用角色、第三方素材包、音乐、外部贴图、真人信息、线上账号或业务数据。构建页保留引擎自带图标与启动标识。游戏无需服务端账号，输入记录为自动生成，不含有效凭证。 |
