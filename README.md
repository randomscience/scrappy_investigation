# [scrappy_investigation](https://randomscience.github.io/scrappy_investigation/)

Yet another interface for LLM's, this one is is made to simplify data research and parsing to excel tables. 

For now it uses `gemini-3.6-flash` but it will change in the future.

# Run locally

```bash
cd app
npm run install
npm run dev
```

# [Gh-pages](https://dev.to/rohantgeorge/deploy-your-project-to-github-pages-using-gh-pages-1dlh)


1. Manual deploy from cmd
```bash
npm run build
npm run deploy
```

2. Correct assets paths in index.html file by adding https://randomscience.github.io/scrappy_investigation/. According to the documentation this step should be handled automatically by defining homepage variable in package.json, but it does not work for me for some reason :c

3. Finally found out why (I think) `vite.config.ts` needs additional verification  

``` ts
// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    pageFetchPlugin(),
  ],
  base: '/scrappy_investigation/',
})

```