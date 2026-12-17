// Stable IDs are the only illustration data sent to the gift service.
export const ornaments=[
 ['cocoa','Hot cocoa','#ba183a','A favourite memory'],
 ['tree','Evergreen','#00745b','A tradition'],
 ['star','Wishing star','#b75b08','A Christmas wish'],
 ['cabin','Little cottage','#235499','A place we love'],
 ['mitten','Woolly mitten','#a5235d','A little thank you'],
 ['snow','Snowflake','#007488','One of a kind'],
 ['bell','Golden bell','#763b89','A little celebration'],
 ['parcel','Present','#ab2428','A gift of time'],
 ['moon','Winter moon','#253f81','A quiet moment'],
 ['cookie','Gingerbread','#9b431e','A shared laugh'],
 ['candle','Candlelight','#166452','A kind word'],
 ['heart','Heart','#b11639','With love']
].map(([id,name,color,type])=>({id,name,color,type}))
export const design=id=>ornaments.find(item=>item.id===id)
