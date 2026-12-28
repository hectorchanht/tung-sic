## 🎸tung-sic | tung music sharing

**[繁體中文](README.md) | [English](README.en.md)**

a prototype project for me to share some whatsapp record to the internet and view it as a song playlist


## Packages used
project bootstrapped with [Next.js](https://nextjs.org/) which is a React Framework

[Chakra UI](https://chakra-ui.com/) as UI component library

[Lodash](https://lodash.com/) as JavaScript utility library

[moment](https://momentjs.com/) / [dayjs](https://day.js.org/) as datetime library

[nanoid](https://github.com/ai/nanoid) as unique id generator

deploy: `yarn build:site` writes `.site`, served by [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/) (GitHub Actions `tung-sic-deploy`, run by hand). Until the switch the site is still served by [Vercel](https://vercel.com). `/upload` is for local `yarn dev` only.


## How to run

First, run the development server:

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.
