// These are editorial wishes, never signers or submissions for review.
export const lights=[
 ['candle','A little gratitude','Thank you for all the things you do that nobody remembers to thank you for.'],
 ['mitten','A little kindness','The smallest things you do might be the biggest part of someone else’s day.'],
 ['heart','A little love','May the love you’ve given so freely find its way back to you.']
]

export function extras(mask){
 return lights.flatMap(([ornament,title,text],i)=>mask&1<<i?
  [{ornament,from:title,type:'Little Lights',text,ref:'light-'+ornament,editorial:true}]:[])
}
export function withLights(tree,mask){
 if(!mask||!tree.notes.length)return tree
 return {...tree,signed:tree.notes.length,notes:[...tree.notes,...extras(mask)]}
}
