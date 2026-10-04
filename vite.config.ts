import {defineConfig} from 'vite';
import {resolve} from 'node:path';
const pages=['index','404','projects/index','main/index',...['sarkar','solstice','menu','namarupa','lab'].map(p=>'main/'+p+'/index'),...['sarkar','solstice','rouge','namarupa','labverse','virat','meadow','landings','winter'].map(p=>'work/'+p+'/index')];
// 4318 is the usual address; PORT overrides it so a tool that assigns its own
// port can run the server without the CLI flags fighting it.
const port=Number(process.env.PORT)||4318;
export default defineConfig({server:{host:'127.0.0.1',port},preview:{host:'127.0.0.1',port},build:{rollupOptions:{input:Object.fromEntries(pages.map(p=>[p,resolve(__dirname,p+'.html')]))}}});
