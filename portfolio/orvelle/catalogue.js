const rooms = {
 living:['The sitting room','Low profiles and open sightlines leave space for the light.'],
 reading:['The reading corner','A leather sling, a pool of light and somewhere to rest a book.'],
 dining:['The dining room','A round table keeps everyone within the conversation.']
};
// Name, category, GBP, room, measurements in cm, finishes (first is shown), description
const products = [
 ['Onda Armchair','Seating',1280,'living','88 × 84 × 73',['Ivory bouclé','Oat linen'],'A curved back wraps around a deep seat. A recessed walnut foot lifts the soft profile just above the floor.'],
 ['Sella Lounge Chair','Seating',1490,'reading','72 × 80 × 79',['Cognac leather','Espresso leather'],'A supple hide hangs between two walnut rails. The open frame keeps a reading corner light.'],
 ['Lino Sofa','Seating',3250,'living','228 × 94 × 72',['Natural linen','Ivory bouclé'],'A single uninterrupted seat and two loose back cushions. The armless ends open the sofa to the rest of the room.'],
 ['Mora Ottoman','Seating',420,'reading','54 × 54 × 42',['Olive velvet','Rust velvet'],'A slim piped seam traces the top of this compact upholstered footrest.'],
 ['Cava Coffee Table','Tables',1850,'living','120 × 72 × 34',['Honed travertine'],'A low stone volume with a shadow gap beneath. Open pores and fine bands reveal the grain of the stone.'],
 ['Vela Side Table','Tables',640,'reading','38 × 38 × 48',['Walnut','Smoked oak'],'A turned waist joins two generous curves. The small circular top fits neatly beside a lounge chair.'],
 ['Riva Dining Table','Tables',2840,'dining','144 × 144 × 75',['Walnut','Natural oak'],'A fluted pedestal frees the perimeter for six chairs. The wide round top shows the full sweep of the grain.'],
 ['Linea Sideboard','Storage',2350,'dining','200 × 48 × 70',['Walnut','Smoked oak'],'Four flush doors conceal adjustable shelves for serving pieces and folded linens.'],
 ['Alba Floor Lamp','Lighting',890,'living','52 × 52 × 162',['Aged bronze','Satin brass'],'A tapered metal stem supports a broad linen shade. Set it just behind the shoulder of a chair.'],
 ['Lune Table Lamp','Lighting',385,'reading','32 × 32 × 39',['Opal glass'],'A rounded dome and glowing base diffuse a warm light across a bedside or reading table.'],
 ['Terra Vessel','Objects',210,'dining','30 × 30 × 32',['Umber clay','Sand clay'],'A narrow neck rises from a textured sphere. Display empty or use for dry stems.'],
 ['Sola Bowl','Objects',290,'dining','36 × 36 × 14',['Honed travertine'],'A shallow stone dish with a short circular foot. Use as a decorative centrepiece on a dining table.']
].map(([name,category,price,room,size,finishes,description],id)=>({id,name,category,price,room,size,finishes,description}));
