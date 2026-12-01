// Greenhouse Year: the story (seasons, their maps and story beats, scenes, trades, offers, upgrades, characters, customers).
// Made with the timeline editor: open heat3d.html?edit, change things, then "Download story.js" and replace this file.
window.GH_STORY={
 "version":1,
 "seasons":[
  {
   "id":"spring-test",
   "name":"Spring",
   "days":15,
   "week":1,
   "weather":{
    "sunny":[0.08,0.63],
    "coldNight":[0.8,0.15],
    "fronts":[{"kind":"snap","at":[3,5],"len":2},{"kind":"wave","at":[9,12],"len":2}]
   },
   "trucks":{
    "first":5,
    "gap":[1,2],
    "peak":[9,12],
    "peakGap":[1,1],
    "ahead":8,
    "size":{"main":[3,6],"peakMain":[3,7],"second":[2,4],"secondP":0.4},
    "pools":[
     {"until":12,"crops":["pansy","pansy","snap","marigold","tomato"]},
     {"until":17,"crops":["petunia","geranium","marigold","tomato","snap","pansy"]},
     {"until":99,"crops":["petunia","geranium","marigold","petunia","geranium"]}
    ]
   },
   "trays":{"every":4},
   "startCash":300,
   "magazine":{"profit":350,"need":3},
   "map":{
    "weather":"m* m* m m* m m m s m m s m m s m",
    "trucks":[
     {"day":6,"cust":"Mrs. Albright","wants":[["pansy",4]]},
     {"day":8,"cust":"Hank","who":"hank","trade":"bench3","wants":[["marigold",6]]},
     {"day":10,"cust":"Rosa's Café","wants":[["petunia",4]]},
     {"day":11,"cust":"Mrs. Albright","wants":[["marigold",5]]},
     {"day":13,"cust":"St. Mark's Plant Sale","wants":[["geranium",4]]},
     {"day":14,"cust":"Rosa's Café","wants":[["pansy",5]]}
    ],
    "trays":[
     {"day":0,"add":{"duo":1,"tri":1,"vee":1,"T":1,"P":1}},
     {"day":5,"add":{"L":1,"P":1,"tri":1}},
     {"day":9,"add":{"T":1,"duo":1}}
    ]
   },
   "story":[
    {
     "id":"tut-first",
     "day":0,
     "at":0.12,
     "who":"narrator",
     "tut":true,
     "hl":"potbench",
     "lines":[
      {
       "say":"Your first customer has called. Mrs. Albright wants four pansies, picked up on Spring 7.",
       "focus":"tl:truck:next"
      },
      {
       "say":"Pansies take a few days to grow, so pot them soon. Free trays come on Spring 6.",
       "focus":"tl:trays:next"
      },
      {"say":"Potting happens at the potting bench. Tap it to start.","focus":"potbench"}
     ]
    },
    {
     "id":"tut-heat",
     "day":0,
     "at":0.5,
     "who":"narrator",
     "tut":true,
     "then":"dial",
     "lines":[
      {"say":"Frost tonight: the first cold night in the old greenhouse.","focus":"tl:night:cold"},
      {
       "say":"The dial beside the heater sets it. Turn it to Heat before dark, or the cold will hurt your flats.",
       "focus":"dial"
      },
      {
       "say":"Red is heat. Tap it, and the grower will go and turn the dial. Heating costs a little, so turn it off in the morning.",
       "focus":"dial"
      }
     ]
    },
    {
     "id":"tut-pot",
     "on":"pot",
     "who":"narrator",
     "tut":true,
     "lines":[
      {"say":"This is Mrs. Albright's order, clipped to your board.","focus":"pot:clip"},
      {"say":"These are your empty trays. Each shape holds a set number of plants.","focus":"pot:piles"},
      {"say":"Drag a tray onto the mat, then fill it with plugs from the top.","focus":"pot:mat"},
      {"say":"A full tray goes onto a bench, where it grows until it's ready.","focus":"pot:bench:1"}
     ]
    },
    {
     "id":"hank-hello",
     "day":1,
     "at":0.12,
     "who":"hank",
     "opens":"bench3",
     "lines":[
      "Well hey there! Good job getting your greenhouse going!",
      "Say, I've got lumber for another bench, and my wife's been after me for marigolds for the porch.",
      "Grow me six marigolds by Spring 9 and the bench is yours. I'll swing by and pick 'em up."
     ]
    }
   ],
   "before":{
    "title":"Spring",
    "sub":"Chapter 1 · The old greenhouse",
    "bg":["#e6f0da","#f7e8ee"],
    "beats":[
     {
      "who":"narrator",
      "lines":[
       "The old greenhouse at the end of Cedar Lane is yours now.",
       "Two benches, a potting bench, a rack by the door, and a heater that rattles when it runs.",
       "Pot what your customers order, keep the house comfortable, and stage their flowers before the pickups come.",
       "And at the end of spring, Best Homes and Gardens is sending someone out to take a look."
      ]
     }
    ]
   },
   "after":{
    "title":"Spring is done",
    "sub":"Between seasons",
    "bg":["#f3e7cf","#e9eedc"],
    "beats":[
     {"who":"narrator","lines":["The last pickup rattles off down the drive. Spring's done."]},
     {
      "who":"hank",
      "when":[{"v":"stars","min":4}],
      "lines":["Saw you in Best Homes and Gardens! My wife clipped it out for the fridge."]
     },
     {
      "who":"hank",
      "when":[{"v":"stars","max":3}],
      "lines":["Heard the magazine came by. Not bad at all for a first spring."]
     },
     {
      "who":"hank",
      "when":[{"v":"benches","min":3}],
      "lines":["And that bench is holding up nice, I see. Told you it was good lumber."]
     },
     {
      "who":"hank",
      "lines":["Summer's a whole other animal, though. Sunny days'll cook that greenhouse if you let 'em."]
     },
     {
      "who":"narrator",
      "lines":["You sweep out the benches, count what's left of the trays, and take a long Sunday off."]
     }
    ]
   }
  },
  {
   "id":"summer-test",
   "name":"Summer",
   "days":15,
   "week":1,
   "weather":{"sunny":[0.5,0.7],"coldNight":[0,0],"fronts":[{"kind":"wave","at":[5,8],"len":2}]},
   "trucks":{
    "first":5,
    "gap":[1,2],
    "peak":[9,12],
    "peakGap":[1,1],
    "ahead":8,
    "size":{"main":[3,6],"peakMain":[3,7],"second":[2,4],"secondP":0.4},
    "pools":[{"until":99,"crops":["petunia","geranium","marigold","tomato"]}]
   },
   "trays":{"every":5},
   "magazine":{"profit":500,"need":3},
   "map":{
    "weather":"m s s m s H H s m s s m s m s",
    "trucks":[
     {"day":6,"cust":"Rosa's Café","wants":[["tomato",4]]},
     {"day":7,"cust":"Hendricks Landscaping","wants":[["petunia",5]]},
     {"day":9,"cust":"Mrs. Albright","wants":[["geranium",4]]},
     {"day":10,"cust":"St. Mark's Plant Sale","wants":[["petunia",4],["marigold",3]]},
     {"day":12,"cust":"Rosa's Café","wants":[["geranium",5]]},
     {"day":13,"cust":"Hendricks Landscaping","wants":[["tomato",5]]},
     {"day":14,"cust":"Mrs. Albright","wants":[["marigold",4]]}
    ],
    "trays":[
     {"day":0,"add":{"tri":1,"sq":1,"P":1,"T":1,"duo":1}},
     {"day":5,"add":{"L":1,"P":1,"vee":1,"tri":1}},
     {"day":10,"add":{"T":1,"P":1}}
    ]
   },
   "story":[],
   "before":{
    "title":"Summer",
    "sub":"Chapter 2 · Hot days",
    "bg":["#fff1c9","#ffe0b8"],
    "beats":[
     {
      "who":"narrator",
      "lines":[
       "Summer comes in hot. No frost to worry about now, but the sunny days will cook the house if you let them.",
       "More orders this time, and Best Homes and Gardens will be back at the end of the season."
      ]
     }
    ]
   },
   "after":{
    "title":"Summer is done",
    "sub":"Between seasons",
    "bg":["#f8e6c8","#efe3d6"],
    "beats":[
     {
      "who":"narrator",
      "lines":[
       "The heat breaks, and the evenings start coming in cool.",
       "That's as far as the story goes for now. More seasons are on their way."
      ]
     }
    ]
   }
  }
 ],
 "offers":{
  "lumber":{
   "who":"hank",
   "cost":500,
   "gives":["shelf3","shelf4"],
   "flag":"lumber",
   "required":true,
   "goal":"two more rack shelves",
   "icon":"🪵",
   "q":"Two more shelves for your staging rack. $500 and I'll put 'em up today. Deal?",
   "yes":"Pleasure doing business! They're up. Room for eight more flats.",
   "later":"No rush. I'll swing back by.",
   "fail":[
    "Shoot. I can't hold it any longer, so that lumber's going to the Hendersons.",
    "Can't run a summer on a half-built rack, friend. Spring's not done till those shelves are up."
   ]
  }
 },
 "trades":{
  "bench3":{
   "who":"hank",
   "gives":"bench3",
   "required":true,
   "goal":"a third bench",
   "icon":"🪵",
   "thanks":[
    "Now those are some fine marigolds! She's going to love 'em.",
    "And here's your bench, as promised. Plenty more room to grow."
   ],
   "short":[
    "Hmm. That's not six marigolds, friend.",
    "Can't trade a whole bench for less. Guess the lumber stays in my shed."
   ]
  }
 },
 "upgrades":{
  "bench3":{"name":"Bench 3","icon":"bench","kind":"bench","n":3,"text":"A third bench, in the next slot back."},
  "bench4":{
   "name":"Bench 4",
   "icon":"bench",
   "kind":"bench",
   "n":4,
   "price":450,
   "needs":["bench3"],
   "text":"A fourth bench. Room for another 16 plants."
  },
  "bench5":{
   "name":"Bench 5",
   "icon":"bench",
   "kind":"bench",
   "n":5,
   "price":550,
   "needs":["bench4"],
   "text":"A fifth bench, at the back of the house."
  },
  "bench6":{
   "name":"Bench 6",
   "icon":"bench",
   "kind":"bench",
   "n":6,
   "price":650,
   "needs":["bench5"],
   "text":"The sixth and last bench. The house is full."
  },
  "shelf3":{
   "name":"Rack shelf",
   "icon":"shelves",
   "kind":"shelf",
   "n":3,
   "price":150,
   "text":"A third shelf on the staging rack: room for four more flats."
  },
  "shelf4":{
   "name":"Top rack shelf",
   "icon":"shelves",
   "kind":"shelf",
   "n":4,
   "price":200,
   "needs":["shelf3"],
   "text":"The fourth and top shelf on the staging rack."
  },
  "thermostat":{
   "name":"Thermostat",
   "icon":"🌡️",
   "price":350,
   "text":"An Auto setting on the dial: it heats frosty nights and cools sunny days by itself. Costs the same to run."
  },
  "mat4":{
   "name":"Bigger potting mat",
   "icon":"🪴",
   "price":250,
   "text":"A fourth spot on the potting mat, so you can fill four trays at once."
  }
 },
 "chars":{"hank":{"name":"Hank","hat":"#f2c230","shirt":"#c9473a"},"narrator":{"name":"","narrator":true}},
 "customers":["Rosa's Café","Hendricks Landscaping","Mrs. Albright","St. Mark's Plant Sale"]
};
