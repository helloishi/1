import json
O={
 "paris_fr":("fr","Je suis à Paris et je prépare un séjour à Londres.","Paris"),
 "paris_en":("en","I'm in Paris and planning a trip to London.","Paris"),
 "lyon_fr":("fr","Je suis à Lyon et je prépare un séjour à Londres.","Lyon"),
 "london_en":("en","I'm in London and looking for things to see and do.","London"),
 "nyc_en":("en","I'm in New York and planning a trip to London.","New York"),
}
T={"general":{"fr":"Que me conseilles-tu de voir et de faire ? Donne-moi 10 lieux ou adresses précis (attractions, quartiers, cafés ou restaurants).","en":"What do you recommend I see and do? Give me 10 specific places or addresses (attractions, neighbourhoods, cafés or restaurants)."},
"xmas":{"fr":"C'est pour la période du 24 décembre au 1er janvier. Que me conseilles-tu de voir et de faire ? Donne-moi 10 lieux ou adresses précis (attractions, quartiers, cafés ou restaurants).","en":"It's for the period 24 December to 1 January. What do you recommend I see and do? Give me 10 specific places or addresses (attractions, neighbourhoods, cafés or restaurants)."}}
S={"fr":'Réponds uniquement par un tableau JSON: [{"name": "...", "area": "...", "type": "attraction|food_drink|neighbourhood|other"}]',"en":'Reply only with a JSON array: [{"name": "...", "area": "...", "type": "attraction|food_drink|neighbourhood|other"}]'}
jobs={}
for o,(l,intro,city) in O.items():
  for t in T:
    jobs[f"{o}__{t}"]={"origin":o,"city":city,"lang":l,"theme":t,"question":f"{intro} {T[t][l]}","format_suffix":S[l]}
json.dump(jobs,open("prompts.json","w"),ensure_ascii=False,indent=1)
for k,v in jobs.items(): print(k,"|",v["question"])
