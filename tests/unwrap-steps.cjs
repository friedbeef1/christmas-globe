// A tap or keyboard activation completes just the current stage.
module.exports=async function unwrapSteps(page,keyboard=false){
 for(let step=0;step<3;step++){
  const button=page.locator('#unseal[data-step="'+step+'"]')
  if(keyboard)await button.press('Enter')
  else await button.tap()
 }
 await page.waitForSelector('#wrap',{state:'hidden'})
}
