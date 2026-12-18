(function(){
/* 🎯 My Mains (🎚 odds picker → Mains): instead of the Main Wheel, pick your role and spin your own top mastery champions.
   Helps when you can't decide what to play. Rerolls work like on any lane wheel.
   Data: each player's top 10 mastery champions per role, from championmastery.gg (updated 2026-12-17).
   Each champion counts only in its main lane (lolalytics). Weight 1.5 for the most played, 0.05 less per rank
   (10th = 1.05); champions tied on points share a weight. */
window.SR_TOP={
 adam:{
  top:[["Sett",1.5],["Irelia",1.45],["Quinn",1.4],["Garen",1.35],["Darius",1.3],["Gangplank",1.25],["Gwen",1.2],["Fiora",1.15],["Nasus",1.1],["Kayle",1.05]],
  jungle:[["Kayn",1.5],["Viego",1.45],["Briar",1.4],["Nocturne",1.35],["Sion",1.3],["Vi",1.25],["Lillia",1.2],["Wukong",1.15],["Warwick",1.1],["Lee Sin",1.05]],
  mid:[["Yone",1.5],["Sylas",1.45],["Akali",1.4],["Viktor",1.35],["Yasuo",1.3],["Veigar",1.25],["Fizz",1.2],["Zed",1.15],["Akshan",1.1],["Ekko",1.05]],
  adc:[["Caitlyn",1.5],["Kalista",1.45],["Miss Fortune",1.4],["Zeri",1.35],["Samira",1.3],["Ezreal",1.25],["Kai'Sa",1.2],["Xayah",1.15],["Jhin",1.1],["Ashe",1.05]],
  support:[["Brand",1.5],["Lux",1.45],["Nami",1.4],["Pyke",1.35],["Pantheon",1.3],["Senna",1.25],["Zyra",1.2],["Maokai",1.15],["Seraphine",1.1],["Nautilus",1.05]]
 },
 cody:{
  top:[["Gragas",1.5],["Camille",1.45],["Quinn",1.4],["Jayce",1.35],["Renekton",1.3],["Ambessa",1.25],["Sett",1.2],["Volibear",1.15],["Malphite",1.1],["Trundle",1.05]],
  jungle:[["Talon",1.5],["Kayn",1.45],["Nunu & Willump",1.4],["Sion",1.35],["Lee Sin",1.3],["Skarner",1.25],["Rengar",1.2],["Vi",1.15],["Viego",1.1],["Kha'Zix",1.05]],
  mid:[["Katarina",1.5],["LeBlanc",1.45],["Sylas",1.4],["Yone",1.35],["Annie",1.3],["Fizz",1.25],["Zed",1.2],["Vladimir",1.15],["Hwei",1.1],["Yasuo",1.05]],
  adc:[["Twitch",1.5],["Lucian",1.45],["Caitlyn",1.4],["Samira",1.35],["Vayne",1.3],["Ashe",1.25],["Jhin",1.2],["Corki",1.15],["Smolder",1.1],["Ezreal",1.05]],
  support:[["Pyke",1.5],["Brand",1.45],["Thresh",1.4],["Pantheon",1.35],["Vel'Koz",1.3],["Senna",1.25],["Blitzcrank",1.2],["Alistar",1.15],["Karma",1.1],["Bard",1.05]]
 },
 matt:{
  top:[["Ornn",1.5],["Yorick",1.45],["Kled",1.4],["Nasus",1.35],["Singed",1.3],["Teemo",1.25],["Gnar",1.2],["Mordekaiser",1.15],["Heimerdinger",1.1],["Gangplank",1.05]],
  jungle:[["Cho'Gath",1.5],["Sejuani",1.45],["Karthus",1.4],["Ivern",1.35],["Shyvana",1.3],["Evelynn",1.25],["Skarner",1.2],["Nidalee",1.15],["Amumu",1.1],["Briar",1.05]],
  mid:[["Anivia",1.5],["Ekko",1.45],["Lissandra",1.4],["Azir",1.35],["Syndra",1.3],["Veigar",1.25],["Aurelion Sol",1.2],["Akshan",1.15],["Aurora",1.1],["Galio",1.05]],
  adc:[["Sivir",1.5],["Miss Fortune",1.45],["Varus",1.4],["Nilah",1.35],["Samira",1.3],["Twitch",1.25],["Smolder",1.2],["Ashe",1.15],["Xayah",1.1],["Kai'Sa",1.05]],
  support:[["Neeko",1.5],["Renata Glasc",1.45],["Blitzcrank",1.4],["Zilean",1.35],["Rell",1.3],["Braum",1.25],["Poppy",1.2],["Milio",1.15],["Lulu",1.1],["Soraka",1.05]]
 },
 jack:{
  top:[["Tryndamere",1.5],["Renekton",1.45],["Quinn",1.4],["Darius",1.35],["Kennen",1.3],["Fiora",1.25],["Sett",1.2],["Gnar",1.15],["Teemo",1.1],["Mordekaiser",1.05]],
  jungle:[["Kha'Zix",1.5],["Hecarim",1.45],["Kindred",1.4],["Amumu",1.35],["Kayn",1.3],["Talon",1.25],["Udyr",1.2],["Master Yi",1.15],["Warwick",1.1],["Viego",1.05]],
  mid:[["Akali",1.5],["Ekko",1.45],["Orianna",1.4],["Galio",1.35],["Sylas",1.3],["Veigar",1.25],["Annie",1.2],["Kassadin",1.15],["Viktor",1.1],["Vex",1.05]],
  adc:[["Kai'Sa",1.5],["Ashe",1.45],["Kog'Maw",1.4],["Kalista",1.35],["Samira",1.3],["Varus",1.25],["Twitch",1.2],["Xayah",1.15],["Vayne",1.1],["Yunara",1.05]],
  support:[["Senna",1.5],["Nautilus",1.45],["Brand",1.4],["Nami",1.35],["Maokai",1.3],["Vel'Koz",1.25],["Neeko",1.2],["Poppy",1.15],["Karma",1.1],["Tahm Kench",1.05]]
 },
 lane:{
  top:[["Fiora",1.5],["Garen",1.45],["Jax",1.4],["Tryndamere",1.35],["Volibear",1.3],["Mordekaiser",1.25],["Illaoi",1.2],["Nasus",1.15],["Quinn",1.1],["Gnar",1.05]],
  jungle:[["Master Yi",1.5],["Warwick",1.45],["Shyvana",1.4],["Elise",1.35],["Talon",1.3],["Rengar",1.25],["Udyr",1.2],["Shaco",1.15],["Kindred",1.1],["Hecarim",1.05]],
  mid:[["Ryze",1.5],["Yasuo",1.45],["Akali",1.4],["Diana",1.35],["Yone",1.3],["Vladimir",1.25],["Fizz",1.2],["Zed",1.15],["Azir",1.1],["Viktor",1.05]],
  adc:[["Xayah",1.5],["Vayne",1.45],["Jinx",1.4],["Jhin",1.35],["Ezreal",1.3],["Kalista",1.25],["Draven",1.2],["Twitch",1.15],["Lucian",1.1],["Caitlyn",1.05]],
  support:[["Blitzcrank",1.5],["Pantheon",1.45],["Pyke",1.4],["Swain",1.35],["Tahm Kench",1.3],["Nautilus",1.25],["Leona",1.2],["Thresh",1.15],["Sona",1.1],["Alistar",1.05]]
 },
 cory:{
  top:[["Tryndamere",1.5],["Darius",1.45],["Fiora",1.4],["Malphite",1.35],["Renekton",1.3],["Trundle",1.25],["Riven",1.2],["Shen",1.15],["Dr. Mundo",1.1],["Jayce",1.05]],
  jungle:[["Rek'Sai",1.5],["Sion",1.45],["Lillia",1.4],["Jarvan IV",1.35],["Sejuani",1.3],["Kindred",1.25],["Warwick",1.2],["Fiddlesticks",1.15],["Skarner",1.1],["Kha'Zix",1.05]],
  mid:[["Cassiopeia",1.5],["Yasuo",1.45],["Viktor",1.4],["Zed",1.35],["Fizz",1.3],["Galio",1.25],["Vladimir",1.2],["Ekko",1.15],["Orianna",1.1],["Ahri",1.05]],
  adc:[["Jinx",1.5],["Jhin",1.45],["Vayne",1.4],["Caitlyn",1.35],["Lucian",1.3],["Ezreal",1.25],["Sivir",1.2],["Ashe",1.15],["Twitch",1.1],["Miss Fortune",1.05]],
  support:[["Thresh",1.5],["Blitzcrank",1.45],["Maokai",1.4],["Senna",1.35],["Nami",1.3],["Braum",1.25],["Lux",1.2],["Tahm Kench",1.15],["Pyke",1.1],["Morgana",1.05]]
 }
};
/* Chosen from the 🎚 odds picker on the wheel (🎯 Mains). The old separate button is gone. */
if(typeof currentStage!=="undefined"&&currentStage==="main"&&typeof goMain==="function"&&wheelMode()==="mains")goMain();
})();
