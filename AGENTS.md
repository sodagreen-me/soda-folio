# AGENTS.md

## Project Overview

SODA·FOLIO 是一个面向苏打绿（Sodagreen）粉丝的歌词、歌单、创作光谱全收集项目。

Folio 使用「册叶」的含义，既指包含许多内容的小册子，也呼应吴青峰的「册叶」概念。

## Tech Stack

- **Framework**: Astro 6 + Tailwind 4
- **Language**: TypeScript (strict mode)
- **Dev Server Port**: 5380
- **Package Manager**: npm
- **Data**: YAML/JSON 入库 + Zod schema；未来提供 npm 包，提供歌词数据
- **Chart**: 手写 SVG/CSS + d3-scale
- **Search**: MiniSearch + pinyin-pro 建拼音索引

## Project Features

- **页面标题**：Home | SODA·FOLIO，子标题示例：Lyrics | SODA·FOLIO
- **主题色**：#18794E（绿），次主题色：rgba(16,185,129,0.14)；可自定义主题
- **响应式设计**：mobile-first，所有设备适配
- **性能优先**：图片响应式加载、字体 CDN + swap
- **纯静态页面**：无需后端，可部署到任意静态托管服务
- **语言**：中文为主，默认简体，可切繁体
- **外部字体**：默认字体（正文）、霞鹜文楷（歌词艺术风格）、Noto Serif TC/SC（中文艺术风格）、Space Grotesk（品牌英文）

## 参考项目

- 内部项目：[sodagreen.me](https://sodagreen.me)、[play.sodagreen.me](https://play.sodagreen.me)
- 外部项目：[mayday.blue](https://mayday.blue)、[anpu.me](https://anpu.me)
