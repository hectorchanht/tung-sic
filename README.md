## 🎸tung-sic | tung 音樂分享

**[繁體中文](README.md) | [English](README.en.md)**

一個原型項目，讓我把部分 WhatsApp 記錄分享到網上，並以歌曲 playlist 形式瀏覽


## 使用的套件
項目以 [Next.js](https://nextjs.org/) 建立，Next.js 是一個 React Framework

[Chakra UI](https://chakra-ui.com/)：UI component library

[Lodash](https://lodash.com/)：JavaScript utility library

[moment](https://momentjs.com/) / [dayjs](https://day.js.org/)：日期時間 library

[nanoid](https://github.com/ai/nanoid)：unique id 產生器

部署：`yarn build:site` 產生 `.site`，由 [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/) 提供（GitHub Actions `tung-sic-deploy`，手動執行）。轉換完成前，網站仍由 [Vercel](https://vercel.com) 提供。`/upload` 只供本機 `yarn dev` 使用。


## 如何執行

首先，啟動開發伺服器：

```bash
npm run dev
# or
yarn dev
```

用瀏覽器開啟 [http://localhost:3000](http://localhost:3000) 查看結果。
