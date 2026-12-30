import c from '@sparticuz/chromium'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const pages=JSON.parse(await readFile('src/pages.json'))
const b=await chromium.launch({args:c.args,executablePath:await c.executablePath()})
const p=await b.newPage()
p.setDefaultTimeout(4000)
const root='http://127.0.0.1:8173/OnlineBusiness-Coolmate-Prototype/dist/'
const errors=[]
let previousLength=0
p.on('response',r=>{if(r.status()>=400) errors.push(r.url())})
p.on('pageerror',e=>errors.push(e.message))
const inspect=()=>p.evaluate(()=>({url:location.pathname,title:document.title,h:[...document.querySelectorAll('h1')].map(x=>x.textContent),desc:document.querySelector('meta[name=description]').content,canonical:document.querySelector('link[rel=canonical]')?.href,alt:document.querySelector('.ed-photo img')?.alt,overflow:document.documentElement.scrollWidth-innerWidth,links:document.querySelectorAll('a[href$=".html"]').length}))
console.log(b.version())
for(const [width,height] of [[390,844],[1366,800]]){
 await p.setViewportSize({width,height})
 for(const old of [true,false]){
 const url=old?'http://127.0.0.1:8173/before/':root
 const res=await p.goto(url)
 console.log(width,res.status(),(await res.text()).includes('<h1'),await inspect())
 for(const [i,key] of ['basic','everyday','plus'].entries()){
 await p.locator('.package-card').nth(i).click()
 await p.waitForSelector('.ed-photo')
 await p.waitForTimeout(450)
 const data=await inspect()
 console.log(width,data)
 if(i===1)await p.screenshot({path:'../qa/'+width+(old?'-before':'-after')+'.png'})
 if(!old){
 assert.equal(data.overflow,0)
 assert.deepEqual(data.h,[pages[key].h])
 assert.equal(data.title,pages[key].title)
 assert.equal(data.desc,pages[key].description)
 assert.equal(data.canonical,p.url().replace('http://127.0.0.1:8173','https://fynisfl.github.io'))
 assert(data.alt.includes('Coolmate'))
 await p.goBack();await p.waitForSelector('.package-card')
 await p.goForward();await p.waitForSelector('h1#catalog-heading')
 for(const direct of [true,false]){
 const response=direct?await p.goto(root+key+'.html'):await p.reload()
 assert.equal(response.status(),200)
 const html=await response.text()
 for(const v of [data.title,data.desc,data.h[0],data.canonical])assert(html.includes(v))
 }
 await p.waitForSelector('.ed-photo')
 const refreshed=await inspect()
 assert.deepEqual(refreshed.h,[pages[key].h])
 assert.equal(refreshed.title,data.title)
 assert.equal(refreshed.desc,data.desc)
 assert.equal(await p.locator('.ed-buy > p').first().innerText(),data.desc)
 assert(await p.getByText('Bao lâu nên thay quần lót nam?',{exact:true}).isVisible())
 assert(await p.getByText(/Thử đăng ký mua đồ lót nam định kỳ/).isVisible())
 }
 await p.locator('.flow-back').first().click()
 }
 }
 for(const weight of [68,73]){
 await p.goto(root+'everyday.html')
 await p.click('.fit-open')
 for(const [name,v] of Object.entries({height:175,weight,shoe:43}))await p.fill('[name='+name+']',String(v))
 await p.getByText('Xem gợi ý',{exact:true}).click()
 const sizes=await p.locator('.fit-row select').evaluateAll(xs=>xs.map(x=>x.value))
 console.log(width,weight,sizes)
 assert.deepEqual(sizes.slice(0,2),weight===73?['XL','XL']:['',''])
 assert.match(sizes[2],/43.46/)
 if(weight===73)await p.getByText('Áp dụng cho gói').click()
 }
 for(let i=0;i<3;i++){
 if(i)await p.goto(root+'everyday.html')
 await p.locator('.mode-card button').nth(i).click()
 await p.waitForSelector('meta[name=robots][content=noindex]',{state:'attached'})
 for(let j=0;j<(i?5:4);j++){
 if(await p.locator('.payment-option').count())await p.locator('.payment-option').first().click()
 const submit=p.locator('button[type=submit]:visible').first()
 console.log(width,i,j,await submit.innerText())
 await submit.click()
 await p.waitForTimeout(220)
 }
 await p.goto(root)
 const dl=p.waitForEvent('download')
 await p.locator('.export-link').first().click()
 const csv=await readFile(await (await dl).path(),'utf8')
 console.log('CSV characters',csv.length)
 assert(csv.length>previousLength); previousLength=csv.length
 }
}
console.log(errors)
assert.deepEqual(errors,[])
await b.close()
