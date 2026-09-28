import {defineConfig} from 'vite';
import {resolve} from 'node:path';
const pages=['index','404','projects/index','main/index',...['sarkar','solstice','menu','namarupa','lab'].map(p=>'main/'+p+'/index'),...['sarkar','solstice','rouge','namarupa','labverse','virat','meadow','landings','winter'].map(p=>'work/'+p+'/index')];
export default defineConfig({build:{rollupOptions:{input:Object.fromEntries(pages.map(p=>[p,resolve(__dirname,p+'.html')]))}}});
