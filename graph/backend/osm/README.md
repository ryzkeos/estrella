# Map data

Put OpenStreetMap exports here as `.json` files. They are ignored by git. Run `npm run seed:info` after adding or changing a file.

Run both queries on https://overpass-turbo.eu and export each result as raw OSM data (JSON). Change the city name to your own. Philippine cities use `admin_level` 6.

## Shops

```
[out:json][timeout:180];
area["name"="Valenzuela"]["admin_level"="6"]->.a;
(
  nwr["shop"~"^(supermarket|convenience|frozen_food|butcher|seafood|wholesale|greengrocer|food|general|department_store|deli|variety_store|mall)$"](area.a);
  nwr["amenity"="ice_cream"](area.a);
);
out center;
```

## Roads

```
[out:json][timeout:300];
area["name"="Valenzuela"]["admin_level"="6"]->.a;
way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link|pedestrian|footway|path|steps|cycleway)$"](area.a);
(._;>;);
out body;
```

`sample_grid.json` is a synthetic road grid with fake shops, only for trying the app. Delete it and run `npm run seed:reset` then `npm run seed:info` when you import real files.
