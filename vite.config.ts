import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig({build:{rollupOptions:{input:Object.fromEntries(['index','404','work/sarkar/index','work/solstice/index','work/rouge/index','work/namarupa/index','work/labverse/index','work/virat/index','work/meadow/index','work/landings/index','work/winter/index'].map(p=>[p,resolve(__dirname,p+'.html')]))}}});
