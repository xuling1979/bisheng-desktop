# 统信 UOS（ARM64）部署与构建

本文说明 BISHENG 在统信 UOS ARM64（aarch64）上的构建方式、平台特殊性以及已知限制。

## 1. 目标环境

| 项目 | 值 |
| --- | --- |
| 系统 | 统信 UOS 桌面版 V20（Debian 12 基底） |
| 架构 | ARM64 / aarch64（鲲鹏、飞腾等） |
| glibc | 2.28 |
| 安装包 | Debian 包（`.deb`），`dpkg -i` 安装 |

UOS 服务器版（RPM 系）不在当前支持范围内：仓库只产出 deb。

## 2. 与桌面其他平台的差异

### 2.1 glibc 基线是硬约束

官方发布的 `sherpa-onnx` Linux 包要求 **GLIBC_2.32 + GLIBCXX_3.4.29**，而 UOS 20 只有 glibc 2.28，`dlopen` 会直接失败（改 `LD_LIBRARY_PATH` 无效，缺的是符号版本）。

仓库的处理方式（见 [sherpa-linux-compatibility.md](sherpa-linux-compatibility.md)）是：只重新编译 sherpa 的 Node-API wrapper，保持 API、依赖库版本与 `$ORIGIN` rpath 不变，产物在 ASAR 打包前覆盖进 `node_modules/sherpa-onnx-linux-<arch>/`。

**该重编译必须在部署基线本机完成**（x64 用的是 UOS 8.3 + 发行版 g++-8），因为它要产出的正是 glibc 2.28 基线的二进制。在 glibc 更高的机器（如 Ubuntu 24.04）上编译出来的产物仍然要求更高的 glibc，装到 UOS 上一样会失败。

因此 ARM64 有两条路径：

| 路径 | 构建机 | sherpa 语音能力 | 说明 |
| --- | --- | --- | --- |
| 基线构建（推荐） | UOS ARM64 机器 | 完整可用 | `npm run build:linux:arm64`，包含重编译步骤 |
| CI 构建 | `ubuntu-24.04-arm` | 语音降级（addon 加载失败被上游补丁保留原始错误） | 其余功能正常，用于快速验证 |

### 2.2 内置 Python 运行时是架构相关的

桌面端随包携带一份独立的 Python 运行时（`office-runtime/primary-runtime`），供 Word/Excel/PPT 模板生成使用。构建期按目标架构从固定来源下载并校验：

- CPython：`astral-sh/python-build-standalone` 的 `install_only_stripped` 包
  - x64：`x86_64-unknown-linux-gnu`
  - **ARM64：`aarch64-unknown-linux-gnu`**（`scripts/office-runtime/lock.json` 的 `targets.linux-arm64`）
- 附加 wheel：numpy、pandas、Pillow、lxml 的 cp312 manylinux 包
  - ARM64 选用 `manylinux_2_28_aarch64`，其 glibc 基线正好是 2.28，不高于 UOS 20 的基线

若运行时缺失或损坏，应用只关闭模板写入，其余能力不受影响；安全模式（Safe Mode）会改用用户自己的 Python。

### 2.3 架构相关的原生依赖

以下包按架构分发，ARM64 均有官方预编译产物，构建时由 npm 按平台安装：

- `@deepseek-ai/node-addon-system-linux-arm64`（glibc 沙箱与 landlock 辅助程序）
- `@koromix/koffi-linux-arm64`
- `@vscode/ripgrep-linux-arm64`
- `sherpa-onnx-linux-arm64`
- `node-pty` 的 `prebuilds/linux-arm64/pty.node`

### 2.4 字体

PPT 与 Office 模板按 macOS / Windows 字体设计（Songti SC、PingFang SC、SimSun、微软雅黑等）。Linux 上这些字体不存在，渲染时会回退到系统字体；思源黑体/文泉驿等中文字体可改善版式，但与原始版式存在差异。`packages/ppt-runtime` 自带的字体随包分发，不依赖系统字体。

### 2.5 桌面集成

- `desktopName`（`bisheng`）与 `syncDesktopName` 保证窗口与 `.desktop` 条目、任务栏图标正确关联。
- deb 依赖声明针对 Debian 12 基底：`libgtk-3-0`、`libnss3`、`libasound2 | libasound2t64`、`libgbm1`、`libxss1`、`libxtst6`、`libatspi2.0-0`、`libsecret-1-0`、`libnotify4`、`xdg-utils`。
- 未使用 AppImage：国产发行版对 FUSE 支持不一，deb 更稳妥。

## 3. 在 UOS ARM64 机器上构建

前置条件：

- Node.js 24.15.0
- g++（发行版版本，例如 UOS 20 自带的 g++-8）
- curl、tar
- **字体**：Office 模板预览在构建期渲染并校验字形覆盖，构建机必须安装模板引用的字体，否则模板校验会因字形覆盖为 0 而失败：

  ```bash
  sudo apt-get install -y fonts-noto-cjk fonts-liberation       fonts-crosextra-carlito fonts-crosextra-caladea fonts-dejavu-core
  fc-cache -f
  ```

  模板里 `Hiragino Sans GB`、`Georgia` 等 macOS/Windows 专有字体在 Linux 上没有对应实体，靠 fontconfig 回退到已安装的 CJK 与度量兼容字体（Noto CJK、Liberation、Carlito、Caladea）。部署目标机同样建议安装这些字体，否则用户侧的预览版式会与官方模板有差异。


```bash
git clone https://github.com/xuling1979/bisheng-desktop.git
cd bisheng-desktop
npm ci

# 需要 node 头文件（node_api.h 等）用于重编译 sherpa wrapper
# 例如从 nodejs.org 下载 node-v24.15.0-headers.tar.gz 后解压到某个目录
node ops/ci/build-linux-arm64.mjs --node-include /path/to/node-headers
```

脚本会依次完成：

1. `npm run office:prepare` —— 准备 ARM64 的 Python 运行时（下载 aarch64 CPython 与 wheel，校验 SHA-256）
2. 下载并校验 sherpa v1.13.8 源码包，重编译 Node-API wrapper 到 `.build/sherpa-linux-arm64`，并做真实 dlopen 校验
3. `npm run package:linux:arm64` —— 用 `electron-builder.linux-arm64.cjs` 打包，sherpa overlay 在此时自动应用

产物：`dist/bisheng-linux-arm64.deb`

只想验证打包链路、暂不重编译 sherpa 时：

```bash
npm run office:prepare
npm run package:linux:arm64
```

此时会使用官方发布的 arm64 sherpa 包（glibc 要求更高，语音功能在 UOS 上会降级，其余功能正常）。

## 4. 安装与验证

```bash
sudo dpkg -i bisheng-linux-arm64.deb
# 依赖缺失时：
sudo apt -f install
```

启动后确认：

1. 应用窗口正常显示，任务栏图标与窗口标题关联正确
2. 首次启动后 Harness 子进程能起来（会话可用）
3. 设置 → 检查更新提示为「通过 Linux 软件包分发更新」（deb 由系统包管理器接管）
4. 新建会话并跑一轮对话；Word/Excel/PPT 模板功能需要内置 Python 运行时可用

## 5. CI 构建（可选）

仓库提供独立的 `.github/workflows/linux-arm64.yml`，跑在原生 `ubuntu-24.04-arm` runner 上：

```bash
gh workflow run linux-arm64.yml --repo xuling1979/bisheng-desktop
```

产物在 Actions artifact `linux-arm64`（tag 构建）或 `linux-arm64-dev`（其他触发）中，为 `bisheng-linux-arm64.deb` / `bisheng-dev-linux-arm64-<version>.deb`。

> 该 workflow 单独存在的原因：fork 只会注册带 `pull_request` 触发的 workflow，而发布 workflow 出于安全不允许在 PR 上运行。

已验证的产物内容（`Architecture: arm64`，7508 个文件）：

| 组件 | 路径 |
| --- | --- |
| 内嵌 Python | `resources/office-runtime/.../python/bin/python3.12`（ELF machine 183） |
| koffi | `app.asar.unpacked/node_modules/@koromix/koffi-linux-arm64/linux_arm64/koffi.node` |
| 沙箱/landlock | `app.asar.unpacked/node_modules/@deepseek-ai/node-addon-system-linux-arm64/bin/glibc/system.node` |
| 终端 | `app.asar.unpacked/node_modules/node-pty/prebuilds/linux-arm64/pty.node` |
| 搜索 | `app.asar.unpacked/node_modules/@vscode/ripgrep-linux-arm64/bin/rg` |
| 语音 | `app.asar.unpacked/node_modules/sherpa-onnx-linux-arm64/sherpa-onnx.node` |
| Office | `resources/office-runtime/...`（含 LibreOffice WASM 引擎） |

注意该 runner 的 glibc 远高于 UOS 基线，因此其 sherpa 二进制不适合直接部署到 UOS（语音功能会降级），正式交付请用第 3 节在 UOS 机器上构建。

## 6. 已知限制

| 限制 | 影响 | 计划 |
| --- | --- | --- |
| UOS 服务器版（RPM） | 不支持，当前只产出 deb | 后续按需补 rpm target |
| CI 产物的 sherpa | glibc 基线高于 UOS，语音功能降级 | 正式包需在 UOS 基线机器构建 |
| 字体差异 | PPT/Office 版式与 macOS/Windows 原版有差异 | 可在目标机器安装思源/文泉驿字体改善 |
| 其他 ARM64 发行版（龙芯 loong64 等） | 不支持：Electron 无官方 loong64 构建 | 需单独评估移植 |
