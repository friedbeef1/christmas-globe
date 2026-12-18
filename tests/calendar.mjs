import assert from 'node:assert/strict'
import {calendarEvent,calendarFile,googleURL} from '../web/calendar.mjs'
const start=Date.UTC(2026,11,24,16)
const item={when:start,zone:'Asia/Kuala_Lumpur',role:'owner',name:'June',group:'Secret classmates'}
const test=calendarEvent({...item,name:"J + L & Friends #1"},true,"https://globe.example/#reminder-abc","test")
const link=new URL(googleURL(test))
assert.equal(link.pathname,'/calendar/render','Android must receive the add-event template path')
assert.equal(link.searchParams.get('action'),'TEMPLATE')
assert.equal(link.searchParams.get('ctz'),item.zone)
assert.equal(link.searchParams.get('text'),test.title)
assert.equal(link.searchParams.get('details'),test.details)
assert(!link.href.includes('+')&&!link.hash)
assert(!link.searchParams.has('add'),'Personal reminder, no guests')
const one=calendarEvent(item,false,'','abc')
assert.equal(one.start,start+9*3600000)
assert.equal(one.title,'Share Christmas wishes')
assert(!calendarFile(one).includes('June'))
for(const [zone,when,expected] of [
 ['America/New_York','2026-12-25T05:00:00Z','20261225T140000Z'],
 ['Pacific/Kiritimati','2027-12-24T10:00:00Z','20271224T190000Z'],
 ['Asia/Kathmandu','2026-12-24T18:15:00Z','20261225T031500Z']]){
 const event=calendarEvent({...item,when:Date.parse(when),zone},true,'','test')
 assert.equal(new URL(googleURL(event)).searchParams.get('dates').split('/')[0],expected)
 assert(calendarFile(event).includes('DTSTART:'+expected))
}
const name='雪'.repeat(24)+';Lee,\\A\nATTENDEE:fake'
const event=calendarEvent({...item,name},true,'','abc')
const file=calendarFile(event)
assert(file.endsWith('END:VCALENDAR\r\n'))
assert(file.split('\r\n').every(line=>Buffer.byteLength(line)<=75))
assert(!file.includes('\nATTENDEE:')&&!file.includes('Secret classmates'))
assert(file.replace(/\r\n /g,'').includes('雪'.repeat(24)+'\\;Lee\\,\\\\A\\nATTENDEE:fake'))
assert(!calendarFile(calendarEvent({...item,role:'gift'},true,'','def')).includes('June'))
assert.match(file,/TRIGGER:PT0S/)
assert.equal(new URL(googleURL(event)).searchParams.get('text'),event.title)
console.log('PASS stamps in four zones, Christmas 2027, private fallback, alert, iCalendar escaping and UTF-8 folding')
