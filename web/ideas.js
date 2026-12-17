// Writing cues stay in the browser. The wish contains only the writer’s own words.
const questions={
 cocoa:[
  'What little moment together still makes you smile?',
  'What would you love to catch up on over a warm drink with {name}?',
  'When did an ordinary day with {name} turn into a favourite memory?'
 ],
 tree:[
  'Which tradition would you love to keep sharing with {name}?',
  'What little ritual makes you think of {name}?',
  'Which Christmas together would you love to relive?'
 ],
 star:[
  'What do you hope comes true for {name} next year?',
  'When did you see {name} do something brave?',
  'What dream would you love to help {name} pursue?'
 ],
 cabin:[
  'When did {name} make you feel like you belonged?',
  'Which place always reminds you of {name}?',
  'What do you remember about the first time {name} welcomed you?'
 ],
 mitten:[
  'When did {name} look out for you?',
  'What small favour meant more than {name} knew?',
  'How did {name} make a hard day easier?'
 ],
 snow:[
  'What’s something only {name} would do?',
  'Which little habit of {name} makes you smile?',
  'What surprised you most as you got to know {name}?'
 ],
 bell:[
  'What’s something you’ve always wanted to thank {name} for?',
  'Which kindness from {name} have you passed on?',
  'What did {name} do this year that deserves a cheer?'
 ],
 parcel:[
  'What would you love to make time for with {name}?',
  'If you had a free afternoon together, where would you go?',
  'How could you make Christmas a little easier for {name}?'
 ],
 moon:[
  'Which late-night conversation with {name} do you remember?',
  'When was it enough just to sit together in silence?',
  'What would you tell {name} on a long walk tonight?'
 ],
 cookie:[
  'What still makes you both laugh?',
  'What snack brings back a memory of {name}?',
  'When did something go hilariously wrong together?'
 ],
 candle:[
  'What did {name} say that stayed with you?',
  'When did {name} help you believe in yourself?',
  'What did you learn from watching {name} help someone else?'
 ],
 heart:[
  'What do you love about having {name} in your life?',
  'When did you first know you could count on {name}?',
  'What do you miss most when you’re apart?'
 ]
}
export function wishIdea(id,name,index){
 const ideas=questions[id]
 return ideas[index%ideas.length].replace('{name}',()=>name)
}
