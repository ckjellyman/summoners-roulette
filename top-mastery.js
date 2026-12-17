(function(){
/* 🎯 My Mains: instead of the Main Wheel, pick your role and spin your own top mastery champions.
   Helps when you can't decide what to play. Rerolls work like on any lane wheel.
   Data: each player's top 15 mastery champions per role, from championmastery.gg (updated 2026-12-17).
   Each champion counts only in its main lane (lolalytics). Weight 1.5 for the most played, 0.05 less per rank
   (15th = 0.8); champions tied on points share a weight. */
window.SR_TOP={
 adam:{
  top:[["Sett",1.5],["Irelia",1.45],["Quinn",1.4],["Garen",1.35],["Darius",1.3],["Gangplank",1.25],["Gwen",1.2],["Fiora",1.15],["Nasus",1.1],["Kayle",1.05],["Teemo",1],["Tryndamere",0.95],["Riven",0.9],["Aatrox",0.85],["Malphite",0.8]],
  jungle:[["Kayn",1.5],["Viego",1.45],["Briar",1.4],["Nocturne",1.35],["Sion",1.3],["Vi",1.25],["Lillia",1.2],["Wukong",1.15],["Warwick",1.1],["Lee Sin",1.05],["Naafiri",1],["Nidalee",0.95],["Graves",0.9],["Qiyana",0.85],["Hecarim",0.8]],
  mid:[["Yone",1.5],["Sylas",1.45],["Akali",1.4],["Viktor",1.35],["Yasuo",1.3],["Veigar",1.25],["Fizz",1.2],["Zed",1.15],["Akshan",1.1],["Ekko",1.05],["Ahri",1],["Vladimir",0.95],["Katarina",0.9],["Annie",0.85],["Mel",0.8]],
  adc:[["Caitlyn",1.5],["Kalista",1.45],["Miss Fortune",1.4],["Zeri",1.35],["Samira",1.3],["Ezreal",1.25],["Kai'Sa",1.2],["Xayah",1.15],["Jhin",1.1],["Ashe",1.05],["Jinx",1],["Lucian",0.95],["Smolder",0.9],["Yunara",0.85],["Varus",0.8]],
  support:[["Brand",1.5],["Lux",1.45],["Nami",1.4],["Pyke",1.35],["Pantheon",1.3],["Senna",1.25],["Zyra",1.2],["Maokai",1.15],["Seraphine",1.1],["Nautilus",1.05],["Morgana",1],["Leona",0.95],["Soraka",0.9],["Alistar",0.85],["Karma",0.8]]
 },
 cody:{
  top:[["Gragas",1.5],["Camille",1.45],["Quinn",1.4],["Jayce",1.35],["Renekton",1.3],["Ambessa",1.25],["Sett",1.2],["Volibear",1.15],["Malphite",1.1],["Trundle",1.05],["Irelia",1],["Fiora",0.95],["Aatrox",0.9],["Nasus",0.85],["Gangplank",0.8]],
  jungle:[["Talon",1.5],["Kayn",1.45],["Nunu & Willump",1.4],["Sion",1.35],["Lee Sin",1.3],["Skarner",1.25],["Rengar",1.2],["Vi",1.15],["Viego",1.1],["Kha'Zix",1.05],["Master Yi",1],["Rammus",0.95],["Briar",0.9],["Qiyana",0.85],["Shaco",0.8]],
  mid:[["Katarina",1.5],["LeBlanc",1.45],["Sylas",1.4],["Yone",1.35],["Annie",1.3],["Fizz",1.25],["Zed",1.2],["Vladimir",1.15],["Hwei",1.1],["Yasuo",1.05],["Aurora",1],["Zoe",0.95],["Locke",0.9],["Azir",0.85],["Galio",0.8]],
  adc:[["Twitch",1.5],["Lucian",1.45],["Caitlyn",1.4],["Samira",1.35],["Vayne",1.3],["Ashe",1.25],["Jhin",1.2],["Corki",1.15],["Smolder",1.1],["Ezreal",1.05],["Zeri",1],["Jinx",0.95],["Varus",0.9],["Tristana",0.85],["Kai'Sa",0.8]],
  support:[["Pyke",1.5],["Brand",1.45],["Thresh",1.4],["Pantheon",1.35],["Vel'Koz",1.3],["Senna",1.25],["Blitzcrank",1.2],["Alistar",1.15],["Karma",1.1],["Bard",1.05],["Neeko",1],["Zilean",0.95],["Janna",0.9],["Zyra",0.85],["Swain",0.8]]
 },
 matt:{
  top:[["Ornn",1.5],["Yorick",1.45],["Kled",1.4],["Nasus",1.35],["Singed",1.3],["Teemo",1.25],["Gnar",1.2],["Mordekaiser",1.15],["Heimerdinger",1.1],["Gangplank",1.05],["Riven",1],["Zaahen",0.95],["Shen",0.9],["Ambessa",0.85],["Darius",0.8]],
  jungle:[["Cho'Gath",1.5],["Sejuani",1.45],["Karthus",1.4],["Ivern",1.35],["Shyvana",1.3],["Evelynn",1.25],["Skarner",1.2],["Nidalee",1.15],["Amumu",1.1],["Briar",1.05],["Rengar",1],["Fiddlesticks",0.95],["Bel'Veth",0.9],["Shaco",0.85],["Qiyana",0.8]],
  mid:[["Anivia",1.5],["Ekko",1.45],["Lissandra",1.4],["Azir",1.35],["Syndra",1.3],["Veigar",1.25],["Aurelion Sol",1.2],["Akshan",1.15],["Aurora",1.1],["Galio",1.05],["Zoe",1],["Hwei",0.95],["Cassiopeia",0.9],["Vex",0.85],["Twisted Fate",0.8]],
  adc:[["Sivir",1.5],["Miss Fortune",1.45],["Varus",1.4],["Nilah",1.35],["Samira",1.3],["Twitch",1.25],["Smolder",1.2],["Ashe",1.15],["Xayah",1.1],["Kai'Sa",1.05],["Tristana",1],["Caitlyn",0.95],["Jhin",0.9],["Ezreal",0.85],["Kalista",0.8]],
  support:[["Neeko",1.5],["Renata Glasc",1.45],["Blitzcrank",1.4],["Zilean",1.35],["Rell",1.3],["Braum",1.25],["Poppy",1.2],["Milio",1.15],["Lulu",1.1],["Soraka",1.05],["Leona",1],["Janna",0.95],["Pyke",0.9],["Yuumi",0.85],["Taric",0.8]]
 },
 jack:{
  top:[["Tryndamere",1.5],["Renekton",1.45],["Quinn",1.4],["Darius",1.35],["Kennen",1.3],["Fiora",1.25],["Sett",1.2],["Gnar",1.15],["Teemo",1.1],["Mordekaiser",1.05],["Dr. Mundo",1],["Trundle",0.95],["Yorick",0.9],["Garen",0.85],["Kayle",0.8]],
  jungle:[["Kha'Zix",1.5],["Hecarim",1.45],["Kindred",1.4],["Amumu",1.35],["Kayn",1.3],["Talon",1.25],["Udyr",1.2],["Master Yi",1.15],["Warwick",1.1],["Viego",1.05],["Skarner",1],["Graves",0.95],["Sion",0.9],["Nocturne",0.85],["Rammus",0.8]],
  mid:[["Akali",1.5],["Ekko",1.45],["Orianna",1.4],["Galio",1.35],["Sylas",1.3],["Veigar",1.25],["Annie",1.2],["Kassadin",1.15],["Viktor",1.1],["Vex",1.05],["Yone",1],["Anivia",0.95],["Syndra",0.9],["Vladimir",0.85],["Diana",0.8]],
  adc:[["Kai'Sa",1.5],["Ashe",1.45],["Kog'Maw",1.4],["Kalista",1.35],["Samira",1.3],["Varus",1.25],["Twitch",1.2],["Xayah",1.15],["Vayne",1.1],["Yunara",1.05],["Miss Fortune",1],["Jinx",0.95],["Sivir",0.9],["Ziggs",0.85],["Tristana",0.8]],
  support:[["Senna",1.5],["Nautilus",1.45],["Brand",1.4],["Nami",1.35],["Maokai",1.3],["Vel'Koz",1.25],["Neeko",1.2],["Poppy",1.15],["Karma",1.1],["Tahm Kench",1.05],["Soraka",1],["Yuumi",0.95],["Swain",0.9],["Sona",0.85],["Pyke",0.8]]
 },
 lane:{
  top:[["Fiora",1.5],["Garen",1.45],["Jax",1.4],["Tryndamere",1.35],["Volibear",1.3],["Mordekaiser",1.25],["Illaoi",1.2],["Nasus",1.15],["Quinn",1.1],["Gnar",1.05],["Renekton",1],["Urgot",0.95],["Kayle",0.9],["Riven",0.85],["Rumble",0.8]],
  jungle:[["Master Yi",1.5],["Warwick",1.45],["Shyvana",1.4],["Elise",1.35],["Talon",1.3],["Rengar",1.25],["Udyr",1.2],["Shaco",1.15],["Kindred",1.1],["Hecarim",1.05],["Graves",1],["Nidalee",0.95],["Amumu",0.9],["Rammus",0.85],["Xin Zhao",0.8]],
  mid:[["Ryze",1.5],["Yasuo",1.45],["Akali",1.4],["Diana",1.35],["Yone",1.3],["Vladimir",1.25],["Fizz",1.2],["Zed",1.15],["Azir",1.1],["Viktor",1.05],["Katarina",1],["Annie",0.95],["Cassiopeia",0.9],["Ekko",0.85],["Ahri",0.8]],
  adc:[["Xayah",1.5],["Vayne",1.45],["Jinx",1.4],["Jhin",1.35],["Ezreal",1.3],["Kalista",1.25],["Draven",1.2],["Twitch",1.15],["Lucian",1.1],["Caitlyn",1.05],["Ashe",1],["Varus",0.95],["Kog'Maw",0.9],["Miss Fortune",0.85],["Tristana",0.8]],
  support:[["Blitzcrank",1.5],["Pantheon",1.45],["Pyke",1.4],["Swain",1.35],["Tahm Kench",1.3],["Nautilus",1.25],["Leona",1.2],["Thresh",1.15],["Sona",1.1],["Alistar",1.05],["Braum",1],["Maokai",0.95],["Xerath",0.9],["Morgana",0.85],["Poppy",0.8]]
 },
 cory:{
  top:[["Tryndamere",1.5],["Darius",1.45],["Fiora",1.4],["Malphite",1.35],["Renekton",1.3],["Trundle",1.25],["Riven",1.2],["Shen",1.15],["Dr. Mundo",1.1],["Jayce",1.05],["Olaf",1],["Nasus",0.95],["Gragas",0.9],["Mordekaiser",0.85],["Gnar",0.8]],
  jungle:[["Rek'Sai",1.5],["Sion",1.45],["Lillia",1.4],["Jarvan IV",1.35],["Sejuani",1.3],["Kindred",1.25],["Warwick",1.2],["Fiddlesticks",1.15],["Skarner",1.1],["Kha'Zix",1.05],["Amumu",1],["Viego",0.95],["Lee Sin",0.9],["Graves",0.85],["Hecarim",0.8]],
  mid:[["Cassiopeia",1.5],["Yasuo",1.45],["Viktor",1.4],["Zed",1.35],["Fizz",1.3],["Galio",1.25],["Vladimir",1.2],["Ekko",1.15],["Orianna",1.1],["Ahri",1.05],["Syndra",1],["Ryze",0.95],["Sylas",0.9],["Azir",0.85],["Twisted Fate",0.8]],
  adc:[["Jinx",1.5],["Jhin",1.45],["Vayne",1.4],["Caitlyn",1.35],["Lucian",1.3],["Ezreal",1.25],["Sivir",1.2],["Ashe",1.15],["Twitch",1.1],["Miss Fortune",1.05],["Tristana",1],["Varus",0.95],["Kalista",0.9],["Kog'Maw",0.85],["Draven",0.8]],
  support:[["Thresh",1.5],["Blitzcrank",1.45],["Maokai",1.4],["Senna",1.35],["Nami",1.3],["Braum",1.25],["Lux",1.2],["Tahm Kench",1.15],["Pyke",1.1],["Morgana",1.05],["Nautilus",1],["Alistar",0.95],["Poppy",0.9],["Soraka",0.85],["Brand",0.8]]
 }
};
const actions=document.querySelector(".flow-actions");if(!actions)return;
const b=document.createElement("button");b.type="button";b.className="btn secondary small hidden";b.id="pickMains";b.textContent="🎯 Pick from my mains";
const skip=document.getElementById("skipWheel");
if(skip)skip.insertAdjacentElement("beforebegin",b);else actions.appendChild(b);
b.onclick=()=>{if(busy||currentStage!=="main")return;showRoleChoice("top");vis();};
function vis(){
 const G=window.srGamble,locked=G&&G.lockedFor&&G.lockedFor(currentPlayer);
 b.classList.toggle("hidden",!(currentStage==="main"&&!busy&&!locked&&window.SR_TOP[currentPlayer]));
}
setInterval(vis,500);vis();
})();
