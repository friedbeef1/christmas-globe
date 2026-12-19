// Absolute times keep both calendars tied to the gift's Christmas, even abroad.
function christmasMorning(when,zone){
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'})
 function wall(ms){
  const f=Object.fromEntries(fmt.formatToParts(ms).map(p=>[p.type,+p.value]))
  return Date.UTC(f.year,f.month-1,f.day,f.hour,f.minute)
 }
 const aim=wall(when)+9*3600000
 let utc=when+9*3600000
 for(let i=0;i<3;i++)utc+=aim-wall(utc)
 return utc
}
const stamp=time=>new Date(time).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
export function calendarEvent(v,named,url,uid){
 const owner=v.role==='owner',start=christmasMorning(v.when,v.zone)
 const title=v.community?(named?'Open '+v.name+'’s Christmas tree':'Open our Christmas tree'):owner?(named?'Share '+v.name+'’s Christmas wishes':'Share Christmas wishes'):'Open your Christmas wishes'
 const task=v.community?'Read our group’s wishes together.':owner?'Share the tree or let them know their wishes are ready to read.':'Your tree is ready to open in Little Lights.'
 const backup=owner?'Use the private organiser link you saved.':'Use the link in your original message.'
 const details=[task,url?'Open in the browser where you set this reminder:\n'+url:'',backup].filter(Boolean).join('\n\n')
 return {uid,title,start,end:start+15*60000,zone:v.zone,url,details}
}
export function googleURL(e){
 // Android Calendar can open its home screen for /r/eventedit. Its
 // /render template opens a draft, which the user must still save.
 const link=new URL('https://calendar.google.com/calendar/render')
 link.search=new URLSearchParams({action:'TEMPLATE',dates:stamp(e.start)+'/'+stamp(e.end),ctz:e.zone,stz:e.zone,etz:e.zone,text:e.title,details:e.details}).toString().replaceAll('+','%20')
 return link.href
}
const text=s=>s.replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&')
// RFC 5545 counts octets, including the leading space of a continuation line.
function fold(line){
 const enc=new TextEncoder()
 let bytes=0,result=''
 for(const ch of line){
  const n=enc.encode(ch).length
  if(bytes+n>75){result+='\r\n ';bytes=1}
  result+=ch;bytes+=n
 }
 return result
}
export function calendarFile(e){
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Any Inkling//Little Lights//EN',
  'BEGIN:VEVENT','UID:'+e.uid+'@christmas.anyinkling.com','DTSTAMP:'+stamp(Date.now()),
  'DTSTART:'+stamp(e.start),'DTEND:'+stamp(e.end),'TRANSP:TRANSPARENT','CLASS:PRIVATE',
  'SUMMARY:'+text(e.title),'DESCRIPTION:'+text(e.details),...(e.url?['URL:'+e.url]:[]),
  'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','DESCRIPTION:'+text(e.title),'END:VALARM',
  'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n')
}
