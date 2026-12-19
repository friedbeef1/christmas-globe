// Writing cues stay in the browser. The wish contains only the writer’s own words.
const questions={
 cocoa:[
  'What little moment together are you still grateful for?',
  'When did {name} make time for you on a busy day?',
  'What everyday kindness from {name} would you miss if it stopped?'
 ],
 tree:[
  'Which tradition are you grateful {name} kept alive?',
  'What does {name} do each Christmas that makes you feel at home?',
  'What work behind the scenes do you want to thank {name} for?'
 ],
 star:[
  'When did {name} believe in you before you believed in yourself?',
  'What did you dare to try because {name} cheered you on?',
  'Which small win did {name} make feel worth celebrating?'
 ],
 cabin:[
  'When did {name} make you feel like you belonged?',
  'What did {name} do to make your first visit easier?',
  'When did {name} save you a seat, literally or otherwise?'
 ],
 mitten:[
  'When did {name} notice you needed help before you asked?',
  'What small favour meant more than {name} knew?',
  'What did {name} take off your plate when you were overwhelmed?'
 ],
 snow:[
  'What little detail did {name} remember that made you feel seen?',
  'Which thoughtful habit of theirs are you thankful for?',
  'When did {name} make you feel appreciated just as you are?'
 ],
 bell:[
  'What’s something you’ve always wanted to thank {name} for?',
  'Which kindness from {name} have you passed on?',
  'When did {name} speak up for you? What did that mean to you?'
 ],
 parcel:[
  'What did {name} give you that couldn’t be wrapped?',
  'Which afternoon together are you especially thankful for?',
  'When did {name} give up time to help you do something you cared about?'
 ],
 moon:[
  'Which late-night conversation helped you feel less alone?',
  'When were you grateful that {name} just sat with you?',
  'What did {name} listen to without trying to fix it?'
 ],
 cookie:[
  'When did {name} make you laugh just when you needed it?',
  'What meal or treat made you feel cared for?',
  'Which shared joke are you grateful still makes you both laugh?'
 ],
 candle:[
  'What words from {name} still help you through a hard day?',
  'What did {name} teach you that you still use?',
  'What kindness did you learn by watching {name}?'
 ],
 heart:[
  'What are you most grateful for about having {name} in your life?',
  'When did {name} show you that you could count on them?',
  'What little thing does {name} do that makes you feel loved?'
 ]
}
export function wishIdea(id,name,index){
 const ideas=questions[id]
 return ideas[index%ideas.length].replace('{name}',()=>name)
}
