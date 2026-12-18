(function(){
/* 🎯 My Mains (🎚 odds picker → Mains): instead of the Main Wheel, pick your role and spin your own top mastery champions.
   Helps when you can't decide what to play. Rerolls work like on any lane wheel.
   Data: each player's top 8 mastery champions per role, from championmastery.gg (updated 2026-12-17).
   Each champion counts only in its main lane (lolalytics). Weights are the % chance of each slice: 15.5 for
   the most played, down in even steps to 9.5 for the 8th (they add up to 100). */
window.SR_TOP={
 adam:{
  top:[["Sett",15.5],["Irelia",14.64],["Quinn",13.79],["Garen",12.93],["Darius",12.07],["Gangplank",11.21],["Gwen",10.36],["Fiora",9.5]],
  jungle:[["Kayn",15.5],["Viego",14.64],["Briar",13.79],["Nocturne",12.93],["Sion",12.07],["Vi",11.21],["Lillia",10.36],["Wukong",9.5]],
  mid:[["Yone",15.5],["Sylas",14.64],["Akali",13.79],["Viktor",12.93],["Yasuo",12.07],["Veigar",11.21],["Fizz",10.36],["Zed",9.5]],
  adc:[["Caitlyn",15.5],["Kalista",14.64],["Miss Fortune",13.79],["Zeri",12.93],["Samira",12.07],["Ezreal",11.21],["Kai'Sa",10.36],["Xayah",9.5]],
  support:[["Brand",15.5],["Lux",14.64],["Nami",13.79],["Pyke",12.93],["Pantheon",12.07],["Senna",11.21],["Zyra",10.36],["Maokai",9.5]]
 },
 cody:{
  top:[["Gragas",15.5],["Camille",14.64],["Quinn",13.79],["Jayce",12.93],["Renekton",12.07],["Ambessa",11.21],["Sett",10.36],["Volibear",9.5]],
  jungle:[["Talon",15.5],["Kayn",14.64],["Nunu & Willump",13.79],["Sion",12.93],["Lee Sin",12.07],["Skarner",11.21],["Rengar",10.36],["Vi",9.5]],
  mid:[["Katarina",15.5],["LeBlanc",14.64],["Sylas",13.79],["Yone",12.93],["Annie",12.07],["Fizz",11.21],["Zed",10.36],["Vladimir",9.5]],
  adc:[["Twitch",15.5],["Lucian",14.64],["Caitlyn",13.79],["Samira",12.93],["Vayne",12.07],["Ashe",11.21],["Jhin",10.36],["Corki",9.5]],
  support:[["Pyke",15.5],["Brand",14.64],["Thresh",13.79],["Pantheon",12.93],["Vel'Koz",12.07],["Senna",11.21],["Blitzcrank",10.36],["Alistar",9.5]]
 },
 matt:{
  top:[["Ornn",15.5],["Yorick",14.64],["Kled",13.79],["Nasus",12.93],["Singed",12.07],["Teemo",11.21],["Gnar",10.36],["Mordekaiser",9.5]],
  jungle:[["Cho'Gath",15.5],["Sejuani",14.64],["Karthus",13.79],["Ivern",12.93],["Shyvana",12.07],["Evelynn",11.21],["Skarner",10.36],["Nidalee",9.5]],
  mid:[["Anivia",15.5],["Ekko",14.64],["Lissandra",13.79],["Azir",12.93],["Syndra",12.07],["Veigar",11.21],["Aurelion Sol",10.36],["Akshan",9.5]],
  adc:[["Sivir",15.5],["Miss Fortune",14.64],["Varus",13.79],["Nilah",12.93],["Samira",12.07],["Twitch",11.21],["Smolder",10.36],["Ashe",9.5]],
  support:[["Neeko",15.5],["Renata Glasc",14.64],["Blitzcrank",13.79],["Zilean",12.93],["Rell",12.07],["Braum",11.21],["Poppy",10.36],["Milio",9.5]]
 },
 jack:{
  top:[["Tryndamere",15.5],["Renekton",14.64],["Quinn",13.79],["Darius",12.93],["Kennen",12.07],["Fiora",11.21],["Sett",10.36],["Gnar",9.5]],
  jungle:[["Kha'Zix",15.5],["Hecarim",14.64],["Kindred",13.79],["Amumu",12.93],["Kayn",12.07],["Talon",11.21],["Udyr",10.36],["Master Yi",9.5]],
  mid:[["Akali",15.5],["Ekko",14.64],["Orianna",13.79],["Galio",12.93],["Sylas",12.07],["Veigar",11.21],["Annie",10.36],["Kassadin",9.5]],
  adc:[["Kai'Sa",15.5],["Ashe",14.64],["Kog'Maw",13.79],["Kalista",12.93],["Samira",12.07],["Varus",11.21],["Twitch",10.36],["Xayah",9.5]],
  support:[["Senna",15.5],["Nautilus",14.64],["Brand",13.79],["Nami",12.93],["Maokai",12.07],["Vel'Koz",11.21],["Neeko",10.36],["Poppy",9.5]]
 },
 lane:{
  top:[["Fiora",15.5],["Garen",14.64],["Jax",13.79],["Tryndamere",12.93],["Volibear",12.07],["Mordekaiser",11.21],["Illaoi",10.36],["Nasus",9.5]],
  jungle:[["Master Yi",15.5],["Warwick",14.64],["Shyvana",13.79],["Elise",12.93],["Talon",12.07],["Rengar",11.21],["Udyr",10.36],["Shaco",9.5]],
  mid:[["Ryze",15.5],["Yasuo",14.64],["Akali",13.79],["Diana",12.93],["Yone",12.07],["Vladimir",11.21],["Fizz",10.36],["Zed",9.5]],
  adc:[["Xayah",15.5],["Vayne",14.64],["Jinx",13.79],["Jhin",12.93],["Ezreal",12.07],["Kalista",11.21],["Draven",10.36],["Twitch",9.5]],
  support:[["Blitzcrank",15.5],["Pantheon",14.64],["Pyke",13.79],["Swain",12.93],["Tahm Kench",12.07],["Nautilus",11.21],["Leona",10.36],["Thresh",9.5]]
 },
 cory:{
  top:[["Tryndamere",15.5],["Darius",14.64],["Fiora",13.79],["Malphite",12.93],["Renekton",12.07],["Trundle",11.21],["Riven",10.36],["Shen",9.5]],
  jungle:[["Rek'Sai",15.5],["Sion",14.64],["Lillia",13.79],["Jarvan IV",12.93],["Sejuani",12.07],["Kindred",11.21],["Warwick",10.36],["Fiddlesticks",9.5]],
  mid:[["Cassiopeia",15.5],["Yasuo",14.64],["Viktor",13.79],["Zed",12.93],["Fizz",12.07],["Galio",11.21],["Vladimir",10.36],["Ekko",9.5]],
  adc:[["Jinx",15.5],["Jhin",14.64],["Vayne",13.79],["Caitlyn",12.93],["Lucian",12.07],["Ezreal",11.21],["Sivir",10.36],["Ashe",9.5]],
  support:[["Thresh",15.5],["Blitzcrank",14.64],["Maokai",13.79],["Senna",12.93],["Nami",12.07],["Braum",11.21],["Lux",10.36],["Tahm Kench",9.5]]
 }
};
/* Chosen from the 🎚 odds picker on the wheel (🎯 Mains). The old separate button is gone. */
if(typeof currentStage!=="undefined"&&currentStage==="main"&&typeof goMain==="function"&&wheelMode()==="mains")goMain();
})();
