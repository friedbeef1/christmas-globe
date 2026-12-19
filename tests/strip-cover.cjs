// Remove the two bands and bow on the cover. Only a display change opens it.
const assert=require('node:assert/strict')
module.exports=async function stripCover(page,sim=false,start=0){
 const button=page.locator('#unseal')
 for(let i=start;i<3;i++){
  await page.waitForSelector('#unseal[data-step="'+i+'"]')
  assert.equal(await button.innerText(),['← Undo the bow','Pull the ribbon →','Slide ribbon off ↑'][i])
  await button.tap()
 }
 await page.waitForSelector('#unseal[data-step="3"]')
 assert.equal(await button.innerText(),sim?'Slide to unfold':'Unfold to open')
 assert(await button.isDisabled())
 assert(await page.locator('#wrap').isVisible())
}
