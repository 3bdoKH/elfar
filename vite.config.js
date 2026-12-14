import {defineConfig} from 'vite'
import {cpSync} from 'node:fs'

export default defineConfig({
  base:'./',
  plugins:[{
    name:'include-certificates',
    writeBundle({dir}){
      cpSync('assets',dir+'/assets',{recursive:true,filter:path=>path==='assets'||/cer-[1-5]\.jpeg$/.test(path)})
    }
  }]
})
